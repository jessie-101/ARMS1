
from rest_framework import viewsets
from rest_framework.exceptions import PermissionDenied

from .models import LogbookEntry
from .serializers import LogbookSerializer


class LogbookViewSet(viewsets.ModelViewSet):
    serializer_class = LogbookSerializer

    def get_queryset(self):
        user = self.request.user

        if user.is_staff or user.role == 'admin':
            queryset = LogbookEntry.objects.all()

            if user.role == 'admin' and user.institution_id:
                queryset = queryset.filter(
                    student__institution_id=user.institution_id
                )

            return queryset.select_related(
                'student'
            ).prefetch_related('images')

        if user.role == 'supervisor':
            return LogbookEntry.objects.filter(
                student__attachments__academic_supervisor=user
            ).distinct().prefetch_related('images')

        return LogbookEntry.objects.filter(
            student=user
        ).prefetch_related('images')

    def perform_create(self, serializer):
        if self.request.user.role != 'student':
            raise PermissionDenied(
                'Only students can submit logbook entries.'
            )

        serializer.save(student=self.request.user)

    def perform_update(self, serializer):
        user = self.request.user
        entry = self.get_object()

        if user.role == 'student':
            if entry.student_id != user.id:
                raise PermissionDenied(
                    'You can only edit your own entries.'
                )

            if entry.approval_status != 'Pending':
                raise PermissionDenied(
                    'Only pending entries can be edited.'
                )

        elif user.role == 'supervisor':
            # Supervisors can review entries assigned to them.
            pass

        elif not (user.is_staff or user.role == 'admin'):
            raise PermissionDenied(
                'You do not have permission to edit this entry.'
            )

        serializer.save()

    def perform_destroy(self, instance):
        user = self.request.user

        if user.role == 'student':
            if instance.student_id != user.id:
                raise PermissionDenied(
                    'You can only delete your own entries.'
                )

            if instance.approval_status != 'Pending':
                raise PermissionDenied(
                    'Only pending entries can be deleted.'
                )

        elif not (user.is_staff or user.role == 'admin'):
            raise PermissionDenied(
                'You do not have permission to delete this entry.'
            )

        instance.delete()
