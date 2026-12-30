import type {
  CamerasResponse,
  HealthResponse,
  RecordingsResponse,
} from "./types";

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Request failed (${response.status}): ${url}`);
  }
  return (await response.json()) as T;
}

export function getHealth(): Promise<HealthResponse> {
  return fetchJson<HealthResponse>("/api/health");
}

export function getCameras(): Promise<CamerasResponse> {
  return fetchJson<CamerasResponse>("/api/cameras");
}

export function getRecordings(params: {
  camera?: string;
  date?: string;
}): Promise<RecordingsResponse> {
  const search = new URLSearchParams();
  if (params.camera) {
    search.set("camera", params.camera);
  }
  if (params.date) {
    search.set("date", params.date);
  }
  const query = search.toString();
  const url = query ? `/api/recordings?${query}` : "/api/recordings";
  return fetchJson<RecordingsResponse>(url);
}