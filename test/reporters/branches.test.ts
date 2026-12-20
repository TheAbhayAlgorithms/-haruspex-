import { describe, expect, it } from 'vitest';

import type { Finding } from '../../src/core/types.js';
import { HtmlReporter } from '../../src/reporters/html.js';
import { JsonReporter } from '../../src/reporters/json.js';
import { MarkdownReporter } from '../../src/reporters/markdown.js';
import { SarifReporter } from '../../src/reporters/sarif.js';
import { TerminalReporter } from '../../src/reporters/terminal.js';
import type { ReporterInput } from '../../src/reporters/types.js';
import {
  calculateHealthScore,
  createHistorySnapshot,
  rankFixFirstFindings,
} from '../../src/scoring/index.js';

function makeInput(findings: Finding[], passed = true, withTrend = false): ReporterInput {
  const report = calculateHealthScore(findings);
  const ranked = rankFixFirstFindings(findings);
  return {
    rootDir: '/repo',
    generatedAt: '2026-01-01T00:00:00.000Z',
    toolVersion: '0.1.0',
    scored: {
      report,
      baseline: {
        activeFindings: findings,
        suppressedFindings: findings.length > 0 ? [findings[0] as Finding] : [],
      },
      rankedFindings: ranked,
      topFixFirst: ranked.slice(0, 10),
      snapshot: createHistorySnapshot(report, findings, {
        timestamp: '2026-01-01T00:00:00.000Z',
      }),
      ...(withTrend
        ? {
            trend: {
              previousTimestamp: '2025-12-31T00:00:00.000Z',
              currentTimestamp: '2026-01-01T00:00:00.000Z',
              overallDelta: -5,
              categoryDeltas: { git: 0, deps: 2, code: -10, secrets: 0 },
              newFindingCount: 1,
              resolvedFindingCount: 0,
              regressedCategories: ['code'],
              isRegression: true,
            },
          }
        : {}),
      thresholdEvaluation: {
        passed,
        reasons: passed ? [] : ['Overall score below minimum'],
      },
    },
  };
}

describe('reporter branch coverage', () => {
  it('renders empty-findings states across all reporters', () => {
    const empty = makeInput([], true, false);
    expect(new TerminalReporter().render(empty, { color: true })).toContain(
      'No active findings detected.',
    );
    expect(new MarkdownReporter().render(empty)).toContain('No active findings detected.');
    expect(new HtmlReporter().render(empty)).toContain('No file hotspots detected.');
    expect(new JsonReporter().render(empty)).toContain('"totalFindings": 0');
    expect(new SarifReporter().render(empty)).toContain('"results": []');
  });

  it('renders all severity levels, failed thresholds, and trend deltas', () => {
    const severities: Finding['severity'][] = ['critical', 'high', 'medium', 'low', 'info'];
    const findings: Finding[] = severities.map((severity, idx) => ({
      id: `code/rule-${severity}`,
      analyzer: 'code',
      severity,
      file: idx % 2 === 0 ? 'src/hot.ts' : 'src/other.ts',
      line: idx + 1,
      message: `Issue ${severity}`,
      evidence: 'ev',
      fix: 'fix',
      effort: 'small',
    }));

    const full = makeInput(findings, false, true);
    const term = new TerminalReporter().render(full, { color: true });
    expect(term).toContain('Thresholds: FAILED');
    expect(term).toContain('suppressed by baseline');

    const md = new MarkdownReporter().render(full);
    expect(md).toContain('(FAIL)');
    expect(md).toContain('suppressed by baseline');

    const html = new HtmlReporter().render(full);
    expect(html).toContain('Thresholds: FAILED');
    expect(html).toContain('src/hot.ts');

    const sarif = new SarifReporter().render(full);
    expect(sarif).toContain('"level": "warning"');
    expect(sarif).toContain('"level": "note"');
  });
});
