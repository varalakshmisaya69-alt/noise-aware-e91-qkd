import { useCallback, useEffect, useState } from "react";
import { Layout } from "./components/Layout";
import { AssumptionsPage } from "./pages/AssumptionsPage";
import { BenchmarkPage } from "./pages/BenchmarkPage";
import { ComparisonPage } from "./pages/ComparisonPage";
import { HomeDashboard } from "./pages/HomeDashboard";
import { MethodologyPage } from "./pages/MethodologyPage";
import { ResultsGraphsPage } from "./pages/ResultsGraphsPage";
import { SimulatorPage } from "./pages/SimulatorPage";
import { getCircuitPreview, getHealth, runSimulation } from "./services/api";
import type {
  CircuitPreviewResponse,
  HealthInfo,
  PageId,
  SimulationRequest,
  SimulationSummary,
} from "./types/qkd";

const INITIAL_CONFIG: SimulationRequest = {
  num_pairs: 5000,
  noise_level: 0.04,
  attack_probability: 0.30,
  seed: 2026,
  fixed_threshold: 0.11,
  calibration_pairs: 1000,
};

export function App() {
  const [activePage, setActivePage] = useState<PageId>("home");
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [config, setConfig] = useState<SimulationRequest>(INITIAL_CONFIG);
  const [simulation, setSimulation] = useState<SimulationSummary | null>(null);
  const [circuitPreview, setCircuitPreview] = useState<CircuitPreviewResponse | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  const executeSimulation = useCallback(async (req: SimulationRequest) => {
    setConfig(req);
    setIsSimulating(true);
    setBackendError(null);
    try {
      const result = await runSimulation(req);
      setSimulation(result);
    } catch (err) {
      setBackendError(err instanceof Error ? err.message : "Simulation failed");
    } finally {
      setIsSimulating(false);
    }
  }, []);

  const initializeBackend = useCallback(async () => {
    setBackendError(null);
    try {
      const [h, preview] = await Promise.all([getHealth(), getCircuitPreview()]);
      setHealth(h);
      setCircuitPreview(preview);
      await executeSimulation(INITIAL_CONFIG);
    } catch (err) {
      setHealth(null);
      setBackendError(err instanceof Error ? err.message : "Failed to reach FastAPI backend");
    }
  }, [executeSimulation]);

  useEffect(() => {
    void initializeBackend();
  }, [initializeBackend]);

  return (
    <Layout
      activePage={activePage}
      onNavigate={setActivePage}
      health={health}
      backendError={backendError}
      config={config}
      isSimulating={isSimulating}
      onRetryHealth={() => void initializeBackend()}
    >
      {activePage === "home" && (
        <HomeDashboard
          health={health}
          config={config}
          simulation={simulation}
          isSimulating={isSimulating}
          onRunDefault={() => void executeSimulation(config)}
          onNavigate={setActivePage}
        />
      )}
      {activePage === "simulator" && (
        <SimulatorPage
          config={config}
          simulation={simulation}
          circuitPreview={circuitPreview}
          isSimulating={isSimulating}
          onRunSimulation={(req) => void executeSimulation(req)}
        />
      )}
      {activePage === "results" && (
        <ResultsGraphsPage config={config} simulation={simulation} />
      )}
      {activePage === "comparison" && (
        <ComparisonPage config={config} simulation={simulation} />
      )}
      {activePage === "benchmark" && <BenchmarkPage config={config} />}
      {activePage === "methodology" && (
        <MethodologyPage circuitPreview={circuitPreview} />
      )}
      {activePage === "assumptions" && <AssumptionsPage />}
    </Layout>
  );
}

export default App;
