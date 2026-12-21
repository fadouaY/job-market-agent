"""Routes des offres : la liste filtrée et paginée, et les valeurs des filtres.

Seules les offres jugées data/IA par le classement (`is_relevant`) sont servies. Les filtres
passent en paramètres SQL (jamais concaténés dans la requête) : pas d'injection possible.
"""

from typing import Annotated, Any, Literal

from fastapi import APIRouter, Query

from job_market.api.db import Db, rows
from job_market.api.models import Count, Offer, OfferFacets, OfferKind, OffersPage, SalaryBucket

router = APIRouter(prefix="/offers", tags=["offres"])

BASE = """
    SELECT
        o.offer_key,
        o.title,
        o.company,
        o.location_label AS location,
        o.region,
        o.published_at,
        o.contract_type,
        r.role_family,
        CASE
            WHEN r.is_internship THEN 'internship'
            WHEN r.is_apprenticeship THEN 'apprenticeship'
            ELSE 'job'
        END AS kind,
        s.salary_min,
        s.salary_max,
        nullif(s.salary_unit, 'unknown') AS salary_unit,
        s.annual_salary,
        o.url
    FROM silver.offers AS o
    JOIN silver.offer_roles AS r ON r.offer_key = o.offer_key
    LEFT JOIN silver.offer_salaries AS s ON s.offer_key = o.offer_key
    WHERE r.is_relevant
"""

# Choix proposés pour la date de publication : aujourd'hui, 3, 7 et 30 derniers jours.
DATE_WINDOWS = (1, 3, 7, 30)

# Histogramme des salaires annuels : tranches de 5 000 €, de 20 000 à 120 000 €.
BUCKET, LOW, HIGH = 5_000, 20_000, 120_000


@router.get("")
def list_offers(
    con: Db,
    role: str | None = None,
    contract: Literal["permanent", "contract"] | None = None,
    kind: OfferKind | None = None,
    salary_min: Annotated[int | None, Query(ge=0, description="Salaire annuel minimum")] = None,
    salary_max: Annotated[int | None, Query(ge=0, description="Salaire annuel maximum")] = None,
    q: Annotated[
        str | None, Query(max_length=100, description="Texte dans le titre ou l'entreprise")
    ] = None,
    days: Annotated[
        int | None,
        Query(ge=1, le=365, description="Publiées depuis N jours (1 = aujourd'hui)"),
    ] = None,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=60)] = 24,
) -> OffersPage:
    """Offres les plus récentes d'abord. Le filtre de salaire écarte les offres sans salaire."""
    where: list[str] = []
    params: list[Any] = []
    if role:
        where.append("role_family = ?")
        params.append(role)
    if contract:
        where.append("contract_type = ?")
        params.append(contract)
    if kind:
        where.append("kind = ?")
        params.append(kind)
    if salary_min is not None:
        where.append("annual_salary >= ?")
        params.append(salary_min)
    if salary_max is not None:
        where.append("annual_salary <= ?")
        params.append(salary_max)
    if days is not None:
        # 1 = depuis minuit aujourd'hui, 3 = depuis avant-hier minuit, etc.
        where.append("published_at >= current_date - ?")
        params.append(days - 1)
    if q:
        where.append("(title ILIKE ? OR company ILIKE ?)")
        params += [f"%{q}%", f"%{q}%"]

    filtered = f"SELECT * FROM ({BASE}) WHERE {' AND '.join(where) or 'true'}"
    total = con.execute(f"SELECT count(*) FROM ({filtered})", params).fetchone()[0]
    items = rows(
        con,
        f"{filtered} ORDER BY published_at DESC, offer_key LIMIT ? OFFSET ?",
        [*params, page_size, (page - 1) * page_size],
    )
    return OffersPage(
        total=total, page=page, page_size=page_size, items=[Offer(**i) for i in items]
    )


@router.get("/facets")
def facets(con: Db) -> OfferFacets:
    """Valeurs possibles de chaque filtre, avec leur nombre d'offres."""

    def counts(column: str) -> list[Count]:
        return [
            Count(value=r["value"], count=r["count"])
            for r in rows(
                con,
                f"SELECT {column} AS value, count(*) AS count FROM ({BASE}) "
                f"WHERE {column} IS NOT NULL GROUP BY 1 ORDER BY 2 DESC",
            )
        ]

    histogram = rows(
        con,
        f"""
        SELECT
            floor(least(greatest(annual_salary, ?), ? - 1) / ?)::int * ? AS start,
            count(*) AS count
        FROM ({BASE})
        WHERE annual_salary IS NOT NULL AND kind = 'job'
        GROUP BY 1 ORDER BY 1
        """,
        [LOW, HIGH, BUCKET, BUCKET],
    )
    windows = ", ".join(
        f"count(*) FILTER (published_at >= current_date - {d - 1}) AS d{d}" for d in DATE_WINDOWS
    )
    by_date = rows(con, f"SELECT {windows} FROM ({BASE})")[0]

    return OfferFacets(
        roles=counts("role_family"),
        dates=[Count(value=str(d), count=by_date[f"d{d}"]) for d in DATE_WINDOWS],
        contracts=counts("contract_type"),
        kinds=counts("kind"),
        salary_histogram=[
            SalaryBucket(start=h["start"], end=h["start"] + BUCKET, count=h["count"])
            for h in histogram
        ],
    )
