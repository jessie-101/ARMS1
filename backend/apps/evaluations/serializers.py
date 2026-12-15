
from django.contrib.auth import get_user_model
from rest_framework import serializers
from .models import Evaluation

User = get_user_model()


class EvaluationSerializer(serializers.ModelSerializer):
    student = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.filter(role="student")
    )

    student_name = serializers.SerializerMethodField()
    supervisor_name = serializers.SerializerMethodField()

    class Meta:
        model = Evaluation
        fields = [
            "id",
            "student",
            "student_name",
            "supervisor",
            "supervisor_name",
            "technical_skills",
            "communication",
            "punctuality",
            "overall_score",
            "remarks",
            "evaluation_date",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "supervisor",
            "supervisor_name",
            "overall_score",
            "created_at",
        ]

    def validate_student(self, value):
        request = self.context.get("request")

        if request and request.user.role != "supervisor":
            raise serializers.ValidationError(
                "Only supervisors can select students for evaluation."
            )

        return value

    def get_student_name(self, obj):
        return obj.student.get_full_name() or obj.student.username

    def get_supervisor_name(self, obj):
        return obj.supervisor.get_full_name() or obj.supervisor.username
