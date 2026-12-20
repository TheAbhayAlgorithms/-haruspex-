import { describe, expect, it } from 'vitest';

import type { Finding } from '../../src/core/types.js';
import { SarifReporter } from '../../src/reporters/sarif.js';
import type { ReporterInput } from '../../src/reporters/types.js';
import {
  calculateHealthScore,
  createHistorySnapshot,
  rankFixFirstFindings,
} from '../../src/scoring/index.js';

describe('SarifReporter Windows path normalization', () => {
  it('normalizes backslash paths to POSIX URIs', () => {
    const findings: Finding[] = [
      {
        id: 'code/high-complexity',
        analyzer: 'code',
        severity: 'high',
        file: 'src\\core\\engine.ts',
        line: 10,
        message: 'High complexity',
        evidence: 'cc=20',
        fix: 'Refactor',
        effort: 'medium',
      },
    ];
    const report = calculateHealthScore(findings);
    const ranked = rankFixFirstFindings(findings);
    const input: ReporterInput = {
      rootDir: 'C:\\repo',
      generatedAt: '2026-01-01T00:00:00.000Z',
      toolVersion: '0.1.0',
      scored: {
        report,
        baseline: { activeFindings: findings, suppressedFindings: [] },
        rankedFindings: ranked,
        topFixFirst: ranked,
        snapshot: createHistorySnapshot(report, findings, {
          timestamp: '2026-01-01T00:00:00.000Z',
        }),
        thresholdEvaluation: { passed: true, reasons: [] },
      },
    };

    const output = new SarifReporter().render(input);
    const parsed = JSON.parse(output) as {
      runs: Array<{
        results: Array<{
          locations: Array<{ physicalLocation: { artifactLocation: { uri: string } } }>;
        }>;
      }>;
    };

    expect(parsed.runs[0]?.results[0]?.locations[0]?.physicalLocation.artifactLocation.uri).toBe(
      'src/core/engine.ts',
    );
  });
});
