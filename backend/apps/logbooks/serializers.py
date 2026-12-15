
from rest_framework import serializers

from .models import LogbookEntry, ActivityImage


class ActivityImageSerializer(serializers.ModelSerializer):
    def validate_image(self, value):
        if value.size > 5 * 1024 * 1024:
            raise serializers.ValidationError(
                "Each activity image must be 5 MB or smaller."
            )
        return value

    class Meta:
        model = ActivityImage
        fields = ["id", "image", "caption", "uploaded_at"]
        read_only_fields = ["id", "uploaded_at"]


class LogbookSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(
        source="student.get_full_name",
        read_only=True,
    )

    images = ActivityImageSerializer(many=True, read_only=True)

    image_uploads = serializers.ListField(
        child=serializers.ImageField(),
        write_only=True,
        required=False,
        allow_empty=True,
    )

    class Meta:
        model = LogbookEntry
        fields = "__all__"
        read_only_fields = [
            "student",
            "supervisor_comment",
            "approval_status",
            "created_at",
        ]

    def get_fields(self):
        fields = super().get_fields()

        request = self.context.get("request")
        user = getattr(request, "user", None)

        if user and user.is_authenticated:
            if getattr(user, "role", None) == "supervisor":
                editable_fields = {
                    "approval_status",
                    "supervisor_comment",
                }

                for name, field in fields.items():
                    field.read_only = name not in editable_fields

        return fields

    def validate_image_uploads(self, uploads):
        existing_count = (
            self.instance.images.count()
            if self.instance is not None
            else 0
        )

        if existing_count + len(uploads) > 5:
            raise serializers.ValidationError(
                "An activity can have a maximum of five images."
            )

        for image in uploads:
            if image.size > 5 * 1024 * 1024:
                raise serializers.ValidationError(
                    "Each activity image must be 5 MB or smaller."
                )

        return uploads

    def create(self, validated_data):
        uploads = validated_data.pop("image_uploads", [])
        entry = super().create(validated_data)

        for image in uploads:
            ActivityImage.objects.create(
                entry=entry,
                image=image,
            )

        return entry

    def update(self, instance, validated_data):
        uploads = validated_data.pop("image_uploads", [])
        entry = super().update(instance, validated_data)

        for image in uploads:
            ActivityImage.objects.create(
                entry=entry,
                image=image,
            )

        return entry
