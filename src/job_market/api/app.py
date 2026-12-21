"""Application FastAPI : `uv run jm api`, puis http://localhost:8000/docs.

Choix :
- Lecture seule : chaque requête ouvre la base en `read_only`. Seuls la collecte et dbt écrivent.
- Le chemin de la base vient de la configuration (`duckdb_path`) : passer à une base en ligne
  ne demandera de changer que ce réglage, pas le code.
- Les requêtes ne lisent que la couche gold, déjà agrégée : l'API ne fait aucun calcul.
"""

from collections.abc import Iterator
from pathlib import Path
from typing import Annotated, Any

import duckdb
from fastapi import Depends, FastAPI, Request

from job_market.api.models import Health, OffersByRoleMonth, SalaryByRole


def get_db(request: Request) -> Iterator[duckdb.DuckDBPyConnection]:
    con = duckdb.connect(str(request.app.state.db_path), read_only=True)
    try:
        yield con
    finally:
        con.close()


Db = Annotated[duckdb.DuckDBPyConnection, Depends(get_db)]


def _rows(con: duckdb.DuckDBPyConnection, sql: str) -> list[dict[str, Any]]:
    cursor = con.execute(sql)
    columns = [c[0] for c in cursor.description]
    return [dict(zip(columns, row, strict=True)) for row in cursor.fetchall()]


def create_app(db_path: Path | str) -> FastAPI:
    app = FastAPI(
        title="Observatoire de l'emploi IA & Data",
        description="Volumes d'offres et salaires par métier, marché français (source : Adzuna).",
        version="0.1.0",
    )
    app.state.db_path = db_path

    @app.get("/health", tags=["service"])
    def health() -> Health:
        return Health(status="ok")

    @app.get("/stats/offers-by-role", tags=["stats"])
    def offers_by_role(con: Db) -> list[OffersByRoleMonth]:
        """Nombre d'offres data/IA collectées, par métier et par mois."""
        return [
            OffersByRoleMonth(**r)
            for r in _rows(
                con, "SELECT * FROM gold.offers_by_role_month ORDER BY month, role_family"
            )
        ]

    @app.get("/stats/salaries", tags=["stats"])
    def salaries(con: Db) -> list[SalaryByRole]:
        """Salaires annuels et tarifs journaliers par métier (hors stages et alternances)."""
        return [
            SalaryByRole(**r)
            for r in _rows(con, "SELECT * FROM gold.salary_by_role ORDER BY role_family, pay_type")
        ]

    return app
