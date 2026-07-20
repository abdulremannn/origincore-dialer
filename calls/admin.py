from django.contrib import admin

from calls.models import Call, Lead


@admin.register(Lead)
class LeadAdmin(admin.ModelAdmin):
    list_display = ["id", "phone_number", "name", "company", "created_at"]
    search_fields = ["phone_number", "name", "company"]
    list_filter = ["created_at"]


@admin.register(Call)
class CallAdmin(admin.ModelAdmin):
    list_display = [
        "id",
        "lead",
        "to_number",
        "status",
        "duration_seconds",
        "created_at",
    ]
    search_fields = ["to_number", "from_number", "twilio_call_sid", "lead__phone_number", "lead__name"]
    list_filter = ["status", "created_at"]
    readonly_fields = [
        "twilio_call_sid",
        "parent_call_sid",
        "started_at",
        "ended_at",
        "duration_seconds",
        "recording_sid",
        "recording_url",
        "created_at",
        "updated_at",
    ]
