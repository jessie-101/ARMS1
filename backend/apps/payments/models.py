
from django.conf import settings
from django.db import models
from django.db.models import Q


class AttachmentAssessmentPayment(models.Model):
    STATUS = [
        ("Pending", "Pending"),
        ("Paid", "Paid"),
        ("Failed", "Failed"),
    ]

    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="assessment_payments",
    )

    attachment = models.ForeignKey(
        "attachments.Attachment",
        on_delete=models.PROTECT,
        related_name="assessment_payments",
    )

    institution = models.ForeignKey(
        "institutions.Institution",
        on_delete=models.PROTECT,
        related_name="assessment_payments",
    )

    amount = models.DecimalField(max_digits=10, decimal_places=2)

    phone_number = models.CharField(max_length=15)

    status = models.CharField(
        max_length=12,
        choices=STATUS,
        default="Pending",
    )

    merchant_request_id = models.CharField(max_length=100, blank=True)

    checkout_request_id = models.CharField(
        max_length=100,
        blank=True,
        unique=True,
        null=True,
    )

    mpesa_receipt_number = models.CharField(max_length=40, blank=True)

    result_description = models.TextField(blank=True)

    transaction_date = models.CharField(max_length=20, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["attachment"],
                condition=Q(status="Paid"),
                name="one_successful_assessment_payment_per_attachment",
            )
        ]

    def __str__(self):
        return (
            f"{self.student} - {self.institution} - "
            f"KSh {self.amount} ({self.status})"
        )
