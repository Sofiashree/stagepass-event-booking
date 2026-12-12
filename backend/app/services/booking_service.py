from datetime import datetime, timezone
from decimal import Decimal

from app.core.datetime_utils import ensure_utc
from app.core.exceptions import BadRequestError, ForbiddenError, NotFoundError
from app.models.booking import Booking
from app.models.user import User
from app.repositories.booking_repository import BookingRepository
from app.repositories.event_repository import EventRepository


class BookingService:
    """Business logic enforcing ticket booking and cancellation invariants."""

    def __init__(self, booking_repo: BookingRepository, event_repo: EventRepository):
        self.booking_repo = booking_repo
        self.event_repo = event_repo

    def book_tickets(self, *, user: User, event_id: str, tickets: int) -> Booking:
        event = self.event_repo.get_by_id(event_id)
        if event is None:
            raise NotFoundError("Event not found.")

        if ensure_utc(event.date_time) <= datetime.now(timezone.utc):
            raise BadRequestError("Past events or events that have already started cannot be booked.")

        if tickets > event.seats_available:
            raise BadRequestError(
                f"Cannot book {tickets} ticket(s); only {event.seats_available} seat(s) available."
            )

        total_price = (Decimal(str(event.ticket_price)) * tickets).quantize(Decimal("0.01"))
        booking = self.booking_repo.reserve_tickets(
            user_id=user.id,
            event_id=event.id,
            tickets=tickets,
            total_price=total_price,
        )
        if booking is None:
            raise BadRequestError("Not enough seats available to complete this booking.")
        return booking

    def list_my_bookings(self, user: User) -> list[Booking]:
        return self.booking_repo.list_by_user(user.id)

    def cancel_booking(self, *, user: User, booking_id: str) -> Booking:
        booking = self.booking_repo.get_by_id(booking_id)
        if booking is None:
            raise NotFoundError("Booking not found.")

        if booking.user_id != user.id:
            raise ForbiddenError("Only the user who made this booking can cancel it.")

        if booking.status == "cancelled":
            raise BadRequestError("This booking is already cancelled.")

        if ensure_utc(booking.event.date_time) <= datetime.now(timezone.utc):
            raise BadRequestError("Bookings cannot be cancelled after the event has started.")

        cancelled = self.booking_repo.cancel_booking(booking)
        if cancelled is None:
            raise BadRequestError("This booking is already cancelled.")
        return cancelled
