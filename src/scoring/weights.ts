import type { EffortEstimate, Severity } from '../core/types.js';

import type { CategoryWeights, EffortCostTable, ScoreCategory, SeverityWeights } from './types.js';

/**
 * Default penalty points deducted per finding severity level.
 */
export const DEFAULT_SEVERITY_WEIGHTS: SeverityWeights = {
  info: 0.5,
  low: 2,
  medium: 5,
  high: 12,
  critical: 25,
};

/**
 * Default relative remediation effort cost per effort estimate.
 */
export const DEFAULT_EFFORT_COSTS: EffortCostTable = {
  trivial: 1,
  small: 2,
  medium: 4,
  large: 8,
};

/**
 * Default category importance weights used when combining category scores
 * into an overall 0-100 health score.
 */
export const DEFAULT_CATEGORY_WEIGHTS: CategoryWeights = {
  git: 0.2,
  deps: 0.25,
  code: 0.3,
  secrets: 0.25,
};

/**
 * Returns the configured penalty weight for a {@link Severity}.
 */
export function getSeverityWeight(
  severity: Severity,
  weights: SeverityWeights = DEFAULT_SEVERITY_WEIGHTS,
): number {
  return weights[severity];
}

/**
 * Returns the configured effort cost for an {@link EffortEstimate}.
 */
export function getEffortCost(
  effort: EffortEstimate,
  costs: EffortCostTable = DEFAULT_EFFORT_COSTS,
): number {
  return costs[effort];
}

/**
 * Resolves and normalizes category weights so they sum to 1.0.
 */
export function resolveCategoryWeights(overrides: Partial<CategoryWeights> = {}): CategoryWeights {
  const merged: CategoryWeights = {
    git: overrides.git ?? DEFAULT_CATEGORY_WEIGHTS.git,
    deps: overrides.deps ?? DEFAULT_CATEGORY_WEIGHTS.deps,
    code: overrides.code ?? DEFAULT_CATEGORY_WEIGHTS.code,
    secrets: overrides.secrets ?? DEFAULT_CATEGORY_WEIGHTS.secrets,
  };

  const categories: ScoreCategory[] = ['git', 'deps', 'code', 'secrets'];
  const total = categories.reduce((sum, category) => sum + merged[category], 0);
  if (total <= 0) {
    return { ...DEFAULT_CATEGORY_WEIGHTS };
  }

  return {
    git: merged.git / total,
    deps: merged.deps / total,
    code: merged.code / total,
    secrets: merged.secrets / total,
  };
}
