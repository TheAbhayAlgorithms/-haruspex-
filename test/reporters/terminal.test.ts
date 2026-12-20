import { describe, expect, it } from 'vitest';

import type { Finding } from '../../src/core/types.js';
import { TerminalReporter } from '../../src/reporters/terminal.js';
import type { ReporterInput } from '../../src/reporters/types.js';
import {
  calculateHealthScore,
  createHistorySnapshot,
  rankFixFirstFindings,
} from '../../src/scoring/index.js';

function createSampleInput(): ReporterInput {
  const findings: Finding[] = [
    {
      id: 'deps/vulnerable-pkg',
      analyzer: 'deps',
      severity: 'high',
      file: 'package.json',
      message: 'Package lodash@4.17.20 has known vulnerability GHSA-35jh-r3h4-6jhm',
      evidence: 'lodash@4.17.20',
      fix: 'Upgrade lodash to >= 4.17.21',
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
      thresholdEvaluation: { passed: true, reasons: [] },
    },
  };
}

describe('TerminalReporter', () => {
  it('matches snapshot for full terminal output', () => {
    const reporter = new TerminalReporter();
    const output = reporter.render(createSampleInput(), { color: false });
    expect(output).toMatchSnapshot();
  });
});
