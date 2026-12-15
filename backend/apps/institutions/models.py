
from django.db import models


class Institution(models.Model):
    PUBLIC = "public"
    PRIVATE = "private"

    OWNERSHIP_CHOICES = [
        (PUBLIC, "Public"),
        (PRIVATE, "Private"),
    ]

    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"

    APPROVAL_STATUS_CHOICES = [
        (PENDING, "Pending"),
        (APPROVED, "Approved"),
        (REJECTED, "Rejected"),
    ]

    name = models.CharField(max_length=200, unique=True)
    code = models.CharField(max_length=30, unique=True)

    ownership = models.CharField(
        max_length=10,
        choices=OWNERSHIP_CHOICES,
        default=PUBLIC,
    )

    campuses = models.JSONField(default=list, blank=True)

    assessment_fee = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=6000.00,
    )

    approval_status = models.CharField(
        max_length=20,
        choices=APPROVAL_STATUS_CHOICES,
        default=PENDING,
    )

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]
        verbose_name = "Institution"
        verbose_name_plural = "Institutions"

    def __str__(self):
        return self.name
