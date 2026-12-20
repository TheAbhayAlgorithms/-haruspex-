import { describe, expect, it } from 'vitest';

import type { Finding } from '../../src/core/types.js';
import { HtmlReporter } from '../../src/reporters/html.js';
import type { ReporterInput } from '../../src/reporters/types.js';
import {
  calculateHealthScore,
  createHistorySnapshot,
  rankFixFirstFindings,
} from '../../src/scoring/index.js';

function createSampleInput(): ReporterInput {
  const findings: Finding[] = [
    {
      id: 'secrets/stripe-key',
      analyzer: 'secrets',
      severity: 'critical',
      file: 'src/billing.ts',
      line: 8,
      message: 'Potential Stripe API Key exposed in src/billing.ts',
      evidence: 'Redacted match: sk_t***34',
      fix: 'Revoke key',
      effort: 'small',
    },
  ];
  const report = calculateHealthScore(findings);
  const rankedFindings = rankFixFirstFindings(findings);
  return {
    rootDir: '/repo',
    generatedAt: '2026-01-01T00:00:00.000Z',
    toolVersion: '0.1.0',
    scored: {
      report,
      baseline: { activeFindings: findings, suppressedFindings: [] },
      rankedFindings,
      topFixFirst: rankedFindings.slice(0, 10),
      snapshot: createHistorySnapshot(report, findings, {
        timestamp: '2026-01-01T00:00:00.000Z',
      }),
      thresholdEvaluation: { passed: false, reasons: ['Overall health score below minimum'] },
    },
  };
}

describe('HtmlReporter', () => {
  it('matches snapshot for self-contained HTML output', () => {
    const reporter = new HtmlReporter();
    const output = reporter.render(createSampleInput());
    expect(output).toContain('<!DOCTYPE html>');
    expect(output).toContain('heatmap-grid');
    expect(output).toContain('findings-table');
    expect(output).toMatchSnapshot();
  });
});
