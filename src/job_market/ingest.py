"""Orchestration d'une collecte : une source, une fenêtre de temps, un enregistrement en bronze."""

import logging
import uuid
from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta

from job_market.sources.base import JobSource, WindowTruncated
from job_market.storage import BronzeStore

logger = logging.getLogger(__name__)

DEFAULT_LOOKBACK = timedelta(days=1)


@dataclass
class RunResult:
    run_id: str
    source: str
    window_start: datetime
    window_end: datetime
    n_fetched: int
    n_inserted: int
    truncated_keywords: list[str] = field(default_factory=list)


def run_ingestion(
    source: JobSource,
    store: BronzeStore,
    keywords: list[str],
    *,
    since: datetime | None = None,
    until: datetime | None = None,
) -> RunResult:
    """Collecte les offres de `source` et les stocke en bronze, mot-clé par mot-clé.

    Sans `since` explicite, chaque mot-clé reprend là où il est couvert sans trou (watermark),
    ou à défaut sur les dernières 24 h. Un mot-clé tronqué ne fait pas avancer sa date : la
    collecte suivante redemande la même période, sans doublon grâce à l'idempotence.

    En cas d'échec, les mots-clés déjà terminés restent acquis ; on peut simplement relancer.
    """
    until = until or datetime.now(UTC)
    starts = {
        kw: since or store.last_watermark(source.name, kw) or (until - DEFAULT_LOOKBACK)
        for kw in keywords
    }
    window_start = min(starts.values())
    run_id = uuid.uuid4().hex
    store.start_run(run_id, source.name, window_start, until)
    logger.info(
        "%s: collecte du %s au %s", source.name, window_start.isoformat(), until.isoformat()
    )

    n_inserted = 0
    seen: set[str] = set()  # une offre trouvée par 3 mots-clés ne compte qu'une fois
    truncated: list[str] = []
    try:
        for keyword, start in starts.items():
            offers = []
            is_complete = True
            try:
                for offer in source.fetch(start, until, keyword):
                    offers.append(offer)
            except WindowTruncated as exc:
                is_complete = False
                truncated.append(keyword)
                logger.warning("%s: fenêtre incomplète, %s", source.name, exc)
            finally:
                # Même si l'API tombe en panne, on garde les offres déjà reçues.
                n_inserted += store.insert_offers(offers, run_id)
                seen.update(o.source_id for o in offers)
            # Après l'écriture des offres : on ne déclare jamais couvert ce qui n'est pas stocké.
            store.record_coverage(run_id, source.name, keyword, start, until, is_complete)
    except Exception as exc:
        store.finish_run(run_id, "failed", len(seen), n_inserted, error=repr(exc))
        raise

    store.finish_run(run_id, "partial" if truncated else "success", len(seen), n_inserted)
    logger.info("%s: %d offres reçues, %d nouvelles", source.name, len(seen), n_inserted)
    return RunResult(run_id, source.name, window_start, until, len(seen), n_inserted, truncated)
