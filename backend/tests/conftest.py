import os
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import get_settings
from app.core.database import Base, get_db
from app.core.security import hash_password
from app.main import create_app
from app.models.user import User


@pytest.fixture()
def db_session(tmp_path: Path):
    """Provide an isolated file-backed database session per test."""
    test_db_url = os.getenv("TEST_DATABASE_URL")
    if test_db_url:
        engine = create_engine(test_db_url, pool_pre_ping=True)
        Base.metadata.drop_all(bind=engine)
        Base.metadata.create_all(bind=engine)
    else:
        db_file = tmp_path / "test_stagepass.db"
        engine = create_engine(
            f"sqlite:///{db_file}",
            connect_args={"check_same_thread": False},
        )
        Base.metadata.create_all(bind=engine)

    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        engine.dispose()


@pytest.fixture()
def client(db_session):
    """Provide a FastAPI TestClient wired to the isolated test database."""
    app = create_app(seed_on_startup=False)

    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture()
def settings():
    return get_settings()


@pytest.fixture()
def regular_user(db_session) -> User:
    user = User(
        id=str(uuid.uuid4()),
        name="Alice Attendee",
        email="alice@example.com",
        password_hash=hash_password("SecurePass123!"),
        role="user",
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture()
def second_user(db_session) -> User:
    user = User(
        id=str(uuid.uuid4()),
        name="Bob Guest",
        email="bob@example.com",
        password_hash=hash_password("SecurePass123!"),
        role="user",
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture()
def admin_user(db_session) -> User:
    user = User(
        id=str(uuid.uuid4()),
        name="Clara Organizer",
        email="clara.admin@example.com",
        password_hash=hash_password("AdminSecure123!"),
        role="admin",
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


def auth_header(client: TestClient, email: str, password: str) -> dict[str, str]:
    resp = client.post("/api/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.text
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def user_headers(client, regular_user) -> dict[str, str]:
    return auth_header(client, regular_user.email, "SecurePass123!")


@pytest.fixture()
def second_user_headers(client, second_user) -> dict[str, str]:
    return auth_header(client, second_user.email, "SecurePass123!")


@pytest.fixture()
def admin_headers(client, admin_user) -> dict[str, str]:
    return auth_header(client, admin_user.email, "AdminSecure123!")


def future_iso(days: int = 10, hours: int = 0) -> str:
    return (datetime.now(timezone.utc) + timedelta(days=days, hours=hours)).isoformat()


def past_iso(days: int = 2) -> str:
    return (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()
