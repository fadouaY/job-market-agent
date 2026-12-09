"""Appels HTTP robustes, partagés par toutes les sources.

Principe : une API externe échoue toujours un jour (quota dépassé, serveur surchargé,
coupure réseau). On réessaie uniquement les erreurs *temporaires*, avec un délai qui
double à chaque tentative (backoff exponentiel), pour ne pas aggraver la surcharge.
Une erreur définitive (400, 401, 404...) est remontée tout de suite : réessayer ne sert à rien.
"""

import logging

import httpx
from tenacity import (
    Retrying,
    before_sleep_log,
    retry_if_exception,
    stop_after_attempt,
    wait_exponential,
)
from tenacity.wait import wait_base

logger = logging.getLogger(__name__)

RETRYABLE_STATUS = {429, 500, 502, 503, 504}
DEFAULT_WAIT = wait_exponential(multiplier=1, min=1, max=30)


def _is_retryable(exc: BaseException) -> bool:
    if isinstance(exc, httpx.TransportError):  # timeout, coupure réseau...
        return True
    return isinstance(exc, httpx.HTTPStatusError) and exc.response.status_code in RETRYABLE_STATUS


def request_with_retry(
    client: httpx.Client,
    method: str,
    url: str,
    *,
    wait: wait_base = DEFAULT_WAIT,
    max_attempts: int = 5,
    **kwargs,
) -> httpx.Response:
    retrying = Retrying(
        retry=retry_if_exception(_is_retryable),
        wait=wait,
        stop=stop_after_attempt(max_attempts),
        before_sleep=before_sleep_log(logger, logging.WARNING),
        reraise=True,
    )
    for attempt in retrying:
        with attempt:
            response = client.request(method, url, **kwargs)
            response.raise_for_status()
    return response
