import type {
  BenchmarkRequest,
  BenchmarkResponse,
  CircuitPreviewResponse,
  HealthInfo,
  SimulationRequest,
  SimulationSummary,
  SweepRequest,
  SweepResponse,
} from "../types/qkd";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

async function requestJson<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
    },
    ...options,
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`API ${response.status}: ${detail || response.statusText}`);
  }

  return (await response.json()) as T;
}

export function getHealth(): Promise<HealthInfo> {
  return requestJson<HealthInfo>("/api/health");
}

export function getDefaults(): Promise<SimulationRequest> {
  return requestJson<SimulationRequest>("/api/defaults");
}

export function getCircuitPreview(): Promise<CircuitPreviewResponse> {
  return requestJson<CircuitPreviewResponse>("/api/circuit-preview");
}

export function runSimulation(payload: SimulationRequest): Promise<SimulationSummary> {
  return requestJson<SimulationSummary>("/api/simulate", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function runSweep(payload: SweepRequest): Promise<SweepResponse> {
  return requestJson<SweepResponse>("/api/sweep", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function runBenchmark(payload: BenchmarkRequest): Promise<BenchmarkResponse> {
  return requestJson<BenchmarkResponse>("/api/benchmark", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
