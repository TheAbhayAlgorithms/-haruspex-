import type { Reporter, ReporterInput, ReporterOptions } from './types.js';

/**
 * Structured JSON reporter for machine-readable CI/CD consumption.
 */
export class JsonReporter implements Reporter {
  readonly format = 'json' as const;

  /**
   * Renders the audit report as formatted JSON.
   */
  render(input: ReporterInput, options: ReporterOptions = {}): string {
    const topLimit = options.topLimit ?? 10;
    const payload = {
      schemaVersion: '1.0',
      tool: {
        name: 'haruspex',
        version: input.toolVersion,
      },
      generatedAt: input.generatedAt,
      rootDir: input.rootDir,
      overallScore: input.scored.report.overallScore,
      categories: input.scored.report.categories,
      countsBySeverity: input.scored.report.countsBySeverity,
      totalFindings: input.scored.report.totalFindings,
      suppressedCount: input.scored.baseline.suppressedFindings.length,
      thresholdEvaluation: input.scored.thresholdEvaluation,
      ...(input.scored.trend ? { trend: input.scored.trend } : {}),
      topFixFirst: input.scored.topFixFirst.slice(0, topLimit),
      findings: input.scored.baseline.activeFindings,
    };

    return `${JSON.stringify(payload, null, 2)}\n`;
  }
}
