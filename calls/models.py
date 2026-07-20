from django.db import models


class Lead(models.Model):
    phone_number = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=255, blank=True)
    company = models.CharField(max_length=255, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.name or self.phone_number


class Call(models.Model):
    STATUS_CHOICES = [
        ("queued", "Queued"),
        ("initiated", "Initiated"),
        ("ringing", "Ringing"),
        ("in_progress", "In Progress"),
        ("completed", "Completed"),
        ("busy", "Busy"),
        ("failed", "Failed"),
        ("no_answer", "No Answer"),
        ("canceled", "Canceled"),
    ]

    lead = models.ForeignKey(
        Lead,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="calls",
    )
    twilio_call_sid = models.CharField(max_length=64, unique=True, blank=True)
    parent_call_sid = models.CharField(max_length=64, blank=True)
    to_number = models.CharField(max_length=20, blank=True)
    from_number = models.CharField(max_length=20, blank=True)
    status = models.CharField(max_length=32, choices=STATUS_CHOICES, default="initiated")
    started_at = models.DateTimeField(null=True, blank=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    duration_seconds = models.PositiveIntegerField(null=True, blank=True)
    recording_sid = models.CharField(max_length=64, blank=True)
    recording_url = models.URLField(blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.to_number or 'Unknown'} - {self.status}"
