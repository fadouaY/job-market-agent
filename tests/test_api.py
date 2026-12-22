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
    # Trois offres data (dont un stage) et une offre hors sujet, qui ne doit jamais sortir.
    # Dates relatives à aujourd'hui : publiées aujourd'hui, hier et il y a 5 jours.
    con.execute("CREATE SCHEMA silver")
    con.execute(
        """
        CREATE TABLE silver.offers AS SELECT * FROM (VALUES
            ('a:1', 'Data Engineer Spark', 'Acme',  'Paris',  'Île-de-France',
             current_date - 1 + TIME '09:00', 'permanent', 'https://x/1'),
            ('a:2', 'Stage Data Analyst',  'Beta',  'Lyon',   'Auvergne-Rhône-Alpes',
             current_date + TIME '09:00', 'contract',  'https://x/2'),
            ('a:3', 'AI Engineer LLM',     'Gamma', 'Nantes', 'Pays de la Loire',
             current_date - 5 + TIME '09:00', NULL,        'https://x/3'),
            ('a:4', 'Téléconseiller',      'Delta', 'Lille',  'Hauts-de-France',
             current_date + TIME '10:00', 'permanent', 'https://x/4')
        ) AS t(offer_key, title, company, location_label, region, published_at,
               contract_type, url)
        """
    )
    con.execute(
        """
        CREATE TABLE silver.offer_roles AS SELECT * FROM (VALUES
            ('a:1', 'Data Engineer', true,  false, false),
            ('a:2', 'Data Analyst',  true,  true,  false),
            ('a:3', 'AI Engineer',   true,  false, false),
            ('a:4', 'Autre',         false, false, false)
        ) AS t(offer_key, role_family, is_relevant, is_internship, is_apprenticeship)
        """
    )
    con.execute(
        """
        CREATE TABLE silver.offer_salaries AS SELECT * FROM (VALUES
            ('a:1', 50000.0, 60000.0, 'year', 55000.0::DOUBLE, NULL),
            ('a:3', 600.0,   700.0,   'day',  NULL,    650.0)
        ) AS t(offer_key, salary_min, salary_max, salary_unit, annual_salary, daily_rate)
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
    from job_market.api.db import get_db

    class FakeRequest:
        class app:  # noqa: N801 - imite request.app
            class state:  # noqa: N801
                db_path = tmp_path / "warehouse.duckdb"

    con = next(get_db(FakeRequest()))
    with pytest.raises(duckdb.Error):
        con.execute("DELETE FROM gold.salary_by_role")


def test_offers_newest_first_and_never_off_topic(client):
    body = client.get("/offers").json()
    assert body["total"] == 3
    assert [o["offer_key"] for o in body["items"]] == ["a:2", "a:1", "a:3"]
    first = body["items"][0]
    assert first["kind"] == "internship"
    assert first["salary_unit"] is None


def test_offers_filters(client):
    def keys(**params):
        return [o["offer_key"] for o in client.get("/offers", params=params).json()["items"]]

    assert keys(role="AI Engineer") == ["a:3"]
    assert keys(contract="permanent") == ["a:1"]
    assert keys(kind="job") == ["a:1", "a:3"]
    assert keys(salary_min=52000) == ["a:1"]
    assert keys(salary_max=40000) == []
    assert keys(q="acme") == ["a:1"]


def test_offers_pagination(client):
    body = client.get("/offers", params={"page": 2, "page_size": 2}).json()
    assert body["total"] == 3
    assert [o["offer_key"] for o in body["items"]] == ["a:3"]


def test_offers_rejects_bad_parameters(client):
    assert client.get("/offers", params={"page": 0}).status_code == 422
    assert client.get("/offers", params={"kind": "freelance"}).status_code == 422


def test_offers_query_is_not_injectable(client):
    response = client.get("/offers", params={"q": "'; DROP TABLE silver.offers; --"})
    assert response.status_code == 200
    assert response.json()["total"] == 0
    assert client.get("/offers").json()["total"] == 3


def test_facets(client):
    body = client.get("/offers/facets").json()
    assert {r["value"]: r["count"] for r in body["roles"]} == {
        "Data Engineer": 1,
        "Data Analyst": 1,
        "AI Engineer": 1,
    }
    assert body["salary_histogram"] == [{"start": 55000, "end": 60000, "count": 1}]


def test_salary_histogram_clamps_high_salaries_into_last_bucket(client, tmp_path):
    con = duckdb.connect(str(tmp_path / "warehouse.duckdb"))
    con.execute("UPDATE silver.offer_salaries SET annual_salary = 250000 WHERE offer_key = 'a:1'")
    con.close()
    body = client.get("/offers/facets").json()
    assert body["salary_histogram"] == [{"start": 115000, "end": 120000, "count": 1}]


def test_offers_filter_by_publication_date(client):
    def keys(days):
        params = {"days": days}
        return [o["offer_key"] for o in client.get("/offers", params=params).json()["items"]]

    assert keys(1) == ["a:2"]
    assert keys(3) == ["a:2", "a:1"]
    assert keys(7) == ["a:2", "a:1", "a:3"]
    assert client.get("/offers", params={"days": 0}).status_code == 422


def test_facets_count_offers_by_publication_window(client):
    dates = client.get("/offers/facets").json()["dates"]
    assert dates == [
        {"value": "1", "count": 1},
        {"value": "3", "count": 2},
        {"value": "7", "count": 3},
        {"value": "30", "count": 3},
    ]


def test_site_serves_the_front_and_the_api_under_api(tmp_path, client):
    from job_market.api.site import create_site

    dist = tmp_path / "dist"
    (dist / "assets").mkdir(parents=True)
    (dist / "index.html").write_text("<html>accueil</html>", encoding="utf-8")
    (dist / "assets" / "app.js").write_text("console.log(1)", encoding="utf-8")
    site = TestClient(create_site(client.app.state.db_path, dist))

    assert site.get("/api/health").json() == {"status": "ok"}
    assert site.get("/api/offers").json()["total"] == 3
    assert site.get("/").text == "<html>accueil</html>"
    # Adresse gérée par React : le serveur renvoie la page d'accueil, pas une 404.
    assert site.get("/offres").text == "<html>accueil</html>"
    assert site.get("/assets/app.js").text == "console.log(1)"
    # Un vrai fichier manquant reste une 404.
    assert site.get("/assets/absent.js").status_code == 404
    assert site.get("/api/docs").status_code == 200


def test_site_refuses_to_start_without_a_built_front(tmp_path):
    from job_market.api.site import create_site

    with pytest.raises(FileNotFoundError, match="Front non compilé"):
        create_site(tmp_path / "w.duckdb", tmp_path / "dist")
