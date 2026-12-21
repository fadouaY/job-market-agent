"""API HTTP de l'observatoire : expose les tables gold en JSON (lecture seule)."""

from job_market.api.app import create_app

__all__ = ["create_app"]
