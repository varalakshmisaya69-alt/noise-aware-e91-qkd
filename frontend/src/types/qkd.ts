export type PageId =
  | "home"
  | "simulator"
  | "results"
  | "comparison"
  | "benchmark"
  | "methodology"
  | "assumptions";

export interface HealthInfo {
  status: string;
  project: string;
  qiskit_version: string;
  qiskit_aer_version: string;
  hardware_claim: string;
}

export interface SimulationRequest {
  num_pairs: number;
  noise_level: number;
  attack_probability: number;
  seed: number;
  fixed_threshold: number;
  calibration_pairs: number;
}

export interface BasisStats {
  pair_label: string;
  alice_angle_deg: number;
  bob_angle_deg: number;
  total_pairs: number;
  matched_bits: number;
  mismatched_bits: number;
  correlation: number;
}

export interface CHSHResult {
  e_a1_b1: number;
  e_a1_b3: number;
  e_a3_b1: number;
  e_a3_b3: number;
  s_value: number;
  classical_bound: number;
  quantum_bound: number;
  expected_noisy_s: number;
  bell_violated: boolean;
  bell_degradation: number;
  counts_per_pair: Record<string, number>;
}

export interface QBERResult {
  qber: number;
  qber_percent: number;
  sifted_key_length: number;
  error_bits: number;
  raw_key_match_rate: number;
  std_error: number;
  key_rate_fraction: number;
  sifted_pair_counts: Record<string, number>;
}

export interface DetectorDecision {
  method: "fixed" | "adaptive";
  attack_detected: boolean;
  key_accepted: boolean;
  threshold_used: number;
  threshold_percent: number;
  observed_qber: number;
  observed_qber_percent: number;
  baseline_qber: number | null;
  baseline_qber_percent: number | null;
  excess_qber: number | null;
  chsh_s: number;
  expected_chsh_s: number;
  anomaly_score: number;
  confidence_level: string;
  reason: string;
}

export interface NoiseBaselineReport {
  measured_baseline_qber: number;
  measured_baseline_qber_percent: number;
  measured_baseline_chsh: number;
  theoretical_baseline_qber: number;
  statistical_margin: number;
  adaptive_threshold: number;
  adaptive_threshold_percent: number;
  calibration_pairs_used: number;
}

export interface SimulationSummary {
  config: SimulationRequest;
  execution_time_ms: number;
  simulator_backend: string;
  total_pairs: number;
  attacked_pairs_count: number;
  effective_attack_rate: number;
  qber_metrics: QBERResult;
  chsh_metrics: CHSHResult;
  noise_baseline: NoiseBaselineReport;
  fixed_detection: DetectorDecision;
  adaptive_detection: DetectorDecision;
  basis_breakdown: BasisStats[];
  sample_sifted_bits: {
    alice: string;
    bob: string;
    mismatch_mask: string;
  };
  circuit_summary: {
    num_qubits?: number;
    num_clbits?: number;
    depth?: number;
    ops?: Record<string, number>;
    num_circuit_batches?: number;
  };
}

export interface SweepRequest {
  sweep_type: "noise" | "attack";
  num_pairs: number;
  fixed_noise_level: number;
  fixed_attack_probability: number;
  seed: number;
  fixed_threshold: number;
  points: number;
}

export interface SweepPoint {
  parameter_value: number;
  parameter_percent: number;
  qber_percent: number;
  baseline_qber_percent: number;
  adaptive_threshold_percent: number;
  fixed_threshold_percent: number;
  chsh_s: number;
  expected_chsh_s: number;
  fixed_detected: boolean;
  adaptive_detected: boolean;
  sifted_key_length: number;
}

export interface SweepResponse {
  sweep_type: "noise" | "attack";
  fixed_noise_level: number;
  fixed_attack_probability: number;
  num_pairs: number;
  seed: number;
  execution_time_ms: number;
  points: SweepPoint[];
}

export interface BenchmarkRequest {
  runs_per_scenario: number;
  num_pairs: number;
  base_seed: number;
  fixed_threshold: number;
}

export interface ConfusionMatrix {
  tp: number;
  fp: number;
  tn: number;
  fn: number;
}

export interface ClassifierMetrics {
  method: "fixed" | "adaptive";
  accuracy: number;
  precision: number;
  recall: number;
  f1_score: number;
  false_positive_rate: number;
  false_negative_rate: number;
  confusion_matrix: ConfusionMatrix;
}

export interface BenchmarkRunRecord {
  run_index: number;
  scenario_name: string;
  noise_level: number;
  attack_probability: number;
  ground_truth_attack: boolean;
  seed: number;
  qber_percent: number;
  baseline_qber_percent: number;
  adaptive_threshold_percent: number;
  chsh_s: number;
  fixed_detected: boolean;
  adaptive_detected: boolean;
  fixed_correct: boolean;
  adaptive_correct: boolean;
}

export interface ScenarioSummaryRow {
  scenario_name: string;
  noise_percent: number;
  attack_percent: number;
  ground_truth: string;
  avg_qber_percent: number;
  avg_chsh_s: number;
  fixed_accuracy_percent: number;
  adaptive_accuracy_percent: number;
}

export interface BenchmarkResponse {
  total_runs: number;
  num_pairs_per_run: number;
  base_seed: number;
  execution_time_ms: number;
  fixed_metrics: ClassifierMetrics;
  adaptive_metrics: ClassifierMetrics;
  scenario_summary: ScenarioSummaryRow[];
  runs: BenchmarkRunRecord[];
}

export interface CircuitPreviewResponse {
  entangled_circuit_diagram: string;
  intercept_resend_circuit_diagram: string;
  openqasm3_entangled: string;
  alice_angles_deg: Record<string, number>;
  bob_angles_deg: Record<string, number>;
  sifted_basis_pairs: string[][];
  chsh_basis_pairs: string[][];
}
