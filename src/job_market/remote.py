"""Copie en ligne de l'entrepôt DuckDB, dans un dataset privé Hugging Face.

Règle : un seul programme écrit la copie en ligne (la collecte quotidienne). Les autres font
`pull` pour lire la dernière version. Chaque `push` crée une version : l'historique du dataset
sert de sauvegarde quotidienne.
"""

import os
import shutil
import warnings
from pathlib import Path

import duckdb
from huggingface_hub import HfApi, hf_hub_download

REMOTE_FILE = "warehouse.duckdb"


class RemoteError(RuntimeError):
    """Erreur lisible, à afficher telle quelle dans la CLI."""


def checkpoint(path: Path) -> None:
    """Écrit dans le fichier principal les changements encore dans le journal (`.wal`).

    Sans ça, on pourrait envoyer un fichier auquel il manque les dernières écritures.
    """
    try:
        duckdb.connect(str(path)).execute("CHECKPOINT").close()
    except duckdb.IOException as exc:
        raise RemoteError(
            f"{path} est ouvert par un autre programme (l'API ?) : ferme-le puis relance."
        ) from exc


def push(path: Path, repo_id: str, token: str, api: HfApi | None = None) -> str:
    """Envoie la base dans le dataset privé (créé s'il n'existe pas) ; renvoie l'id de version."""
    if not path.is_file():
        raise RemoteError(f"Base introuvable : {path}")
    checkpoint(path)

    api = api or HfApi(token=token)
    api.create_repo(repo_id, repo_type="dataset", private=True, exist_ok=True)
    # Garde-fou : les données Adzuna ne doivent jamais être publiques.
    if not api.repo_info(repo_id, repo_type="dataset").private:
        raise RemoteError(f"Le dataset {repo_id} est public : envoi refusé.")

    commit = api.upload_file(
        path_or_fileobj=str(path),
        path_in_repo=REMOTE_FILE,
        repo_id=repo_id,
        repo_type="dataset",
        commit_message="Mise à jour de l'entrepôt",
    )
    return commit.oid


def pull(path: Path, repo_id: str, token: str) -> Path | None:
    """Remplace la base locale par la version en ligne ; renvoie la sauvegarde de l'ancienne."""
    with warnings.catch_warnings():
        # Windows sans mode développeur : pas de liens symboliques, le cache marche quand même.
        warnings.filterwarnings("ignore", message=".*symlinks")
        downloaded = Path(hf_hub_download(repo_id, REMOTE_FILE, repo_type="dataset", token=token))
    path.parent.mkdir(parents=True, exist_ok=True)

    # Copie d'abord à côté, puis échange : la base n'est jamais à moitié écrite.
    tmp = path.with_name(path.name + ".download")
    shutil.copyfile(downloaded, tmp)
    backup = None
    if path.exists():
        backup = path.with_name(path.name + ".bak")
        try:
            os.replace(path, backup)
        except PermissionError as exc:
            tmp.unlink()
            raise RemoteError(
                f"{path} est ouvert par un autre programme (l'API ?) : ferme-le puis relance."
            ) from exc
    os.replace(tmp, path)
    return backup
