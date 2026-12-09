"""Sign-in: checks the Supabase access token on each request and says who is signed in."""

from functools import lru_cache
from typing import Annotated

import jwt
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import PyJWKClient

from backend import clock, settings

ALGORITHMS = ["ES256", "RS256"]
bearer = HTTPBearer(auto_error=False)
router = APIRouter(tags=["account"])


@lru_cache
def _jwks_client(jwks_url: str) -> PyJWKClient:
    return PyJWKClient(jwks_url, cache_keys=True)


def signing_key(token: str, supabase_url: str):
    """The public key that signed the token, from the project's cached JWKS."""
    return (
        _jwks_client(f"{supabase_url}/auth/v1/.well-known/jwks.json")
        .get_signing_key_from_jwt(token)
        .key
    )


def current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> str:
    """The email in a valid access token, or a 401 (503 if the signing keys can't be fetched).

    Nothing else in the request names the user.
    """
    unauthorized = HTTPException(401, "Not signed in", headers={"WWW-Authenticate": "Bearer"})
    if credentials is None:
        raise unauthorized
    config = settings.load()
    try:
        claims = jwt.decode(
            credentials.credentials,
            signing_key(credentials.credentials, config.supabase_url),
            algorithms=ALGORITHMS,
            audience="authenticated",
            issuer=f"{config.supabase_url}/auth/v1",
            options={"require": ["exp", "iss", "aud", "email"]},
        )
    except jwt.PyJWKClientConnectionError as error:
        raise HTTPException(503, "Can't reach the sign-in service. Try again.") from error
    except jwt.PyJWTError as error:
        raise unauthorized from error
    return claims["email"]


CurrentUser = Annotated[str, Depends(current_user)]


@router.get("/me")
def me(user: CurrentUser) -> dict:
    """The signed-in user's email, the team timezone and today's date."""
    return {"email": user, "timezone": clock.zone_name(), "today": clock.today().isoformat()}
