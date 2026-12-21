"""Application FastAPI : `uv run jm api`, puis http://localhost:8000/docs.

Choix :
- Lecture seule : chaque requête ouvre la base en `read_only`. Seuls la collecte et dbt écrivent.
- Le chemin de la base vient de la configuration (`duckdb_path`) : passer à une base en ligne
  ne demandera de changer que ce réglage, pas le code.
- Les statistiques lisent la couche gold, déjà agrégée. La liste des offres lit silver.
"""

from pathlib import Path

from fastapi import FastAPI

from job_market.api.db import Db, rows
from job_market.api.models import Health, OffersByRoleMonth, SalaryByRole
from job_market.api.offers import router as offers_router
from job_market.api.skills import router as skills_router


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
            for r in rows(
                con, "SELECT * FROM gold.offers_by_role_month ORDER BY month, role_family"
            )
        ]

    @app.get("/stats/salaries", tags=["stats"])
    def salaries(con: Db) -> list[SalaryByRole]:
        """Salaires annuels et tarifs journaliers par métier (hors stages et alternances)."""
        return [
            SalaryByRole(**r)
            for r in rows(con, "SELECT * FROM gold.salary_by_role ORDER BY role_family, pay_type")
        ]

    app.include_router(offers_router)
    app.include_router(skills_router)
    return app
