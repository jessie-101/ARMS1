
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


class Attachment(models.Model):
    STATUS = [
        ('Pending', 'Pending'),
        ('Active', 'Active'),
        ('Completed', 'Completed'),
    ]

    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='attachments'
    )

    organization_name = models.CharField(max_length=150)
    organization_type = models.CharField(max_length=80, blank=True)

    department = models.CharField(max_length=120, blank=True)
    county = models.CharField(max_length=80, blank=True)
    town = models.CharField(max_length=80, blank=True)

    workplace_supervisor_name = models.CharField(
        max_length=120, blank=True
    )
    workplace_supervisor_phone = models.CharField(
        max_length=25, blank=True
    )
    workplace_supervisor_email = models.EmailField(blank=True)

    academic_supervisor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='supervised_attachments'
    )

    university_supervisor_name = models.CharField(
        max_length=120, blank=True
    )
    university_supervisor_phone = models.CharField(
        max_length=25, blank=True
    )
    university_supervisor_email = models.EmailField(blank=True)

    start_date = models.DateField()
    end_date = models.DateField()

    status = models.CharField(
        max_length=20,
        choices=STATUS,
        default='Pending'
    )

    attachment_letter = models.FileField(
        upload_to='attachment_letters/',
        blank=True,
        storage=RAW_FILE_STORAGE
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.student} - {self.organization_name}'
