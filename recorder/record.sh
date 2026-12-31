#!/usr/bin/env bash
set -euo pipefail

RECORDINGS_DIR="/recordings"
SEGMENT_DURATION_SEC="${SEGMENT_DURATION_SEC:-900}"
RECONNECT_DELAY_SECONDS=5
USE_MEDIAMTX="${USE_MEDIAMTX:-false}"
MEDIAMTX_RTSP_HOST="${MEDIAMTX_RTSP_HOST:-mediamtx:8554}"

PIDS=()

cleanup_and_exit() {
    echo "[recorder] Shutdown signal received. Stopping all processes..."
    for pid in "${PIDS[@]}"; do
        kill -TERM "$pid" 2>/dev/null || true
    done
    wait
    exit 0
}

trap cleanup_and_exit SIGINT SIGTERM

record_camera() {
    local cam_name="$1"
    local rtsp_url="$2"
    local cam_dir="${RECORDINGS_DIR}/${cam_name}"
    local mtx_path="${cam_name//_/}"
    local aac_publish_url="rtsp://${MEDIAMTX_RTSP_HOST}/${mtx_path}_aac"

    mkdir -p "$cam_dir"
    echo "[recorder:${cam_name}] Starting stream loop (segment=${SEGMENT_DURATION_SEC}s)"

    while true; do
        # Pre-create today's and tomorrow's directories so -strftime never fails at midnight
        mkdir -p "${cam_dir}/$(date +%Y-%m-%d)" "${cam_dir}/$(date -d tomorrow +%Y-%m-%d)"

        echo "[recorder:${cam_name}] Connecting to RTSP stream..."
        if [ "$USE_MEDIAMTX" = "true" ]; then
            ffmpeg -hide_banner -loglevel warning \
                -fflags +genpts \
                -use_wallclock_as_timestamps 1 \
                -rtsp_transport tcp \
                -i "$rtsp_url" \
                -map 0:v:0 -map 0:a:0 \
                -c:v copy \
                -c:a aac \
                -b:a 64k \
                -f tee \
                "[f=segment:segment_time=${SEGMENT_DURATION_SEC}:segment_format=mp4:segment_atclocktime=1:reset_timestamps=1:strftime=1]${cam_dir}/%Y-%m-%d/%H-%M-%S.mp4|[f=rtsp:rtsp_transport=tcp]${aac_publish_url}" \
                || echo "[recorder:${cam_name}] FFmpeg exited with status $?"
        else
            ffmpeg -hide_banner -loglevel warning \
                -fflags +genpts \
                -use_wallclock_as_timestamps 1 \
                -rtsp_transport tcp \
                -i "$rtsp_url" \
                -c:v copy \
                -c:a aac \
                -b:a 64k \
                -f segment \
                -segment_time "$SEGMENT_DURATION_SEC" \
                -segment_format mp4 \
                -segment_atclocktime 1 \
                -reset_timestamps 1 \
                -strftime 1 \
                "${cam_dir}/%Y-%m-%d/%H-%M-%S.mp4" \
                || echo "[recorder:${cam_name}] FFmpeg exited with status $?"
        fi

        echo "[recorder:${cam_name}] Stream disconnected. Reconnecting in ${RECONNECT_DELAY_SECONDS}s..."
        sleep "$RECONNECT_DELAY_SECONDS"
    done
}

# Start disk retention monitor in background
/app/cleanup.sh &
PIDS+=($!)

# Discover all CAM_XX_NAME / CAM_XX_RTSP_URL pairs from environment
FOUND_CAMERAS=0
for name_var in $(compgen -v | grep -E '^CAM_[0-9]+_NAME$' | sort); do
    prefix="${name_var%_NAME}"
    url_var="${prefix}_RTSP_URL"

    cam_name="${!name_var:-}"
    rtsp_url="${!url_var:-}"

    if [ -z "$cam_name" ] || [ -z "$rtsp_url" ]; then
        echo "[recorder] WARNING: Incomplete config for ${prefix}, skipping." >&2
        continue
    fi

    if [ "$USE_MEDIAMTX" = "true" ]; then
        mtx_path="${cam_name//_/}"
        source_url="rtsp://${MEDIAMTX_RTSP_HOST}/${mtx_path}"
        echo "[recorder:${cam_name}] Using MediaMTX relay: ${source_url}"
    else
        source_url="$rtsp_url"
    fi

    record_camera "$cam_name" "$source_url" &
    PIDS+=($!)
    FOUND_CAMERAS=$((FOUND_CAMERAS + 1))
done

if [ "$FOUND_CAMERAS" -eq 0 ]; then
    echo "[recorder] ERROR: No valid CAM_XX_NAME / CAM_XX_RTSP_URL variables found." >&2
    exit 1
fi

wait