import type { ScoreCategory } from '../scoring/types.js';

import type { Reporter, ReporterInput, ReporterOptions } from './types.js';
import {
  escapeMarkdownCell,
  formatDelta,
  formatLocation,
  groupFindingsBySeverity,
  SEVERITY_DESCENDING,
} from './utils.js';

const CATEGORIES: readonly ScoreCategory[] = ['git', 'deps', 'code', 'secrets'];

/**
 * PR-comment-friendly Markdown reporter with summary tables, top-10 fix list,
 * and collapsible severity sections.
 */
export class MarkdownReporter implements Reporter {
  readonly format = 'markdown' as const;

  /**
   * Renders the audit report as GitHub-flavored Markdown.
   */
  render(input: ReporterInput, options: ReporterOptions = {}): string {
    const { report, trend, baseline, topFixFirst, thresholdEvaluation } = input.scored;
    const topLimit = options.topLimit ?? 10;
    const topItems = topFixFirst.slice(0, topLimit);

    const lines: string[] = [];
    const deltaText = trend ? ` (${formatDelta(trend.overallDelta)} vs previous)` : '';
    const statusBadge = thresholdEvaluation.passed ? 'PASS' : 'FAIL';

    lines.push(
      `## Haruspex Health Report — **${report.overallScore}/100**${deltaText} (${statusBadge})`,
    );
    lines.push('');
    lines.push(
      `- **Active findings:** ${report.totalFindings}` +
        (baseline.suppressedFindings.length > 0
          ? ` (${baseline.suppressedFindings.length} suppressed by baseline)`
          : ''),
    );
    if (trend) {
      lines.push(
        `- **Trend:** ${trend.newFindingCount} new, ${trend.resolvedFindingCount} resolved`,
      );
    }
    lines.push('');

    lines.push('### Category Scores');
    lines.push('');
    lines.push('| Category | Score | Weight | Findings | Critical | High | Medium | Low |');
    lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
    for (const category of CATEGORIES) {
      const cat = report.categories[category];
      const catDelta = trend ? ` (${formatDelta(trend.categoryDeltas[category])})` : '';
      lines.push(
        `| ${category} | ${cat.score}${catDelta} | ${Math.round(cat.weight * 100)}% | ${cat.findingCount} | ${cat.countsBySeverity.critical} | ${cat.countsBySeverity.high} | ${cat.countsBySeverity.medium} | ${cat.countsBySeverity.low} |`,
      );
    }
    lines.push('');

    if (topItems.length > 0) {
      lines.push(`### Top ${topItems.length} Fix First`);
      lines.push('');
      lines.push('| # | Priority | Severity | Rule | Location | Effort | Message |');
      lines.push('| ---: | ---: | --- | --- | --- | --- | --- |');
      topItems.forEach((item, index) => {
        lines.push(
          `| ${index + 1} | ${item.priorityScore.toFixed(2)} | ${item.finding.severity} | \`${escapeMarkdownCell(item.finding.id)}\` | \`${escapeMarkdownCell(formatLocation(item.finding))}\` | ${item.finding.effort} | ${escapeMarkdownCell(item.finding.message)} |`,
        );
      });
      lines.push('');
    }

    const grouped = groupFindingsBySeverity(baseline.activeFindings);
    lines.push('<details>');
    lines.push(`<summary>All Findings by Severity (${baseline.activeFindings.length})</summary>`);
    lines.push('');

    if (baseline.activeFindings.length === 0) {
      lines.push('No active findings detected.');
    } else {
      for (const severity of SEVERITY_DESCENDING) {
        const items = grouped[severity];
        if (items.length === 0) {
          continue;
        }
        lines.push(`#### ${severity.toUpperCase()} (${items.length})`);
        lines.push('');
        for (const finding of items) {
          lines.push(
            `- **\`${finding.id}\`** (${formatLocation(finding)}): ${finding.message} — _Fix: ${finding.fix}_`,
          );
        }
        lines.push('');
      }
    }

    lines.push('</details>');
    lines.push('');

    return lines.join('\n');
  }
}
