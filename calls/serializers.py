from rest_framework import serializers

from calls.models import Call, Lead


class LeadSerializer(serializers.ModelSerializer):
    class Meta:
        model = Lead
        fields = [
            "id",
            "phone_number",
            "name",
            "company",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class CallListSerializer(serializers.ModelSerializer):
    lead = LeadSerializer(read_only=True)

    class Meta:
        model = Call
        fields = [
            "id",
            "lead",
            "twilio_call_sid",
            "status",
            "started_at",
            "ended_at",
            "duration_seconds",
            "recording_url",
            "created_at",
        ]
        read_only_fields = fields


class CallDetailSerializer(serializers.ModelSerializer):
    lead = LeadSerializer(read_only=True)

    class Meta:
        model = Call
        fields = [
            "id",
            "lead",
            "twilio_call_sid",
            "status",
            "started_at",
            "ended_at",
            "duration_seconds",
            "recording_sid",
            "recording_url",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "lead",
            "twilio_call_sid",
            "status",
            "started_at",
            "ended_at",
            "duration_seconds",
            "recording_sid",
            "recording_url",
            "created_at",
            "updated_at",
        ]
