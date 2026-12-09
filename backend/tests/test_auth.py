import re

import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.routing import APIRoute
from fastapi.testclient import TestClient
from jwt import PyJWKClientConnectionError

from backend import auth
from backend.main import app
from backend.tests.conftest import ISSUER, TODAY, USER, make_token

OPEN = {("GET", "/api/health")}


def walk(routes, prefix=""):
    """(methods, full path) for every route, going into included routers (a FastAPI internal)."""
    for route in routes:
        if hasattr(route, "original_router"):
            yield from walk(route.original_router.routes, prefix + route.include_context.prefix)
        elif isinstance(route, APIRoute):
            yield route.methods, prefix + route.path


def protected_routes():
    """Every (method, path) the app answers, from the app itself, so a new route can't escape."""
    return [
        (method, path)
        for methods, path in walk(app.routes)
        for method in sorted(methods)
        if path.startswith("/api/") and (method, path) not in OPEN
    ]


def test_the_only_route_outside_the_api_is_the_public_frontend():
    outside = [path for _, path in walk(app.routes) if not path.startswith("/api/")]
    assert outside == ["/{path:path}"]


def bearer(token) -> dict:
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def bad_headers(signing_key):
    """Each way a token can be wrong, as request headers."""
    return {
        "no token": {},
        "malformed": bearer("not-a-token"),
        "expired": bearer(make_token(signing_key, exp=1)),
        "other key": bearer(make_token(ec.generate_private_key(ec.SECP256R1()))),
        "wrong issuer": bearer(make_token(signing_key, iss="https://evil.example/auth/v1")),
        "wrong audience": bearer(make_token(signing_key, aud="anon")),
        "no email": bearer(make_token(signing_key, email=None)),
    }


def test_the_route_list_is_not_empty():
    assert len(protected_routes()) > 20


def test_every_route_refuses_every_bad_token(bad_headers):
    anonymous = TestClient(app)
    for method, path in protected_routes():
        url = re.sub(r"\{[^}]+\}", "1", path)
        for label, headers in bad_headers.items():
            response = anonymous.request(method, url, headers=headers, json={})
            assert response.status_code == 401, f"{method} {path} with {label}"


def test_health_needs_no_token():
    assert TestClient(app).get("/api/health").status_code == 200


def test_a_good_token_passes(client):
    assert client.get("/api/organizations").status_code == 200


def test_docs_and_schema_are_off(client):
    """Whatever these addresses answer (the app or a 404), it is not the API's docs or schema."""
    for path in ("/docs", "/redoc", "/openapi.json"):
        body = client.get(path).text.lower()
        assert "swagger" not in body
        assert '"openapi"' not in body
        assert "redoc" not in body


def test_the_user_is_the_tokens_email_not_a_header_or_body_field(signing_key):
    anonymous = TestClient(app)
    token = make_token(signing_key, email="real@example.com")
    response = anonymous.get(
        "/api/me",
        headers=bearer(token) | {"X-User": "fake@example.com", "X-Forwarded-Email": "fake@x.com"},
    )
    assert response.json()["email"] == "real@example.com"


def test_me_returns_email_timezone_and_today(client, monkeypatch):
    monkeypatch.setenv("ACCOUNTABLE_TIMEZONE", "Asia/Kuala_Lumpur")
    assert client.get("/api/me").json() == {
        "email": USER,
        "timezone": "Asia/Kuala_Lumpur",
        "today": TODAY.isoformat(),
    }


def test_the_issuer_is_the_projects_auth_address():
    assert ISSUER.endswith("/auth/v1")


def test_unreachable_signing_keys_are_a_503_so_nobody_is_signed_out(client, monkeypatch):
    def unreachable(_token, _url):
        raise PyJWKClientConnectionError("offline")

    monkeypatch.setattr(auth, "signing_key", unreachable)
    assert client.get("/api/organizations").status_code == 503
