from rest_framework import serializers
from .models import Report, ReportVersion, ReportReview


class ReportVersionSerializer(serializers.ModelSerializer):
    uploaded_by_name = serializers.SerializerMethodField()

    class Meta:
        model = ReportVersion
        fields = [
            "id",
            "file",
            "version_number",
            "uploaded_by",
            "uploaded_by_name",
            "uploaded_at",
        ]
        read_only_fields = [
            "id",
            "version_number",
            "uploaded_by",
            "uploaded_at",
        ]

    def get_uploaded_by_name(self, obj):
        return obj.uploaded_by.get_full_name() or obj.uploaded_by.username if obj.uploaded_by else ""


class ReportReviewSerializer(serializers.ModelSerializer):
    reviewer_name = serializers.SerializerMethodField()

    class Meta:
        model = ReportReview
        fields = [
            "id",
            "reviewer",
            "reviewer_name",
            "status",
            "comment",
            "reviewed_at",
        ]
        read_only_fields = fields

    def get_reviewer_name(self, obj):
        return obj.reviewer.get_full_name() or obj.reviewer.username if obj.reviewer else ""


class ReportSerializer(serializers.ModelSerializer):
    student_name = serializers.SerializerMethodField()
    versions = ReportVersionSerializer(many=True, read_only=True)
    review_history = ReportReviewSerializer(many=True, read_only=True)

    class Meta:
        model = Report
        fields = [
            "id",
            "student",
            "student_name",
            "attachment",
            "report_name",
            "file",
            "content",
            "status",
            "supervisor_comment",
            "reviewed_by",
            "submitted_at",
            "generated_at",
            "reviewed_at",
            "versions",
            "review_history",
        ]
        read_only_fields = [
            "id",
            "student",
            "status",
            "supervisor_comment",
            "reviewed_by",
            "submitted_at",
            "generated_at",
            "reviewed_at",
            "versions",
            "review_history",
        ]

    def get_student_name(self, obj):
        return obj.student.get_full_name() or obj.student.username