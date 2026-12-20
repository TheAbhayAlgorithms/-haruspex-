import type { HaruspexConfig } from '../../core/config-schema.js';
import type { Finding } from '../../core/types.js';
import type { FunctionMetrics, LongFileInfo } from './types.js';

/**
 * Convert function complexity/size metrics and long-file metrics into {@link Finding}s.
 */
export function buildComplexityAndSizeFindings(params: {
  functions: readonly FunctionMetrics[];
  longFiles: readonly LongFileInfo[];
  thresholds: HaruspexConfig['code'];
}): Finding[] {
  const findings: Finding[] = [];
  const { thresholds } = params;

  for (const fn of params.functions) {
    if (fn.cyclomatic > thresholds.maxCyclomatic) {
      findings.push({
        id: 'code/high-cyclomatic',
        analyzer: 'code',
        severity: fn.cyclomatic >= thresholds.maxCyclomatic * 2 ? 'high' : 'medium',
        file: fn.file,
        line: fn.line,
        message: `Function "${fn.name}" has high cyclomatic complexity (${fn.cyclomatic} > ${thresholds.maxCyclomatic})`,
        evidence: `Cyclomatic complexity = ${fn.cyclomatic}`,
        fix: `Split "${fn.name}" into smaller, single-purpose helper functions`,
        effort: 'medium',
      });
    }

    if (fn.cognitive > thresholds.maxCognitive) {
      findings.push({
        id: 'code/high-cognitive',
        analyzer: 'code',
        severity: fn.cognitive >= thresholds.maxCognitive * 2 ? 'high' : 'medium',
        file: fn.file,
        line: fn.line,
        message: `Function "${fn.name}" has high cognitive complexity (${fn.cognitive} > ${thresholds.maxCognitive})`,
        evidence: `Cognitive complexity = ${fn.cognitive}`,
        fix: `Reduce nesting in "${fn.name}" using early returns and extracted helpers`,
        effort: 'medium',
      });
    }

    if (fn.lines > thresholds.maxFunctionLines) {
      findings.push({
        id: 'code/long-function',
        analyzer: 'code',
        severity: fn.lines >= thresholds.maxFunctionLines * 2 ? 'medium' : 'low',
        file: fn.file,
        line: fn.line,
        message: `Function "${fn.name}" is ${fn.lines} lines long (max ${thresholds.maxFunctionLines})`,
        evidence: `Lines ${fn.line}-${fn.endLine}`,
        fix: `Decompose "${fn.name}" into smaller, cohesive functions`,
        effort: 'small',
      });
    }

    if (fn.parameterCount > thresholds.maxParams) {
      findings.push({
        id: 'code/too-many-params',
        analyzer: 'code',
        severity: 'low',
        file: fn.file,
        line: fn.line,
        message: `Function "${fn.name}" takes ${fn.parameterCount} parameters (max ${thresholds.maxParams})`,
        evidence: `${fn.parameterCount} parameters`,
        fix: `Group related parameters into a typed options object`,
        effort: 'small',
      });
    }
  }

  for (const lf of params.longFiles) {
    findings.push({
      id: 'code/long-file',
      analyzer: 'code',
      severity: 'low',
      file: lf.file,
      line: 1,
      message: `File has ${lf.lines} lines (max ${thresholds.maxFileLines})`,
      evidence: `${lf.lines} total lines`,
      fix: `Split "${lf.file}" into smaller, focused modules`,
      effort: 'medium',
    });
  }

  return findings;
}
