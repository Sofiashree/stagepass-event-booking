from app.core.config import get_settings
from app.core.exceptions import ConflictError, ForbiddenError, UnauthorizedError
from app.core.security import create_access_token, hash_password, verify_password
from app.repositories.user_repository import UserRepository
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse, UserResponse


class AuthService:
    """Business logic for user registration and authentication."""

    def __init__(self, user_repo: UserRepository):
        self.user_repo = user_repo

    def register(self, payload: RegisterRequest) -> TokenResponse:
        settings = get_settings()

        if payload.role == "admin":
            if not payload.admin_secret or payload.admin_secret != settings.admin_registration_secret:
                raise ForbiddenError("A valid admin invitation secret is required to register as admin.")

        existing = self.user_repo.get_by_email(payload.email)
        if existing is not None:
            raise ConflictError("An account with this email already exists.")

        user = self.user_repo.create(
            name=payload.name,
            email=payload.email,
            password_hash=hash_password(payload.password),
            role=payload.role,
        )
        token = create_access_token(user_id=user.id, role=user.role)
        return TokenResponse(
            access_token=token,
            user=UserResponse.model_validate(user),
        )

    def login(self, payload: LoginRequest) -> TokenResponse:
        user = self.user_repo.get_by_email(payload.email)
        if user is None or not verify_password(payload.password, user.password_hash):
            raise UnauthorizedError("Invalid email or password.")

        token = create_access_token(user_id=user.id, role=user.role)
        return TokenResponse(
            access_token=token,
            user=UserResponse.model_validate(user),
        )
