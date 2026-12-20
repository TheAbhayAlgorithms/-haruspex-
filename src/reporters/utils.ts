import type { Finding, Severity } from '../core/types.js';

import type { GroupedFindings } from './types.js';

/**
 * Severity levels ordered from highest impact to lowest.
 */
export const SEVERITY_DESCENDING: readonly Severity[] = [
  'critical',
  'high',
  'medium',
  'low',
  'info',
] as const;

/**
 * Groups findings into buckets keyed by {@link Severity}.
 */
export function groupFindingsBySeverity(findings: readonly Finding[]): GroupedFindings {
  const grouped: GroupedFindings = {
    critical: [],
    high: [],
    medium: [],
    low: [],
    info: [],
  };

  for (const finding of findings) {
    grouped[finding.severity].push(finding);
  }

  return grouped;
}

/**
 * Formats a finding's `file` and optional `line` into a compact location string.
 */
export function formatLocation(finding: Pick<Finding, 'file' | 'line'>): string {
  if (!finding.file) {
    return '-';
  }
  return finding.line !== undefined ? `${finding.file}:${finding.line}` : finding.file;
}

/**
 * Formats a numeric score delta with an explicit `+` or `-` prefix.
 */
export function formatDelta(delta: number): string {
  if (delta > 0) {
    return `+${delta}`;
  }
  return `${delta}`;
}

/**
 * Escapes HTML special characters for safe embedding in self-contained HTML reports.
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Escapes pipe characters and newlines for safe Markdown table cells.
 */
export function escapeMarkdownCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}
