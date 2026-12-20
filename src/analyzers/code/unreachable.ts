import path from 'node:path';
import { Node, SyntaxKind, type SourceFile, type Statement } from 'ts-morph';
import type { UnreachableCodeInfo } from './types.js';

const TERMINATING_KINDS = new Set<SyntaxKind>([
  SyntaxKind.ReturnStatement,
  SyntaxKind.ThrowStatement,
  SyntaxKind.BreakStatement,
  SyntaxKind.ContinueStatement,
]);

/**
 * Detect statements in blocks or switch clauses that appear after an unconditional terminator.
 */
export function detectUnreachableCode(
  sourceFiles: readonly SourceFile[],
  relativePathByAbsolute: ReadonlyMap<string, string>,
): UnreachableCodeInfo[] {
  const findings: UnreachableCodeInfo[] = [];

  for (const sf of sourceFiles) {
    const rel = relativePathByAbsolute.get(path.resolve(sf.getFilePath())) ?? sf.getBaseName();

    for (const block of sf.getDescendantsOfKind(SyntaxKind.Block)) {
      scanStatementList(block.getStatements(), rel, findings);
    }
    for (const clause of sf.getDescendantsOfKind(SyntaxKind.CaseClause)) {
      scanStatementList(clause.getStatements(), rel, findings);
    }
    for (const clause of sf.getDescendantsOfKind(SyntaxKind.DefaultClause)) {
      scanStatementList(clause.getStatements(), rel, findings);
    }
  }

  return findings;
}

function scanStatementList(
  statements: readonly Statement[],
  file: string,
  out: UnreachableCodeInfo[],
): void {
  let terminated = false;

  for (const stmt of statements) {
    if (terminated) {
      // Function declarations are hoisted and remain valid after return
      if (Node.isFunctionDeclaration(stmt)) {
        continue;
      }
      out.push({
        file,
        line: stmt.getStartLineNumber(),
        snippet: stmt.getText().split('\n')[0]?.slice(0, 80) ?? '',
      });
      break;
    }

    if (TERMINATING_KINDS.has(stmt.getKind())) {
      terminated = true;
    }
  }
}
