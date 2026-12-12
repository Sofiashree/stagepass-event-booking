from datetime import datetime, timedelta, timezone

from tests.conftest import future_iso, past_iso


def make_event_payload(**overrides):
    base = {
        "event_code": "EVT-2026-001",
        "name": "Midnight Symphony Live",
        "venue": "Grand Philharmonic Hall",
        "category": "concert",
        "date_time": future_iso(days=14),
        "ticket_price": 75.50,
        "seats_available": 120,
        "description": "An evening of orchestral classics under warm stage lights.",
    }
    base.update(overrides)
    return base


class TestEventsAuthorization:
    def test_events_endpoints_require_authentication(self, client):
        assert client.get("/api/events").status_code == 401
        assert client.get("/api/events/search").status_code == 401
        assert client.post("/api/events", json=make_event_payload()).status_code == 401
        assert client.put("/api/events/some-id", json={"name": "New"}).status_code == 401
        assert client.delete("/api/events/some-id").status_code == 401
        assert client.post("/api/events/some-id/add-seats", json={"seats": 10}).status_code == 401

    def test_admin_only_endpoints_reject_standard_user(self, client, user_headers, admin_headers):
        created = client.post("/api/events", json=make_event_payload(), headers=admin_headers)
        assert created.status_code == 201
        event_id = created.json()["id"]

        assert client.post("/api/events", json=make_event_payload(event_code="EVT-999"), headers=user_headers).status_code == 403
        assert client.put(f"/api/events/{event_id}", json={"name": "Hacked"}, headers=user_headers).status_code == 403
        assert client.delete(f"/api/events/{event_id}", headers=user_headers).status_code == 403
        assert client.post(f"/api/events/{event_id}/add-seats", json={"seats": 10}, headers=user_headers).status_code == 403


class TestCreateAndListEvents:
    def test_admin_can_create_event_and_code_is_normalized(self, client, admin_headers):
        resp = client.post(
            "/api/events",
            json=make_event_payload(event_code="  evt-rock-01  "),
            headers=admin_headers,
        )
        assert resp.status_code == 201
        data = resp.json()
        assert data["event_code"] == "EVT-ROCK-01"
        assert data["name"] == "Midnight Symphony Live"
        assert data["venue"] == "Grand Philharmonic Hall"
        assert data["category"] == "concert"
        assert float(data["ticket_price"]) == 75.50
        assert data["seats_available"] == 120
        assert "id" in data

    def test_duplicate_event_code_rejected_case_insensitively(self, client, admin_headers):
        first = client.post("/api/events", json=make_event_payload(event_code="CONF-100"), headers=admin_headers)
        assert first.status_code == 201

        dup = client.post(
            "/api/events",
            json=make_event_payload(event_code="conf-100", name="Another Conference"),
            headers=admin_headers,
        )
        assert dup.status_code == 409
        assert "event code" in dup.json()["detail"].lower()

    def test_create_event_rejects_negative_price_or_seats(self, client, admin_headers):
        bad_price = client.post(
            "/api/events",
            json=make_event_payload(event_code="NEG-1", ticket_price=-5),
            headers=admin_headers,
        )
        assert bad_price.status_code == 422

        bad_seats = client.post(
            "/api/events",
            json=make_event_payload(event_code="NEG-2", seats_available=-1),
            headers=admin_headers,
        )
        assert bad_seats.status_code == 422

    def test_list_events_returns_only_upcoming_events_sorted(self, client, admin_headers, user_headers):
        client.post(
            "/api/events",
            json=make_event_payload(event_code="PAST-1", name="Yesterday Show", date_time=past_iso(2)),
            headers=admin_headers,
        )
        client.post(
            "/api/events",
            json=make_event_payload(event_code="FUT-2", name="Later Gala", date_time=future_iso(20)),
            headers=admin_headers,
        )
        client.post(
            "/api/events",
            json=make_event_payload(event_code="FUT-1", name="Sooner Concert", date_time=future_iso(5)),
            headers=admin_headers,
        )

        resp = client.get("/api/events", headers=user_headers)
        assert resp.status_code == 200
        events = resp.json()
        codes = [e["event_code"] for e in events]
        assert codes == ["FUT-1", "FUT-2"]


