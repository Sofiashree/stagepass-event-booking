from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import update
from sqlalchemy.orm import Session, joinedload

from app.models.booking import Booking
from app.models.event import Event


class BookingRepository:
    """Data-access layer for atomic ticket reservations and cancellations."""

    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, booking_id: str) -> Booking | None:
        return (
            self.db.query(Booking)
            .options(joinedload(Booking.event))
            .filter(Booking.id == booking_id)
            .first()
        )

    def list_by_user(self, user_id: str) -> list[Booking]:
        return (
            self.db.query(Booking)
            .options(joinedload(Booking.event))
            .filter(Booking.user_id == user_id)
            .order_by(Booking.booked_at.desc())
            .all()
        )

    def reserve_tickets(
        self,
        *,
        user_id: str,
        event_id: str,
        tickets: int,
        total_price: Decimal,
    ) -> Booking | None:
        """Atomically decrement available seats and create the booking record."""
        now = datetime.now(timezone.utc)
        result = self.db.execute(
            update(Event)
            .where(Event.id == event_id, Event.seats_available >= tickets)
            .values(
                seats_available=Event.seats_available - tickets,
                updated_at=now,
            )
        )
        if result.rowcount == 0:
            self.db.rollback()
            return None

        booking = Booking(
            user_id=user_id,
            event_id=event_id,
            tickets=tickets,
            total_price=total_price,
            booked_at=now,
            status="confirmed",
        )
        self.db.add(booking)
        self.db.commit()
        self.db.refresh(booking)
        # Ensure relationship is populated on fresh object
        return self.get_by_id(booking.id)

    def cancel_booking(self, booking: Booking) -> Booking | None:
        """Atomically mark booking cancelled and restore event seats."""
        now = datetime.now(timezone.utc)
        result = self.db.execute(
            update(Booking)
            .where(Booking.id == booking.id, Booking.status == "confirmed")
            .values(status="cancelled")
        )
        if result.rowcount == 0:
            self.db.rollback()
            return None

        self.db.execute(
            update(Event)
            .where(Event.id == booking.event_id)
            .values(
                seats_available=Event.seats_available + booking.tickets,
                updated_at=now,
            )
        )
        self.db.commit()
        self.db.expire_all()
        return self.get_by_id(booking.id)
