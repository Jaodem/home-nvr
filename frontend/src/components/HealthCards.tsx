import type { HealthResponse } from "../types";
import { formatAge, formatBytes } from "../utils";

interface HealthCardsProps {
  health: HealthResponse | null;
}

export function HealthCards({ health }: HealthCardsProps) {
  if (!health) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
          />
        ))}
      </div>
    );
  }

  const storageWarning =
    health.storage.percent >= health.storage.threshold_percent;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Recorder
        </p>
        <div className="mt-2 flex items-center gap-2">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              health.recorder.active ? "bg-emerald-500" : "bg-red-500"
            }`}
          />
          <span className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            {health.recorder.active ? "Active" : "Inactive"}
          </span>
        </div>
        <p className="mt-1 text-xs text-zinc-500">
          Last clip: {formatAge(health.recorder.last_file_age_seconds)}
        </p>
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Storage
        </p>
        <div className="mt-2 flex items-baseline justify-between">
          <span
            className={`text-lg font-semibold ${
              storageWarning
                ? "text-amber-600 dark:text-amber-400"
                : "text-zinc-900 dark:text-zinc-100"
            }`}
          >
            {health.storage.percent.toFixed(1)}%
          </span>
          <span className="text-xs text-zinc-500">
            Limit {health.storage.threshold_percent}%
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
          <div
            className={`h-full transition-all ${
              storageWarning ? "bg-amber-500" : "bg-sky-500"
            }`}
            style={{ width: `${Math.min(health.storage.percent, 100)}%` }}
          />
        </div>
        <p className="mt-1.5 text-xs text-zinc-500">
          {formatBytes(health.storage.used_bytes)} /{" "}
          {formatBytes(health.storage.total_bytes)}
        </p>
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          CPU Usage
        </p>
        <p className="mt-2 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
          {health.system.cpu_percent.toFixed(1)}%
        </p>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
          <div
            className="h-full bg-emerald-500 transition-all"
            style={{ width: `${Math.min(health.system.cpu_percent, 100)}%` }}
          />
        </div>
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Memory
        </p>
        <p className="mt-2 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
          {health.system.memory_percent.toFixed(1)}%
        </p>
        <p className="mt-1 text-xs text-zinc-500">
          {formatBytes(health.system.memory_used_bytes)} /{" "}
          {formatBytes(health.system.memory_total_bytes)}
        </p>
      </div>
    </div>
  );
}