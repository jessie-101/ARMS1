
from rest_framework import viewsets
from rest_framework.exceptions import PermissionDenied

from .models import Attachment
from .serializers import AttachmentSerializer


class AttachmentViewSet(viewsets.ModelViewSet):
    serializer_class = AttachmentSerializer

    def get_queryset(self):
        user = self.request.user

        if user.is_staff or user.role == "platform_admin":
            return Attachment.objects.all().select_related(
                "student",
                "academic_supervisor",
            )

        if user.role == "university_admin":
            return Attachment.objects.filter(
                student__institution_id=user.institution_id
            ).select_related(
                "student",
                "academic_supervisor",
            )

        if user.role == "supervisor":
            return Attachment.objects.filter(
                academic_supervisor=user
            ).select_related(
                "student",
                "academic_supervisor",
            )

        return Attachment.objects.filter(
            student=user
        ).select_related(
            "student",
            "academic_supervisor",
        )

    def perform_create(self, serializer):
        user = self.request.user

        if not (user.is_staff or user.role == "platform_admin"):
            raise PermissionDenied(
                "Only platform administrators can create attachment records."
            )

        serializer.save()

    def perform_update(self, serializer):
        user = self.request.user
        instance = serializer.instance

        if user.role == "student":
            if instance.student_id != user.id:
                raise PermissionDenied(
                    "You can only edit your own attachment record."
                )

            if "academic_supervisor" in self.request.data:
                raise PermissionDenied(
                    "Students cannot assign university supervisors."
                )

        elif user.role == "university_admin":
            if instance.student.institution_id != user.institution_id:
                raise PermissionDenied(
                    "You can only manage students from your own university."
                )

            if set(self.request.data.keys()) != {"academic_supervisor"}:
                raise PermissionDenied(
                    "University Administrators can only assign or change university supervisors."
                )

        elif not (user.is_staff or user.role == "platform_admin"):
            raise PermissionDenied(
                "You are not allowed to edit attachment records."
            )

        serializer.save()

    def perform_destroy(self, instance):
        user = self.request.user

        if not (user.is_staff or user.role == "platform_admin"):
            raise PermissionDenied(
                "You are not allowed to delete attachment records."
            )

        instance.delete()
