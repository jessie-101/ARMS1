
from django.contrib import admin
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from django.conf import settings
from django.conf.urls.static import static

from apps.accounts.views import (
    RegisterView,
    MeView,
    UserViewSet,
    ForgotPasswordView,
    ResetPasswordView,
)

from apps.attachments.views import AttachmentViewSet
from apps.logbooks.views import LogbookViewSet
from apps.evaluations.views import EvaluationViewSet
from apps.notifications.views import NotificationViewSet
from apps.reports.views import ReportViewSet
from apps.institutions.views import (
    InstitutionListView,
    InstitutionApprovalViewSet,
)
from apps.payments.views import PaymentViewSet, mpesa_callback


router = DefaultRouter()

router.register('users', UserViewSet, basename='user')
router.register('attachments', AttachmentViewSet, basename='attachment')
router.register('logbooks', LogbookViewSet, basename='logbook')
router.register('evaluations', EvaluationViewSet, basename='evaluation')
router.register('notifications', NotificationViewSet, basename='notification')
router.register('reports', ReportViewSet, basename='report')
router.register('payments', PaymentViewSet, basename='payment')

router.register(
    'institution-approvals',
    InstitutionApprovalViewSet,
    basename='institution-approval',
)


urlpatterns = [
    path('admin/', admin.site.urls),

    path(
        'api/institutions/',
        InstitutionListView.as_view(),
    ),

    path(
        'api/payments/mpesa/callback/',
        mpesa_callback,
        name='mpesa-callback',
    ),

    path(
        'api/auth/register/',
        RegisterView.as_view(),
    ),

    path(
        'api/auth/me/',
        MeView.as_view(),
    ),

    path(
        'api/auth/forgot-password/',
        ForgotPasswordView.as_view(),
        name='forgot-password',
    ),

    path(
        'api/auth/reset-password/',
        ResetPasswordView.as_view(),
        name='reset-password',
    ),

    path('api/', include(router.urls)),

    path(
        'api/auth/token/',
        TokenObtainPairView.as_view(),
        name='token_obtain_pair',
    ),

    path(
        'api/auth/token/refresh/',
        TokenRefreshView.as_view(),
        name='token_refresh',
    ),
]


if settings.DEBUG:
    urlpatterns += static(
        settings.MEDIA_URL,
        document_root=settings.MEDIA_ROOT,
    )
