import { SEVERITY_LEVELS, type Finding, type Severity } from '../core/types.js';

import { detectRegressions } from './trends.js';
import type {
  HealthScoreReport,
  ScoreCategory,
  ThresholdEvaluation,
  ThresholdPolicy,
  TrendDelta,
} from './types.js';

function severityIndex(severity: Severity): number {
  return SEVERITY_LEVELS.indexOf(severity);
}

/**
 * Evaluates a health score report, active findings, and optional trend delta
 * against configurable threshold policies.
 */
export function evaluateThresholds(
  report: HealthScoreReport,
  findings: readonly Finding[],
  policy: ThresholdPolicy,
  trendDelta?: TrendDelta,
): ThresholdEvaluation {
  const reasons: string[] = [];

  if (policy.minScore !== undefined && report.overallScore < policy.minScore) {
    reasons.push(
      `Overall health score ${report.overallScore} is below minimum threshold ${policy.minScore}.`,
    );
  }

  if (policy.categoryMinScores) {
    for (const [category, minCategoryScore] of Object.entries(policy.categoryMinScores) as Array<
      [ScoreCategory, number | undefined]
    >) {
      if (minCategoryScore === undefined) {
        continue;
      }
      const actualScore = report.categories[category].score;
      if (actualScore < minCategoryScore) {
        reasons.push(
          `Category "${category}" score ${actualScore} is below minimum threshold ${minCategoryScore}.`,
        );
      }
    }
  }

  if (policy.failOn && policy.failOn !== 'none') {
    const thresholdIdx = severityIndex(policy.failOn);
    const matching = findings.filter((finding) => severityIndex(finding.severity) >= thresholdIdx);
    if (matching.length > 0) {
      reasons.push(`Found ${matching.length} finding(s) at or above severity "${policy.failOn}".`);
    }
  }

  if (trendDelta && policy.maxScoreDrop !== undefined) {
    reasons.push(...detectRegressions(trendDelta, policy.maxScoreDrop));
  }

  return {
    passed: reasons.length === 0,
    reasons,
  };
}
