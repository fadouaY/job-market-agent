"""Accès à la base pour l'API : une connexion en lecture seule par requête."""

from collections.abc import Iterator
from typing import Annotated, Any

import duckdb
from fastapi import Depends, Request


def get_db(request: Request) -> Iterator[duckdb.DuckDBPyConnection]:
    con = duckdb.connect(str(request.app.state.db_path), read_only=True)
    try:
        yield con
    finally:
        con.close()


Db = Annotated[duckdb.DuckDBPyConnection, Depends(get_db)]


def rows(con: duckdb.DuckDBPyConnection, sql: str, params: list[Any] | None = None) -> list[dict]:
    cursor = con.execute(sql, params or [])
    columns = [c[0] for c in cursor.description]
    return [dict(zip(columns, row, strict=True)) for row in cursor.fetchall()]
