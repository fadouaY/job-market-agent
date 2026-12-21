"""Tests de l'API, sur une petite base gold créée pour l'occasion (jamais la vraie base)."""

import duckdb
import pytest
from fastapi.testclient import TestClient

from job_market.api import create_app


@pytest.fixture
def client(tmp_path):
    db_path = tmp_path / "warehouse.duckdb"
    con = duckdb.connect(str(db_path))
    con.execute("CREATE SCHEMA gold")
    con.execute(
        """
        CREATE TABLE gold.offers_by_role_month AS SELECT * FROM (VALUES
            ('Data Engineer', DATE '2026-12-01', 10, 2, 1, 7, 15),
            ('AI Engineer',   DATE '2026-11-01',  4, 0, 1, 3, 20)
        ) AS t(role_family, month, n_offers, n_internships, n_apprenticeships, n_jobs,
               n_days_covered)
        """
    )
    con.execute(
        """
        CREATE TABLE gold.salary_by_role AS SELECT * FROM (VALUES
            ('Data Engineer', 'daily_rate',     12, 450.0,   500.0,   550.0,   true),
            ('Data Engineer', 'annual_salary', 30, 45000.0, 52000.0, 60000.0, false)
        ) AS t(role_family, pay_type, n_offers, p25, median, p75, is_small_sample)
        """
    )
    con.close()
    with TestClient(create_app(db_path)) as c:
        yield c


def test_health(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_offers_by_role_sorted_by_month(client):
    response = client.get("/stats/offers-by-role")
    assert response.status_code == 200
    rows = response.json()
    assert [r["role_family"] for r in rows] == ["AI Engineer", "Data Engineer"]
    assert rows[1] == {
        "role_family": "Data Engineer",
        "month": "2026-12-01",
        "n_offers": 10,
        "n_internships": 2,
        "n_apprenticeships": 1,
        "n_jobs": 7,
        "n_days_covered": 15,
    }


def test_salaries(client):
    response = client.get("/stats/salaries")
    assert response.status_code == 200
    rows = response.json()
    assert [r["pay_type"] for r in rows] == ["annual_salary", "daily_rate"]
    assert rows[0]["median"] == 52000.0
    assert rows[1]["is_small_sample"] is True


def test_api_cannot_write_to_the_database(client, tmp_path):
    """La connexion de l'API est en lecture seule : une écriture doit échouer."""
    from job_market.api.app import get_db

    class FakeRequest:
        class app:  # noqa: N801 - imite request.app
            class state:  # noqa: N801
                db_path = tmp_path / "warehouse.duckdb"

    con = next(get_db(FakeRequest()))
    with pytest.raises(duckdb.Error):
        con.execute("DELETE FROM gold.salary_by_role")
