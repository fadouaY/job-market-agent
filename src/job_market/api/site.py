"""Le site complet en production : le front React compilé, et l'API sous `/api`.

En développement, rien ne change : Vite sert le front et transmet `/api/...` à `jm api`.
En ligne, une seule application sert les deux, donc une seule adresse et pas de CORS.
"""

from pathlib import Path

from fastapi import FastAPI
from starlette.exceptions import HTTPException
from starlette.staticfiles import StaticFiles
from starlette.types import Scope

from job_market.api.app import create_app


class SpaFiles(StaticFiles):
    """Fichiers du front ; toute adresse inconnue (ex. `/offres`) renvoie `index.html`.

    Le routage se fait dans le navigateur (React) : le serveur doit donc répondre avec la page
    d'accueil même pour une adresse qu'il ne connaît pas, sinon un rechargement donnerait 404.
    """

    async def get_response(self, path: str, scope: Scope):
        try:
            return await super().get_response(path, scope)
        except HTTPException as exc:
            if exc.status_code != 404 or Path(path).suffix:
                raise  # un vrai fichier manquant (image, script) reste une erreur 404
            return await super().get_response("index.html", scope)


def create_site(db_path: Path | str, web_dist: Path) -> FastAPI:
    if not (web_dist / "index.html").is_file():
        raise FileNotFoundError(f"Front non compilé : {web_dist / 'index.html'} introuvable.")
    site = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
    site.mount("/api", create_app(db_path))  # documentation sur /api/docs
    site.mount("/", SpaFiles(directory=web_dist, html=True))
    return site
