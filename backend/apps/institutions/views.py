
from rest_framework import generics, permissions, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from .models import Institution
from .serializers import (
    InstitutionSerializer,
    InstitutionApprovalSerializer,
)


class InstitutionListView(generics.ListAPIView):
    serializer_class = InstitutionSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None

    queryset = Institution.objects.filter(
        approval_status=Institution.APPROVED,
        is_active=True,
    ).order_by("name")


class InstitutionApprovalViewSet(viewsets.ModelViewSet):
    serializer_class = InstitutionSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None
    def get_queryset(self):
        user = self.request.user

        if user.role != "platform_admin" and not user.is_superuser:
            raise PermissionDenied("Platform Administrator access required.")

        return Institution.objects.all().order_by("-created_at")

    def get_serializer_class(self):
        if self.action in ["approve", "reject"]:
            return InstitutionApprovalSerializer
        return InstitutionSerializer

    def perform_create(self, serializer):
        user = self.request.user
        if user.role != "platform_admin" and not user.is_superuser:
            raise PermissionDenied("Only Platform Administrators can register institutions.")
        serializer.save()

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        institution = self.get_object()
        institution.approval_status = Institution.APPROVED
        institution.is_active = True
        institution.save(update_fields=["approval_status", "is_active"])
        return Response(InstitutionSerializer(institution).data)

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        institution = self.get_object()
        institution.approval_status = Institution.REJECTED
        institution.is_active = False
        institution.save(update_fields=["approval_status", "is_active"])
        return Response(InstitutionSerializer(institution).data)
