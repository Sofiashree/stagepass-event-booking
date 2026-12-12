from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.repositories.booking_repository import BookingRepository
from app.repositories.event_repository import EventRepository
from app.schemas.booking import BookTicketsRequest, BookingResponse
from app.services.booking_service import BookingService

router = APIRouter(tags=["Bookings"])


def get_booking_service(db: Session = Depends(get_db)) -> BookingService:
    return BookingService(BookingRepository(db), EventRepository(db))


@router.post(
    "/api/events/{event_id}/book",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
)
def book_tickets(
    event_id: str,
    payload: BookTicketsRequest,
    current_user: User = Depends(get_current_user),
    service: BookingService = Depends(get_booking_service),
) -> BookingResponse:
    """Book one or more tickets for an upcoming event."""
    booking = service.book_tickets(user=current_user, event_id=event_id, tickets=payload.tickets)
    return BookingResponse.model_validate(booking)


@router.get("/api/bookings/me", response_model=list[BookingResponse], status_code=status.HTTP_200_OK)
def get_my_bookings(
    current_user: User = Depends(get_current_user),
    service: BookingService = Depends(get_booking_service),
) -> list[BookingResponse]:
    """List all bookings made by the currently authenticated user."""
    bookings = service.list_my_bookings(current_user)
    return [BookingResponse.model_validate(b) for b in bookings]


@router.post(
    "/api/bookings/{booking_id}/cancel",
    response_model=BookingResponse,
    status_code=status.HTTP_200_OK,
)
def cancel_booking(
    booking_id: str,
    current_user: User = Depends(get_current_user),
    service: BookingService = Depends(get_booking_service),
) -> BookingResponse:
    """Cancel a confirmed booking before the event starts and restore seats."""
    booking = service.cancel_booking(user=current_user, booking_id=booking_id)
    return BookingResponse.model_validate(booking)
