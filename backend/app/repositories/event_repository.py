from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.event import Event


class EventRepository:
    """Data-access layer for Event persistence and search queries."""

    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, event_id: str) -> Event | None:
        return self.db.query(Event).filter(Event.id == event_id).first()

    def get_by_code(self, event_code: str) -> Event | None:
        normalized = event_code.strip().upper()
        return (
            self.db.query(Event)
            .filter(func.upper(Event.event_code) == normalized)
            .first()
        )

    def list_events(self, *, include_past: bool = False) -> list[Event]:
        query = self.db.query(Event)
        if not include_past:
            query = query.filter(Event.date_time > datetime.now(timezone.utc))
        return query.order_by(Event.date_time.asc()).all()

    def search_events(
        self,
        *,
        q: str | None = None,
        name: str | None = None,
        venue: str | None = None,
        category: str | None = None,
        start_date: datetime | None = None,
        end_date: datetime | None = None,
        min_price: Decimal | None = None,
        max_price: Decimal | None = None,
        include_past: bool = False,
    ) -> list[Event]:
        query = self.db.query(Event)

        if not include_past and start_date is None:
            query = query.filter(Event.date_time > datetime.now(timezone.utc))

        if q:
            pattern = f"%{q.strip()}%"
            query = query.filter(
                Event.name.ilike(pattern)
                | Event.venue.ilike(pattern)
                | Event.category.ilike(pattern)
                | Event.event_code.ilike(pattern)
            )
        if name:
            query = query.filter(Event.name.ilike(f"%{name.strip()}%"))
        if venue:
            query = query.filter(Event.venue.ilike(f"%{venue.strip()}%"))
        if category:
            query = query.filter(func.lower(Event.category) == category.strip().lower())
        if start_date is not None:
            query = query.filter(Event.date_time >= start_date)
        if end_date is not None:
            query = query.filter(Event.date_time <= end_date)
        if min_price is not None:
            query = query.filter(Event.ticket_price >= min_price)
        if max_price is not None:
            query = query.filter(Event.ticket_price <= max_price)

        return query.order_by(Event.date_time.asc()).all()

    def create(self, **fields) -> Event:
        event = Event(**fields)
        self.db.add(event)
        self.db.commit()
        self.db.refresh(event)
        return event

    def update(self, event: Event, **fields) -> Event:
        for key, value in fields.items():
            setattr(event, key, value)
        event.updated_at = datetime.now(timezone.utc)
        self.db.add(event)
        self.db.commit()
        self.db.refresh(event)
        return event

    def delete(self, event: Event) -> None:
        self.db.delete(event)
        self.db.commit()
