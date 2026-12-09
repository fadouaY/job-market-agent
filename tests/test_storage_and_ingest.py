"""Tests du stockage bronze et de la logique d'ingestion (idempotence, watermark, échecs)."""

from collections.abc import Iterator
from datetime import UTC, datetime, timedelta

import pytest

from job_market.ingest import run_ingestion
from job_market.sources.base import RawOffer
from job_market.storage import BronzeStore


@pytest.fixture
def store():
    s = BronzeStore(":memory:")
    yield s
    s.close()


def raw(source_id: str, title: str = "Data Engineer") -> RawOffer:
    return RawOffer(source="fake", source_id=source_id, payload={"id": source_id, "title": title})


class FakeSource:
    name = "fake"

    def __init__(self, offers: list[RawOffer], fail_after: int | None = None):
        self.offers = offers
        self.fail_after = fail_after
        self.calls: list[tuple[datetime, datetime]] = []

    def fetch(self, since, until, keywords) -> Iterator[RawOffer]:
        self.calls.append((since, until))
        for i, o in enumerate(self.offers):
            if self.fail_after is not None and i == self.fail_after:
                raise RuntimeError("API en panne")
            yield o


def test_insert_is_idempotent(store):
    assert store.insert_offers([raw("1"), raw("2")], "run1") == 2
    assert store.insert_offers([raw("1"), raw("2")], "run2") == 0


def test_modified_offer_is_versioned(store):
    store.insert_offers([raw("1", "Data Engineer")], "run1")
    assert store.insert_offers([raw("1", "Senior Data Engineer")], "run2") == 1
    n = store.con.execute("SELECT count(*) FROM bronze.raw_offers WHERE source_id = '1'").fetchone()
    assert n[0] == 2


def test_second_run_resumes_from_watermark(store):
    t0 = datetime(2026, 11, 27, tzinfo=UTC)
    t1 = t0 + timedelta(hours=6)
    source = FakeSource([raw("1")])

    run_ingestion(source, store, ["x"], until=t0)
    run_ingestion(source, store, ["x"], until=t1)

    assert source.calls[0] == (t0 - timedelta(days=1), t0)  # premier run : 24 h par défaut
    assert source.calls[1] == (t0, t1)  # second run : reprend au watermark


def test_failed_run_is_recorded_and_does_not_move_watermark(store):
    until = datetime(2026, 11, 27, tzinfo=UTC)
    source = FakeSource([raw("1"), raw("2"), raw("3")], fail_after=2)

    with pytest.raises(RuntimeError):
        run_ingestion(source, store, ["x"], until=until)

    status, error = store.con.execute("SELECT status, error FROM bronze.ingestion_runs").fetchone()
    assert status == "failed"
    assert "API en panne" in error
    assert store.last_watermark("fake") is None


def hit(source_id: str, keyword: str, adref: str = "tok-1") -> RawOffer:
    """Un résultat de recherche : la même offre peut revenir pour plusieurs mots-clés."""
    return RawOffer(
        source="fake",
        source_id=source_id,
        payload={"id": source_id, "title": "Data Engineer", "adref": adref},
        matched_keyword=keyword,
        volatile_fields=frozenset({"adref"}),
    )


def count(store: BronzeStore, table: str) -> int:
    return store.con.execute(f"SELECT count(*) FROM bronze.{table}").fetchone()[0]


def test_offer_matched_by_two_keywords_is_stored_once_with_both_keywords(store):
    # Même offre, deux mots-clés, et un jeton `adref` différent à chaque recherche.
    added = store.insert_offers([hit("1", "data", "tok-a"), hit("1", "llm", "tok-b")], "run1")

    assert added == 1
    assert count(store, "raw_offers") == 1
    keywords = store.con.execute(
        "SELECT keyword FROM bronze.offer_keyword_matches ORDER BY keyword"
    ).fetchall()
    assert keywords == [("data",), ("llm",)]


def test_rerun_adds_nothing_even_if_volatile_field_changed(store):
    store.insert_offers([hit("1", "data", "tok-a")], "run1")

    assert store.insert_offers([hit("1", "data", "tok-z")], "run2") == 0
    assert count(store, "raw_offers") == 1
    assert count(store, "offer_keyword_matches") == 1


def test_n_fetched_counts_distinct_offers(store):
    source = FakeSource([hit("1", "data"), hit("1", "llm"), hit("2", "llm")])
    result = run_ingestion(source, store, ["data", "llm"], until=datetime(2026, 11, 27, tzinfo=UTC))
    assert result.n_fetched == 2
    assert result.n_inserted == 2
