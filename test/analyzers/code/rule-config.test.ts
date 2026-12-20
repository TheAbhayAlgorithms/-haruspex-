import { describe, expect, it } from 'vitest';
import {
  applyCodeRuleOverrides,
  isCodeRuleEnabled,
} from '../../../src/analyzers/code/rule-config.js';
import { DEFAULT_CONFIG } from '../../../src/core/config-schema.js';
import type { Finding } from '../../../src/core/types.js';

describe('code rule config overrides', () => {
  it('filters disabled rules and overrides severities', () => {
    const config = {
      ...DEFAULT_CONFIG,
      rules: {
        'code/todo': { enabled: false },
        'code/high-cyclomatic': { severity: 'critical' as const },
      },
    };

    expect(isCodeRuleEnabled(config, 'code/todo')).toBe(false);
    expect(isCodeRuleEnabled(config, 'code/high-cyclomatic')).toBe(true);

    const findings: Finding[] = [
      {
        id: 'code/todo',
        analyzer: 'code',
        severity: 'info',
        message: 'TODO',
        evidence: 'TODO',
        fix: 'fix',
        effort: 'trivial',
      },
      {
        id: 'code/high-cyclomatic',
        analyzer: 'code',
        severity: 'medium',
        message: 'Complex',
        evidence: 'CC=20',
        fix: 'split',
        effort: 'medium',
      },
    ];

    const applied = applyCodeRuleOverrides(findings, config);
    expect(applied).toHaveLength(1);
    expect(applied[0]?.severity).toBe('critical');
  });
});
