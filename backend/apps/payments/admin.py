from django.contrib import admin
from .models import AttachmentAssessmentPayment

@admin.register(AttachmentAssessmentPayment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ('student', 'institution', 'amount', 'status', 'mpesa_receipt_number', 'created_at')
    list_filter = ('status', 'institution')
    search_fields = ('student__username', 'student__registration_number', 'mpesa_receipt_number', 'checkout_request_id')
    readonly_fields = ('student', 'attachment', 'institution', 'amount', 'phone_number', 'status', 'merchant_request_id', 'checkout_request_id', 'mpesa_receipt_number', 'result_description', 'transaction_date', 'created_at', 'updated_at')
