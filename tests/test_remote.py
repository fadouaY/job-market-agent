"""Copie en ligne de la base : testée sans réseau, avec un faux Hugging Face."""

from types import SimpleNamespace

import duckdb
import pytest

from job_market import remote


class FakeHf:
    def __init__(self, private: bool = True) -> None:
        self.private = private
        self.uploaded: list[dict] = []

    def create_repo(self, repo_id, repo_type, private, exist_ok):
        assert private and repo_type == "dataset"

    def repo_info(self, repo_id, repo_type):
        return SimpleNamespace(private=self.private)

    def upload_file(self, **kwargs):
        self.uploaded.append(kwargs)
        return SimpleNamespace(oid="abc1234def")


def make_db(path, value: int) -> None:
    con = duckdb.connect(str(path))
    con.execute("CREATE TABLE t AS SELECT ? AS v", [value])
    con.close()


def read_value(path) -> int:
    con = duckdb.connect(str(path), read_only=True)
    try:
        return con.execute("SELECT v FROM t").fetchall()[0][0]
    finally:
        con.close()


def test_push_uploads_the_database_to_a_private_dataset(tmp_path):
    db = tmp_path / "warehouse.duckdb"
    make_db(db, 1)
    hf = FakeHf()

    assert remote.push(db, "me/wh", "token", api=hf) == "abc1234def"
    assert hf.uploaded[0]["path_in_repo"] == "warehouse.duckdb"
    assert hf.uploaded[0]["repo_type"] == "dataset"


def test_push_refuses_a_public_dataset(tmp_path):
    db = tmp_path / "warehouse.duckdb"
    make_db(db, 1)
    hf = FakeHf(private=False)

    with pytest.raises(remote.RemoteError, match="public"):
        remote.push(db, "me/wh", "token", api=hf)
    assert hf.uploaded == []


def test_push_fails_clearly_without_a_database(tmp_path):
    with pytest.raises(remote.RemoteError, match="introuvable"):
        remote.push(tmp_path / "absent.duckdb", "me/wh", "token", api=FakeHf())


def test_pull_replaces_the_local_database_and_keeps_a_backup(tmp_path, monkeypatch):
    online = tmp_path / "online.duckdb"
    make_db(online, 2)
    monkeypatch.setattr(remote, "hf_hub_download", lambda *a, **k: str(online))
    local = tmp_path / "data" / "warehouse.duckdb"
    local.parent.mkdir()
    make_db(local, 1)

    backup = remote.pull(local, "me/wh", "token")

    assert read_value(local) == 2
    assert read_value(backup) == 1
    assert not local.with_name("warehouse.duckdb.download").exists()


def test_pull_works_when_there_is_no_local_database_yet(tmp_path, monkeypatch):
    online = tmp_path / "online.duckdb"
    make_db(online, 2)
    monkeypatch.setattr(remote, "hf_hub_download", lambda *a, **k: str(online))
    local = tmp_path / "data" / "warehouse.duckdb"

    assert remote.pull(local, "me/wh", "token") is None
    assert read_value(local) == 2
