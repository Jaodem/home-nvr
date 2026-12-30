import type { RecordingItem } from "../types";
import { formatBytes, formatTimestamp } from "../utils";

interface RecordingsListProps {
  recordings: RecordingItem[];
  loading: boolean;
  onPlay: (recording: RecordingItem) => void;
}

export function RecordingsList({
  recordings,
  loading,
  onPlay,
}: RecordingsListProps) {
  if (loading) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
        Loading recordings...
      </div>
    );
  }

  if (recordings.length === 0) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
        No recordings found for the current filters.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-zinc-200 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
          <tr>
            <th className="px-4 py-3">Camera</th>
            <th className="px-4 py-3">Timestamp</th>
            <th className="px-4 py-3">File</th>
            <th className="px-4 py-3">Size</th>
            <th className="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/70">
          {recordings.map((rec) => (
            <tr
              key={rec.url}
              className="transition hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
            >
              <td className="px-4 py-3 font-mono text-xs font-medium text-sky-600 dark:text-sky-400">
                {rec.camera}
              </td>
              <td className="px-4 py-3 font-mono text-xs text-zinc-800 dark:text-zinc-200">
                {formatTimestamp(rec.timestamp)}
              </td>
              <td className="px-4 py-3 font-mono text-xs text-zinc-500 dark:text-zinc-400">
                {rec.filename}
              </td>
              <td className="px-4 py-3 text-xs text-zinc-600 dark:text-zinc-300">
                {formatBytes(rec.size_bytes)}
              </td>
              <td className="px-4 py-3 text-right">
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => onPlay(rec)}
                    className="rounded bg-sky-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-sky-500"
                  >
                    Play
                  </button>
                  <a
                    href={`${rec.url}?download=true`}
                    className="rounded border border-zinc-300 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    Download
                  </a>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}