
from rest_framework import serializers
from django.contrib.auth import get_user_model

from apps.institutions.models import Institution

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    institution = serializers.PrimaryKeyRelatedField(
        queryset=Institution.objects.filter(
            approval_status=Institution.APPROVED,
            is_active=True,
        ),
        required=False,
    )

    institution_name = serializers.CharField(
        source="institution.name",
        read_only=True,
    )

    institution_assessment_fee = serializers.DecimalField(
        source="institution.assessment_fee",
        max_digits=10,
        decimal_places=2,
        read_only=True,
    )

    class Meta:
        model = User
        fields = [
            "id", "username", "first_name", "last_name",
            "email", "role", "institution", "institution_name",
            "institution_assessment_fee", "campus", "phone_number",
            "registration_number", "course", "year_of_study",
            "department", "alternate_email",
        ]
        read_only_fields = ["id", "role"]

    def validate_institution(self, value):
        if (
            value.approval_status != Institution.APPROVED
            or not value.is_active
        ):
            raise serializers.ValidationError(
                "Only approved and active universities can be selected."
            )
        return value


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    institution = serializers.PrimaryKeyRelatedField(
        queryset=Institution.objects.filter(
            approval_status=Institution.APPROVED,
            is_active=True,
        ),
        required=True,
    )

    class Meta:
        model = User
        fields = [
            "username", "first_name", "last_name",
            "email", "password", "phone_number",
            "registration_number", "course", "year_of_study",
            "alternate_email", "institution", "campus",
        ]

    def create(self, validated_data):
        return User.objects.create_user(
            **validated_data,
            role=User.STUDENT,
        )


class SupervisorCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = [
            "username", "first_name", "last_name",
            "email", "password", "phone_number",
            "department", "campus",
        ]

    def create(self, validated_data):
        request = self.context["request"]

        return User.objects.create_user(
            **validated_data,
            role=User.SUPERVISOR,
            institution=request.user.institution,
        )


class UniversityAdminCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    institution = serializers.PrimaryKeyRelatedField(
        queryset=Institution.objects.filter(
            approval_status=Institution.APPROVED,
            is_active=True,
        ),
        required=True,
    )

    class Meta:
        model = User
        fields = [
            "username", "first_name", "last_name",
            "email", "password", "phone_number",
            "department", "campus", "institution",
        ]

    def create(self, validated_data):
        institution = validated_data.pop("institution")

        return User.objects.create_user(
            **validated_data,
            role=User.UNIVERSITY_ADMIN,
            institution=institution,
        )
