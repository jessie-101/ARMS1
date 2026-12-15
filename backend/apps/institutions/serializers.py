
from rest_framework import serializers
from .models import Institution


class InstitutionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Institution
        fields = [
            "id",
            "name",
            "code",
            "ownership",
            "campuses",
            "assessment_fee",
            "approval_status",
            "is_active",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "approval_status",
            "is_active",
            "created_at",
        ]


class InstitutionApprovalSerializer(serializers.ModelSerializer):
    class Meta:
        model = Institution
        fields = ["approval_status", "is_active"]
