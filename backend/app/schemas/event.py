from datetime import datetime, timezone
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, StrictInt, field_validator


def ensure_utc(dt: datetime) -> datetime:
    """Normalize naive or offset datetimes to timezone-aware UTC."""
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _normalize_required_text(value: str, field_name: str) -> str:
    trimmed = value.strip()
    if not trimmed:
        raise ValueError(f"{field_name} cannot be blank.")
    return trimmed


class EventBase(BaseModel):
    event_code: str = Field(..., min_length=1, max_length=64)
    name: str = Field(..., min_length=1, max_length=200)
    venue: str = Field(..., min_length=1, max_length=200)
    category: str = Field(..., min_length=1, max_length=64)
    date_time: datetime
    ticket_price: Decimal = Field(..., ge=0, max_digits=10, decimal_places=2)
    seats_available: int = Field(..., ge=0)
    description: str | None = Field(default=None, max_length=2000)

    @field_validator("event_code")
    @classmethod
    def normalize_event_code(cls, value: str) -> str:
        return _normalize_required_text(value, "Event code").upper()

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        return _normalize_required_text(value, "Event name")

    @field_validator("venue")
    @classmethod
    def validate_venue(cls, value: str) -> str:
        return _normalize_required_text(value, "Venue")

    @field_validator("category")
    @classmethod
    def normalize_category(cls, value: str) -> str:
        return _normalize_required_text(value, "Category").lower()

    @field_validator("date_time")
    @classmethod
    def normalize_datetime(cls, value: datetime) -> datetime:
        return ensure_utc(value)


class EventCreate(EventBase):
    pass


class EventUpdate(BaseModel):
    event_code: str | None = Field(default=None, min_length=1, max_length=64)
    name: str | None = Field(default=None, min_length=1, max_length=200)
    venue: str | None = Field(default=None, min_length=1, max_length=200)
    category: str | None = Field(default=None, min_length=1, max_length=64)
    date_time: datetime | None = None
    ticket_price: Decimal | None = Field(default=None, ge=0, max_digits=10, decimal_places=2)
    seats_available: int | None = Field(default=None, ge=0)
    description: str | None = Field(default=None, max_length=2000)

    @field_validator("event_code")
    @classmethod
    def normalize_event_code(cls, value: str | None) -> str | None:
        return _normalize_required_text(value, "Event code").upper() if value is not None else None

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str | None) -> str | None:
        return _normalize_required_text(value, "Event name") if value is not None else None

    @field_validator("venue")
    @classmethod
    def validate_venue(cls, value: str | None) -> str | None:
        return _normalize_required_text(value, "Venue") if value is not None else None

    @field_validator("category")
    @classmethod
    def normalize_category(cls, value: str | None) -> str | None:
        return _normalize_required_text(value, "Category").lower() if value is not None else None

    @field_validator("date_time")
    @classmethod
    def normalize_datetime(cls, value: datetime | None) -> datetime | None:
        return ensure_utc(value) if value is not None else None


class AddSeatsRequest(BaseModel):
    seats: StrictInt = Field(..., ge=1)


class EventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    event_code: str
    name: str
    venue: str
    category: str
    date_time: datetime
    ticket_price: Decimal
    seats_available: int
    description: str | None = None
    created_at: datetime
    updated_at: datetime

    @field_validator("date_time", "created_at", "updated_at", mode="before")
    @classmethod
    def ensure_timezone(cls, value: datetime) -> datetime:
        if isinstance(value, datetime):
            return ensure_utc(value)
        return value
