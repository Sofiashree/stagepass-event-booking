from app.core.config import Settings
from app.seed import seed_database
from tests.conftest import future_iso


def test_health_endpoint(client):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


def test_postgres_url_normalization():
    s1 = Settings(database_url="postgres://user:pass@host:5432/db")
    assert s1.normalized_database_url == "postgresql+psycopg://user:pass@host:5432/db"

    s2 = Settings(database_url="postgresql://user:pass@host:6543/postgres?sslmode=require")
    assert s2.normalized_database_url == "postgresql+psycopg://user:pass@host:6543/postgres?sslmode=require"


def test_search_keyword_and_invalid_dates(client, admin_headers, user_headers):
    client.post(
        "/api/events",
        json={
            "event_code": "EDGE-1",
            "name": "Acoustic Rooftop",
            "venue": "Skydeck",
            "category": "concert",
            "date_time": future_iso(days=8),
            "ticket_price": 40.00,
            "seats_available": 30,
        },
        headers=admin_headers,
    )

    found = client.get("/api/events/search?q=rooftop", headers=user_headers)
    assert found.status_code == 200
    assert len(found.json()) == 1

    bad_date = client.get("/api/events/search?start_date=not-a-date", headers=user_headers)
    assert bad_date.status_code == 400

    inverted_dates = client.get(
        "/api/events/search?start_date=2028-05-10&end_date=2028-05-01",
        headers=user_headers,
    )
    assert inverted_dates.status_code == 400


def test_cancel_missing_booking_returns_404(client, user_headers):
    resp = client.post("/api/bookings/does-not-exist/cancel", headers=user_headers)
    assert resp.status_code == 404


def test_deleting_event_cascades_bookings(client, admin_headers, user_headers):
    event = client.post(
        "/api/events",
        json={
            "event_code": "DEL-CASC",
            "name": "Temporary Show",
            "venue": "Studio A",
            "category": "theatre",
            "date_time": future_iso(days=6),
            "ticket_price": 25.00,
            "seats_available": 10,
        },
        headers=admin_headers,
    ).json()

    booked = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=user_headers,
    )
    assert booked.status_code == 201

    deleted = client.delete(f"/api/events/{event['id']}", headers=admin_headers)
    assert deleted.status_code == 200
    assert client.get("/api/bookings/me", headers=user_headers).json() == []


def test_seed_database_is_idempotent(db_session):
    seed_database(db_session)
    seed_database(db_session)
    from app.models.event import Event
    from app.models.user import User

    assert db_session.query(Event).count() == 6
    assert db_session.query(User).count() == 2
