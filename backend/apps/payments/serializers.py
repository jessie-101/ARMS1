
from rest_framework import serializers
from .models import AttachmentAssessmentPayment


class PaymentSerializer(serializers.ModelSerializer):
    institution_name = serializers.CharField(
        source="institution.name",
        read_only=True,
    )

    class Meta:
        model = AttachmentAssessmentPayment
        fields = [
            "id",
            "attachment",
            "institution",
            "institution_name",
            "amount",
            "phone_number",
            "status",
            "mpesa_receipt_number",
            "transaction_date",
            "result_description",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "institution",
            "institution_name",
            "amount",
            "status",
            "mpesa_receipt_number",
            "transaction_date",
            "result_description",
            "created_at",
            "updated_at",
        ]
