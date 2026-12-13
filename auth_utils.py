from fastapi import HTTPException, Request
from passlib.context import CryptContext
import core.models as models

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)


def set_user_session(request: Request, db_user: models.User) -> dict:
    user_payload = {
        "id": db_user.id,
        "email": db_user.email,
        "name": db_user.full_name,
        "is_admin": db_user.is_admin,
    }
    request.session["user"] = user_payload
    return user_payload


def get_session_user(request: Request) -> dict:
    user_session = request.session.get("user")
    if not user_session:
        raise HTTPException(status_code=401, detail="Nepřihlášený uživatel")
    return user_session