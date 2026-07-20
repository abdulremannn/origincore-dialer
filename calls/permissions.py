from django.conf import settings
from rest_framework.permissions import BasePermission


class HasAPIKey(BasePermission):
    message = "Invalid or missing API key."

    def has_permission(self, request, view):
        configured_api_key = getattr(settings, "API_KEY", "")

        if not configured_api_key:
            return False

        provided_api_key = request.headers.get("X-API-Key", "")

        return provided_api_key == configured_api_key
