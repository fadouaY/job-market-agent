"""Tests du connecteur Adzuna (appels HTTP simulés)."""

import re
from datetime import UTC, datetime, timedelta

import httpx
import pytest
import respx
from tenacity import wait_none

from job_market.sources.adzuna import AdzunaSource
from job_market.sources.base import WindowTruncated


def offer(i: int, created: datetime) -> dict:
    return {"id": str(i), "title": "ML Engineer", "created": created.strftime("%Y-%m-%dT%H:%M:%SZ")}


def test_filters_window_and_stops_when_older_than_since():
    now = datetime.now(UTC).replace(microsecond=0)
    # Marge d'une minute : le connecteur calcule son propre "maintenant", un peu plus tard.
    since = now - timedelta(days=2) + timedelta(minutes=1)
    until = now - timedelta(hours=1)

    # Page 1 : 1 offre trop récente (après `until`) puis 49 dans la fenêtre. Triées par date desc.
    page1 = [offer(0, now - timedelta(minutes=10))] + [
        offer(i, now - timedelta(hours=2, minutes=i)) for i in range(1, 50)
    ]
    # Page 2 : 5 offres dans la fenêtre, puis une trop ancienne -> on doit s'arrêter là.
    page2 = [offer(100 + i, now - timedelta(hours=10, minutes=i)) for i in range(5)] + [
        offer(999, now - timedelta(days=3))
    ]

    with respx.mock:
        route = respx.get(url__regex=re.compile(r".*/jobs/fr/search/\d+")).mock(
            side_effect=[
                httpx.Response(200, json={"results": page1, "count": 500}),
                httpx.Response(200, json={"results": page2, "count": 500}),
            ]
        )
        source = AdzunaSource("id", "key", max_pages=5, http=httpx.Client(), retry_wait=wait_none())
        result = list(source.fetch(since, until, "machine learning"))

    ids = {o.source_id for o in result}
    assert len(result) == 54
    assert "0" not in ids  # après `until`
    assert "999" not in ids  # avant `since`
    assert route.call_count == 2
    params = route.calls[0].request.url.params
    assert params["what_phrase"] == "machine learning"
    assert params["max_days_old"] == "2"
    assert params["sort_by"] == "date"
    assert {o.matched_keyword for o in result} == {"machine learning"}
    assert {"adref", "redirect_url"} <= result[0].volatile_fields


def test_truncated_window_keeps_offers_then_raises():
    now = datetime.now(UTC)
    full_page = [offer(i, now - timedelta(minutes=i)) for i in range(50)]
    received = []
    with respx.mock:
        route = respx.get(url__regex=re.compile(r".*/jobs/fr/search/\d+")).respond(
            200, json={"results": full_page, "count": 10_000}
        )
        source = AdzunaSource("id", "key", max_pages=2, http=httpx.Client(), retry_wait=wait_none())
        with pytest.raises(WindowTruncated, match="data"):
            for o in source.fetch(now - timedelta(days=1), now, "data"):
                received.append(o)
    assert route.call_count == 2  # la limite d'appels est respectée
    assert len(received) == 100  # les offres obtenues ne sont pas perdues


def test_last_page_reached_is_not_truncated():
    now = datetime.now(UTC)
    full_page = [offer(i, now - timedelta(minutes=i)) for i in range(50)]
    with respx.mock:
        respx.get(url__regex=re.compile(r".*/jobs/fr/search/\d+")).respond(
            200, json={"results": full_page, "count": 50}
        )
        source = AdzunaSource("id", "key", max_pages=1, http=httpx.Client(), retry_wait=wait_none())
        assert len(list(source.fetch(now - timedelta(days=1), now, "data"))) == 50


def test_empty_page_before_the_end_is_truncated():
    now = datetime.now(UTC)
    with respx.mock:
        respx.get(url__regex=re.compile(r".*/jobs/fr/search/\d+")).respond(
            200, json={"results": [], "count": 500}
        )
        source = AdzunaSource("id", "key", http=httpx.Client(), retry_wait=wait_none())
        with pytest.raises(WindowTruncated):
            list(source.fetch(now - timedelta(days=1), now, "data"))
