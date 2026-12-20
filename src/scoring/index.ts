import type { Finding } from '../core/types.js';

import { applyBaseline, loadBaseline } from './baseline.js';
import { calculateHealthScore, type ScoreCalculatorOptions } from './calculator.js';
import { appendSnapshot, createHistorySnapshot, loadHistory } from './history.js';
import {
  getTopPriorityFindings,
  rankFixFirstFindings,
  type PriorityRankingOptions,
} from './priority.js';
import { evaluateThresholds } from './thresholds.js';
import { computeTrendDelta } from './trends.js';
import type {
  BaselineFilterResult,
  HealthScoreReport,
  HistorySnapshot,
  RankedFinding,
  ThresholdEvaluation,
  ThresholdPolicy,
  TrendDelta,
} from './types.js';

export * from './baseline.js';
export * from './calculator.js';
export * from './history.js';
export * from './priority.js';
export * from './thresholds.js';
export * from './trends.js';
export * from './types.js';
export * from './weights.js';

/**
 * Options for running the end-to-end scoring, baseline, trend, and threshold pipeline.
 */
export interface ScoreAuditOptions {
  rootDir: string;
  baselinePath?: string;
  historyPath?: string;
  saveSnapshot?: boolean;
  commitHash?: string;
  timestamp?: string;
  topLimit?: number;
  calculator?: ScoreCalculatorOptions;
  ranking?: PriorityRankingOptions;
  thresholds?: ThresholdPolicy;
}

/**
 * Complete scored audit result consumed by reporters and CLI commands.
 */
export interface ScoredAuditResult {
  report: HealthScoreReport;
  baseline: BaselineFilterResult;
  rankedFindings: RankedFinding[];
  topFixFirst: RankedFinding[];
  snapshot: HistorySnapshot;
  trend?: TrendDelta;
  thresholdEvaluation: ThresholdEvaluation;
}

/**
 * Runs baseline filtering, 0-100 scoring, fix-first ranking, history/trend
 * comparison, and threshold evaluation for a repository audit.
 */
export async function scoreAuditFindings(
  findings: readonly Finding[],
  options: ScoreAuditOptions,
): Promise<ScoredAuditResult> {
  const baselineFile = await loadBaseline(options.rootDir, options.baselinePath);
  const baseline = applyBaseline(findings, baselineFile);

  const report = calculateHealthScore(baseline.activeFindings, options.calculator);
  const rankedFindings = rankFixFirstFindings(baseline.activeFindings, options.ranking);
  const topFixFirst = getTopPriorityFindings(
    baseline.activeFindings,
    options.topLimit ?? 10,
    options.ranking,
  );

  const snapshot = createHistorySnapshot(report, baseline.activeFindings, {
    ...(options.timestamp ? { timestamp: options.timestamp } : {}),
    ...(options.commitHash ? { commitHash: options.commitHash } : {}),
  });

  const history = await loadHistory(options.rootDir, options.historyPath);
  const previousSnapshot = history.snapshots[history.snapshots.length - 1];
  const trend = previousSnapshot ? computeTrendDelta(previousSnapshot, snapshot) : undefined;

  if (options.saveSnapshot) {
    await appendSnapshot(options.rootDir, snapshot, {
      ...(options.historyPath ? { historyPath: options.historyPath } : {}),
    });
  }

  const thresholdEvaluation = evaluateThresholds(
    report,
    baseline.activeFindings,
    options.thresholds ?? {},
    trend,
  );

  return {
    report,
    baseline,
    rankedFindings,
    topFixFirst,
    snapshot,
    ...(trend ? { trend } : {}),
    thresholdEvaluation,
  };
}
