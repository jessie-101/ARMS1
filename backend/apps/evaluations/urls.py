
from rest_framework.routers import DefaultRouter
from .views import EvaluationViewSet

router = DefaultRouter()
router.register(r"", EvaluationViewSet, basename="evaluation")

urlpatterns = router.urls
