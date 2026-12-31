# Home NVR

A lightweight, Dockerized local Network Video Recorder (NVR) and monitoring dashboard designed for low-resource Linux hardware (Debian/Ubuntu-based).

Built to record continuous RTSP streams from IP cameras (e.g., TP-Link Tapo C100) with zero transcoding and minimal CPU overhead.

## Architecture & Tech Stack

- **Recorder (`recorder/`):** Bash + FFmpeg (`-c:v copy`, zero transcoding) on Alpine Linux ✅
- **API (`api/`):** Python (FastAPI) + SQLite + `psutil` ✅
- **Frontend (`frontend/`):** React + Vite + TypeScript + Tailwind CSS (Nginx reverse proxy) ✅
- **Orchestration:** Docker & Docker Compose

See [SPEC.md](SPEC.md) for the full technical specification and data contracts.

## Screenshots

| Dark Mode | Light Mode |
| --- | --- |
| ![Dashboard Dark Mode](screenshots/dashboard-dark.png) | ![Dashboard Light Mode](screenshots/dashboard-light.png) |

## Project Structure

```text
home-nvr/
├── .env.example
├── .gitignore
├── docker-compose.yml
├── LICENSE
├── README.md
├── SPEC.md
├── api/
│   ├── Dockerfile
│   ├── requirements.txt
│   └── app/
│       ├── __init__.py
│       ├── config.py
│       ├── database.py
│       ├── main.py
│       └── services.py
├── frontend/
│   ├── .dockerignore
│   ├── Dockerfile
│   ├── index.html
│   ├── nginx.conf
│   ├── package.json
│   ├── package-lock.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── src/
│       ├── api.ts
│       ├── App.tsx
│       ├── index.css
│       ├── main.tsx
│       ├── types.ts
│       ├── utils.ts
│       └── components/
│           ├── CameraList.tsx
│           ├── HealthCards.tsx
│           ├── RecordingsFilter.tsx
│           ├── RecordingsList.tsx
│           └── VideoPlayerModal.tsx
├── recorder/
│   ├── cleanup.sh
│   ├── Dockerfile
│   └── record.sh
└── screenshots/
    ├── dashboard-dark.png
    └── dashboard-light.png
```

## Storage Layout & Retention Policy

Recordings are stored on the host volume mapped to `/recordings` using the following layout:

```text
/recordings/{camera_name}/{YYYY-MM-DD}/{HH-MM-SS}.mp4
```

- **Segment duration:** Configurable via `SEGMENT_DURATION_SEC` (default: `900` seconds / 15 minutes).
- **Retention policy:** A background monitor (`cleanup.sh`) checks disk usage every 5 minutes. When usage exceeds `MAX_DISK_USAGE_PERCENT` (default: `80%`), the oldest `.mp4` files are removed chronologically until usage drops below the threshold.
- **Midnight rollover:** Today's and tomorrow's date directories are pre-created so FFmpeg `-strftime 1` does not fail when crossing `00:00:00`.

## Quick Start

1. **Create your environment file:**
   ```bash
   cp .env.example .env
   ```

2. **Configure `.env`:**
   Set your host storage path, segment duration, and RTSP camera streams (`CAM_01_*`, `CAM_02_*`, etc.):
   ```env
   RECORDINGS_PATH=/mnt/usb_nvr/recordings
   MAX_DISK_USAGE_PERCENT=80
   SEGMENT_DURATION_SEC=900

   CAM_01_NAME=cam_01
   CAM_01_RTSP_URL=rtsp://user:password@192.168.1.201:554/stream1

   CAM_02_NAME=cam_02
   CAM_02_RTSP_URL=rtsp://user:password@192.168.1.202:554/stream1

   API_PORT=8000
   DATABASE_URL=sqlite:///./data/nvr.db

   FRONTEND_PORT=3000
   ```

   > **Note on special characters:** If your camera password contains `$`, URL-encode it as `%24` so Docker Compose and Bash do not treat it as a variable.

3. **Build and start the stack:**
   ```bash
   docker compose up --build -d
   ```

4. **Check logs:**
   ```bash
   docker compose logs -f recorder
   docker compose logs -f api
   docker compose logs -f frontend
   ```

5. **Stop the service:**
   ```bash
   docker compose down
   ```

## API Endpoints

Once running, open the dashboard at `http://localhost:3000` (or the port configured in `FRONTEND_PORT`).
The API is kept internal to the Docker network and proxied by Nginx under `/api/`:

- `GET /api/health` — System metrics (CPU, RAM, `/recordings` disk usage) and recorder activity status.
- `GET /api/cameras` — List of configured and discovered cameras with their latest recording timestamp.
- `GET /api/recordings` — Filterable list of `.mp4` clips (`?camera=...&date=...`). Automatically ignores pre-created empty folders.
- `GET /api/recordings/{camera}/{date}/{filename}` — Stream or download a specific `.mp4` clip (append `?download=true` to force download).

## Implementation Notes

- **TCP transport (`-rtsp_transport tcp`):** Used to avoid packet loss and artifacts common with UDP over Wi-Fi.
- **Audio dropped (`-an`):** TP-Link Tapo C100 streams send `pcm_alaw` (G.711) audio, which is not supported inside `.mp4` containers without transcoding.
- **Timestamp handling (`-fflags +genpts -use_wallclock_as_timestamps 1`):** Regenerates presentation timestamps from the system clock to avoid `Non-monotonic DTS` warnings from IP cameras.
- **Timezone:** Container timezone is set via `TZ` in `docker-compose.yml` (`America/Argentina/Tucuman`) so folder and file names match local time.
- **Nginx reverse proxy (`frontend/nginx.conf`):** Proxies `/api/` requests to the `api` container with `proxy_buffering off` so the frontend uses relative URLs and `.mp4` streaming works from any device on the local network.

## Roadmap

- [x] **Level 1 (`recorder/`):** Alpine FFmpeg RTSP recorder, auto-reconnect, midnight rollover, disk retention monitor.
- [x] **Level 2 (`api/`):** FastAPI backend with system metrics and clip indexing/streaming.
- [x] **Level 3 (`frontend/`):** React + TypeScript monitoring dashboard.

## License

This project is licensed under the [MIT License](LICENSE).