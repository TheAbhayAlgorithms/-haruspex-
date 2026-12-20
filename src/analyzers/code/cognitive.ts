import { Node, SyntaxKind } from 'ts-morph';
import type { FunctionLikeNode } from './functions.js';

const NESTING_CONSTRUCTS = new Set<SyntaxKind>([
  SyntaxKind.IfStatement,
  SyntaxKind.ForStatement,
  SyntaxKind.ForInStatement,
  SyntaxKind.ForOfStatement,
  SyntaxKind.WhileStatement,
  SyntaxKind.DoStatement,
  SyntaxKind.SwitchStatement,
  SyntaxKind.CatchClause,
  SyntaxKind.ConditionalExpression,
]);

const LOGICAL_OPERATORS = new Set<SyntaxKind>([
  SyntaxKind.AmpersandAmpersandToken,
  SyntaxKind.BarBarToken,
  SyntaxKind.QuestionQuestionToken,
]);

/**
 * Compute cognitive complexity for a function AST node, penalizing deeply nested control flow.
 */
export function calculateCognitiveComplexity(fn: FunctionLikeNode): number {
  let score = 0;

  const visit = (node: Node, nesting: number, isElseIf = false): void => {
    const kind = node.getKind();

    if (
      node !== fn &&
      (Node.isFunctionDeclaration(node) ||
        Node.isMethodDeclaration(node) ||
        Node.isArrowFunction(node) ||
        Node.isFunctionExpression(node))
    ) {
      node.forEachChild((child) => visit(child, nesting + 1));
      return;
    }

    if (Node.isIfStatement(node)) {
      score += isElseIf ? 1 : 1 + nesting;
      visit(node.getExpression(), nesting);
      visit(node.getThenStatement(), isElseIf ? nesting : nesting + 1);

      const elseStmt = node.getElseStatement();
      if (elseStmt) {
        if (Node.isIfStatement(elseStmt)) {
          visit(elseStmt, nesting, true);
        } else {
          score += 1;
          visit(elseStmt, nesting + 1);
        }
      }
      return;
    }

    if (NESTING_CONSTRUCTS.has(kind)) {
      score += 1 + nesting;
      node.forEachChild((child) => visit(child, nesting + 1));
      return;
    }

    if (Node.isBinaryExpression(node)) {
      const opKind = node.getOperatorToken().getKind();
      if (LOGICAL_OPERATORS.has(opKind)) {
        const parent = node.getParent();
        const sameParentOp =
          parent &&
          Node.isBinaryExpression(parent) &&
          parent.getOperatorToken().getKind() === opKind;
        if (!sameParentOp) {
          score += 1;
        }
      }
    }

    node.forEachChild((child) => visit(child, nesting));
  };

  visit(fn, 0);
  return score;
}
