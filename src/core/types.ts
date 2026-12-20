/**
 * Severity levels for an audit finding, ordered from least to most severe.
 */
export type Severity = 'info' | 'low' | 'medium' | 'high' | 'critical';

/**
 * All severity levels in ascending order.
 */
export const SEVERITY_LEVELS: readonly Severity[] = [
  'info',
  'low',
  'medium',
  'high',
  'critical',
] as const;

/**
 * Estimated remediation effort for a finding.
 */
export type EffortEstimate = 'trivial' | 'small' | 'medium' | 'large';

/**
 * Built-in analyzer category identifiers, extensible with custom string IDs.
 */
export type AnalyzerId = 'git' | 'deps' | 'code' | 'secrets' | (string & {});

/**
 * A single actionable issue or observation produced by an analyzer.
 */
export interface Finding {
  /** Stable rule or check identifier (e.g. `code/high-complexity`). */
  id: string;
  /** Identifier of the analyzer that produced this finding. */
  analyzer: AnalyzerId;
  /** Impact severity of the finding. */
  severity: Severity;
  /** Repository-relative path to the affected file, if applicable. */
  file?: string;
  /** 1-based line number in the affected file, if applicable. */
  line?: number;
  /** Concise human-readable description of the issue. */
  message: string;
  /** Supporting data or snippet demonstrating the issue. */
  evidence: string;
  /** Actionable suggestion for resolving the issue. */
  fix: string;
  /** Estimated effort required to apply the fix. */
  effort: EffortEstimate;
}
