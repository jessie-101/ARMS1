
from django.db import transaction
from django.utils import timezone

from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.response import Response

from apps.attachments.models import Attachment

from .models import Report, ReportVersion, ReportReview
from .serializers import ReportSerializer


class ReportViewSet(viewsets.ModelViewSet):
    serializer_class = ReportSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        user = self.request.user

        queryset = Report.objects.select_related(
            "student",
            "attachment",
            "reviewed_by",
        ).prefetch_related(
            "versions",
            "review_history",
        )

        if user.is_staff or user.role in [
            "admin",
            "university_admin",
            "platform_admin",
        ]:
            return queryset

        if user.role == "supervisor":
            return queryset.filter(
                attachment__academic_supervisor=user
            ).distinct()

        return queryset.filter(student=user)

    def perform_create(self, serializer):
        user = self.request.user

        if user.role != "student":
            raise PermissionDenied(
                "Only students can submit attachment reports."
            )

        if Report.objects.filter(student=user).exists():
            raise ValidationError(
                "You have already submitted your final report. "
                "Use the replacement option to submit a revised version."
            )

        uploaded_file = self.request.FILES.get("file")

        if not uploaded_file:
            raise ValidationError("Please upload your report PDF.")

        if not uploaded_file.name.lower().endswith(".pdf"):
            raise ValidationError("Only PDF reports are accepted.")

        attachment = Attachment.objects.filter(
            student=user
        ).order_by("-created_at").first()

        if not attachment:
            raise ValidationError(
                "You must have an attachment record before submitting a report."
            )

        with transaction.atomic():
            report = serializer.save(
                student=user,
                attachment=attachment,
                status="Submitted",
            )

            ReportVersion.objects.create(
                report=report,
                file=report.file.name,
                version_number=1,
                uploaded_by=user,
            )

    def update(self, request, *args, **kwargs):
        report = self.get_object()
        user = request.user

        if user.role != "student" or report.student_id != user.id:
            raise PermissionDenied(
                "You cannot replace this report."
            )

        if report.status == "Approved":
            raise ValidationError(
                "An approved report cannot be replaced."
            )

        uploaded_file = request.FILES.get("file")

        if not uploaded_file:
            raise ValidationError(
                "Please upload the revised PDF report."
            )

        if not uploaded_file.name.lower().endswith(".pdf"):
            raise ValidationError("Only PDF reports are accepted.")

        with transaction.atomic():
            next_version = (
                report.versions.order_by("-version_number")
                .values_list("version_number", flat=True)
                .first() or 0
            ) + 1

            version = ReportVersion.objects.create(
                report=report,
                file=uploaded_file,
                version_number=next_version,
                uploaded_by=user,
            )

            report.file.name = version.file.name
            report.status = "Resubmitted"
            report.supervisor_comment = ""
            report.reviewed_by = None
            report.reviewed_at = None
            report.save()

        return Response(self.get_serializer(report).data)

    def partial_update(self, request, *args, **kwargs):
        report = self.get_object()
        user = request.user

        if user.role != "supervisor":
            raise PermissionDenied(
                "Only supervisors can review reports."
            )

        if (
            not report.attachment
            or report.attachment.academic_supervisor_id != user.id
        ):
            raise PermissionDenied(
                "You are not assigned to supervise this student."
            )

        status = request.data.get("status")
        comment = request.data.get("supervisor_comment", "")

        if status not in [
            "Under review",
            "Corrections required",
            "Approved",
        ]:
            raise ValidationError(
                "Invalid report review status."
            )

        if (
            status == "Corrections required"
            and not str(comment).strip()
        ):
            raise ValidationError(
                "Please explain the corrections required."
            )

        with transaction.atomic():
            report.status = status
            report.supervisor_comment = comment
            report.reviewed_by = user
            report.reviewed_at = timezone.now()
            report.save()

            ReportReview.objects.create(
                report=report,
                reviewer=user,
                status=status,
                comment=comment,
            )

        return Response(self.get_serializer(report).data)

    def destroy(self, request, *args, **kwargs):
        raise PermissionDenied(
            "Submitted attachment reports cannot be deleted."
        )

    @action(detail=True, methods=["post"])
    def review(self, request, pk=None):
        return self.partial_update(request, pk=pk)
