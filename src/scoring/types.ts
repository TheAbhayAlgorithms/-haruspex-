import type { AnalyzerId, EffortEstimate, Finding, Severity } from '../core/types.js';

/**
 * Built-in scoring categories matching Haruspex's core analyzers.
 */
export type ScoreCategory = 'git' | 'deps' | 'code' | 'secrets';

/**
 * Penalty weight per finding severity level.
 */
export type SeverityWeights = Record<Severity, number>;

/**
 * Relative effort cost per remediation effort estimate.
 */
export type EffortCostTable = Record<EffortEstimate, number>;

/**
 * Relative importance weight per scoring category.
 */
export type CategoryWeights = Record<ScoreCategory, number>;

/**
 * Health score breakdown for a single analyzer category.
 */
export interface CategoryScore {
  category: ScoreCategory;
  score: number;
  weight: number;
  findingCount: number;
  penalty: number;
  countsBySeverity: Record<Severity, number>;
}

/**
 * Overall 0-100 repository health score report.
 */
export interface HealthScoreReport {
  overallScore: number;
  categories: Record<ScoreCategory, CategoryScore>;
  totalFindings: number;
  countsBySeverity: Record<Severity, number>;
}

/**
 * A finding annotated with its computed "fix first" priority score (`impact / effort`).
 */
export interface RankedFinding {
  finding: Finding;
  impact: number;
  effortCost: number;
  priorityScore: number;
}

/**
 * A single suppressed legacy finding entry stored in a baseline file.
 */
export interface BaselineEntry {
  fingerprint: string;
  id: string;
  analyzer: AnalyzerId;
  severity: Severity;
  file?: string;
  line?: number;
  message: string;
}

/**
 * Persisted `.haruspex/baseline.json` file schema.
 */
export interface BaselineFile {
  version: 1;
  createdAt: string;
  entries: BaselineEntry[];
}

/**
 * Result of applying a baseline to a list of findings.
 */
export interface BaselineFilterResult {
  activeFindings: Finding[];
  suppressedFindings: Finding[];
}

/**
 * Persisted point-in-time audit snapshot in `.haruspex/history.json`.
 */
export interface HistorySnapshot {
  timestamp: string;
  commitHash?: string;
  overallScore: number;
  categoryScores: Record<ScoreCategory, number>;
  totalFindings: number;
  countsBySeverity: Record<Severity, number>;
  fingerprints: string[];
}

/**
 * Persisted history file wrapper.
 */
export interface HistoryFile {
  version: 1;
  snapshots: HistorySnapshot[];
}

/**
 * Comparison between the current snapshot and a previous snapshot.
 */
export interface TrendDelta {
  previousTimestamp: string;
  currentTimestamp: string;
  overallDelta: number;
  categoryDeltas: Record<ScoreCategory, number>;
  newFindingCount: number;
  resolvedFindingCount: number;
  regressedCategories: ScoreCategory[];
  isRegression: boolean;
}

/**
 * Configurable threshold policy for pass/fail and regression checks.
 */
export interface ThresholdPolicy {
  minScore?: number;
  failOn?: Severity | 'none';
  maxScoreDrop?: number;
  categoryMinScores?: Partial<Record<ScoreCategory, number>>;
}

/**
 * Outcome of evaluating a health score report and findings against thresholds.
 */
export interface ThresholdEvaluation {
  passed: boolean;
  reasons: string[];
}
