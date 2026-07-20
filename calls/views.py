import re

from django.conf import settings
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from twilio.jwt.access_token import AccessToken
from twilio.jwt.access_token.grants import VoiceGrant
from twilio.twiml.voice_response import Dial, VoiceResponse

from calls.models import Call, Lead
from calls.serializers import CallDetailSerializer, CallListSerializer, LeadSerializer

E164_REGEX = re.compile(r"^\+[1-9]\d{6,14}$")

TWILIO_TO_INTERNAL_STATUS = {
    "queued": "queued",
    "initiated": "initiated",
    "ringing": "ringing",
    "in-progress": "in_progress",
    "completed": "completed",
    "busy": "busy",
    "failed": "failed",
    "no-answer": "no_answer",
    "canceled": "canceled",
}


def find_or_create_lead(phone_number, lead_id=None):
    if lead_id:
        try:
            return Lead.objects.get(id=lead_id)
        except (Lead.DoesNotExist, ValueError):
            pass

    lead, _ = Lead.objects.get_or_create(phone_number=phone_number)
    return lead


def get_call_sid(request):
    return (
        request.POST.get("CallSid")
        or request.data.get("CallSid")
        or request.POST.get("ParentCallSid")
        or request.data.get("ParentCallSid")
        or ""
    )


class LeadViewSet(viewsets.ModelViewSet):
    queryset = Lead.objects.all()
    serializer_class = LeadSerializer

    @action(detail=False, methods=["post"], url_path="upload-csv")
    def upload_csv(self, request):
        uploaded_file = request.FILES.get("file")

        if not uploaded_file:
            return Response(
                {"detail": "CSV file is required in multipart field 'file'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        decoded = uploaded_file.read().decode("utf-8-sig").splitlines()

        if not decoded:
            return Response({"created": 0, "updated": 0})

        import csv

        reader = csv.DictReader(decoded)
        created_count = 0
        updated_count = 0

        for row in reader:
            phone_number = (
                row.get("phone")
                or row.get("phone_number")
                or row.get("Phone")
                or row.get("Phone Number")
                or ""
            ).strip()

            if not E164_REGEX.match(phone_number):
                continue

            defaults = {
                "name": (row.get("name") or row.get("Name") or "").strip(),
                "company": (row.get("company") or row.get("Company") or "").strip(),
            }

            lead, created = Lead.objects.update_or_create(
                phone_number=phone_number,
                defaults=defaults,
            )

            if created:
                created_count += 1
            else:
                updated_count += 1

        return Response({"created": created_count, "updated": updated_count})


class CallViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    queryset = Call.objects.select_related("lead").all()

    def get_serializer_class(self):
        if self.action in ["retrieve", "partial_update", "update"]:
            return CallDetailSerializer

        return CallListSerializer

    def get_queryset(self):
        queryset = super().get_queryset()

        status_filter = self.request.query_params.get("status")
        lead_filter = self.request.query_params.get("lead")
        ordering = self.request.query_params.get("ordering")

        if status_filter:
            queryset = queryset.filter(status=status_filter)

        if lead_filter:
            queryset = queryset.filter(lead_id=lead_filter)

        allowed_ordering = {
            "created_at",
            "-created_at",
            "started_at",
            "-started_at",
            "status",
            "-status",
        }

        if ordering in allowed_ordering:
            queryset = queryset.order_by(ordering)

        return queryset

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.notes = request.data.get("notes", instance.notes)
        instance.save(update_fields=["notes", "updated_at"])
        serializer = self.get_serializer(instance)
        return Response(serializer.data)

    def partial_update(self, request, *args, **kwargs):
        return self.update(request, *args, **kwargs)

    @action(detail=False, methods=["get"], url_path="voice-token")
    def voice_token(self, request):
        required_settings = [
            settings.TWILIO_ACCOUNT_SID,
            settings.TWILIO_API_KEY_SID,
            settings.TWILIO_API_KEY_SECRET,
            settings.TWILIO_TWIML_APP_SID,
        ]

        if not all(required_settings):
            return Response(
                {"detail": "Twilio credentials are not configured."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        identity = request.query_params.get(
            "identity",
            settings.TWILIO_CLIENT_IDENTITY,
        )

        token = AccessToken(
            settings.TWILIO_ACCOUNT_SID,
            settings.TWILIO_API_KEY_SID,
            settings.TWILIO_API_KEY_SECRET,
            identity=identity,
            ttl=settings.TWILIO_ACCESS_TOKEN_TTL,
        )

        voice_grant = VoiceGrant(
            outgoing_application_sid=settings.TWILIO_TWIML_APP_SID,
            incoming_allow=True,
        )
        token.add_grant(voice_grant)

        return Response(
            {
                "token": token.to_jwt(),
                "identity": identity,
                "ttl": settings.TWILIO_ACCESS_TOKEN_TTL,
            }
        )


@api_view(["POST"])
@permission_classes([])
def outbound_voice_webhook(request):
    to_number = request.POST.get("To", "").strip()
    lead_id = request.POST.get("LeadId", "").strip()
    call_sid = request.POST.get("CallSid", "").strip()
    from_number = request.POST.get("From", "").strip()

    response = VoiceResponse()

    if not E164_REGEX.match(to_number):
        response.say("The phone number is invalid. Please use international format.")
        response.hangup()
        return HttpResponse(str(response), content_type="text/xml")

    lead = find_or_create_lead(to_number, lead_id)

    call, _ = Call.objects.update_or_create(
        twilio_call_sid=call_sid,
        defaults={
            "lead": lead,
            "to_number": to_number,
            "from_number": from_number,
            "status": "initiated",
        },
    )

    dial = Dial(
        caller_id=settings.TWILIO_CALLER_ID,
        record="record-from-answer-dual",
        recording_status_callback="/api/calls/recording-status/",
        recording_status_callback_method="POST",
    )
    dial.number(
        to_number,
        status_callback="/api/calls/status/",
        status_callback_event="initiated ringing answered completed",
        status_callback_method="POST",
    )
    response.append(dial)

    return HttpResponse(str(response), content_type="text/xml")


@api_view(["POST"])
@permission_classes([])
def call_status_webhook(request):
    call_sid = request.POST.get("CallSid", "")
    parent_call_sid = request.POST.get("ParentCallSid", "")
    raw_status = request.POST.get("CallStatus", "")
    duration = request.POST.get("CallDuration", "")

    internal_status = TWILIO_TO_INTERNAL_STATUS.get(raw_status, raw_status.replace("-", "_"))

    call = (
        Call.objects.filter(twilio_call_sid=parent_call_sid).first()
        or Call.objects.filter(twilio_call_sid=call_sid).first()
    )

    if call:
        call.status = internal_status

        if parent_call_sid:
            call.parent_call_sid = parent_call_sid

        if internal_status == "in_progress" and not call.started_at:
            call.started_at = timezone.now()

        if internal_status in ["completed", "busy", "failed", "no_answer", "canceled"]:
            call.ended_at = timezone.now()

            if duration.isdigit():
                call.duration_seconds = int(duration)

        call.save()

    return Response({"ok": True})


@api_view(["POST"])
@permission_classes([])
def recording_status_webhook(request):
    call_sid = request.POST.get("CallSid", "")
    recording_sid = request.POST.get("RecordingSid", "")
    recording_url = request.POST.get("RecordingUrl", "")

    call = Call.objects.filter(twilio_call_sid=call_sid).first()

    if call:
        call.recording_sid = recording_sid
        call.recording_url = recording_url
        call.save(update_fields=["recording_sid", "recording_url", "updated_at"])

    return Response({"ok": True})
