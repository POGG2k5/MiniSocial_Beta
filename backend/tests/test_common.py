"""Lớp nền tảng dùng chung: header chống cache cho API."""

import pytest

pytestmark = pytest.mark.django_db


def test_api_responses_are_never_cached(client_a, user):
    r = client_a.get(f"/api/v1/posts/user/{user.id}/")
    cache_control = r["Cache-Control"]
    assert "no-store" in cache_control and "private" in cache_control
    assert "Authorization" in r["Vary"]


def test_health_is_not_cached(api):
    assert "no-store" in api.get("/api/health/")["Cache-Control"]
