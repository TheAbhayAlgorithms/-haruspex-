import type { Finding } from '../core/types.js';
import { getSeverityWeight } from '../scoring/weights.js';

import { escapeHtml } from './utils.js';

/**
 * Aggregated hotspot cell for a file in the HTML treemap/heatmap.
 */
export interface HeatmapCell {
  file: string;
  findingCount: number;
  riskScore: number;
  maxSeverity: Finding['severity'];
}

const SEVERITY_ORDER: Record<Finding['severity'], number> = {
  info: 0,
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

/**
 * Aggregates findings by file into sorted {@link HeatmapCell} entries.
 */
export function buildHeatmapCells(findings: readonly Finding[], limit = 24): HeatmapCell[] {
  const byFile = new Map<string, HeatmapCell>();

  for (const finding of findings) {
    const file = finding.file ?? '(repository)';
    const weight = getSeverityWeight(finding.severity);
    const existing = byFile.get(file);

    if (!existing) {
      byFile.set(file, {
        file,
        findingCount: 1,
        riskScore: weight,
        maxSeverity: finding.severity,
      });
      continue;
    }

    existing.findingCount += 1;
    existing.riskScore += weight;
    if (SEVERITY_ORDER[finding.severity] > SEVERITY_ORDER[existing.maxSeverity]) {
      existing.maxSeverity = finding.severity;
    }
  }

  return Array.from(byFile.values())
    .sort((a, b) => b.riskScore - a.riskScore || a.file.localeCompare(b.file))
    .slice(0, limit);
}

/**
 * Renders a self-contained CSS-grid treemap/heatmap of file hotspots.
 */
export function renderHtmlHeatmap(findings: readonly Finding[]): string {
  const cells = buildHeatmapCells(findings);
  if (cells.length === 0) {
    return '<section class="card"><h2>Hotspot Treemap</h2><p class="muted">No file hotspots detected.</p></section>';
  }

  const maxRisk = Math.max(...cells.map((cell) => cell.riskScore), 1);
  const items = cells
    .map((cell) => {
      const span = Math.max(1, Math.min(3, Math.ceil((cell.riskScore / maxRisk) * 3)));
      return (
        `<div class="heatmap-cell sev-${cell.maxSeverity}" style="grid-column: span ${span};" ` +
        `title="${escapeHtml(cell.file)} — ${cell.findingCount} finding(s), risk ${cell.riskScore}">` +
        `<div class="heatmap-file">${escapeHtml(cell.file)}</div>` +
        `<div class="heatmap-meta">${cell.findingCount} issue(s) · risk ${cell.riskScore}</div>` +
        `</div>`
      );
    })
    .join('\n');

  return `<section class="card">\n<h2>Hotspot Treemap</h2>\n<div class="heatmap-grid">\n${items}\n</div>\n</section>`;
}
