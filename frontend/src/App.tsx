import { useCallback, useEffect, useState } from "react";
import { getCameras, getHealth, getRecordings } from "./api";
import { CameraList } from "./components/CameraList";
import { HealthCards } from "./components/HealthCards";
import { RecordingsFilter } from "./components/RecordingsFilter";
import { RecordingsList } from "./components/RecordingsList";
import { VideoPlayerModal } from "./components/VideoPlayerModal";
import type { CameraStatus, HealthResponse, RecordingItem } from "./types";
import { LiveView } from "./components/LiveView";

const HEALTH_REFRESH_MS = 15000;

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem("theme");
    return saved ? saved === "dark" : true;
  });

  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [cameras, setCameras] = useState<CameraStatus[]>([]);
  const [recordings, setRecordings] = useState<RecordingItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);

  const [selectedCamera, setSelectedCamera] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [activeRecording, setActiveRecording] = useState<RecordingItem | null>(
    null,
  );

  const [loadingRecordings, setLoadingRecordings] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [isDark]);

  const loadStatus = useCallback(async () => {
    try {
      const [healthData, camerasData] = await Promise.all([
        getHealth(),
        getCameras(),
      ]);
      setHealth(healthData);
      setCameras(camerasData.cameras);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load system status",
      );
    }
  }, []);

  const loadRecordings = useCallback(async () => {
    setLoadingRecordings(true);
    try {
      const data = await getRecordings({
        camera: selectedCamera || undefined,
        date: selectedDate || undefined,
      });
      setRecordings(data.recordings);
      setTotalCount(data.count);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load recordings",
      );
    } finally {
      setLoadingRecordings(false);
    }
  }, [selectedCamera, selectedDate]);

  useEffect(() => {
    void loadStatus();
    const interval = window.setInterval(() => {
      void loadStatus();
    }, HEALTH_REFRESH_MS);
    return () => window.clearInterval(interval);
  }, [loadStatus]);

  useEffect(() => {
    void loadRecordings();
  }, [loadRecordings]);

  const handleRefresh = () => {
    void loadStatus();
    void loadRecordings();
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <header className="border-b border-zinc-200 bg-white/80 dark:border-zinc-800 dark:bg-zinc-900/60">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div>
            <h1 className="text-lg font-semibold tracking-tight">Home NVR</h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Local monitoring & recordings dashboard
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              className="rounded border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
            >
              {isDark ? "Light mode" : "Dark mode"}
            </button>
            <button
              type="button"
              onClick={handleRefresh}
              className="rounded border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
            >
              Refresh
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        {error && (
          <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200">
            {error}
          </div>
        )}

        <HealthCards health={health} />

        <CameraList
          cameras={cameras}
          selectedCamera={selectedCamera}
          onSelectCamera={setSelectedCamera}
        />

        <LiveView cameras={cameras} />

        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Recordings
          </h2>
          <RecordingsFilter
            cameras={cameras}
            selectedCamera={selectedCamera}
            selectedDate={selectedDate}
            totalCount={totalCount}
            onCameraChange={setSelectedCamera}
            onDateChange={setSelectedDate}
            onReset={() => {
              setSelectedCamera("");
              setSelectedDate("");
            }}
          />
          <RecordingsList
            recordings={recordings}
            loading={loadingRecordings}
            onPlay={setActiveRecording}
          />
        </section>
      </main>

      <VideoPlayerModal
        recording={activeRecording}
        onClose={() => setActiveRecording(null)}
      />
    </div>
  );
}