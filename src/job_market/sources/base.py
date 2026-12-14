"""Contrat commun à toutes les sources d'offres d'emploi.

Principe : chaque source (Adzuna aujourd'hui, d'autres demain) a son propre format, mais toutes
exposent la même interface. Le reste du pipeline ne connaît que cette interface :
ajouter une source = écrire une classe, sans toucher au stockage ni à l'orchestration.
"""

from collections.abc import Iterator
from datetime import datetime
from typing import Any, Protocol

from pydantic import BaseModel


class RawOffer(BaseModel):
    """Une offre telle que renvoyée par la source, sans transformation (couche bronze)."""

    source: str
    source_id: str
    payload: dict[str, Any]
    # Mot-clé de recherche qui a renvoyé ce résultat (None si la source n'en utilise pas).
    matched_keyword: str | None = None
    # Champs qui changent à chaque requête sans que l'offre change (jetons de suivi...).
    # Ils restent stockés dans `payload`, mais sont ignorés pour détecter une nouvelle version.
    volatile_fields: frozenset[str] = frozenset()


class WindowTruncated(Exception):
    """La source n'a pas pu remonter jusqu'à `since` : il manque les offres les plus anciennes.

    Levée par `fetch` APRÈS avoir renvoyé toutes les offres obtenues. Une exception plutôt
    qu'un simple log : l'appelant ne peut pas l'ignorer sans le vouloir.
    """


class JobSource(Protocol):
    name: str

    def fetch(self, since: datetime, until: datetime, keyword: str) -> Iterator[RawOffer]:
        """Renvoie les offres publiées entre `since` et `until` qui matchent `keyword`.

        Lève `WindowTruncated` à la fin si la fenêtre n'a pas pu être parcourue en entier.

        Une même offre peut matcher plusieurs mots-clés : `matched_keyword` est renseigné, et
        c'est le stockage qui déduplique les offres et garde la trace de chaque mot-clé.
        """
        ...
