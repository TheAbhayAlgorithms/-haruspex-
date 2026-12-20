import type { Finding } from '../core/types.js';

import type { EffortCostTable, RankedFinding, SeverityWeights } from './types.js';
import {
  DEFAULT_EFFORT_COSTS,
  DEFAULT_SEVERITY_WEIGHTS,
  getEffortCost,
  getSeverityWeight,
} from './weights.js';

/**
 * Options for ranking findings by remediation impact-to-effort ratio.
 */
export interface PriorityRankingOptions {
  severityWeights?: SeverityWeights;
  effortCosts?: EffortCostTable;
}

/**
 * Ranks findings in descending "fix first" order using `impact / effortCost`.
 */
export function rankFixFirstFindings(
  findings: readonly Finding[],
  options: PriorityRankingOptions = {},
): RankedFinding[] {
  const severityWeights = options.severityWeights ?? DEFAULT_SEVERITY_WEIGHTS;
  const effortCosts = options.effortCosts ?? DEFAULT_EFFORT_COSTS;

  const ranked = findings.map((finding): RankedFinding => {
    const impact = getSeverityWeight(finding.severity, severityWeights);
    const effortCost = Math.max(1, getEffortCost(finding.effort, effortCosts));
    const priorityScore = Math.round((impact / effortCost) * 100) / 100;

    return {
      finding,
      impact,
      effortCost,
      priorityScore,
    };
  });

  ranked.sort((a, b) => {
    if (b.priorityScore !== a.priorityScore) {
      return b.priorityScore - a.priorityScore;
    }
    if (b.impact !== a.impact) {
      return b.impact - a.impact;
    }
    const idCmp = a.finding.id.localeCompare(b.finding.id);
    if (idCmp !== 0) {
      return idCmp;
    }
    return (a.finding.file ?? '').localeCompare(b.finding.file ?? '');
  });

  return ranked;
}

/**
 * Returns the top `limit` highest-priority findings to fix first.
 */
export function getTopPriorityFindings(
  findings: readonly Finding[],
  limit = 10,
  options: PriorityRankingOptions = {},
): RankedFinding[] {
  if (limit <= 0) {
    return [];
  }
  return rankFixFirstFindings(findings, options).slice(0, limit);
}
