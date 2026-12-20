import type { ScoreCategory } from '../scoring/types.js';

import { renderHtmlHeatmap } from './html-heatmap.js';
import { HTML_TABLE_SORT_SCRIPT, renderHtmlFindingsTable } from './html-table.js';
import type { Reporter, ReporterInput } from './types.js';
import { escapeHtml, formatDelta } from './utils.js';

const CATEGORIES: readonly ScoreCategory[] = ['git', 'deps', 'code', 'secrets'];

const HTML_STYLES = `<style>
  :root { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; background: #f8fafc; }
  body { margin: 0; padding: 24px; max-width: 1200px; margin-inline: auto; }
  h1, h2 { margin-top: 0; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-bottom: 16px; }
  .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; margin-bottom: 16px; box-shadow: 0 1px 2px rgba(15,23,42,0.04); }
  .score { font-size: 2rem; font-weight: 700; }
  .muted { color: #64748b; font-size: 0.9rem; }
  .heatmap-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; }
  .heatmap-cell { border-radius: 8px; padding: 10px; color: #fff; min-height: 54px; overflow: hidden; }
  .heatmap-file { font-weight: 600; font-size: 0.85rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .heatmap-meta { font-size: 0.75rem; opacity: 0.9; }
  .sev-critical { background: #dc2626; }
  .sev-high { background: #ea580c; }
  .sev-medium { background: #ca8a04; }
  .sev-low { background: #0284c7; }
  .sev-info { background: #64748b; }
  .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; color: #fff; font-size: 0.75rem; text-transform: uppercase; }
  table { width: 100%; border-collapse: collapse; font-size: 0.88rem; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #e2e8f0; }
  th { background: #f1f5f9; user-select: none; }
</style>`;

/**
 * Self-contained HTML5 reporter with category cards, hotspot treemap, and sortable table.
 */
export class HtmlReporter implements Reporter {
  readonly format = 'html' as const;

  /**
   * Renders a standalone HTML5 audit report.
   */
  render(input: ReporterInput): string {
    const { report, trend, baseline, rankedFindings, thresholdEvaluation } = input.scored;
    const deltaText = trend ? ` (${formatDelta(trend.overallDelta)})` : '';

    const categoryCards = CATEGORIES.map((category) => {
      const cat = report.categories[category];
      const catDelta = trend ? ` (${formatDelta(trend.categoryDeltas[category])})` : '';
      return (
        '<div class="card">' +
        `<div class="muted">${escapeHtml(category.toUpperCase())}</div>` +
        `<div class="score">${cat.score}${escapeHtml(catDelta)}</div>` +
        `<div class="muted">${cat.findingCount} finding(s)</div>` +
        '</div>'
      );
    }).join('\n');

    const heatmap = renderHtmlHeatmap(baseline.activeFindings);
    const table = renderHtmlFindingsTable(rankedFindings);

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Haruspex Health Report</title>
${HTML_STYLES}
</head>
<body>
<header class="card">
  <h1>Haruspex Repository Health Report</h1>
  <p class="muted">Target: ${escapeHtml(input.rootDir)} · Generated: ${escapeHtml(input.generatedAt)} · Version: ${escapeHtml(input.toolVersion)}</p>
  <div class="score">${report.overallScore}/100${escapeHtml(deltaText)}</div>
  <p class="muted">${report.totalFindings} active finding(s) · Thresholds: ${thresholdEvaluation.passed ? 'PASSED' : 'FAILED'}</p>
</header>
<section class="grid">
${categoryCards}
</section>
${heatmap}
${table}
${HTML_TABLE_SORT_SCRIPT}
</body>
</html>
`;
  }
}
