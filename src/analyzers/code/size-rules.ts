import path from 'node:path';
import type { SourceFile } from 'ts-morph';
import { calculateCognitiveComplexity } from './cognitive.js';
import { calculateCyclomaticComplexity } from './cyclomatic.js';
import { extractFunctions } from './functions.js';
import type { FunctionMetrics, LongFileInfo } from './types.js';

/**
 * Thresholds for file and function size checks.
 */
export interface SizeThresholds {
  maxFileLines: number;
}

/**
 * Collect per-function complexity/size metrics and identify files exceeding `maxFileLines`.
 */
export function collectFunctionAndFileMetrics(
  sourceFiles: readonly SourceFile[],
  relativePathByAbsolute: ReadonlyMap<string, string>,
  thresholds: SizeThresholds,
): { functions: FunctionMetrics[]; longFiles: LongFileInfo[] } {
  const functions: FunctionMetrics[] = [];
  const longFiles: LongFileInfo[] = [];

  for (const sf of sourceFiles) {
    const absPath = path.resolve(sf.getFilePath());
    const relPath = relativePathByAbsolute.get(absPath) ?? sf.getBaseName();
    const totalLines = sf.getEndLineNumber();

    if (totalLines > thresholds.maxFileLines) {
      longFiles.push({ file: relPath, lines: totalLines });
    }

    for (const fn of extractFunctions(sf)) {
      functions.push({
        name: fn.name,
        file: relPath,
        line: fn.line,
        endLine: fn.endLine,
        lines: fn.lines,
        parameterCount: fn.parameterCount,
        cyclomatic: calculateCyclomaticComplexity(fn.node),
        cognitive: calculateCognitiveComplexity(fn.node),
      });
    }
  }

  return { functions, longFiles };
}
