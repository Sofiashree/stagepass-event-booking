from datetime import datetime, timedelta, timezone

import jwt


class TestAuthRegistration:
    def test_register_creates_user_and_returns_jwt(self, client):
        response = client.post(
            "/api/auth/register",
            json={
                "name": "Maya Lin",
                "email": "Maya.Lin@Example.com",
                "password": "StrongPassword1!",
            },
        )
        assert response.status_code == 201
        data = response.json()
        assert data["token_type"] == "bearer"
        assert isinstance(data["access_token"], str) and len(data["access_token"]) > 20
        assert data["user"]["email"] == "maya.lin@example.com"
        assert data["user"]["name"] == "Maya Lin"
        assert data["user"]["role"] == "user"
        assert "id" in data["user"]
        assert "password" not in data["user"]
        assert "password_hash" not in data["user"]

    def test_register_rejects_duplicate_email_case_insensitive(self, client):
        payload = {
            "name": "Maya Lin",
            "email": "maya@example.com",
            "password": "StrongPassword1!",
        }
        first = client.post("/api/auth/register", json=payload)
        assert first.status_code == 201

        second = client.post(
            "/api/auth/register",
            json={**payload, "email": "MAYA@EXAMPLE.COM"},
        )
        assert second.status_code == 409
        assert "already exists" in second.json()["detail"].lower()

    def test_register_rejects_invalid_inputs(self, client):
        bad_email = client.post(
            "/api/auth/register",
            json={"name": "Maya", "email": "not-an-email", "password": "StrongPassword1!"},
        )
        assert bad_email.status_code == 422

        short_password = client.post(
            "/api/auth/register",
            json={"name": "Maya", "email": "maya2@example.com", "password": "short"},
        )
        assert short_password.status_code == 422

        blank_name = client.post(
            "/api/auth/register",
            json={"name": "   ", "email": "maya3@example.com", "password": "StrongPassword1!"},
        )
        assert blank_name.status_code == 422

    def test_register_admin_requires_valid_secret(self, client, settings):
        forbidden = client.post(
            "/api/auth/register",
            json={
                "name": "Fake Admin",
                "email": "fakeadmin@example.com",
                "password": "StrongPassword1!",
                "role": "admin",
                "admin_secret": "wrong-secret",
            },
        )
        assert forbidden.status_code == 403

        allowed = client.post(
            "/api/auth/register",
            json={
                "name": "Real Admin",
                "email": "realadmin@example.com",
                "password": "StrongPassword1!",
                "role": "admin",
                "admin_secret": settings.admin_registration_secret,
            },
        )
        assert allowed.status_code == 201
        assert allowed.json()["user"]["role"] == "admin"


class TestAuthLoginAndMe:
    def test_login_succeeds_with_valid_credentials(self, client, regular_user, settings):
        response = client.post(
            "/api/auth/login",
            json={"email": "ALICE@example.com", "password": "SecurePass123!"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["token_type"] == "bearer"
        assert data["user"]["email"] == "alice@example.com"

        decoded = jwt.decode(
            data["access_token"],
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
        assert decoded["sub"] == regular_user.id
        assert decoded["role"] == "user"

    def test_login_rejects_wrong_password_or_unknown_email(self, client, regular_user):
        wrong_pw = client.post(
            "/api/auth/login",
            json={"email": regular_user.email, "password": "WrongPassword!"},
        )
        assert wrong_pw.status_code == 401

        unknown = client.post(
            "/api/auth/login",
            json={"email": "nobody@example.com", "password": "SecurePass123!"},
        )
        assert unknown.status_code == 401

    def test_me_endpoint_requires_valid_bearer_token(self, client, user_headers, settings):
        me = client.get("/api/auth/me", headers=user_headers)
        assert me.status_code == 200
        assert me.json()["email"] == "alice@example.com"

        missing = client.get("/api/auth/me")
        assert missing.status_code == 401

        invalid = client.get("/api/auth/me", headers={"Authorization": "Bearer bad.token.here"})
        assert invalid.status_code == 401

        expired_token = jwt.encode(
            {
                "sub": "123",
                "role": "user",
                "exp": datetime.now(timezone.utc) - timedelta(minutes=5),
            },
            settings.jwt_secret_key,
            algorithm=settings.jwt_algorithm,
        )
        expired = client.get("/api/auth/me", headers={"Authorization": f"Bearer {expired_token}"})
        assert expired.status_code == 401
