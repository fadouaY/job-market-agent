"""Orchestration d'une collecte : une source, une fenêtre de temps, un enregistrement en bronze."""

import logging
import uuid
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

from job_market.sources.base import JobSource
from job_market.storage import BronzeStore

logger = logging.getLogger(__name__)

BATCH_SIZE = 500
DEFAULT_LOOKBACK = timedelta(days=1)


@dataclass
class RunResult:
    run_id: str
    source: str
    window_start: datetime
    window_end: datetime
    n_fetched: int
    n_inserted: int


def run_ingestion(
    source: JobSource,
    store: BronzeStore,
    keywords: list[str],
    *,
    since: datetime | None = None,
    until: datetime | None = None,
) -> RunResult:
    """Collecte les offres de `source` et les stocke en bronze.

    Sans `since` explicite, reprend à la fin de la dernière collecte réussie (watermark),
    ou à défaut sur les dernières 24 h. En cas d'échec, les lots déjà écrits restent en
    base : grâce à l'idempotence, on peut simplement relancer la même fenêtre.
    """
    until = until or datetime.now(UTC)
    since = since or store.last_watermark(source.name) or (until - DEFAULT_LOOKBACK)
    run_id = uuid.uuid4().hex
    store.start_run(run_id, source.name, since, until)
    logger.info("%s: collecte du %s au %s", source.name, since.isoformat(), until.isoformat())

    n_inserted = 0
    seen: set[str] = set()  # une offre trouvée par 3 mots-clés ne compte qu'une fois
    batch = []
    try:
        for offer in source.fetch(since, until, keywords):
            batch.append(offer)
            seen.add(offer.source_id)
            if len(batch) >= BATCH_SIZE:
                n_inserted += store.insert_offers(batch, run_id)
                batch.clear()
        n_inserted += store.insert_offers(batch, run_id)
    except Exception as exc:
        store.finish_run(run_id, "failed", len(seen), n_inserted, error=repr(exc))
        raise

    n_fetched = len(seen)
    store.finish_run(run_id, "success", n_fetched, n_inserted)
    logger.info("%s: %d offres reçues, %d nouvelles", source.name, n_fetched, n_inserted)
    return RunResult(run_id, source.name, since, until, n_fetched, n_inserted)
