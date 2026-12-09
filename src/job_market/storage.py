"""Stockage de la couche bronze dans DuckDB.

Principes :
- **Bronze = brut.** On stocke le JSON exactement comme la source l'a renvoyé. Toute
  transformation se fera en aval (dbt), et pourra être recalculée sans rappeler les API.
- **Idempotence.** La clé `(source, source_id, payload_hash)` garantit qu'une même offre
  insérée deux fois ne crée pas de doublon. Si l'offre est modifiée chez la source, son hash
  change : on garde les deux versions (historique).
- **Champs volatils.** Certains champs changent à chaque requête sans que l'offre change
  (ex. le jeton de suivi `adref` d'Adzuna). Le connecteur les déclare : ils sont stockés,
  mais exclus du hash, sinon chaque collecte créerait une fausse « nouvelle version ».
- **Mots-clés.** `offer_keyword_matches` note quel mot-clé a trouvé quelle offre (relation
  plusieurs-à-plusieurs), pour mesurer le bruit apporté par chaque mot-clé.
- **Journal des exécutions.** Chaque collecte est tracée dans `ingestion_runs`. La fin de
  fenêtre de la dernière collecte réussie sert de point de départ à la suivante (watermark).

Toutes les dates sont stockées en UTC, sans fuseau (TIMESTAMP).
"""

import hashlib
import json
from collections.abc import Iterable
from datetime import UTC, datetime
from pathlib import Path

import duckdb

from job_market.sources.base import RawOffer

SCHEMA_SQL = """
CREATE SCHEMA IF NOT EXISTS bronze;

CREATE TABLE IF NOT EXISTS bronze.raw_offers (
    source        VARCHAR   NOT NULL,
    source_id     VARCHAR   NOT NULL,
    payload_hash  VARCHAR   NOT NULL,
    payload       JSON      NOT NULL,
    ingested_at   TIMESTAMP NOT NULL,
    run_id        VARCHAR   NOT NULL,
    PRIMARY KEY (source, source_id, payload_hash)
);

CREATE TABLE IF NOT EXISTS bronze.offer_keyword_matches (
    source         VARCHAR   NOT NULL,
    source_id      VARCHAR   NOT NULL,
    keyword        VARCHAR   NOT NULL,
    first_seen_at  TIMESTAMP NOT NULL,
    run_id         VARCHAR   NOT NULL,
    PRIMARY KEY (source, source_id, keyword)
);

CREATE TABLE IF NOT EXISTS bronze.ingestion_runs (
    run_id        VARCHAR   PRIMARY KEY,
    source        VARCHAR   NOT NULL,
    window_start  TIMESTAMP NOT NULL,
    window_end    TIMESTAMP NOT NULL,
    started_at    TIMESTAMP NOT NULL,
    finished_at   TIMESTAMP,
    status        VARCHAR   NOT NULL,  -- running | success | failed
    n_fetched     INTEGER,
    n_inserted    INTEGER,
    error         VARCHAR
);
"""


def _utc_naive(dt: datetime) -> datetime:
    return dt.astimezone(UTC).replace(tzinfo=None)


def payload_hash(payload: dict, exclude: Iterable[str] = ()) -> str:
    """Empreinte du contenu de l'offre, sans les champs volatils listés dans `exclude`."""
    excluded = set(exclude)
    content = {k: v for k, v in payload.items() if k not in excluded}
    canonical = json.dumps(content, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


class BronzeStore:
    def __init__(self, path: Path | str) -> None:
        if str(path) != ":memory:":
            Path(path).parent.mkdir(parents=True, exist_ok=True)
        self.con = duckdb.connect(str(path))
        self.con.execute(SCHEMA_SQL)

    def close(self) -> None:
        self.con.close()

    def insert_offers(self, offers: Iterable[RawOffer], run_id: str) -> int:
        """Insère les offres (et leurs mots-clés) ; renvoie le nombre de versions ajoutées."""
        offers = list(offers)
        if not offers:
            return 0
        now = _utc_naive(datetime.now(UTC))
        offer_rows = [
            (
                o.source,
                o.source_id,
                payload_hash(o.payload, exclude=o.volatile_fields),
                json.dumps(o.payload, ensure_ascii=False),
                now,
                run_id,
            )
            for o in offers
        ]
        keyword_rows = [
            (o.source, o.source_id, o.matched_keyword, now, run_id)
            for o in offers
            if o.matched_keyword is not None
        ]
        count_sql = "SELECT count(*) FROM bronze.raw_offers"
        before = self.con.execute(count_sql).fetchone()[0]
        self.con.executemany(
            "INSERT OR IGNORE INTO bronze.raw_offers VALUES (?, ?, ?, ?, ?, ?)", offer_rows
        )
        if keyword_rows:
            self.con.executemany(
                "INSERT OR IGNORE INTO bronze.offer_keyword_matches VALUES (?, ?, ?, ?, ?)",
                keyword_rows,
            )
        return self.con.execute(count_sql).fetchone()[0] - before

    def last_watermark(self, source: str) -> datetime | None:
        row = self.con.execute(
            "SELECT max(window_end) FROM bronze.ingestion_runs "
            "WHERE source = ? AND status = 'success'",
            [source],
        ).fetchone()
        return row[0].replace(tzinfo=UTC) if row and row[0] else None

    def start_run(self, run_id: str, source: str, window_start: datetime, window_end: datetime):
        self.con.execute(
            "INSERT INTO bronze.ingestion_runs (run_id, source, window_start, window_end, "
            "started_at, status) VALUES (?, ?, ?, ?, ?, 'running')",
            [
                run_id,
                source,
                _utc_naive(window_start),
                _utc_naive(window_end),
                _utc_naive(datetime.now(UTC)),
            ],
        )

    def finish_run(
        self,
        run_id: str,
        status: str,
        n_fetched: int,
        n_inserted: int,
        error: str | None = None,
    ) -> None:
        self.con.execute(
            "UPDATE bronze.ingestion_runs SET finished_at = ?, status = ?, n_fetched = ?, "
            "n_inserted = ?, error = ? WHERE run_id = ?",
            [_utc_naive(datetime.now(UTC)), status, n_fetched, n_inserted, error, run_id],
        )
