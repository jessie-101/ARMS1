from django.contrib import admin
from .models import LogbookEntry, ActivityImage

class ActivityImageInline(admin.TabularInline):
    model = ActivityImage
    extra = 0

@admin.register(LogbookEntry)
class LogbookAdmin(admin.ModelAdmin):
    list_display = ('student', 'date_submitted', 'approval_status')
    inlines = [ActivityImageInline]
