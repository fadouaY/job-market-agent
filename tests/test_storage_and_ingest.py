"""Tests du stockage bronze et de la logique d'ingestion (idempotence, watermark, échecs)."""

from collections.abc import Iterator
from datetime import UTC, datetime, timedelta

import pytest

from job_market.ingest import run_ingestion
from job_market.sources.base import RawOffer, WindowTruncated
from job_market.storage import BronzeStore


@pytest.fixture
def store():
    s = BronzeStore(":memory:")
    yield s
    s.close()


def raw(source_id: str, title: str = "Data Engineer") -> RawOffer:
    return RawOffer(source="fake", source_id=source_id, payload={"id": source_id, "title": title})


class FakeSource:
    """Source simulée : renvoie les offres du mot-clé demandé (ou sans mot-clé)."""

    name = "fake"

    def __init__(
        self,
        offers: list[RawOffer],
        fail_after: int | None = None,
        truncated: set[str] | None = None,
    ):
        self.offers = offers
        self.fail_after = fail_after
        self.truncated = truncated or set()
        self.calls: list[tuple[str, datetime, datetime]] = []

    def fetch(self, since, until, keyword) -> Iterator[RawOffer]:
        self.calls.append((keyword, since, until))
        mine = [o for o in self.offers if o.matched_keyword in (None, keyword)]
        for i, o in enumerate(mine):
            if self.fail_after is not None and i == self.fail_after:
                raise RuntimeError("API en panne")
            yield o
        if keyword in self.truncated:
            raise WindowTruncated(keyword)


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

    assert source.calls[0] == ("x", t0 - timedelta(days=1), t0)  # premier run : 24 h par défaut
    assert source.calls[1] == ("x", t0, t1)  # second run : reprend au watermark


def test_failed_run_is_recorded_and_does_not_move_watermark(store):
    until = datetime(2026, 11, 27, tzinfo=UTC)
    source = FakeSource([raw("1"), raw("2"), raw("3")], fail_after=2)

    with pytest.raises(RuntimeError):
        run_ingestion(source, store, ["x"], until=until)

    status, error = store.con.execute("SELECT status, error FROM bronze.ingestion_runs").fetchone()
    assert status == "failed"
    assert "API en panne" in error
    assert store.last_watermark("fake", "x") is None
    assert count(store, "raw_offers") == 2  # les offres reçues avant la panne sont gardées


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


T0 = datetime(2026, 12, 9, tzinfo=UTC)


def days(n: float) -> timedelta:
    return timedelta(days=n)


def test_truncated_keyword_restarts_from_its_old_date_and_others_move_on(store):
    run_ingestion(FakeSource([]), store, ["data", "ia"], until=T0)

    truncated = FakeSource([hit("1", "ia"), hit("2", "data")], truncated={"ia"})
    result = run_ingestion(truncated, store, ["data", "ia"], until=T0 + days(1))
    assert result.truncated_keywords == ["ia"]
    assert result.n_inserted == 2  # les offres obtenues sont quand même stockées
    status = store.con.execute(
        "SELECT status FROM bronze.ingestion_runs WHERE run_id = ?", [result.run_id]
    ).fetchone()
    assert status == ("partial",)

    source = FakeSource([])
    run_ingestion(source, store, ["data", "ia"], until=T0 + days(2))
    assert source.calls == [
        ("data", T0 + days(1), T0 + days(2)),
        ("ia", T0, T0 + days(2)),
    ]
    # Cette fois la fenêtre est complète : le retard est rattrapé.
    assert store.last_watermark("fake", "ia") == T0 + days(2)


def test_complete_window_after_a_gap_does_not_hide_the_gap(store):
    run_ingestion(FakeSource([]), store, ["ia"], until=T0)
    run_ingestion(FakeSource([]), store, ["ia"], since=T0 + days(4), until=T0 + days(5))
    assert store.last_watermark("fake", "ia") == T0

    run_ingestion(FakeSource([]), store, ["ia"], since=T0, until=T0 + days(4))
    assert store.last_watermark("fake", "ia") == T0 + days(5)


def test_watermark_uses_runs_older_than_keyword_coverage(store):
    store.start_run("old", "fake", T0 - days(1), T0)
    store.finish_run("old", "success", 0, 0)
    assert store.last_watermark("fake", "ia") == T0
