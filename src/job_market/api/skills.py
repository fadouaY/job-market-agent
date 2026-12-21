"""Routes des compétences : la roadmap d'un métier, tirée de `gold.skills_by_role`.

Les compétences sont repérées par un dictionnaire dans des descriptions tronquées par Adzuna :
les parts mesurent ce qui est cité au début des annonces, pas tout ce qui est demandé.
L'ordre des étapes (`level`) est un choix pédagogique du seed `skill_rules`, pas une statistique.
"""

from typing import Annotated

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from job_market.api.db import Db, rows

router = APIRouter(prefix="/skills", tags=["compétences"])

LEVEL_LABELS = {1: "Bases", 2: "Cœur du métier", 3: "Pour aller plus loin"}


class RoleSummary(BaseModel):
    role_family: str
    n_offers: int = Field(description="Annonces du métier (republications comptées une fois)")
    n_offers_with_skills: int = Field(description="Annonces qui citent au moins une compétence")


class RoadmapSkill(BaseModel):
    skill: str
    category: str
    n_offers: int = Field(description="Annonces du métier qui citent la compétence")
    share: float = Field(description="n_offers / annonces qui citent au moins une compétence")


class RoadmapStep(BaseModel):
    level: int
    label: str
    skills: list[RoadmapSkill] = Field(description="Triées par nombre d'annonces décroissant")


class Roadmap(BaseModel):
    role_family: str
    n_offers: int
    n_offers_with_skills: int
    is_small_sample: bool = Field(description="Moins de 20 annonces avec compétences")
    min_offers: int = Field(description="Compétences citées moins souvent : masquées")
    steps: list[RoadmapStep]


@router.get("/roles")
def list_roles(con: Db) -> list[RoleSummary]:
    """Métiers qui ont une roadmap, du plus au moins représenté."""
    sql = """
        SELECT role_family,
               any_value(n_role_offers) AS n_offers,
               any_value(n_role_offers_with_skills) AS n_offers_with_skills
        FROM gold.skills_by_role
        GROUP BY role_family
        ORDER BY n_offers DESC, role_family
    """
    return [RoleSummary(**r) for r in rows(con, sql)]


@router.get("/roadmap")
def roadmap(
    con: Db,
    role: Annotated[str, Query(description="Métier, par exemple « Data Engineer »")],
    min_offers: Annotated[
        int, Query(ge=1, le=50, description="Nombre minimal d'annonces pour afficher")
    ] = 5,
) -> Roadmap:
    """Compétences à apprendre pour un métier, groupées en trois étapes."""
    found = rows(
        con,
        """
        SELECT skill, category, level, n_offers, share_of_offers_with_skills AS share,
               n_role_offers, n_role_offers_with_skills, is_small_sample
        FROM gold.skills_by_role
        WHERE role_family = ?
        ORDER BY level, n_offers DESC, skill
        """,
        [role],
    )
    if not found:
        raise HTTPException(status_code=404, detail=f"Métier inconnu : {role}")

    first = found[0]
    steps = [
        RoadmapStep(
            level=level,
            label=label,
            skills=[
                RoadmapSkill(**{k: r[k] for k in ("skill", "category", "n_offers", "share")})
                for r in found
                if r["level"] == level and r["n_offers"] >= min_offers
            ],
        )
        for level, label in LEVEL_LABELS.items()
    ]
    return Roadmap(
        role_family=role,
        n_offers=first["n_role_offers"],
        n_offers_with_skills=first["n_role_offers_with_skills"],
        is_small_sample=first["is_small_sample"],
        min_offers=min_offers,
        steps=steps,
    )
