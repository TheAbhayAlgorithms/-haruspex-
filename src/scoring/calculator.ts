import type { Finding, Severity } from '../core/types.js';

import type {
  CategoryScore,
  CategoryWeights,
  HealthScoreReport,
  ScoreCategory,
  SeverityWeights,
} from './types.js';
import { DEFAULT_SEVERITY_WEIGHTS, resolveCategoryWeights } from './weights.js';

const SCORE_CATEGORIES: readonly ScoreCategory[] = ['git', 'deps', 'code', 'secrets'];

/**
 * Options for computing per-category and overall repository health scores.
 */
export interface ScoreCalculatorOptions {
  severityWeights?: SeverityWeights;
  categoryWeights?: Partial<CategoryWeights>;
}

function createEmptySeverityCounts(): Record<Severity, number> {
  return {
    info: 0,
    low: 0,
    medium: 0,
    high: 0,
    critical: 0,
  };
}

function isScoreCategory(analyzer: string): analyzer is ScoreCategory {
  return SCORE_CATEGORIES.includes(analyzer as ScoreCategory);
}

function roundScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value * 10) / 10));
}

/**
 * Computes per-category 0-100 health scores from a list of findings.
 */
export function calculateCategoryScores(
  findings: readonly Finding[],
  options: ScoreCalculatorOptions = {},
): Record<ScoreCategory, CategoryScore> {
  const severityWeights = options.severityWeights ?? DEFAULT_SEVERITY_WEIGHTS;
  const categoryWeights = resolveCategoryWeights(options.categoryWeights);

  const grouped: Record<ScoreCategory, Finding[]> = {
    git: [],
    deps: [],
    code: [],
    secrets: [],
  };

  for (const finding of findings) {
    if (isScoreCategory(finding.analyzer)) {
      grouped[finding.analyzer].push(finding);
    }
  }

  const categories = {} as Record<ScoreCategory, CategoryScore>;

  for (const category of SCORE_CATEGORIES) {
    const items = grouped[category];
    const countsBySeverity = createEmptySeverityCounts();
    let penalty = 0;

    for (const item of items) {
      countsBySeverity[item.severity] += 1;
      penalty += severityWeights[item.severity];
    }

    categories[category] = {
      category,
      score: roundScore(100 - penalty),
      weight: categoryWeights[category],
      findingCount: items.length,
      penalty,
      countsBySeverity,
    };
  }

  return categories;
}

/**
 * Computes the overall 0-100 repository health score report from findings.
 */
export function calculateHealthScore(
  findings: readonly Finding[],
  options: ScoreCalculatorOptions = {},
): HealthScoreReport {
  const categories = calculateCategoryScores(findings, options);
  const countsBySeverity = createEmptySeverityCounts();

  for (const finding of findings) {
    countsBySeverity[finding.severity] += 1;
  }

  const weightedSum = SCORE_CATEGORIES.reduce(
    (sum, category) => sum + categories[category].score * categories[category].weight,
    0,
  );

  return {
    overallScore: roundScore(weightedSum),
    categories,
    totalFindings: findings.length,
    countsBySeverity,
  };
}
