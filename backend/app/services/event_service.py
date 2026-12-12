from datetime import date, datetime, time, timezone
from decimal import Decimal

from app.core.datetime_utils import ensure_utc
from app.core.exceptions import BadRequestError, ConflictError, NotFoundError
from app.models.event import Event
from app.repositories.event_repository import EventRepository
from app.schemas.event import EventCreate, EventUpdate


class EventService:
    """Business logic for managing and searching events."""

    def __init__(self, event_repo: EventRepository):
        self.event_repo = event_repo

    def create_event(self, payload: EventCreate) -> Event:
        existing = self.event_repo.get_by_code(payload.event_code)
        if existing is not None:
            raise ConflictError(f"Event code '{payload.event_code}' already exists.")

        return self.event_repo.create(**payload.model_dump())

    def list_events(self, *, include_past: bool = False) -> list[Event]:
        return self.event_repo.list_events(include_past=include_past)

    def get_event(self, event_id: str) -> Event:
        event = self.event_repo.get_by_id(event_id)
        if event is None:
            raise NotFoundError("Event not found.")
        return event

    def search_events(
        self,
        *,
        q: str | None = None,
        name: str | None = None,
        venue: str | None = None,
        category: str | None = None,
        start_date: str | None = None,
        end_date: str | None = None,
        min_price: Decimal | None = None,
        max_price: Decimal | None = None,
        include_past: bool = False,
    ) -> list[Event]:
        parsed_start = self._parse_date_bound(start_date, is_end=False)
        parsed_end = self._parse_date_bound(end_date, is_end=True)

        if parsed_start and parsed_end and parsed_start > parsed_end:
            raise BadRequestError("start_date must be earlier than or equal to end_date.")
        if min_price is not None and max_price is not None and min_price > max_price:
            raise BadRequestError("min_price cannot be greater than max_price.")

        return self.event_repo.search_events(
            q=q,
            name=name,
            venue=venue,
            category=category,
            start_date=parsed_start,
            end_date=parsed_end,
            min_price=min_price,
            max_price=max_price,
            include_past=include_past,
        )

    def update_event(self, event_id: str, payload: EventUpdate) -> Event:
        event = self.get_event(event_id)
        updates = payload.model_dump(exclude_unset=True)

        if "event_code" in updates and updates["event_code"] is not None:
            existing = self.event_repo.get_by_code(updates["event_code"])
            if existing is not None and existing.id != event.id:
                raise ConflictError(f"Event code '{updates['event_code']}' already exists.")

        return self.event_repo.update(event, **updates)

    def delete_event(self, event_id: str) -> None:
        event = self.get_event(event_id)
        self.event_repo.delete(event)

    def add_seats(self, event_id: str, seats: int) -> Event:
        event = self.get_event(event_id)
        return self.event_repo.update(event, seats_available=event.seats_available + seats)

    @staticmethod
    def _parse_date_bound(raw: str | None, *, is_end: bool) -> datetime | None:
        if raw is None or not raw.strip():
            return None
        cleaned = raw.strip()
        try:
            if len(cleaned) == 10 and "T" not in cleaned:
                parsed_date = date.fromisoformat(cleaned)
                boundary = time.max if is_end else time.min
                return datetime.combine(parsed_date, boundary, tzinfo=timezone.utc)
            return ensure_utc(datetime.fromisoformat(cleaned.replace("Z", "+00:00")))
        except ValueError as exc:
            raise BadRequestError(f"Invalid date format: '{raw}'. Use ISO-8601 format.") from exc
