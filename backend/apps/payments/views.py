
import json
import re
from decimal import Decimal, InvalidOperation

from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt

from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from apps.attachments.models import Attachment

from .models import AttachmentAssessmentPayment
from .serializers import PaymentSerializer
from .services import initiate_stk_push


def normalize_phone(value):
    phone = re.sub(r"\D", "", str(value or ""))

    if phone.startswith("0") and len(phone) == 10:
        phone = "254" + phone[1:]
    elif phone.startswith("7") and len(phone) == 9:
        phone = "254" + phone

    return phone


class PaymentViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = PaymentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        queryset = AttachmentAssessmentPayment.objects.select_related(
            "student", "institution", "attachment"
        )

        if user.is_staff or user.role == "admin":
            if user.role == "admin" and user.institution_id:
                queryset = queryset.filter(
                    institution_id=user.institution_id
                )
            return queryset

        if user.role == "supervisor":
            return queryset.filter(
                attachment__academic_supervisor=user
            )

        return queryset.filter(student=user)

    @action(detail=False, methods=["post"], url_path="initiate")
    def initiate(self, request):
        user = request.user

        if user.role != "student":
            raise PermissionDenied(
                "Only students can initiate their assessment fee payment."
            )

        attachment_id = request.data.get("attachment")
        phone = normalize_phone(request.data.get("phone_number"))

        if not re.fullmatch(r"254[17]\d{8}", phone):
            raise ValidationError({
                "phone_number": (
                    "Enter a valid Kenyan M-Pesa number, "
                    "e.g. 0712345678."
                )
            })

        try:
            attachment = Attachment.objects.get(
                pk=attachment_id,
                student=user,
            )
        except (
            Attachment.DoesNotExist,
            ValueError,
            TypeError,
        ):
            raise ValidationError({
                "attachment": "Select one of your attachment records first."
            })

        institution = user.institution

        if not institution:
            raise ValidationError({
                "institution": (
                    "Your account is not linked to an institution. "
                    "Contact the administrator."
                )
            })

        if AttachmentAssessmentPayment.objects.filter(
            attachment=attachment,
            status="Paid",
        ).exists():
            raise ValidationError(
                "The assessment fee for this attachment has already been paid."
            )

        if AttachmentAssessmentPayment.objects.filter(
            attachment=attachment,
            status="Pending",
        ).exists():
            raise ValidationError(
                "A payment is already pending. Complete or wait for the "
                "existing M-Pesa request before trying again."
            )

        payment = AttachmentAssessmentPayment.objects.create(
            student=user,
            attachment=attachment,
            institution=institution,
            amount=institution.assessment_fee,
            phone_number=phone,
            status="Pending",
        )

        try:
            result = initiate_stk_push(payment)

            checkout_id = result.get("CheckoutRequestID")

            if not checkout_id:
                raise ValidationError(
                    "Safaricom did not return a checkout reference."
                )

            payment.merchant_request_id = result.get(
                "MerchantRequestID", ""
            )
            payment.checkout_request_id = checkout_id
            payment.result_description = result.get(
                "CustomerMessage",
                "STK Push sent. Complete the prompt on your phone.",
            )
            payment.save()

        except Exception:
            payment.status = "Failed"
            payment.result_description = (
                "Unable to initiate M-Pesa payment. Please try again."
            )
            payment.save(
                update_fields=[
                    "status",
                    "result_description",
                    "updated_at",
                ]
            )
            raise

        return Response(
            {
                "message": payment.result_description,
                "payment": PaymentSerializer(payment).data,
            },
            status=status.HTTP_201_CREATED,
        )


@csrf_exempt
def mpesa_callback(request):
    if request.method != "POST":
        return JsonResponse(
            {"ResultCode": 1, "ResultDesc": "POST required."},
            status=405,
        )

    try:
        payload = json.loads(request.body.decode("utf-8"))
        callback = payload["Body"]["stkCallback"]

        checkout_id = callback.get("CheckoutRequestID")

        if not checkout_id:
            raise ValueError("Missing checkout reference.")

        with transaction.atomic():
            payment = (
                AttachmentAssessmentPayment.objects
                .select_for_update()
                .get(checkout_request_id=checkout_id)
            )

            if payment.status == "Paid":
                return JsonResponse({
                    "ResultCode": 0,
                    "ResultDesc": "Payment already confirmed.",
                })

            payment.result_description = callback.get(
                "ResultDesc", ""
            )

            if str(callback.get("ResultCode")) == "0":
                items = callback.get(
                    "CallbackMetadata", {}
                ).get("Item", [])

                metadata = {
                    item.get("Name"): item.get("Value")
                    for item in items
                    if isinstance(item, dict)
                }

                receipt = str(
                    metadata.get("MpesaReceiptNumber", "")
                ).strip()

                try:
                    received_amount = Decimal(
                        str(metadata.get("Amount"))
                    )
                except (InvalidOperation, TypeError):
                    received_amount = None

                callback_phone = metadata.get("PhoneNumber")
                phone_matches = (
                    callback_phone is None
                    or normalize_phone(callback_phone)
                    == payment.phone_number
                )

                receipt_used = (
                    AttachmentAssessmentPayment.objects
                    .filter(mpesa_receipt_number=receipt)
                    .exclude(pk=payment.pk)
                    .exists()
                    if receipt else False
                )

                if (
                    receipt
                    and received_amount == payment.amount
                    and phone_matches
                    and not receipt_used
                ):
                    payment.status = "Paid"
                    payment.mpesa_receipt_number = receipt
                    payment.transaction_date = str(
                        metadata.get("TransactionDate", "")
                    )

                    try:
                        payment.save()
                    except IntegrityError:
                        payment.status = "Failed"
                        payment.mpesa_receipt_number = ""
                        payment.result_description = (
                            "Another successful payment has already "
                            "been recorded for this attachment."
                        )
                        payment.save(
                            update_fields=[
                                "status",
                                "mpesa_receipt_number",
                                "result_description",
                                "updated_at",
                            ]
                        )
                else:
                    payment.status = "Failed"
                    payment.result_description = (
                        "Payment confirmation could not be verified. "
                        "Check the amount, phone number and receipt."
                    )

            else:
                payment.status = "Failed"

            payment.save()

        return JsonResponse({
            "ResultCode": 0,
            "ResultDesc": "Callback processed successfully.",
        })

    except AttachmentAssessmentPayment.DoesNotExist:
        return JsonResponse({
            "ResultCode": 0,
            "ResultDesc": "Payment reference not found; callback acknowledged.",
        })

    except (
        KeyError,
        ValueError,
        TypeError,
        InvalidOperation,
        json.JSONDecodeError,
    ):
        return JsonResponse(
            {"ResultCode": 1, "ResultDesc": "Invalid callback payload."},
            status=400,
        )
