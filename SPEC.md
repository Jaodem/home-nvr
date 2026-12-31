# Home NVR — Technical Specification

## 1. Overview
A lightweight, Dockerized local Network Video Recorder (NVR) and monitoring dashboard designed for low-resource Linux hardware (Debian/Ubuntu-based).

## 2. Tech Stack
- **Recorder:** Bash + FFmpeg (`-c:v copy` video passthrough, `-c:a aac` audio transcode) on Alpine Linux
- **Streaming Proxy:** MediaMTX (single RTSP ingest per camera, `_aac` relay paths for audio, Low-Latency HLS output)
- **API:** Python (FastAPI) + SQLite + `psutil`
- **Frontend:** React + Vite + TypeScript + Tailwind CSS
- **Orchestration:** Docker & Docker Compose

## 3. Data Contracts

### 3.1 Storage Layout (Recorder -> API)
Recordings are stored in the host volume mapped to `/recordings`:
`/recordings/{camera_name}/{YYYY-MM-DD}/{HH-MM-SS}.mp4`

Example: `/recordings/cam_01/2026-12-30/15-30-00.mp4`

### 3.2 Retention Policy
When disk usage on `/recordings` exceeds `MAX_DISK_USAGE_PERCENT` (default: 80%), the recorder deletes the oldest `.mp4` files chronologically until usage drops below the threshold.

### 3.3 Planned API Endpoints (API -> Frontend)
- `GET /api/health` — System status (CPU, RAM, disk usage, recorder process status)
- `GET /api/cameras` — List of configured cameras and latest recording timestamp
- `GET /api/recordings` — Filterable list of clips (`?camera=...&date=...`)
- `GET /api/recordings/{camera}/{date}/{filename}` — Stream or download a specific `.mp4` clip

### 3.4 Live Stream Proxy (MediaMTX -> Nginx -> Frontend)
- `GET /live/{stream_path}_aac/index.m3u8` — Low-Latency HLS playlist (H.264 + AAC) proxied by Nginx to MediaMTX (`http://mediamtx:8888/`).