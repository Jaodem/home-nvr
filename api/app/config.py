import os
from pathlib import Path

RECORDINGS_DIR = Path(os.getenv("RECORDINGS_DIR", "/recordings"))
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./data/nvr.db")
MAX_DISK_USAGE_PERCENT = float(os.getenv("MAX_DISK_USAGE_PERCENT", "80"))
API_PORT = int(os.getenv("API_PORT", "8000"))

def get_db_path() -> Path:
    return Path(DATABASE_URL.removeprefix("sqlite:///"))

def get_configured_cameras() -> list[str]:
    cameras: list[str] = []
    for key, value in sorted(os.environ.items()):
        if key.startswith("CAM_") and key.endswith("_NAME") and value.strip():
            cameras.append(value.strip())
    return cameras