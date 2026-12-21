"""Tests des routes /skills, sur une petite table gold de test (jamais la vraie base)."""

import duckdb
import pytest
from fastapi.testclient import TestClient

from job_market.api import create_app


@pytest.fixture
def client(tmp_path):
    db_path = tmp_path / "warehouse.duckdb"
    con = duckdb.connect(str(db_path))
    con.execute("CREATE SCHEMA gold")
    # Data Engineer : 100 annonces, 40 avec compétences. ML Engineer : petit échantillon.
    con.execute(
        """
        CREATE TABLE gold.skills_by_role AS SELECT * FROM (VALUES
            ('Data Engineer', 'SQL',       'Langage',          1, 20, 100, 40, 0.5,   0.2,  false),
            ('Data Engineer', 'Python',    'Langage',          1, 12, 100, 40, 0.3,   0.12, false),
            ('Data Engineer', 'dbt',       'Data engineering', 2, 15, 100, 40, 0.375, 0.15, false),
            ('Data Engineer', 'Spark',     'Data engineering', 2, 30, 100, 40, 0.75,  0.3,  false),
            ('Data Engineer', 'Kafka',     'Data engineering', 3,  3, 100, 40, 0.075, 0.03, false),
            ('ML Engineer',   'MLOps',     'Machine learning', 3,  6,  30, 10, 0.6,   0.2,  true)
        ) AS t(role_family, skill, category, level, n_offers, n_role_offers,
               n_role_offers_with_skills, share_of_offers_with_skills, share_of_all_offers,
               is_small_sample)
        """
    )
    con.close()
    with TestClient(create_app(db_path)) as c:
        yield c


def test_roles_sorted_by_volume(client):
    response = client.get("/skills/roles")
    assert response.status_code == 200
    assert response.json() == [
        {"role_family": "Data Engineer", "n_offers": 100, "n_offers_with_skills": 40},
        {"role_family": "ML Engineer", "n_offers": 30, "n_offers_with_skills": 10},
    ]


def test_roadmap_groups_skills_by_level(client):
    body = client.get("/skills/roadmap", params={"role": "Data Engineer"}).json()
    assert body["n_offers"] == 100
    assert body["n_offers_with_skills"] == 40
    assert body["is_small_sample"] is False
    assert [s["label"] for s in body["steps"]] == [
        "Bases",
        "Cœur du métier",
        "Pour aller plus loin",
    ]
    # Triées par nombre d'annonces décroissant dans chaque étape.
    assert [k["skill"] for k in body["steps"][0]["skills"]] == ["SQL", "Python"]
    assert [k["skill"] for k in body["steps"][1]["skills"]] == ["Spark", "dbt"]
    assert body["steps"][1]["skills"][0] == {
        "skill": "Spark",
        "category": "Data engineering",
        "n_offers": 30,
        "share": 0.75,
    }


def test_roadmap_hides_rare_skills(client):
    body = client.get("/skills/roadmap", params={"role": "Data Engineer"}).json()
    assert body["min_offers"] == 5
    assert body["steps"][2]["skills"] == []  # Kafka : 3 annonces seulement
    body = client.get("/skills/roadmap", params={"role": "Data Engineer", "min_offers": 1}).json()
    assert [k["skill"] for k in body["steps"][2]["skills"]] == ["Kafka"]


def test_roadmap_flags_small_sample(client):
    body = client.get("/skills/roadmap", params={"role": "ML Engineer"}).json()
    assert body["is_small_sample"] is True


def test_roadmap_unknown_role_is_404(client):
    assert client.get("/skills/roadmap", params={"role": "Boulanger"}).status_code == 404


def test_roadmap_requires_role(client):
    assert client.get("/skills/roadmap").status_code == 422
