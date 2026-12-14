"""Tests des appels HTTP : reprise sur erreur temporaire, et aucune clé dans les messages."""

import logging

import httpx
import pytest
import respx
from tenacity import wait_none

from job_market.sources.http import ApiError, request_with_retry

URL = "https://api.example.com/search"


def call(**kwargs) -> httpx.Response:
    return request_with_retry(
        httpx.Client(), "GET", URL, wait=wait_none(), params={"app_key": "SECRET123"}, **kwargs
    )


def test_retries_temporary_error_then_succeeds():
    with respx.mock:
        route = respx.get(URL).mock(side_effect=[httpx.Response(429), httpx.Response(200)])
        assert call().status_code == 200
    assert route.call_count == 2


def test_does_not_retry_permanent_error():
    with respx.mock:
        route = respx.get(URL).respond(401)
        with pytest.raises(ApiError):
            call()
    assert route.call_count == 1


def test_key_never_appears_in_error_or_logs(caplog):
    with respx.mock, caplog.at_level(logging.WARNING):
        respx.get(URL).respond(503)
        with pytest.raises(ApiError) as excinfo:
            call(max_attempts=2)
    assert "HTTP 503 sur api.example.com/search" in str(excinfo.value)
    assert "503" in caplog.text  # la nouvelle tentative est bien journalisée...
    assert "SECRET123" not in caplog.text + repr(excinfo.value)  # ...mais sans la clé
