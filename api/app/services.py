import os
import re
from datetime import datetime
from pathlib import Path

import psutil

from .config import MAX_DISK_USAGE_PERCENT, RECORDINGS_DIR, get_configured_cameras

DATE_DIR_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
TIME_FILE_RE = re.compile(r"^\d{2}-\d{2}-\d{2}\.mp4$")


def list_recordings(camera: str | None = None, date: str | None = None) -> list[dict]:
    if not RECORDINGS_DIR.exists():
        return []

    results: list[dict] = []
    camera_dirs = [RECORDINGS_DIR / camera] if camera else sorted(
        p for p in RECORDINGS_DIR.iterdir() if p.is_dir()
    )

    for cam_dir in camera_dirs:
        if not cam_dir.exists() or not cam_dir.is_dir():
            continue
        cam_name = cam_dir.name

        date_dirs = [cam_dir / date] if date else sorted(
            (p for p in cam_dir.iterdir() if p.is_dir() and DATE_DIR_RE.match(p.name)),
            reverse=True,
        )

        for d_dir in date_dirs:
            if not d_dir.exists() or not d_dir.is_dir():
                continue

            mp4_files = sorted(
                (p for p in d_dir.iterdir() if p.is_file() and p.suffix == ".mp4" and TIME_FILE_RE.match(p.name)),
                reverse=True,
            )
            # Ignore pre-created empty folders (e.g., next day folder)
            if not mp4_files:
                continue

            for f in mp4_files:
                stat = f.stat()
                time_str = f.stem.replace("-", ":")
                results.append(
                    {
                        "camera": cam_name,
                        "date": d_dir.name,
                        "filename": f.name,
                        "timestamp": f"{d_dir.name}T{time_str}",
                        "size_bytes": stat.st_size,
                        "modified_at": datetime.fromtimestamp(stat.st_mtime).isoformat(timespec="seconds"),
                        "url": f"/api/recordings/{cam_name}/{d_dir.name}/{f.name}",
                    }
                )

    results.sort(key=lambda r: r["timestamp"], reverse=True)
    return results


def get_cameras_status() -> list[dict]:
    configured = get_configured_cameras()
    discovered = []
    if RECORDINGS_DIR.exists():
        discovered = sorted(p.name for p in RECORDINGS_DIR.iterdir() if p.is_dir())

    all_cameras = sorted(set(configured) | set(discovered))
    statuses: list[dict] = []

    for cam in all_cameras:
        clips = list_recordings(camera=cam)
        latest = clips[0] if clips else None
        statuses.append(
            {
                "name": cam,
                "configured": cam in configured,
                "recording_count": len(clips),
                "latest_recording": latest["timestamp"] if latest else None,
                "latest_modified_at": latest["modified_at"] if latest else None,
            }
        )

    return statuses


def resolve_recording_path(camera: str, date: str, filename: str) -> Path | None:
    if not DATE_DIR_RE.match(date) or not TIME_FILE_RE.match(filename):
        return None
    if "/" in camera or "\\" in camera or ".." in camera:
        return None

    base = RECORDINGS_DIR.resolve()
    target = (base / camera / date / filename).resolve()

    if base not in target.parents or not target.is_file():
        return None
    return target


def get_health_status() -> dict:
    mem = psutil.virtual_memory()
    disk_target = str(RECORDINGS_DIR if RECORDINGS_DIR.exists() else "/")
    disk = psutil.disk_usage(disk_target)

    # Recorder status heuristic: check age of most recently modified .mp4
    latest_mtime = None
    if RECORDINGS_DIR.exists():
        for mp4 in RECORDINGS_DIR.rglob("*.mp4"):
            if mp4.is_file():
                mtime = mp4.stat().st_mtime
                if latest_mtime is None or mtime > latest_mtime:
                    latest_mtime = mtime

    now_ts = datetime.now().timestamp()
    age_seconds = round(now_ts - latest_mtime, 1) if latest_mtime else None
    segment_sec = int(os.getenv("SEGMENT_DURATION_SEC", "900"))
    # Consider active if a file was modified within segment duration + 120s grace
    recorder_active = age_seconds is not None and age_seconds <= (segment_sec + 120)

    return {
        "status": "ok",
        "timestamp": datetime.now().isoformat(timespec="seconds"),
        "system": {
            "cpu_percent": psutil.cpu_percent(interval=0.2),
            "memory_total_bytes": mem.total,
            "memory_used_bytes": mem.used,
            "memory_percent": mem.percent,
        },
        "storage": {
            "path": disk_target,
            "total_bytes": disk.total,
            "used_bytes": disk.used,
            "free_bytes": disk.free,
            "percent": disk.percent,
            "threshold_percent": MAX_DISK_USAGE_PERCENT,
        },
        "recorder": {
            "active": recorder_active,
            "last_file_age_seconds": age_seconds,
        },
    }