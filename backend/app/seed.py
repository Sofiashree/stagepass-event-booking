from datetime import datetime, timedelta, timezone
from decimal import Decimal

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import hash_password
from app.models.event import Event
from app.models.user import User


def seed_database(db: Session) -> None:
    """Idempotently seed an admin user, demo attendee, and sample upcoming events."""
    settings = get_settings()

    admin = db.query(User).filter(User.email == settings.admin_email.lower()).first()
    if admin is None:
        db.add(
            User(
                name=settings.admin_name,
                email=settings.admin_email.lower(),
                password_hash=hash_password(settings.admin_password),
                role="admin",
            )
        )

    demo_user = db.query(User).filter(User.email == "attendee@stagepass.dev").first()
    if demo_user is None:
        db.add(
            User(
                name="Maya Attendee",
                email="attendee@stagepass.dev",
                password_hash=hash_password("Attendee123!"),
                role="user",
            )
        )

    if db.query(Event).count() == 0:
        now = datetime.now(timezone.utc)
        sample_events = [
            Event(
                event_code="STG-CON-101",
                name="Solstice Electronic Symphony",
                venue="Aurora Amphitheatre, Bengaluru",
                category="concert",
                date_time=now + timedelta(days=6, hours=3),
                ticket_price=Decimal("79.00"),
                seats_available=140,
                description="Live analog synth collective paired with a 24-piece string ensemble.",
            ),
            Event(
                event_code="STG-CNF-204",
                name="Cloud & AI Systems Summit",
                venue="Vanguard Convention Center, Hyderabad",
                category="conference",
                date_time=now + timedelta(days=11, hours=2),
                ticket_price=Decimal("149.00"),
                seats_available=220,
                description="Full-day architecture deep dives, live demos, and engineering panels.",
            ),
            Event(
                event_code="STG-SPT-309",
                name="Premier City Derby Finals",
                venue="Kanteerava Floodlit Arena",
                category="sports",
                date_time=now + timedelta(days=15, hours=5),
                ticket_price=Decimal("55.00"),
                seats_available=45,
                description="Championship floodlit showdown with reserved lower-bowl seating.",
            ),
            Event(
                event_code="STG-THT-412",
                name="The Glass Observatory",
                venue="Ranga Shankara Mainstage",
                category="theatre",
                date_time=now + timedelta(days=19, hours=4),
                ticket_price=Decimal("38.00"),
                seats_available=12,
                description="Acclaimed contemporary drama exploring memory, time, and city lights.",
            ),
            Event(
                event_code="STG-CON-518",
                name="Midnight Acoustic Sessions",
                venue="Velvet Courtyard, Mumbai",
                category="concert",
                date_time=now + timedelta(days=24, hours=6),
                ticket_price=Decimal("64.50"),
                seats_available=0,
                description="Intimate candlelight sets from three independent acoustic artists.",
            ),
            Event(
                event_code="STG-CNF-620",
                name="Design Craft & Frontend Forum",
                venue="Studio 9 Pavilion, Pune",
                category="conference",
                date_time=now + timedelta(days=30, hours=1),
                ticket_price=Decimal("95.00"),
                seats_available=85,
                description="Hands-on workshops on accessible UI systems, typography, and motion.",
            ),
        ]
        db.add_all(sample_events)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
