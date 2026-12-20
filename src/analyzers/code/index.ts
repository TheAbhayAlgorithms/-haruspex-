import type { AnalysisContext, Analyzer } from '../../core/plugin.js';
import type { Finding } from '../../core/types.js';
import { detectCircularDependencies } from './circular.js';
import { detectDeadExports } from './dead-exports.js';
import { detectDuplicateCode } from './duplicates.js';
import { buildComplexityAndSizeFindings } from './findings-complexity.js';
import { buildStructuralCodeFindings } from './findings-structure.js';
import { loadCodeProject } from './loader.js';
import { applyCodeRuleOverrides, isCodeRuleEnabled } from './rule-config.js';
import { collectFunctionAndFileMetrics } from './size-rules.js';
import { calculateTestToSourceRatio } from './test-ratio.js';
import { enrichTodosWithBlame } from './todo-blame.js';
import { scanTodoComments } from './todos.js';
import type {
  CircularDependencyCycle,
  DeadExportInfo,
  DuplicateCodeBlock,
  FunctionMetrics,
  LongFileInfo,
  TestRatioMetrics,
  TodoDebtItem,
  UnreachableCodeInfo,
} from './types.js';
import { detectUnreachableCode } from './unreachable.js';

/**
 * Full code quality metrics computed for a repository.
 */
export interface CodeMetrics {
  functions: FunctionMetrics[];
  longFiles: LongFileInfo[];
  deadExports: DeadExportInfo[];
  unreachable: UnreachableCodeInfo[];
  duplicates: DuplicateCodeBlock[];
  circular: CircularDependencyCycle[];
  todos: TodoDebtItem[];
  testRatio: TestRatioMetrics;
}

/**
 * Run all code analysis checks against `ctx` and return both metrics and findings.
 */
export async function analyzeCodebase(
  ctx: AnalysisContext,
): Promise<{ metrics: CodeMetrics; findings: Finding[] }> {
  const { sourceFiles, relativePathByAbsolute } = loadCodeProject(ctx.rootDir, ctx.files);

  const { functions, longFiles } = collectFunctionAndFileMetrics(
    sourceFiles,
    relativePathByAbsolute,
    { maxFileLines: ctx.config.code.maxFileLines },
  );

  const deadExports = isCodeRuleEnabled(ctx.config, 'code/dead-export')
    ? detectDeadExports(sourceFiles, relativePathByAbsolute)
    : [];

  const unreachable = isCodeRuleEnabled(ctx.config, 'code/unreachable-code')
    ? detectUnreachableCode(sourceFiles, relativePathByAbsolute)
    : [];

  const duplicates = isCodeRuleEnabled(ctx.config, 'code/duplicate-code')
    ? detectDuplicateCode(sourceFiles, relativePathByAbsolute)
    : [];

  const circular = isCodeRuleEnabled(ctx.config, 'code/circular-dependency')
    ? detectCircularDependencies(sourceFiles, relativePathByAbsolute)
    : [];

  const rawTodos = isCodeRuleEnabled(ctx.config, 'code/todo-debt')
    ? await scanTodoComments(ctx.files)
    : [];
  const todos = rawTodos.length > 0 ? await enrichTodosWithBlame(ctx.rootDir, rawTodos) : [];

  const testRatio = calculateTestToSourceRatio(ctx.files);

  const rawFindings = [
    ...buildComplexityAndSizeFindings({
      functions,
      longFiles,
      thresholds: ctx.config.code,
    }),
    ...buildStructuralCodeFindings({
      deadExports,
      unreachable,
      duplicates,
      circular,
      todos,
      testRatio,
    }),
  ];

  const findings = applyCodeRuleOverrides(rawFindings, ctx.config);

  return {
    metrics: {
      functions,
      longFiles,
      deadExports,
      unreachable,
      duplicates,
      circular,
      todos,
      testRatio,
    },
    findings,
  };
}

/**
 * Built-in analyzer for AST complexity, size limits, dead exports, duplication, cycles, and debt.
 */
export class CodeAnalyzer implements Analyzer {
  readonly id = 'code' as const;

  /**
   * Execute code analysis on `ctx`.
   */
  async run(ctx: AnalysisContext): Promise<Finding[]> {
    const { findings } = await analyzeCodebase(ctx);
    return findings;
  }
}

/**
 * Factory helper to create a {@link CodeAnalyzer} instance.
 */
export function createCodeAnalyzer(): CodeAnalyzer {
  return new CodeAnalyzer();
}

export * from './types.js';
