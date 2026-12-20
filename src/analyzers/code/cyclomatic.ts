import { Node, SyntaxKind } from 'ts-morph';
import type { FunctionLikeNode } from './functions.js';

const BRANCH_KINDS = new Set<SyntaxKind>([
  SyntaxKind.IfStatement,
  SyntaxKind.ForStatement,
  SyntaxKind.ForInStatement,
  SyntaxKind.ForOfStatement,
  SyntaxKind.WhileStatement,
  SyntaxKind.DoStatement,
  SyntaxKind.CaseClause,
  SyntaxKind.CatchClause,
  SyntaxKind.ConditionalExpression,
]);

const LOGICAL_OPERATORS = new Set<SyntaxKind>([
  SyntaxKind.AmpersandAmpersandToken,
  SyntaxKind.BarBarToken,
  SyntaxKind.QuestionQuestionToken,
]);

/**
 * Compute McCabe cyclomatic complexity for a single function AST node.
 */
export function calculateCyclomaticComplexity(fn: FunctionLikeNode): number {
  let complexity = 1;

  const visit = (node: Node): void => {
    if (
      node !== fn &&
      (Node.isFunctionDeclaration(node) ||
        Node.isMethodDeclaration(node) ||
        Node.isArrowFunction(node) ||
        Node.isFunctionExpression(node))
    ) {
      return;
    }

    const kind = node.getKind();
    if (BRANCH_KINDS.has(kind)) {
      complexity += 1;
    } else if (Node.isBinaryExpression(node)) {
      const opKind = node.getOperatorToken().getKind();
      if (LOGICAL_OPERATORS.has(opKind)) {
        complexity += 1;
      }
    }

    node.forEachChild(visit);
  };

  visit(fn);
  return complexity;
}
