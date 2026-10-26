"""SQLite – metadáta návrhov, hráčov, skenov a objednávok. Súbory ležia v data/."""

from __future__ import annotations

import sqlite3
import time
from pathlib import Path

from flask import current_app, g

SCHEMA = """
CREATE TABLE IF NOT EXISTS designs (
    id          TEXT PRIMARY KEY,
    created_at  REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS players (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    design_id       TEXT NOT NULL REFERENCES designs(id) ON DELETE CASCADE,
    local_id        INTEGER NOT NULL,          -- id hráča vo frontende (1, 2, 3…)
    name            TEXT NOT NULL DEFAULT '',
    color           TEXT NOT NULL DEFAULT '#16161D',
    status          TEXT NOT NULL DEFAULT 'waiting',  -- waiting | scanning | generating | done | error
    error           TEXT,
    gen_queued_at   REAL,
    gen_started_at  REAL,
    gen_finished_at REAL,
    model_path      TEXT,
    model_kind      TEXT,
    input_token     TEXT,
    scan_version    INTEGER NOT NULL DEFAULT 0,
    created_at      REAL NOT NULL,
    UNIQUE (design_id, local_id)
);

CREATE TABLE IF NOT EXISTS scan_tokens (
    token       TEXT PRIMARY KEY,
    player_id   INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    expires_at  REAL NOT NULL,
    finished_at REAL,
    created_at  REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS shots (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    player_id      INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    token          TEXT NOT NULL,
    pose           TEXT NOT NULL,              -- front | left | right
    ok             INTEGER NOT NULL,
    reason         TEXT,
    metrics        TEXT,
    raw_path       TEXT NOT NULL,
    prepared_path  TEXT,
    created_at     REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
    id          TEXT PRIMARY KEY,
    design_id   TEXT,
    email       TEXT NOT NULL,
    payload     TEXT NOT NULL,                 -- JSON so schváleným návrhom
    status      TEXT NOT NULL DEFAULT 'prijatá',
    created_at  REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS scan_uploads (
    token        TEXT PRIMARY KEY REFERENCES scan_tokens(token),
    player_id    INTEGER NOT NULL REFERENCES players(id),
    scan_version INTEGER NOT NULL,
    raw_path     TEXT NOT NULL,
    sha256       TEXT NOT NULL,
    vertices     INTEGER NOT NULL,
    received_at  REAL NOT NULL
);
"""


def connect(db_path: Path) -> sqlite3.Connection:
    conn = sqlite3.connect(db_path, timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA journal_mode = WAL")
    return conn


def init_db(db_path: Path) -> None:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    with connect(db_path) as conn:
        conn.executescript(SCHEMA)
        columns = {row["name"] for row in conn.execute("PRAGMA table_info(players)")}
        for column in ("model_kind", "input_token"):
            if column not in columns:
                conn.execute(f"ALTER TABLE players ADD COLUMN {column} TEXT")


def get_db() -> sqlite3.Connection:
    """Spojenie pre aktuálnu požiadavku (Flask)."""
    if "db" not in g:
        g.db = connect(current_app.config["DB_PATH"])
    return g.db


def close_db(_exc=None) -> None:
    conn = g.pop("db", None)
    if conn is not None:
        conn.close()


def now() -> float:
    return time.time()
