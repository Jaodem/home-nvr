from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from .database import init_db, upsert_cameras
from .services import (
    get_cameras_status,
    get_health_status,
    list_recordings,
    resolve_recording_path,
)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(title="Home NVR API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> dict[str, Any]:
    return get_health_status()


@app.get("/api/cameras")
def cameras() -> dict[str, Any]:
    items = get_cameras_status()
    upsert_cameras({c["name"]: c["latest_recording"] for c in items})
    return {"cameras": items}


@app.get("/api/recordings")
def recordings(
    camera: str | None = Query(default=None),
    date: str | None = Query(default=None),
) -> dict[str, Any]:
    items = list_recordings(camera=camera, date=date)
    return {"count": len(items), "recordings": items}


@app.get("/api/recordings/{camera}/{date}/{filename}")
def get_recording_file(
    camera: str,
    date: str,
    filename: str,
    download: bool = Query(default=False),
) -> FileResponse:
    file_path = resolve_recording_path(camera, date, filename)
    if file_path is None:
        raise HTTPException(status_code=404, detail="Recording not found")

    if download:
        return FileResponse(
            path=file_path,
            media_type="video/mp4",
            filename=filename,
        )
    return FileResponse(path=file_path, media_type="video/mp4")