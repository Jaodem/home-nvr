# Home NVR

A lightweight, Dockerized local Network Video Recorder (NVR) and monitoring dashboard designed for low-resource Linux hardware (Debian/Ubuntu-based).

Built to record continuous RTSP streams from IP cameras (e.g., TP-Link Tapo C100) with zero video transcoding (`-c:v copy`), lightweight G.711-to-AAC audio transcoding, and minimal CPU overhead.

## Architecture & Tech Stack

- **Recorder (`recorder/`):** Bash + FFmpeg (`-c:v copy`, `-c:a aac -b:a 64k`, tee muxer) on Alpine Linux ✅
- **Streaming Proxy (`mediamtx/`):** MediaMTX (single RTSP ingest per camera, `_aac` relay paths, Low-Latency HLS output) ✅
- **API (`api/`):** Python (FastAPI) + SQLite + `psutil` ✅
- **Frontend (`frontend/`):** React + Vite + TypeScript + Tailwind CSS + `hls.js` (Nginx reverse proxy) ✅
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
│           ├── LiveView.tsx
│           ├── RecordingsFilter.tsx
│           ├── RecordingsList.tsx
│           └── VideoPlayerModal.tsx
├── mediamtx/
│   └── mediamtx.yml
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
   docker compose logs -f mediamtx
   docker compose logs -f recorder
   docker compose logs -f api
   docker compose logs -f frontend
   ```

5. **Stop the service:**
   ```bash
   docker compose down
   ```

## API Endpoints & Live Stream Proxy

Once running, open the dashboard at `http://localhost:3000` (or the port configured in `FRONTEND_PORT`).
Both `api` and `mediamtx` stay internal to the Docker network and are proxied by Nginx.

### API (`/api/`)

- `GET /api/health` — System metrics (CPU, RAM, `/recordings` disk usage) and recorder activity status.
- `GET /api/cameras` — List of configured and discovered cameras with their latest recording timestamp.
- `GET /api/recordings` — Filterable list of `.mp4` clips (`?camera=...&date=...`). Automatically ignores pre-created empty folders.
- `GET /api/recordings/{camera}/{date}/{filename}` — Stream or download a specific `.mp4` clip (append `?download=true` to force download).

### Live Stream Proxy (`/live/`)

- `GET /live/{stream_path}_aac/index.m3u8` — Low-Latency HLS playlist (H.264 + AAC) proxied by Nginx to MediaMTX (`http://mediamtx:8888/`). Underscores are stripped from camera names and `_aac` is appended for the transcoded relay paths (e.g., `cam_01` → `/live/cam01_aac/index.m3u8`).

## Implementation Notes

- **Single RTSP ingest via MediaMTX:** MediaMTX connects once to each IP camera so both `recorder` (`USE_MEDIAMTX=true` → `rtsp://mediamtx:8554/{stream_path}`) and the browser share the same feed without opening duplicate RTSP sessions. Unused protocols (`rtmp`, `webrtc`, `srt`, `moq`, `api`) are disabled to save resources.
- **MediaMTX path naming (`cam_01` → `cam01`):** Camera names keep underscores in `.env`, `/recordings/`, `api/`, and the UI, while MediaMTX strips underscores internally so `MTX_PATHS_*` environment variables work cleanly without storing camera credentials inside `mediamtx/mediamtx.yml`.
- **Low-Latency HLS (`hls.js`):** Configured with `hlsVariant: lowLatency`, `hlsSegmentCount: 7`, `hlsSegmentDuration: 1s`, and `hlsPartDuration: 200ms` (H.264 passthrough + AAC audio from `_aac` relay paths). The `LiveView` component uses `hls.js` with native HLS fallback for Safari.
- **TCP transport (`rtspTransport: tcp` / `-rtsp_transport tcp`):** Used on both the MediaMTX camera ingest (`rtspTransport: tcp` in `mediamtx/mediamtx.yml`, overriding the `automatic` default) and FFmpeg (`-rtsp_transport tcp`) to avoid packet loss and artifacts common with UDP over 2.4 GHz Wi-Fi.
- **Audio transcoding (`G.711` → `AAC`):** TP-Link Tapo C100 streams send `pcm_alaw` (8000 Hz, mono), which is unsupported inside `.mp4` and HLS containers. `recorder` reads each camera feed once from MediaMTX, copies video (`-c:v copy`), transcodes audio once (`-c:a aac -b:a 64k`), and uses FFmpeg's `-f tee` muxer to write segmented `.mp4` clips and publish `rtsp://mediamtx:8554/{stream_path}_aac` simultaneously without opening duplicate RTSP connections to the cameras.
- **Timestamp handling (`-fflags +genpts -use_wallclock_as_timestamps 1`):** Regenerates presentation timestamps from the system clock to avoid `Non-monotonic DTS` warnings from IP cameras.
- **Timezone:** Container timezone is set via `TZ` in `docker-compose.yml` (`America/Argentina/Tucuman`) so folder and file names match local time.
- **Nginx reverse proxy (`frontend/nginx.conf`):** Proxies `/api/` to `http://api:8000` (`proxy_buffering off`) and `/live/` to `http://mediamtx:8888/` (`proxy_buffering off`, `proxy_cache off`, `proxy_redirect / /live/;`, and `absolute_redirect off;` to preserve relative redirects and the exposed port during MediaMTX's `cookieCheck` 302 redirect).

## Roadmap

- [x] **Level 1 (`recorder/`):** Alpine FFmpeg RTSP recorder, auto-reconnect, midnight rollover, disk retention monitor.
- [x] **Level 2 (`api/`):** FastAPI backend with system metrics and clip indexing/streaming.
- [x] **Level 3 (`frontend/`):** React + TypeScript monitoring dashboard.
- [x] **Level 4 (Live View):** MediaMTX single RTSP ingest, Low-Latency HLS proxied via Nginx, and `hls.js` live view panel.
- [x] **Level 5 (Audio):** Transcode G.711 audio to AAC once via FFmpeg `tee` muxer for both recordings and live view.

## License

This project is licensed under the [MIT License](LICENSE).