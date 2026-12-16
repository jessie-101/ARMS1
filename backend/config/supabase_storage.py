
import requests
from urllib.parse import quote

from django.conf import settings
from django.core.files.base import ContentFile
from django.core.files.storage import Storage


class SupabaseStorage(Storage):
    """
    Private Supabase Storage backend for Django.
    Files are uploaded privately and accessed through signed URLs.
    """

    def __init__(self):
        self.project_url = settings.SUPABASE_URL.rstrip("/")
        self.bucket = settings.SUPABASE_STORAGE_BUCKET
        self.api_key = settings.SUPABASE_SERVICE_ROLE_KEY
        self.timeout = 60
        self.signed_url_expiry = 3600

        if not all([self.project_url, self.bucket, self.api_key]):
            raise ValueError(
                "Supabase Storage settings are incomplete. "
                "Check SUPABASE_URL, SUPABASE_STORAGE_BUCKET "
                "and SUPABASE_SERVICE_ROLE_KEY."
            )

    def _headers(self, content_type=None):
        headers = {
            "apikey": self.api_key,
            "Authorization": f"Bearer {self.api_key}",
        }

        if content_type:
            headers["Content-Type"] = content_type

        return headers

    def _object_path(self, name):
        return quote(name.lstrip("/"), safe="/")

    def _save(self, name, content):
        path = self._object_path(name)
        url = (
            f"{self.project_url}/storage/v1/object/"
            f"{self.bucket}/{path}"
        )

        content_type = (
            getattr(content, "content_type", None)
            or "application/octet-stream"
        )

        content.seek(0)

        response = requests.post(
            url,
            headers={
                **self._headers(content_type),
                "x-upsert": "true",
            },
            data=content.read(),
            timeout=self.timeout,
        )

        response.raise_for_status()
        return name

    def _open(self, name, mode="rb"):
        path = self._object_path(name)
        url = (
            f"{self.project_url}/storage/v1/object/authenticated/"
            f"{self.bucket}/{path}"
        )

        response = requests.get(
            url,
            headers=self._headers(),
            timeout=self.timeout,
        )

        response.raise_for_status()
        return ContentFile(response.content, name=name)

    def delete(self, name):
        path = self._object_path(name)
        url = (
            f"{self.project_url}/storage/v1/object/"
            f"{self.bucket}/{path}"
        )

        response = requests.delete(
            url,
            headers=self._headers(),
            timeout=self.timeout,
        )

        response.raise_for_status()

    def exists(self, name):
        path = self._object_path(name)
        url = (
            f"{self.project_url}/storage/v1/object/"
            f"{self.bucket}/{path}"
        )

        response = requests.get(
            url,
            headers=self._headers(),
            timeout=self.timeout,
        )

        if response.status_code == 404:
            return False

        response.raise_for_status()
        return True

    def size(self, name):
        path = self._object_path(name)
        url = (
            f"{self.project_url}/storage/v1/object/info/authenticated/"
            f"{self.bucket}/{path}"
        )

        response = requests.get(
            url,
            headers=self._headers(),
            timeout=self.timeout,
        )

        response.raise_for_status()
        return int(response.json().get("size", 0))

  
    def url(self, name):
        path = self._object_path(name)

        endpoint = (
            f"{self.project_url}/storage/v1/object/sign/"
            f"{self.bucket}/{path}"
        )

        response = requests.post(
            endpoint,
            headers=self._headers("application/json"),
            json={"expiresIn": self.signed_url_expiry},
            timeout=self.timeout,
        )

        response.raise_for_status()

        signed_path = response.json().get("signedURL")

        if not signed_path:
            raise ValueError(
                "Supabase did not return a signed file URL."
            )

        if signed_path.startswith(("http://", "https://")):
            from urllib.parse import urlsplit, urlunsplit

            parsed = urlsplit(signed_path)

            if parsed.path.startswith("/object/"):
                return urlunsplit((
                    parsed.scheme,
                    parsed.netloc,
                    f"/storage/v1{parsed.path}",
                    parsed.query,
                    parsed.fragment,
                ))

            return signed_path

        if signed_path.startswith("/object/"):
            return f"{self.project_url}/storage/v1{signed_path}"

        if signed_path.startswith("/storage/v1/"):
            return f"{self.project_url}{signed_path}"

        return f"{self.project_url}/storage/v1/{signed_path.lstrip('/')}"

    
    def get_available_name(self, name, max_length=None):
        return name