class TestSearchEvents:
    def test_search_by_name_venue_category_date_and_price(self, client, admin_headers, user_headers):
        now = datetime.now(timezone.utc)
        d5 = (now + timedelta(days=5)).isoformat()
        d12 = (now + timedelta(days=12)).isoformat()
        d25 = (now + timedelta(days=25)).isoformat()

        client.post(
            "/api/events",
            json=make_event_payload(
                event_code="SRCH-1",
                name="Indie Jazz Night",
                venue="Blue Note Lounge",
                category="concert",
                date_time=d5,
                ticket_price=45.00,
            ),
            headers=admin_headers,
        )
        client.post(
            "/api/events",
            json=make_event_payload(
                event_code="SRCH-2",
                name="Python AI Summit",
                venue="Metro Convention Center",
                category="conference",
                date_time=d12,
                ticket_price=199.00,
            ),
            headers=admin_headers,
        )
        client.post(
            "/api/events",
            json=make_event_payload(
                event_code="SRCH-3",
                name="Hamlet Reimagined",
                venue="Royal Lyceum Theatre",
                category="theatre",
                date_time=d25,
                ticket_price=85.00,
            ),
            headers=admin_headers,
        )

        by_name = client.get("/api/events/search?name=jazz", headers=user_headers)
        assert by_name.status_code == 200
        assert [e["event_code"] for e in by_name.json()] == ["SRCH-1"]

        by_venue = client.get("/api/events/search?venue=convention", headers=user_headers)
        assert by_venue.status_code == 200
        assert [e["event_code"] for e in by_venue.json()] == ["SRCH-2"]

        by_category = client.get("/api/events/search?category=theatre", headers=user_headers)
        assert by_category.status_code == 200
        assert [e["event_code"] for e in by_category.json()] == ["SRCH-3"]

        by_price = client.get("/api/events/search?min_price=50&max_price=100", headers=user_headers)
        assert by_price.status_code == 200
        assert [e["event_code"] for e in by_price.json()] == ["SRCH-3"]

        start = (now + timedelta(days=4)).date().isoformat()
        end = (now + timedelta(days=15)).date().isoformat()
        by_date = client.get(
            f"/api/events/search?start_date={start}&end_date={end}",
            headers=user_headers,
        )
        assert by_date.status_code == 200
        assert [e["event_code"] for e in by_date.json()] == ["SRCH-1", "SRCH-2"]

        invalid_price_range = client.get(
            "/api/events/search?min_price=150&max_price=50",
            headers=user_headers,
        )
        assert invalid_price_range.status_code == 400


class TestUpdateDeleteAndAddSeats:
    def test_update_event_enforces_unique_code(self, client, admin_headers):
        e1 = client.post("/api/events", json=make_event_payload(event_code="UPD-1"), headers=admin_headers).json()
        client.post("/api/events", json=make_event_payload(event_code="UPD-2"), headers=admin_headers)

        conflict = client.put(
            f"/api/events/{e1['id']}",
            json={"event_code": "upd-2"},
            headers=admin_headers,
        )
        assert conflict.status_code == 409

        same_code_ok = client.put(
            f"/api/events/{e1['id']}",
            json={"event_code": "UPD-1", "name": "Updated Symphony", "ticket_price": 90.00},
            headers=admin_headers,
        )
        assert same_code_ok.status_code == 200
        assert same_code_ok.json()["name"] == "Updated Symphony"
        assert float(same_code_ok.json()["ticket_price"]) == 90.00

    def test_delete_event_removes_it(self, client, admin_headers, user_headers):
        created = client.post("/api/events", json=make_event_payload(event_code="DEL-1"), headers=admin_headers).json()
        event_id = created["id"]

        deleted = client.delete(f"/api/events/{event_id}", headers=admin_headers)
        assert deleted.status_code == 200

        events = client.get("/api/events", headers=user_headers).json()
        assert all(e["id"] != event_id for e in events)

        missing = client.delete(f"/api/events/{event_id}", headers=admin_headers)
        assert missing.status_code == 404

    def test_add_seats_validates_whole_positive_integer(self, client, admin_headers):
        created = client.post(
            "/api/events",
            json=make_event_payload(event_code="SEAT-1", seats_available=20),
            headers=admin_headers,
        ).json()
        event_id = created["id"]

        added = client.post(
            f"/api/events/{event_id}/add-seats",
            json={"seats": 50},
            headers=admin_headers,
        )
        assert added.status_code == 200
        assert added.json()["seats_available"] == 70

        for bad_payload in [{"seats": 0}, {"seats": -10}, {"seats": 2.5}, {"seats": True}]:
            bad = client.post(
                f"/api/events/{event_id}/add-seats",
                json=bad_payload,
                headers=admin_headers,
            )
            assert bad.status_code == 422

        # Confirm seats_available remained 70
        fetched = client.get(f"/api/events/{event_id}", headers=admin_headers)
        assert fetched.status_code == 200
        assert fetched.json()["seats_available"] == 70
