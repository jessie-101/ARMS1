
from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.db.models import Q
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode

from rest_framework import generics, viewsets, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny
from rest_framework.exceptions import PermissionDenied, ValidationError

from .serializers import (
    RegisterSerializer,
    UserSerializer,
    SupervisorCreateSerializer,
    UniversityAdminCreateSerializer,
)

User = get_user_model()


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]


class ForgotPasswordView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get("email", "").strip()

        if not email:
            raise ValidationError({"email": "Please provide your email address."})

        accounts = User.objects.filter(
            Q(email__iexact=email) |
            Q(alternate_email__iexact=email)
        )

        # Only send a reset link if exactly one account matches.
        if accounts.count() == 1:
            user = accounts.first()

            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)

            reset_url = (
                f"{settings.FRONTEND_URL}/reset-password"
                f"?uid={uid}&token={token}"
            )

            subject = "ARMS Password Reset"

            message = (
                f"Hello {user.first_name or user.username},\n\n"
                "We received a request to reset your ARMS account password.\n\n"
                "Use the link below to reset your password:\n"
                f"{reset_url}\n\n"
                "This link expires after one hour and can only be used "
                "while it remains valid.\n\n"
                "If you did not request a password reset, you can ignore "
                "this email.\n\n"
                "ARMS - Attachment Record Management System"
            )

            send_mail(
                subject,
                message,
                settings.DEFAULT_FROM_EMAIL,
                [email],
                fail_silently=False,
            )

        return Response(
            {
                "message": (
                    "If an account matches that email address, "
                    "a password-reset link will be sent."
                )
            },
            status=status.HTTP_200_OK,
        )


class ResetPasswordView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        uid = request.data.get("uid")
        token = request.data.get("token")
        new_password = request.data.get("new_password")

        if not uid or not token or not new_password:
            raise ValidationError(
                {"detail": "Reset link and new password are required."}
            )

        try:
            user_id = force_str(urlsafe_base64_decode(uid))
            user = User.objects.get(pk=user_id)
        except (ValueError, TypeError, OverflowError, User.DoesNotExist):
            raise ValidationError(
                {"detail": "This password-reset link is invalid or expired."}
            )

        if not default_token_generator.check_token(user, token):
            raise ValidationError(
                {"detail": "This password-reset link is invalid or expired."}
            )

        validate_password(new_password, user)

        user.set_password(new_password)
        user.save(update_fields=["password"])

        return Response(
            {"message": "Your password has been reset successfully."},
            status=status.HTTP_200_OK,
        )


class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        serializer = UserSerializer(
            request.user,
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(UserSerializer(request.user).data)


class UserViewSet(viewsets.ModelViewSet):
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_queryset(self):
        user = self.request.user

        if user.role == "platform_admin" or user.is_superuser:
            queryset = User.objects.all()

        elif user.role == "university_admin":
            queryset = User.objects.filter(
                institution=user.institution
            )

        else:
            queryset = User.objects.filter(id=user.id)

        role = self.request.query_params.get("role")

        if role:
            queryset = queryset.filter(role=role)

        return queryset

    def create(self, request, *args, **kwargs):
        user = request.user
        requested_role = request.data.get("role")

        if user.role == "platform_admin" or user.is_superuser:
            if requested_role != "university_admin":
                raise PermissionDenied(
                    "Platform Administrators can create University Administrators only."
                )

            serializer = UniversityAdminCreateSerializer(
                data=request.data,
            )

        elif user.role == "university_admin":
            if requested_role not in [None, "", "supervisor"]:
                raise PermissionDenied(
                    "University Administrators can create Supervisors only."
                )

            if not user.institution:
                raise PermissionDenied(
                    "Your account is not linked to a university."
                )

            if (
                user.institution.approval_status != "approved"
                or not user.institution.is_active
            ):
                raise PermissionDenied(
                    "Your university is not approved and active."
                )

            serializer = SupervisorCreateSerializer(
                data=request.data,
                context={"request": request},
            )

        else:
            raise PermissionDenied(
                "You are not permitted to create accounts."
            )

        serializer.is_valid(raise_exception=True)
        account = serializer.save()

        return Response(
            UserSerializer(account).data,
            status=201,
        )

    def update(self, request, *args, **kwargs):
        raise PermissionDenied(
            "Full account replacement is not permitted."
        )

    def partial_update(self, request, *args, **kwargs):
        user = request.user
        account = self.get_object()

        if user.role == "platform_admin" or user.is_superuser:
            if account.role == "platform_admin" or account.is_superuser:
                raise PermissionDenied(
                    "Platform Administrator accounts cannot be edited here."
                )

        elif user.role == "university_admin":
            if account.role != "supervisor":
                raise PermissionDenied(
                    "University Administrators can edit supervisor accounts only."
                )

            if account.institution_id != user.institution_id:
                raise PermissionDenied(
                    "You can only edit supervisors from your own university."
                )

            allowed_fields = {
                "first_name",
                "last_name",
                "email",
                "phone_number",
                "department",
                "campus",
            }

            if not set(request.data.keys()).issubset(allowed_fields):
                raise PermissionDenied(
                    "You can only edit supervisor contact and department details."
                )

        else:
            raise PermissionDenied(
                "You are not permitted to edit accounts."
            )

        serializer = UserSerializer(
            account,
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(UserSerializer(account).data)

    def destroy(self, request, *args, **kwargs):
        user = request.user
        account = self.get_object()

        if user.role == "platform_admin" or user.is_superuser:
            if account.role == "platform_admin" or account.is_superuser:
                raise PermissionDenied(
                    "Platform Administrator accounts cannot be deleted here."
                )

        elif user.role == "university_admin":
            if account.institution_id != user.institution_id:
                raise PermissionDenied("Access denied.")

            if account.role != "supervisor":
                raise PermissionDenied(
                    "University Administrators can delete supervisor accounts only."
                )

        else:
            raise PermissionDenied(
                "Administrator access required."
            )

        return super().destroy(request, *args, **kwargs)
