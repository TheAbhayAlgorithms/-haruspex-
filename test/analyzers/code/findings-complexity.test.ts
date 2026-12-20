import { describe, expect, it } from 'vitest';
import { buildComplexityAndSizeFindings } from '../../../src/analyzers/code/findings-complexity.js';
import { DEFAULT_CONFIG } from '../../../src/core/config-schema.js';

describe('buildComplexityAndSizeFindings', () => {
  it('creates findings for cyclomatic, cognitive, long-function, too-many-params, and long-file', () => {
    const findings = buildComplexityAndSizeFindings({
      functions: [
        {
          name: 'heavy',
          file: 'src/heavy.ts',
          line: 10,
          endLine: 110,
          lines: 101,
          parameterCount: 7,
          cyclomatic: 32,
          cognitive: 25,
        },
      ],
      longFiles: [{ file: 'src/heavy.ts', lines: 600 }],
      thresholds: DEFAULT_CONFIG.code,
    });

    expect(findings.map((f) => ({ id: f.id, severity: f.severity }))).toEqual([
      { id: 'code/high-cyclomatic', severity: 'high' },
      { id: 'code/high-cognitive', severity: 'medium' },
      { id: 'code/long-function', severity: 'low' },
      { id: 'code/too-many-params', severity: 'low' },
      { id: 'code/long-file', severity: 'low' },
    ]);
  });
});
