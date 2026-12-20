import { renderTerminalFindings } from './terminal-findings.js';
import { renderTerminalSummary } from './terminal-summary.js';
import type { Reporter, ReporterInput, ReporterOptions } from './types.js';

/**
 * Rich terminal reporter with colored score tables, severity grouping,
 * and a top-10 "Fix First" prioritized list.
 */
export class TerminalReporter implements Reporter {
  readonly format = 'terminal' as const;

  /**
   * Renders the complete terminal audit report.
   */
  render(input: ReporterInput, options: ReporterOptions = {}): string {
    const summary = renderTerminalSummary(input, options);
    const findings = renderTerminalFindings(input, options);
    return `${summary}\n\n${findings}\n`;
  }
}
