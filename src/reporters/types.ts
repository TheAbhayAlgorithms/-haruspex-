import type { Finding, Severity } from '../core/types.js';
import type { ScoredAuditResult } from '../scoring/index.js';

/**
 * Supported output report formats.
 */
export type ReportFormat = 'terminal' | 'json' | 'markdown' | 'html' | 'sarif';

/**
 * All valid {@link ReportFormat} values.
 */
export const REPORT_FORMATS: readonly ReportFormat[] = [
  'terminal',
  'json',
  'markdown',
  'html',
  'sarif',
] as const;

/**
 * Input payload passed to every Haruspex reporter.
 */
export interface ReporterInput {
  rootDir: string;
  generatedAt: string;
  toolVersion: string;
  scored: ScoredAuditResult;
}

/**
 * Optional rendering configuration for reporters.
 */
export interface ReporterOptions {
  color?: boolean;
  topLimit?: number;
}

/**
 * Contract implemented by every Haruspex output reporter.
 */
export interface Reporter {
  readonly format: ReportFormat;
  render(input: ReporterInput, options?: ReporterOptions): string;
}

/**
 * Findings grouped by {@link Severity}.
 */
export type GroupedFindings = Record<Severity, Finding[]>;
