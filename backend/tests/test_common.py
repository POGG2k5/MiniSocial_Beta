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


@pytest.mark.parametrize(
    "url, ok",
    [
        ("http://testserver/media/avatar/a.webp", True),
        ("http://testserver/media/x/y/z.png", True),
        ("", False),
        ("http://testserver/media-evil/a.png", False),
        ("http://testserver.evil.com/media/a.png", False),
        ("http://testserver@evil.com/media/a.png", False),
        ("https://testserver/media/a.png", False),
        ("http://testserver/media/../private/a.png", False),
        ("javascript:alert(1)", False),
    ],
)
def test_is_internal_media_url(url, ok):
    from common.media import is_internal_media_url

    assert is_internal_media_url(url) is ok
