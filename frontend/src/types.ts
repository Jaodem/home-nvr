export interface SystemMetrics {
  cpu_percent: number;
  memory_total_bytes: number;
  memory_used_bytes: number;
  memory_percent: number;
}

export interface StorageMetrics {
  path: string;
  total_bytes: number;
  used_bytes: number;
  free_bytes: number;
  percent: number;
  threshold_percent: number;
}

export interface RecorderStatus {
  active: boolean;
  last_file_age_seconds: number | null;
}

export interface HealthResponse {
  status: string;
  timestamp: string;
  system: SystemMetrics;
  storage: StorageMetrics;
  recorder: RecorderStatus;
}

export interface CameraStatus {
  name: string;
  configured: boolean;
  recording_count: number;
  latest_recording: string | null;
  latest_modified_at: string | null;
}

export interface CamerasResponse {
  cameras: CameraStatus[];
}

export interface RecordingItem {
  camera: string;
  date: string;
  filename: string;
  timestamp: string;
  size_bytes: number;
  modified_at: string;
  url: string;
}

export interface RecordingsResponse {
  count: number;
  recordings: RecordingItem[];
}