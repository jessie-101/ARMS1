
import base64
import os

import requests

from django.utils import timezone
from rest_framework.exceptions import APIException


BASE_URL = (
    "https://api.safaricom.co.ke"
    if os.getenv("MPESA_ENVIRONMENT", "sandbox").lower() == "production"
    else "https://sandbox.safaricom.co.ke"
)


def _required(name):
    value = os.getenv(name, "").strip()

    if not value:
        raise APIException(
            f"M-Pesa is not configured. Add {name} to backend/.env."
        )

    return value


def _access_token():
    key = _required("MPESA_CONSUMER_KEY")
    secret = _required("MPESA_CONSUMER_SECRET")

    try:
        response = requests.get(
            f"{BASE_URL}/oauth/v1/generate",
            params={"grant_type": "client_credentials"},
            auth=(key, secret),
            timeout=30,
        )
        response.raise_for_status()

        token = response.json().get("access_token")

        if not token:
            raise APIException(
                "Safaricom did not return an access token."
            )

        return token

    except requests.RequestException:
        raise APIException(
            "Could not connect to Safaricom authentication service."
        )
    except ValueError:
        raise APIException(
            "Safaricom returned an invalid authentication response."
        )


def initiate_stk_push(payment):
    shortcode = _required("MPESA_SHORTCODE")
    passkey = _required("MPESA_PASSKEY")
    callback_url = _required("MPESA_CALLBACK_URL")

    if not callback_url.startswith("https://"):
        raise APIException(
            "MPESA_CALLBACK_URL must be a publicly reachable HTTPS URL."
        )

    amount = int(payment.amount)

    if amount <= 0 or payment.amount != amount:
        raise APIException(
            "The configured assessment fee must be a whole-number "
            "amount greater than zero."
        )

    timestamp = timezone.localtime().strftime("%Y%m%d%H%M%S")

    password = base64.b64encode(
        f"{shortcode}{passkey}{timestamp}".encode()
    ).decode()

    token = _access_token()

    payload = {
        "BusinessShortCode": shortcode,
        "Password": password,
        "Timestamp": timestamp,
        "TransactionType": os.getenv(
            "MPESA_TRANSACTION_TYPE",
            "CustomerPayBillOnline",
        ),
        "Amount": amount,
        "PartyA": payment.phone_number,
        "PartyB": shortcode,
        "PhoneNumber": payment.phone_number,
        "CallBackURL": callback_url,
        "AccountReference": f"ARMS-{payment.student_id}",
        "TransactionDesc": "Attachment Assessment Fee",
    }

    try:
        response = requests.post(
            f"{BASE_URL}/mpesa/stkpush/v1/processrequest",
            json=payload,
            headers={
                "Authorization": f"Bearer {token}",
                "Content-Type": "application/json",
            },
            timeout=30,
        )

        response.raise_for_status()
        data = response.json()

    except requests.RequestException:
        raise APIException(
            "Could not connect to Safaricom M-Pesa. Please try again."
        )
    except ValueError:
        raise APIException(
            "Safaricom returned an invalid STK Push response."
        )

    if data.get("ResponseCode") != "0":
        raise APIException(
            data.get(
                "ResponseDescription",
                "Safaricom did not accept the STK Push request.",
            )
        )

    if not data.get("CheckoutRequestID"):
        raise APIException(
            "Safaricom did not return a checkout reference."
        )

    return data
