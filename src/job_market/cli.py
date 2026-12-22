"""Interface en ligne de commande : `uv run jm --help`."""

import logging
from datetime import UTC, datetime, timedelta
from typing import Annotated

import typer

from job_market.config import Settings, get_settings
from job_market.ingest import run_ingestion
from job_market.remote import RemoteError
from job_market.sources.adzuna import AdzunaSource
from job_market.sources.base import JobSource
from job_market.storage import BronzeStore

app = typer.Typer(help="Observatoire du marché de l'emploi IA & Data.", no_args_is_help=True)


def build_sources(settings: Settings, max_pages: int | None = None) -> dict[str, JobSource]:
    """Instancie uniquement les sources dont les clés sont renseignées dans `.env`."""
    sources: dict[str, JobSource] = {}
    if settings.adzuna_app_id and settings.adzuna_app_key:
        sources["adzuna"] = AdzunaSource(
            settings.adzuna_app_id,
            settings.adzuna_app_key.get_secret_value(),
            max_pages=max_pages or settings.adzuna_max_pages_per_keyword,
        )
    return sources


@app.callback()
def _setup(verbose: Annotated[bool, typer.Option("--verbose", "-v")] = False) -> None:
    logging.basicConfig(
        level=logging.DEBUG if verbose else logging.INFO,
        format="%(asctime)s %(levelname)-7s %(name)s: %(message)s",
    )
    # httpx journalise l'URL complète de chaque requête. Or certaines API (Adzuna) passent
    # la clé dans l'URL : on coupe ces logs pour ne jamais écrire de secret en clair.
    logging.getLogger("httpx").setLevel(logging.WARNING)
    logging.getLogger("httpcore").setLevel(logging.WARNING)


@app.command()
def ingest(
    source: Annotated[str, typer.Option(help="adzuna ou all")] = "all",
    days: Annotated[
        int | None,
        typer.Option(help="Force une fenêtre des N derniers jours (sinon : reprise incrémentale)"),
    ] = None,
    max_pages: Annotated[
        int | None,
        typer.Option(min=1, help="Pages par mot-clé, pour un rattrapage ponctuel (50 offres/page)"),
    ] = None,
) -> None:
    """Collecte les nouvelles offres et les stocke en bronze."""
    settings = get_settings()
    available = build_sources(settings, max_pages)
    wanted = list(available) if source == "all" else [source]

    if not available:
        typer.secho("Aucune clé d'API dans .env : rien à collecter.", fg="yellow")
        raise typer.Exit(1)

    since = datetime.now(UTC) - timedelta(days=days) if days else None
    store = BronzeStore(settings.duckdb_path)
    failed = False
    try:
        for name in wanted:
            if name not in available:
                typer.secho(f"{name}: clés absentes ou source inconnue, ignorée.", fg="yellow")
                continue
            try:
                result = run_ingestion(available[name], store, settings.keywords, since=since)
                typer.secho(
                    f"{name}: {result.n_fetched} reçues, {result.n_inserted} nouvelles",
                    fg="green",
                )
                if result.truncated_keywords:
                    typer.secho(
                        f"{name}: incomplet pour {', '.join(result.truncated_keywords)}. "
                        "La prochaine collecte redemandera cette période ; si le message "
                        "revient, relance avec --max-pages plus grand.",
                        fg="yellow",
                    )
            except Exception as exc:  # une source en panne ne doit pas bloquer les autres
                failed = True
                typer.secho(f"{name}: échec ({exc!r})", fg="red")
    finally:
        store.close()
    if failed:
        raise typer.Exit(1)


@app.command()
def stats() -> None:
    """Affiche le contenu de la couche bronze et les dernières collectes."""
    store = BronzeStore(get_settings().duckdb_path)
    try:
        typer.echo("Offres en bronze par source :")
        for src, n_versions, n_offers in store.con.execute(
            "SELECT source, count(*), count(DISTINCT source_id) FROM bronze.raw_offers "
            "GROUP BY source ORDER BY source"
        ).fetchall():
            typer.echo(f"  {src:<15} {n_offers:>7} offres ({n_versions} versions)")

        typer.echo("\nDernières collectes :")
        for row in store.con.execute(
            "SELECT source, status, started_at, n_fetched, n_inserted FROM bronze.ingestion_runs "
            "ORDER BY started_at DESC LIMIT 10"
        ).fetchall():
            src, status, started, fetched, inserted = row
            typer.echo(f"  {started:%Y-%m-%d %H:%M}  {src:<15} {status:<8} {fetched} / {inserted}")
    finally:
        store.close()


def _hf_token(settings: Settings) -> str:
    if not settings.hf_token:
        typer.secho("HF_TOKEN absent de .env : impossible de joindre Hugging Face.", fg="red")
        raise typer.Exit(1)
    return settings.hf_token.get_secret_value()


@app.command()
def push() -> None:
    """Envoie la base locale dans le dataset privé Hugging Face."""
    from job_market import remote

    settings = get_settings()
    try:
        version = remote.push(settings.duckdb_path, settings.hf_repo_id, _hf_token(settings))
    except RemoteError as exc:
        typer.secho(str(exc), fg="red")
        raise typer.Exit(1) from exc
    typer.secho(f"Base envoyée sur {settings.hf_repo_id} (version {version[:7]}).", fg="green")


@app.command()
def pull() -> None:
    """Remplace la base locale par la dernière version en ligne (l'ancienne est gardée en .bak)."""
    from job_market import remote

    settings = get_settings()
    try:
        backup = remote.pull(settings.duckdb_path, settings.hf_repo_id, _hf_token(settings))
    except RemoteError as exc:
        typer.secho(str(exc), fg="red")
        raise typer.Exit(1) from exc
    typer.secho(f"Base à jour depuis {settings.hf_repo_id}.", fg="green")
    if backup:
        typer.echo(f"Ancienne version gardée dans {backup}.")


@app.command()
def api(
    host: Annotated[str, typer.Option(help="Adresse d'écoute")] = "127.0.0.1",
    port: Annotated[int, typer.Option(help="Port")] = 8000,
    reload: Annotated[bool, typer.Option(help="Redémarre à chaque modification du code")] = False,
) -> None:
    """Lance l'API (documentation sur http://localhost:8000/docs)."""
    import uvicorn

    # L'application est donnée par son nom importable : c'est ce qu'exige le rechargement.
    uvicorn.run("job_market.api.main:app", host=host, port=port, reload=reload)


if __name__ == "__main__":
    app()
