import type { HistorySnapshot, ScoreCategory, TrendDelta } from './types.js';

const CATEGORIES: readonly ScoreCategory[] = ['git', 'deps', 'code', 'secrets'];

function roundDelta(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Computes score deltas, new/resolved finding counts, and regression flags
 * between a previous snapshot and the current snapshot.
 */
export function computeTrendDelta(previous: HistorySnapshot, current: HistorySnapshot): TrendDelta {
  const overallDelta = roundDelta(current.overallScore - previous.overallScore);
  const categoryDeltas = {} as Record<ScoreCategory, number>;
  const regressedCategories: ScoreCategory[] = [];

  for (const category of CATEGORIES) {
    const delta = roundDelta(current.categoryScores[category] - previous.categoryScores[category]);
    categoryDeltas[category] = delta;
    if (delta < 0) {
      regressedCategories.push(category);
    }
  }

  const prevSet = new Set(previous.fingerprints);
  const currSet = new Set(current.fingerprints);

  let newFindingCount = 0;
  for (const fp of currSet) {
    if (!prevSet.has(fp)) {
      newFindingCount += 1;
    }
  }

  let resolvedFindingCount = 0;
  for (const fp of prevSet) {
    if (!currSet.has(fp)) {
      resolvedFindingCount += 1;
    }
  }

  return {
    previousTimestamp: previous.timestamp,
    currentTimestamp: current.timestamp,
    overallDelta,
    categoryDeltas,
    newFindingCount,
    resolvedFindingCount,
    regressedCategories,
    isRegression: overallDelta < 0,
  };
}

/**
 * Returns human-readable regression descriptions when score drops exceed `maxScoreDrop`.
 */
export function detectRegressions(delta: TrendDelta, maxScoreDrop = 0): string[] {
  const messages: string[] = [];

  if (delta.overallDelta < -maxScoreDrop) {
    messages.push(
      `Overall health score dropped by ${Math.abs(delta.overallDelta)} points (delta ${delta.overallDelta}).`,
    );
  }

  for (const category of delta.regressedCategories) {
    const catDelta = delta.categoryDeltas[category];
    if (catDelta < -maxScoreDrop) {
      messages.push(
        `Category "${category}" score dropped by ${Math.abs(catDelta)} points (delta ${catDelta}).`,
      );
    }
  }

  return messages;
}
