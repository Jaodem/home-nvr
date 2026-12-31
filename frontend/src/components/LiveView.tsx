import Hls from "hls.js";
import { useEffect, useRef, useState } from "react";
import type { CameraStatus } from "../types";

interface LiveStreamCardProps {
  cameraName: string;
}

type StreamState = "connecting" | "live" | "error";

function LiveStreamCard({ cameraName }: LiveStreamCardProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [status, setStatus] = useState<StreamState>("connecting");
  const [retryKey, setRetryKey] = useState(0);

  const streamPath = `${cameraName.replace(/_/g, "")}_aac`;
  const streamUrl = `/live/${encodeURIComponent(streamPath)}/index.m3u8`;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    setStatus("connecting");
    let hls: Hls | null = null;

    if (Hls.isSupported()) {
      hls = new Hls({
        lowLatencyMode: true,
        liveSyncDurationCount: 2,
        liveMaxLatencyDurationCount: 4,
      });

      hls.loadSource(streamUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        void video.play().catch(() => {
          // Autoplay might be blocked if browser policies restrict it
        });
        setStatus("live");
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          setStatus("error");
          hls?.destroy();
          hls = null;
        }
      });
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = streamUrl;
      const handleLoaded = () => {
        void video.play().catch(() => {});
        setStatus("live");
      };
      const handleError = () => setStatus("error");

      video.addEventListener("loadedmetadata", handleLoaded);
      video.addEventListener("error", handleError);

      return () => {
        video.removeEventListener("loadedmetadata", handleLoaded);
        video.removeEventListener("error", handleError);
      };
    } else {
      setStatus("error");
    }

    return () => {
      if (hls) {
        hls.destroy();
      }
    };
  }, [streamUrl, retryKey]);

  const badgeStyles: Record<StreamState, string> = {
    connecting:
      "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    live: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    error: "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300",
  };

  const badgeLabels: Record<StreamState, string> = {
    connecting: "Connecting...",
    live: "LIVE",
    error: "Offline",
  };

  return (
    <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center justify-between border-b border-zinc-200 px-3 py-2 dark:border-zinc-800">
        <span className="font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100">
          {cameraName}
        </span>
        <div className="flex items-center gap-2">
          {status === "error" && (
            <button
              type="button"
              onClick={() => setRetryKey((k) => k + 1)}
              className="text-xs text-sky-600 hover:text-sky-500 dark:text-sky-400 dark:hover:text-sky-300"
            >
              Retry
            </button>
          )}
          <span
            className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${badgeStyles[status]}`}
          >
            {badgeLabels[status]}
          </span>
        </div>
      </div>

      <div className="relative aspect-video bg-zinc-950">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          controls
          className="h-full w-full object-contain"
        />
        {status === "error" && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-zinc-950/80 text-xs text-zinc-400">
            Stream unavailable
          </div>
        )}
      </div>
    </div>
  );
}

interface LiveViewProps {
  cameras: CameraStatus[];
}

export function LiveView({ cameras }: LiveViewProps) {
  if (cameras.length === 0) {
    return null;
  }

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
        Live View
      </h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {cameras.map((cam) => (
          <LiveStreamCard key={cam.name} cameraName={cam.name} />
        ))}
      </div>
    </section>
  );
}