
from django.conf import settings
from django.core.files.storage import default_storage
from django.db import models


if settings.SUPABASE_STORAGE_ENABLED:
    RAW_FILE_STORAGE = default_storage
elif settings.CLOUDINARY_ENABLED:
    from cloudinary_storage.storage import RawMediaCloudinaryStorage
    RAW_FILE_STORAGE = RawMediaCloudinaryStorage()
else:
    RAW_FILE_STORAGE = default_storage


class Report(models.Model):
    STATUS_CHOICES = [
        ("Submitted", "Submitted"),
        ("Under review", "Under review"),
        ("Corrections required", "Corrections required"),
        ("Resubmitted", "Resubmitted"),
        ("Approved", "Approved"),
    ]

    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="arms_reports",
    )

    attachment = models.OneToOneField(
        "attachments.Attachment",
        on_delete=models.CASCADE,
        related_name="final_report",
        null=True,
        blank=True,
    )

    report_name = models.CharField(max_length=255)

    file = models.FileField(
        upload_to="reports/",
        storage=RAW_FILE_STORAGE,
    )

    content = models.TextField(blank=True)

    status = models.CharField(
        max_length=30,
        choices=STATUS_CHOICES,
        default="Submitted",
    )

    supervisor_comment = models.TextField(blank=True)

    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reports_reviewed",
    )

    submitted_at = models.DateTimeField(null=True, blank=True)
    generated_at = models.DateTimeField(auto_now_add=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"{self.report_name} - {self.student}"


class ReportVersion(models.Model):
    report = models.ForeignKey(
        Report,
        on_delete=models.CASCADE,
        related_name="versions",
    )

    file = models.FileField(
        upload_to="report_versions/",
        storage=RAW_FILE_STORAGE,
    )

    version_number = models.PositiveIntegerField()

    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
    )

    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-version_number"]
        unique_together = ("report", "version_number")

    def __str__(self):
        return f"{self.report.report_name} - Version {self.version_number}"


class ReportReview(models.Model):
    report = models.ForeignKey(
        Report,
        on_delete=models.CASCADE,
        related_name="review_history",
    )

    reviewer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
    )

    status = models.CharField(max_length=30)
    comment = models.TextField(blank=True)
    reviewed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-reviewed_at"]

    def __str__(self):
        return f"{self.report.report_name} - {self.status}"
