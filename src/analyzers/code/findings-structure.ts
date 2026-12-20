import type { Finding, Severity } from '../../core/types.js';
import type {
  CircularDependencyCycle,
  DeadExportInfo,
  DuplicateCodeBlock,
  TestRatioMetrics,
  TodoDebtItem,
  UnreachableCodeInfo,
} from './types.js';

/**
 * Convert structural, duplication, TODO debt, and test-ratio metrics into {@link Finding}s.
 */
export function buildStructuralCodeFindings(params: {
  deadExports: readonly DeadExportInfo[];
  unreachable: readonly UnreachableCodeInfo[];
  duplicates: readonly DuplicateCodeBlock[];
  circular: readonly CircularDependencyCycle[];
  todos: readonly TodoDebtItem[];
  testRatio: TestRatioMetrics;
}): Finding[] {
  const findings: Finding[] = [];

  for (const exp of params.deadExports) {
    findings.push({
      id: 'code/dead-export',
      analyzer: 'code',
      severity: 'low',
      file: exp.file,
      line: exp.line,
      message: `Exported symbol "${exp.name}" is never imported elsewhere`,
      evidence: `export ${exp.name}`,
      fix: `Remove the export keyword or delete "${exp.name}" if unused`,
      effort: 'trivial',
    });
  }

  for (const item of params.unreachable) {
    findings.push({
      id: 'code/unreachable-code',
      analyzer: 'code',
      severity: 'medium',
      file: item.file,
      line: item.line,
      message: 'Unreachable statement after terminating control flow',
      evidence: item.snippet,
      fix: 'Remove unreachable statements or restructure the control flow',
      effort: 'trivial',
    });
  }

  for (const dup of params.duplicates) {
    findings.push({
      id: 'code/duplicate-code',
      analyzer: 'code',
      severity: 'low',
      file: dup.fileB,
      line: dup.lineB,
      message: `Duplicated code block also found in ${dup.fileA}:${dup.lineA}`,
      evidence: `${dup.tokenCount} matching tokens between ${dup.fileA}:${dup.lineA} and ${dup.fileB}:${dup.lineB}`,
      fix: 'Extract the duplicated logic into a shared helper function',
      effort: 'small',
    });
  }

  for (const cycle of params.circular) {
    findings.push({
      id: 'code/circular-dependency',
      analyzer: 'code',
      severity: 'medium',
      file: cycle.files[0],
      message: `Circular dependency cycle involving ${cycle.files.length} file(s)`,
      evidence: cycle.files.join(' -> '),
      fix: 'Break the cycle by extracting shared types/helpers into a separate module',
      effort: 'medium',
    });
  }

  for (const todo of params.todos) {
    const isOld = todo.ageDays !== undefined && todo.ageDays >= 90;
    const severity: Severity = isOld || todo.tag !== 'TODO' ? 'low' : 'info';
    const ageSuffix = todo.ageDays !== undefined ? ` (${todo.ageDays} days old)` : '';
    findings.push({
      id: 'code/todo-debt',
      analyzer: 'code',
      severity,
      file: todo.file,
      line: todo.line,
      message: `${todo.tag} comment${ageSuffix}: ${todo.text}`,
      evidence: `${todo.tag}: ${todo.text}${todo.author ? ` — ${todo.author}` : ''}`,
      fix: 'Resolve the tracked technical debt or convert it into an issue',
      effort: 'small',
    });
  }

  if (params.testRatio.sourceFiles >= 5 && params.testRatio.fileRatio < 0.2) {
    findings.push({
      id: 'code/low-test-ratio',
      analyzer: 'code',
      severity: 'medium',
      message: `Low test-to-source file ratio (${params.testRatio.fileRatio})`,
      evidence: `${params.testRatio.testFiles} test file(s) for ${params.testRatio.sourceFiles} source file(s)`,
      fix: 'Add unit and integration tests for uncovered source modules',
      effort: 'large',
    });
  }

  return findings;
}
