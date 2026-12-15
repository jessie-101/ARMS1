
from django.contrib import admin
from .models import Institution


@admin.register(Institution)
class InstitutionAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "ownership",
        "code",
        "approval_status",
        "assessment_fee",
        "is_active",
    )

    list_filter = (
        "approval_status",
        "ownership",
        "is_active",
    )

    list_editable = (
        "approval_status",
        "assessment_fee",
        "is_active",
    )

    search_fields = (
        "name",
        "code",
    )

    ordering = (
        "approval_status",
        "name",
    )

    list_per_page = 25
