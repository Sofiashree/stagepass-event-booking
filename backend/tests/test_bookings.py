from datetime import datetime, timedelta, timezone

from app.models.event import Event
from tests.conftest import future_iso, past_iso


def create_sample_event(client, admin_headers, **overrides) -> dict:
    payload = {
        "event_code": "BOOK-001",
        "name": "Neon Synthwave Tour",
        "venue": "Skyline Arena",
        "category": "concert",
        "date_time": future_iso(days=7),
        "ticket_price": 50.00,
        "seats_available": 10,
    }
    payload.update(overrides)
    resp = client.post("/api/events", json=payload, headers=admin_headers)
    assert resp.status_code == 201, resp.text
    return resp.json()


class TestBookTickets:
    def test_booking_requires_authentication(self, client):
        assert client.post("/api/events/any-id/book", json={"tickets": 1}).status_code == 401
        assert client.get("/api/bookings/me").status_code == 401
        assert client.post("/api/bookings/any-id/cancel").status_code == 401

    def test_successful_booking_decrements_seats_and_snapshots_price(
        self, client, admin_headers, user_headers
    ):
        event = create_sample_event(client, admin_headers, ticket_price=42.50, seats_available=10)
        event_id = event["id"]

        resp = client.post(
            f"/api/events/{event_id}/book",
            json={"tickets": 3},
            headers=user_headers,
        )
        assert resp.status_code == 201
        booking = resp.json()
        assert booking["event_id"] == event_id
        assert booking["tickets"] == 3
        assert float(booking["total_price"]) == 127.50
        assert booking["status"] == "confirmed"
        assert "booked_at" in booking
        assert booking["event"]["event_code"] == "BOOK-001"

        # Seats available decreased by 3
        updated_event = client.get(f"/api/events/{event_id}", headers=user_headers).json()
        assert updated_event["seats_available"] == 7

        # Updating event price later must NOT mutate historical booking total_price
        client.put(f"/api/events/{event_id}", json={"ticket_price": 99.00}, headers=admin_headers)
        my_bookings = client.get("/api/bookings/me", headers=user_headers).json()
        assert len(my_bookings) == 1
        assert float(my_bookings[0]["total_price"]) == 127.50

    def test_rejects_invalid_ticket_counts_without_changing_seats(
        self, client, admin_headers, user_headers
    ):
        event = create_sample_event(client, admin_headers, event_code="BOOK-INV", seats_available=5)
        event_id = event["id"]

        for bad_body in [
            {"tickets": 0},
            {"tickets": -2},
            {"tickets": 1.5},
            {"tickets": True},
            {"tickets": "2"},
        ]:
            resp = client.post(f"/api/events/{event_id}/book", json=bad_body, headers=user_headers)
            assert resp.status_code == 422

        # Exceeding available seats
        overbook = client.post(
            f"/api/events/{event_id}/book",
            json={"tickets": 6},
            headers=user_headers,
        )
        assert overbook.status_code == 400
        assert "seat" in overbook.json()["detail"].lower()

        # Verify seats_available untouched
        after = client.get(f"/api/events/{event_id}", headers=user_headers).json()
        assert after["seats_available"] == 5

    def test_rejects_booking_past_event(self, client, admin_headers, user_headers):
        past_event = create_sample_event(
            client,
            admin_headers,
            event_code="BOOK-PAST",
            date_time=past_iso(days=1),
            seats_available=25,
        )
        resp = client.post(
            f"/api/events/{past_event['id']}/book",
            json={"tickets": 2},
            headers=user_headers,
        )
        assert resp.status_code == 400
        assert "past" in resp.json()["detail"].lower() or "started" in resp.json()["detail"].lower()

        after = client.get(f"/api/events/{past_event['id']}", headers=user_headers).json()
        assert after["seats_available"] == 25

    def test_booking_nonexistent_event_returns_404(self, client, user_headers):
        resp = client.post(
            "/api/events/nonexistent-event-id/book",
            json={"tickets": 1},
            headers=user_headers,
        )
        assert resp.status_code == 404


class TestMyBookingsAndCancellation:
    def test_my_bookings_returns_only_logged_in_users_bookings(
        self, client, admin_headers, user_headers, second_user_headers
    ):
        event = create_sample_event(client, admin_headers, event_code="BOOK-ME", seats_available=20)
        client.post(f"/api/events/{event['id']}/book", json={"tickets": 2}, headers=user_headers)
        client.post(f"/api/events/{event['id']}/book", json={"tickets": 4}, headers=second_user_headers)

        alice_bookings = client.get("/api/bookings/me", headers=user_headers).json()
        bob_bookings = client.get("/api/bookings/me", headers=second_user_headers).json()

        assert len(alice_bookings) == 1
        assert alice_bookings[0]["tickets"] == 2
        assert len(bob_bookings) == 1
        assert bob_bookings[0]["tickets"] == 4

    def test_cancel_booking_returns_seats_and_blocks_double_cancel(
        self, client, admin_headers, user_headers
    ):
        event = create_sample_event(client, admin_headers, event_code="BOOK-CXL", seats_available=15)
        booking = client.post(
            f"/api/events/{event['id']}/book",
            json={"tickets": 4},
            headers=user_headers,
        ).json()
        assert client.get(f"/api/events/{event['id']}", headers=user_headers).json()["seats_available"] == 11

        cancelled = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)
        assert cancelled.status_code == 200
        assert cancelled.json()["status"] == "cancelled"
        assert client.get(f"/api/events/{event['id']}", headers=user_headers).json()["seats_available"] == 15

        # Cannot cancel twice
        second_cancel = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)
        assert second_cancel.status_code == 400
        assert "already cancelled" in second_cancel.json()["detail"].lower()
        assert client.get(f"/api/events/{event['id']}", headers=user_headers).json()["seats_available"] == 15

    def test_only_booking_owner_can_cancel_even_not_admin(
        self, client, admin_headers, user_headers, second_user_headers
    ):
        event = create_sample_event(client, admin_headers, event_code="BOOK-OWN", seats_available=10)
        booking = client.post(
            f"/api/events/{event['id']}/book",
            json={"tickets": 2},
            headers=user_headers,
        ).json()

        other_user_resp = client.post(
            f"/api/bookings/{booking['id']}/cancel",
            headers=second_user_headers,
        )
        assert other_user_resp.status_code == 403

        admin_resp = client.post(
            f"/api/bookings/{booking['id']}/cancel",
            headers=admin_headers,
        )
        assert admin_resp.status_code == 403

    def test_cannot_cancel_after_event_starts(
        self, client, db_session, admin_headers, user_headers
    ):
        event = create_sample_event(
            client,
            admin_headers,
            event_code="BOOK-STRT",
            date_time=future_iso(days=2),
            seats_available=10,
        )
        booking = client.post(
            f"/api/events/{event['id']}/book",
            json={"tickets": 2},
            headers=user_headers,
        ).json()

        # Move event start time into the past to simulate event having started
        db_event = db_session.query(Event).filter(Event.id == event["id"]).first()
        db_event.date_time = datetime.now(timezone.utc) - timedelta(minutes=10)
        db_session.commit()

        resp = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)
        assert resp.status_code == 400
        assert "started" in resp.json()["detail"].lower() or "past" in resp.json()["detail"].lower()
        assert client.get(f"/api/events/{event['id']}", headers=user_headers).json()["seats_available"] == 8
