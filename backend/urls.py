from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import DefaultRouter

from calls.views import (
    CallViewSet,
    LeadViewSet,
    call_status_webhook,
    outbound_voice_webhook,
    recording_status_webhook,
)

router = DefaultRouter()
router.register("calls/leads", LeadViewSet, basename="lead")
router.register("calls", CallViewSet, basename="call")

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include(router.urls)),
    path("api/calls/voice/outbound/", outbound_voice_webhook),
    path("api/calls/status/", call_status_webhook),
    path("api/calls/recording-status/", recording_status_webhook),
]
