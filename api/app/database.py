import sqlite3
from datetime import datetime

from .config import get_db_path


def init_db() -> None:
    db_path = get_db_path()
    db_path.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(db_path) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS cameras (
                name TEXT PRIMARY KEY,
                last_seen_at TEXT,
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.commit()

def upsert_cameras(camera_latest_map: dict[str, str | None]) -> None:
    db_path = get_db_path()
    now_iso = datetime.now().isoformat(timespec="seconds")
    with sqlite3.connect(db_path) as conn:
        for name, last_seen in camera_latest_map.items():
            conn.execute(
                """
                INSERT INTO cameras (name, last_seen_at, updated_at)
                VALUES (?, ?, ?)
                ON CONFLICT(name) DO UPDATE SET
                    last_seen_at = excluded.last_seen_at,
                    updated_at = excluded.updated_at
                """,
                (name, last_seen, now_iso),
            )
        conn.commit()