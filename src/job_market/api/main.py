"""Point d'entrée importable par uvicorn (`job_market.api.main:app`), base lue depuis la config.

Si `WEB_DIST` est défini (en ligne), on sert le site complet ; sinon l'API seule (développement).
"""

from job_market.api.app import create_app
from job_market.api.site import create_site
from job_market.config import get_settings

_settings = get_settings()
app = (
    create_site(_settings.duckdb_path, _settings.web_dist)
    if _settings.web_dist
    else create_app(_settings.duckdb_path)
)
