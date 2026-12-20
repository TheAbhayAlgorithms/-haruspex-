/**
 * Extracted function or method descriptor with complexity and size metrics.
 */
export interface FunctionMetrics {
  name: string;
  file: string;
  line: number;
  endLine: number;
  lines: number;
  parameterCount: number;
  cyclomatic: number;
  cognitive: number;
}

/**
 * File-level line count metric.
 */
export interface LongFileInfo {
  file: string;
  lines: number;
}

/**
 * Exported symbol not imported by any other file in the project.
 */
export interface DeadExportInfo {
  file: string;
  name: string;
  line: number;
}

/**
 * Statement located after a terminating statement in the same block.
 */
export interface UnreachableCodeInfo {
  file: string;
  line: number;
  snippet: string;
}

/**
 * Pair of code regions sharing an identical token-hash window.
 */
export interface DuplicateCodeBlock {
  fileA: string;
  lineA: number;
  fileB: string;
  lineB: number;
  tokenCount: number;
}

/**
 * Strongly connected component representing a circular dependency cycle.
 */
export interface CircularDependencyCycle {
  files: string[];
}

/**
 * Technical-debt comment (`TODO`, `FIXME`, `HACK`) with optional git blame age.
 */
export interface TodoDebtItem {
  file: string;
  line: number;
  tag: 'TODO' | 'FIXME' | 'HACK';
  text: string;
  ageDays?: number;
  author?: string;
}

/**
 * Test-to-source file and line ratio metrics.
 */
export interface TestRatioMetrics {
  sourceFiles: number;
  testFiles: number;
  fileRatio: number;
}
