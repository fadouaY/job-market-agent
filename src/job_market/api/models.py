"""Forme exacte des réponses de l'API.

FastAPI s'en sert pour valider ce qu'il renvoie et pour générer la documentation `/docs`.
"""

from datetime import date, datetime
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


# ---------- Offres ----------

OfferKind = Literal["job", "internship", "apprenticeship"]


class Offer(BaseModel):
    """Une offre data/IA (silver.offers + métier + salaire normalisé)."""

    offer_key: str
    title: str
    company: str | None
    location: str | None = Field(description="Ville ou département, tel que donné par Adzuna")
    region: str | None
    published_at: datetime
    contract_type: Literal["permanent", "contract"] | None = Field(
        description="permanent = CDI, contract = CDD ou mission"
    )
    role_family: str
    kind: OfferKind
    salary_min: float | None
    salary_max: float | None
    salary_unit: Literal["hour", "day", "month", "year"] | None
    url: str = Field(description="Lien de l'annonce sur Adzuna")


class OffersPage(BaseModel):
    total: int
    page: int
    page_size: int
    items: list[Offer]


class Count(BaseModel):
    value: str
    count: int


class SalaryBucket(BaseModel):
    start: int = Field(description="Borne basse du salaire annuel brut, en euros")
    end: int
    count: int


class OfferFacets(BaseModel):
    """De quoi construire les filtres : valeurs possibles et nombre d'offres pour chacune."""

    roles: list[Count]
    dates: list[Count] = Field(description="Offres publiées depuis 1, 3, 7 et 30 jours")
    contracts: list[Count]
    kinds: list[Count]
    salary_histogram: list[SalaryBucket]
