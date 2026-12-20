import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, HaruspexConfigSchema } from '../../src/core/config-schema.js';

describe('HaruspexConfigSchema', () => {
  it('applies defaults when given an empty object', () => {
    const parsed = HaruspexConfigSchema.parse({});
    expect(parsed).toEqual(DEFAULT_CONFIG);
    expect(parsed.concurrency).toBe(4);
    expect(parsed.offline).toBe(false);
    expect(parsed.cache.enabled).toBe(true);
    expect(parsed.analyzers.git).toBe(true);
    expect(parsed.thresholds.failOn).toBe('none');
  });

  it('accepts valid partial overrides while preserving other defaults', () => {
    const parsed = HaruspexConfigSchema.parse({
      offline: true,
      concurrency: 8,
      thresholds: { failOn: 'high', minScore: 80 },
      rules: { 'code/high-complexity': { enabled: false } },
    });

    expect(parsed.offline).toBe(true);
    expect(parsed.concurrency).toBe(8);
    expect(parsed.thresholds).toEqual({ failOn: 'high', minScore: 80 });
    expect(parsed.rules['code/high-complexity']).toEqual({ enabled: false });
    expect(parsed.code.maxCyclomatic).toBe(15);
  });

  it('rejects out-of-range concurrency and invalid severity values', () => {
    expect(() => HaruspexConfigSchema.parse({ concurrency: 0 })).toThrow();
    expect(() => HaruspexConfigSchema.parse({ concurrency: 100 })).toThrow();
    expect(() => HaruspexConfigSchema.parse({ thresholds: { failOn: 'extreme' } })).toThrow();
  });
});
