"""Forme exacte des réponses de l'API.

FastAPI s'en sert pour valider ce qu'il renvoie et pour générer la documentation `/docs`.
"""

from datetime import date
from typing import Literal

from pydantic import BaseModel, Field


class Health(BaseModel):
    status: Literal["ok"]


class OffersByRoleMonth(BaseModel):
    """Une ligne de `gold.offers_by_role_month`."""

    role_family: str
    month: date = Field(description="Premier jour du mois de publication")
    n_offers: int
    n_internships: int
    n_apprenticeships: int
    n_jobs: int = Field(description="Offres hors stages et alternances")
    n_days_covered: int = Field(
        description="Jours du mois où la collecte a trouvé au moins une offre : "
        "un mois peu couvert n'est pas comparable aux autres"
    )


class SalaryByRole(BaseModel):
    """Une ligne de `gold.salary_by_role` (en euros)."""

    role_family: str
    pay_type: Literal["annual_salary", "daily_rate"]
    n_offers: int
    p25: float
    median: float
    p75: float
    is_small_sample: bool = Field(description="Moins de 20 offres : chiffres peu fiables")
