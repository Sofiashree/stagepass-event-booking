from decimal import Decimal

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_admin
from app.models.user import User
from app.repositories.event_repository import EventRepository
from app.schemas.event import AddSeatsRequest, EventCreate, EventResponse, EventUpdate
from app.services.event_service import EventService

router = APIRouter(prefix="/api/events", tags=["Events"])


def get_event_service(db: Session = Depends(get_db)) -> EventService:
    return EventService(EventRepository(db))


@router.post("", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
def create_event(
    payload: EventCreate,
    _: User = Depends(require_admin),
    service: EventService = Depends(get_event_service),
) -> EventResponse:
    """Create a new event (Admin only)."""
    return EventResponse.model_validate(service.create_event(payload))


@router.get("", response_model=list[EventResponse], status_code=status.HTTP_200_OK)
def list_events(
    include_past: bool = Query(default=False),
    _: User = Depends(get_current_user),
    service: EventService = Depends(get_event_service),
) -> list[EventResponse]:
    """List upcoming events ordered chronologically."""
    return [EventResponse.model_validate(e) for e in service.list_events(include_past=include_past)]


@router.get("/search", response_model=list[EventResponse], status_code=status.HTTP_200_OK)
def search_events(
    q: str | None = Query(default=None),
    name: str | None = Query(default=None),
    venue: str | None = Query(default=None),
    category: str | None = Query(default=None),
    start_date: str | None = Query(default=None),
    end_date: str | None = Query(default=None),
    min_price: Decimal | None = Query(default=None, ge=0),
    max_price: Decimal | None = Query(default=None, ge=0),
    include_past: bool = Query(default=False),
    _: User = Depends(get_current_user),
    service: EventService = Depends(get_event_service),
) -> list[EventResponse]:
    """Search events by keyword, name, venue, category, date range, or price range."""
    events = service.search_events(
        q=q,
        name=name,
        venue=venue,
        category=category,
        start_date=start_date,
        end_date=end_date,
        min_price=min_price,
        max_price=max_price,
        include_past=include_past,
    )
    return [EventResponse.model_validate(e) for e in events]


@router.get("/{event_id}", response_model=EventResponse, status_code=status.HTTP_200_OK)
def get_event(
    event_id: str,
    _: User = Depends(get_current_user),
    service: EventService = Depends(get_event_service),
) -> EventResponse:
    """Fetch a single event by ID."""
    return EventResponse.model_validate(service.get_event(event_id))


@router.put("/{event_id}", response_model=EventResponse, status_code=status.HTTP_200_OK)
def update_event(
    event_id: str,
    payload: EventUpdate,
    _: User = Depends(require_admin),
    service: EventService = Depends(get_event_service),
) -> EventResponse:
    """Update an existing event's details (Admin only)."""
    return EventResponse.model_validate(service.update_event(event_id, payload))


@router.delete("/{event_id}", status_code=status.HTTP_200_OK)
def delete_event(
    event_id: str,
    _: User = Depends(require_admin),
    service: EventService = Depends(get_event_service),
) -> dict[str, str]:
    """Delete an event (Admin only)."""
    service.delete_event(event_id)
    return {"detail": "Event deleted successfully."}


@router.post("/{event_id}/add-seats", response_model=EventResponse, status_code=status.HTTP_200_OK)
def add_seats(
    event_id: str,
    payload: AddSeatsRequest,
    _: User = Depends(require_admin),
    service: EventService = Depends(get_event_service),
) -> EventResponse:
    """Increase available seats for an event (Admin only)."""
    return EventResponse.model_validate(service.add_seats(event_id, payload.seats))
