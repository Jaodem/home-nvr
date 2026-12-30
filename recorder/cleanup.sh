#!/usr/bin/env bash
set -euo pipefail

RECORDINGS_DIR="/recordings"
MAX_DISK_USAGE_PERCENT="${MAX_DISK_USAGE_PERCENT:-80}"
CLEANUP_INTERVAL_SECONDS=300

get_disk_usage() {
    df -P "$RECORDINGS_DIR" | awk 'NR==2 {gsub(/%/, "", $5); print $5}'
}

cleanup_oldest_files() {
    local current_usage
    current_usage="$(get_disk_usage)"

    while [ "$current_usage" -gt "$MAX_DISK_USAGE_PERCENT" ]; do
        local oldest_file
        oldest_file="$(find "$RECORDINGS_DIR" -type f -name '*.mp4' -printf '%T@ %p\n' 2>/dev/null | sort -n | head -n 1 | cut -d' ' -f2-)"

        if [ -z "$oldest_file" ]; then
            echo "[cleanup] Disk usage is ${current_usage}% (> ${MAX_DISK_USAGE_PERCENT}%), but no .mp4 files found to delete."
            break
        fi

        echo "[cleanup] Disk usage at ${current_usage}% (> ${MAX_DISK_USAGE_PERCENT}%). Removing: $oldest_file"
        rm -f "$oldest_file"

        # Remove empty date directories while preserving camera root directories
        find "$RECORDINGS_DIR" -mindepth 2 -type d -empty -delete 2>/dev/null || true

        current_usage="$(get_disk_usage)"
    done
}

echo "[cleanup] Started retention monitor (max=${MAX_DISK_USAGE_PERCENT}%, interval=${CLEANUP_INTERVAL_SECONDS}s)"

while true; do
    cleanup_oldest_files
    sleep "$CLEANUP_INTERVAL_SECONDS"
done