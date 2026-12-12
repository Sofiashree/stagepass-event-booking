from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, StrictInt, field_validator

from app.core.datetime_utils import ensure_utc


class BookTicketsRequest(BaseModel):
    tickets: StrictInt = Field(..., ge=1)


class BookingEventSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    event_code: str
    name: str
    venue: str
    category: str
    date_time: datetime
    ticket_price: Decimal

    @field_validator("date_time", mode="before")
    @classmethod
    def ensure_timezone(cls, value: datetime) -> datetime:
        if isinstance(value, datetime):
            return ensure_utc(value)
        return value


class BookingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    event_id: str
    tickets: int
    total_price: Decimal
    booked_at: datetime
    status: str
    event: BookingEventSummary

    @field_validator("booked_at", mode="before")
    @classmethod
    def ensure_timezone(cls, value: datetime) -> datetime:
        if isinstance(value, datetime):
            return ensure_utc(value)
        return value
