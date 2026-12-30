import { useEffect } from "react";
import type { RecordingItem } from "../types";
import { formatBytes, formatTimestamp } from "../utils";

interface VideoPlayerModalProps {
  recording: RecordingItem | null;
  onClose: () => void;
}

export function VideoPlayerModal({
  recording,
  onClose,
}: VideoPlayerModalProps) {
  useEffect(() => {
    if (!recording) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [recording, onClose]);

  if (!recording) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 dark:bg-black/80"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl overflow-hidden rounded-lg border border-zinc-300 bg-white shadow-2xl dark:border-zinc-700 dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
          <div>
            <h3 className="font-mono text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {recording.camera} — {formatTimestamp(recording.timestamp)}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {recording.filename} ({formatBytes(recording.size_bytes)})
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={`${recording.url}?download=true`}
              className="rounded border border-zinc-300 px-3 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              Download
            </a>
            <button
              type="button"
              onClick={onClose}
              className="rounded bg-zinc-200 px-3 py-1 text-xs font-medium text-zinc-800 hover:bg-zinc-300 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
            >
              Close
            </button>
          </div>
        </div>

        <div className="bg-black">
          <video
            key={recording.url}
            src={recording.url}
            controls
            autoPlay
            className="max-h-[75vh] w-full"
          />
        </div>
      </div>
    </div>
  );
}