"""Point d'entrée importable par uvicorn (`job_market.api.main:app`), base lue depuis la config."""

from job_market.api.app import create_app
from job_market.config import get_settings

app = create_app(get_settings().duckdb_path)
