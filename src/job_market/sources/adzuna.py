"""Connecteur pour l'API d'Adzuna (agrégateur d'offres), marché français.

Documentation : https://developer.adzuna.com/docs/search

Points à connaître sur cette API :
- Authentification par `app_id` + `app_key` passés en paramètres de requête.
- Pas de filtre « date de fin » : seulement `max_days_old`. On trie donc par date
  décroissante et on filtre la fenêtre côté client, en s'arrêtant dès qu'on passe sous `since`.
- Le quota gratuit est limité : `max_pages` borne le nombre d'appels par mot-clé. Si cette
  limite est atteinte avant `since`, on lève `WindowTruncated` au lieu de perdre des offres
  en silence.
"""

import math
from collections.abc import Iterator
from datetime import UTC, datetime
from typing import Any

import httpx
from tenacity.wait import wait_base

from job_market.sources.base import RawOffer, WindowTruncated
from job_market.sources.http import DEFAULT_WAIT, request_with_retry

SEARCH_URL = "https://api.adzuna.com/v1/api/jobs/fr/search/{page}"
RESULTS_PER_PAGE = 50
# Jetons de suivi qui changent d'une recherche à l'autre, même si l'offre est identique :
# `adref` (un JWT) et `redirect_url` (lien de redirection avec un paramètre de session `se=`).
VOLATILE_FIELDS = frozenset({"adref", "redirect_url"})


def _parse_created(value: str) -> datetime:
    return datetime.fromisoformat(value).astimezone(UTC)


class AdzunaSource:
    name = "adzuna"

    def __init__(
        self,
        app_id: str,
        app_key: str,
        max_pages: int = 20,
        http: httpx.Client | None = None,
        retry_wait: wait_base = DEFAULT_WAIT,
    ) -> None:
        self._app_id = app_id
        self._app_key = app_key
        self._max_pages = max_pages
        self._http = http or httpx.Client(timeout=30)
        self._retry_wait = retry_wait

    def _search(self, keyword: str, since: datetime, until: datetime) -> Iterator[dict[str, Any]]:
        days = (datetime.now(UTC) - since).total_seconds() / 86400
        max_days_old = max(1, math.ceil(days))

        for page in range(1, self._max_pages + 1):
            response = request_with_retry(
                self._http,
                "GET",
                SEARCH_URL.format(page=page),
                wait=self._retry_wait,
                params={
                    "app_id": self._app_id,
                    "app_key": self._app_key,
                    "what_phrase": keyword,
                    "max_days_old": max_days_old,
                    "sort_by": "date",
                    "results_per_page": RESULTS_PER_PAGE,
                    "content-type": "application/json",
                },
            )
            body = response.json()
            results = body.get("results", [])
            for offer in results:
                created = _parse_created(offer["created"])
                if created < since:
                    return  # trié par date décroissante : tout ce qui suit est plus ancien
                if created <= until:
                    yield offer

            if page * RESULTS_PER_PAGE >= body["count"]:
                return  # dernière page : tous les résultats ont été parcourus
            if not results:
                break  # Adzuna annonce d'autres résultats mais ne les donne pas

        raise WindowTruncated(
            f"« {keyword} » : arrêt après {page} pages, avant {since:%d/%m %H:%M}"
        )

    def fetch(self, since: datetime, until: datetime, keyword: str) -> Iterator[RawOffer]:
        for offer in self._search(keyword, since, until):
            yield RawOffer(
                source=self.name,
                source_id=str(offer["id"]),
                payload=offer,
                matched_keyword=keyword,
                volatile_fields=VOLATILE_FIELDS,
            )
