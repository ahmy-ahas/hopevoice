from typing import Literal, Optional

from pydantic import BaseModel, Field


class MessageStats(BaseModel):
    total: int
    by_source: dict[str, int] = Field(description="keyboard (typed), prediction (suggested sentence), phrase (phrase library)")
    by_language: dict[str, int]
    avg_words: float = Field(description="Average number of words per message")


class AlertStats(BaseModel):
    total: int
    acknowledged: int
    open: int = Field(description="Alerts still pending or sent but not yet acknowledged")
    failed: int
    avg_response_seconds: Optional[float] = Field(None, description="Average time from alert to acknowledgement. For caregivers: only alerts they acknowledged themselves")


class PredictionStats(BaseModel):
    requested: int = Field(description="Prediction lookups that returned suggestions")
    selected: int = Field(description="Lookups where a suggested sentence was actually sent")
    acceptance_rate: Optional[float] = Field(None, description="selected / requested (0-1), null when nothing was requested")


class TopPhrase(BaseModel):
    id: str
    text_en: Optional[str] = None
    text_ur: Optional[str] = None
    category: str
    uses: int


class CalibrationInfo(BaseModel):
    count: int
    last_calibrated_at: Optional[str] = None
    sensitivity: Optional[float] = None
    dwell_time: Optional[float] = None


class PatientUsage(BaseModel):
    patient_id: str
    full_name: str
    messages: int
    alerts: int
    acknowledged: int
    last_activity_at: Optional[str] = None


class RecentActivity(BaseModel):
    activity_type: str
    description: str
    created_at: str


class UsageSummary(BaseModel):
    scope: Literal["patient", "caregiver"]
    days: int
    period_start: str
    period_end: str
    tz_offset: int
    member_since: str
    last_activity_at: Optional[str] = None
    patients_count: int
    messages: MessageStats
    alerts: AlertStats
    predictions: PredictionStats
    phrase_uses: int
    emotion_events: dict[str, int] = Field(description="Browser-side expression ESTIMATES by label. Not a medical or psychological finding")
    activity_totals: dict[str, int] = Field(description="Counts by activity_type for the period")
    recent_activity: list[RecentActivity]
    top_phrases: list[TopPhrase] = Field(default_factory=list, description="Patients only")
    calibration: Optional[CalibrationInfo] = Field(None, description="Patients only")
    caregivers_connected: Optional[int] = Field(None, description="Patients only")
    patients: list[PatientUsage] = Field(default_factory=list, description="Caregivers only: breakdown per connected patient")
    alerts_acknowledged_by_you: Optional[int] = Field(None, description="Caregivers only")


class DayPoint(BaseModel):
    date: str = Field(description="YYYY-MM-DD in the requested time zone")
    messages: int
    phrases: int
    alerts: int
    total: int = Field(description="All recorded activity that day")


class UsageTimeline(BaseModel):
    days: int
    tz_offset: int
    series: list[DayPoint]
