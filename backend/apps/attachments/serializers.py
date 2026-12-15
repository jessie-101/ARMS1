
from rest_framework import serializers
from django.contrib.auth import get_user_model

from .models import Attachment

User = get_user_model()


class AttachmentSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(
        source="student.get_full_name",
        read_only=True,
    )

    academic_supervisor = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.filter(role="supervisor"),
        required=False,
        allow_null=True,
    )

    academic_supervisor_name = serializers.CharField(
        source="academic_supervisor.get_full_name",
        read_only=True,
    )

    academic_supervisor_email = serializers.EmailField(
        source="academic_supervisor.email",
        read_only=True,
    )

    academic_supervisor_phone = serializers.CharField(
        source="academic_supervisor.phone_number",
        read_only=True,
    )

    class Meta:
        model = Attachment
        fields = "__all__"
        read_only_fields = [
            "student",
            "status",
            "university_supervisor_name",
            "university_supervisor_phone",
            "university_supervisor_email",
            "created_at",
        ]

    def validate_academic_supervisor(self, supervisor):
        request = self.context.get("request")

        if supervisor and request:
            user = request.user

            if user.role == "university_admin":
                if supervisor.institution_id != user.institution_id:
                    raise serializers.ValidationError(
                        "You can only assign supervisors from your own university."
                    )

        return supervisor
