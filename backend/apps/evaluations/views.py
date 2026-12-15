
from rest_framework import viewsets
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated

from .models import Evaluation
from .serializers import EvaluationSerializer
from apps.attachments.models import Attachment


class EvaluationViewSet(viewsets.ModelViewSet):
    serializer_class = EvaluationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        if user.is_staff or user.role == "admin":
            return Evaluation.objects.all()

        if user.role == "supervisor":
            return Evaluation.objects.filter(supervisor=user)

        return Evaluation.objects.filter(student=user)

    def create(self, request, *args, **kwargs):
        if request.user.role != "supervisor":
            raise PermissionDenied(
                "Only supervisors can submit evaluations."
            )

        return super().create(request, *args, **kwargs)

    def perform_create(self, serializer):
        user = self.request.user
        student = serializer.validated_data["student"]

        assigned = Attachment.objects.filter(
            student=student,
            academic_supervisor=user,
        ).exists()

        if not assigned:
            raise PermissionDenied(
                "You can only evaluate students assigned to you."
            )

        if Evaluation.objects.filter(
            student=student,
            supervisor=user,
        ).exists():
            raise ValidationError(
                "You have already evaluated this student."
            )

        serializer.save(supervisor=user)

    def perform_update(self, serializer):
        user = self.request.user
        evaluation = self.get_object()

        if user.role != "supervisor" or evaluation.supervisor != user:
            raise PermissionDenied(
                "Only the evaluating supervisor can update this evaluation."
            )

        serializer.save()

    def destroy(self, request, *args, **kwargs):
        raise PermissionDenied(
            "Evaluation records cannot be deleted."
        )
