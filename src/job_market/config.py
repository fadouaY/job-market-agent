"""Configuration centralisée, lue depuis les variables d'environnement et le fichier `.env`.

Principe : aucun secret ni paramètre en dur dans le code. Les clés sont typées `SecretStr`
pour qu'elles n'apparaissent jamais en clair dans un log ou un `print`.
"""

from functools import lru_cache
from pathlib import Path

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

# Mots-clés recherchés sur toutes les sources. Volontairement larges : le tri fin
# (est-ce vraiment un poste IA/Data ?) sera fait plus tard, dans la couche silver.
DEFAULT_KEYWORDS = [
    "data engineer",
    "data scientist",
    "data analyst",
    "machine learning",
    "intelligence artificielle",
    "MLOps",
    "LLM",
]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    adzuna_app_id: str | None = None
    adzuna_app_key: SecretStr | None = None
    # Garde-fou pour rester dans le quota gratuit d'Adzuna (50 offres par page). Un mot-clé
    # s'arrête dès qu'il atteint sa date de reprise : seul le plus gros approche la limite.
    adzuna_max_pages_per_keyword: int = 20

    duckdb_path: Path = Path("data/warehouse.duckdb")

    # Copie en ligne de la base : dataset privé Hugging Face (`jm push` / `jm pull`).
    hf_token: SecretStr | None = None
    hf_repo_id: str = "fadouayakoubi/job-market-warehouse"

    # Dossier du front compilé (`web/dist`). Défini seulement en ligne : le site entier est
    # alors servi par FastAPI. En développement, c'est Vite qui sert le front.
    web_dist: Path | None = None
    keywords: list[str] = Field(default_factory=lambda: list(DEFAULT_KEYWORDS))


@lru_cache
def get_settings() -> Settings:
    return Settings()
