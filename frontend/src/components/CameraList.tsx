import type { CameraStatus } from "../types";
import { formatTimestamp } from "../utils";

interface CameraListProps {
  cameras: CameraStatus[];
  selectedCamera: string;
  onSelectCamera: (camera: string) => void;
}

export function CameraList({
  cameras,
  selectedCamera,
  onSelectCamera,
}: CameraListProps) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Cameras
        </h2>
        {selectedCamera && (
          <button
            type="button"
            onClick={() => onSelectCamera("")}
            className="text-xs text-sky-600 hover:text-sky-500 dark:text-sky-400 dark:hover:text-sky-300"
          >
            Show all
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cameras.map((cam) => {
          const isSelected = selectedCamera === cam.name;
          return (
            <button
              key={cam.name}
              type="button"
              onClick={() => onSelectCamera(isSelected ? "" : cam.name)}
              className={`rounded-lg border p-4 text-left transition ${
                isSelected
                  ? "border-sky-500 bg-sky-50 dark:bg-sky-950/30"
                  : "border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {cam.name}
                </span>
                <span className="rounded bg-zinc-100 px-2 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                  {cam.recording_count} clips
                </span>
              </div>
              <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                Latest: {formatTimestamp(cam.latest_recording)}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}