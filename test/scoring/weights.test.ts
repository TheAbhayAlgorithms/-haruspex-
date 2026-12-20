import { describe, expect, it } from 'vitest';

import {
  DEFAULT_EFFORT_COSTS,
  DEFAULT_SEVERITY_WEIGHTS,
  getEffortCost,
  getSeverityWeight,
  resolveCategoryWeights,
} from '../../src/scoring/weights.js';

describe('scoring weights', () => {
  it('returns default severity weights and effort costs in ascending order', () => {
    expect(getSeverityWeight('info')).toBe(DEFAULT_SEVERITY_WEIGHTS.info);
    expect(getSeverityWeight('critical')).toBeGreaterThan(getSeverityWeight('high'));
    expect(getEffortCost('large')).toBeGreaterThan(getEffortCost('trivial'));
    expect(getEffortCost('small')).toBe(DEFAULT_EFFORT_COSTS.small);
  });

  it('normalizes category weights to sum to 1.0', () => {
    const weights = resolveCategoryWeights({ git: 2, deps: 2, code: 4, secrets: 2 });
    const sum = weights.git + weights.deps + weights.code + weights.secrets;
    expect(sum).toBeCloseTo(1.0, 5);
    expect(weights.code).toBeCloseTo(0.4, 5);
  });
});
