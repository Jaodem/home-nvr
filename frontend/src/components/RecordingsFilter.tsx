import type { CameraStatus } from "../types";

interface RecordingsFilterProps {
  cameras: CameraStatus[];
  selectedCamera: string;
  selectedDate: string;
  totalCount: number;
  onCameraChange: (value: string) => void;
  onDateChange: (value: string) => void;
  onReset: () => void;
}

export function RecordingsFilter({
  cameras,
  selectedCamera,
  selectedDate,
  totalCount,
  onCameraChange,
  onDateChange,
  onReset,
}: RecordingsFilterProps) {
  const hasFilters = Boolean(selectedCamera || selectedDate);

  return (
    <div className="flex flex-wrap items-end justify-between gap-4 rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-wrap items-end gap-4">
        <label className="flex flex-col gap-1 text-xs text-zinc-500 dark:text-zinc-400">
          Camera
          <select
            value={selectedCamera}
            onChange={(e) => onCameraChange(e.target.value)}
            className="rounded border border-zinc-300 bg-zinc-50 px-3 py-1.5 text-sm text-zinc-900 focus:border-sky-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          >
            <option value="">All cameras</option>
            {cameras.map((cam) => (
              <option key={cam.name} value={cam.name}>
                {cam.name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs text-zinc-500 dark:text-zinc-400">
          Date
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => onDateChange(e.target.value)}
            className="rounded border border-zinc-300 bg-zinc-50 px-3 py-1.5 text-sm text-zinc-900 focus:border-sky-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:scheme-dark"
          />
        </label>

        {hasFilters && (
          <button
            type="button"
            onClick={onReset}
            className="rounded border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Clear filters
          </button>
        )}
      </div>

      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        Showing{" "}
        <span className="font-semibold text-zinc-900 dark:text-zinc-200">
          {totalCount}
        </span>{" "}
        {totalCount === 1 ? "clip" : "clips"}
      </p>
    </div>
  );
}