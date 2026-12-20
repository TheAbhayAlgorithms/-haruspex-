import {
  Node,
  SyntaxKind,
  type ArrowFunction,
  type FunctionDeclaration,
  type FunctionExpression,
  type MethodDeclaration,
  type SourceFile,
} from 'ts-morph';

/**
 * Union of function-like AST node types analyzed for complexity and size.
 */
export type FunctionLikeNode =
  FunctionDeclaration | MethodDeclaration | ArrowFunction | FunctionExpression;

/**
 * Metadata for an extracted function-like AST node.
 */
export interface ExtractedFunction {
  node: FunctionLikeNode;
  name: string;
  line: number;
  endLine: number;
  lines: number;
  parameterCount: number;
}

/**
 * Extract all named and anonymous function-like declarations from a {@link SourceFile}.
 */
export function extractFunctions(sourceFile: SourceFile): ExtractedFunction[] {
  const functions: ExtractedFunction[] = [];

  for (const node of sourceFile.getDescendants()) {
    if (
      Node.isFunctionDeclaration(node) ||
      Node.isMethodDeclaration(node) ||
      Node.isArrowFunction(node) ||
      Node.isFunctionExpression(node)
    ) {
      const line = node.getStartLineNumber();
      const endLine = node.getEndLineNumber();
      functions.push({
        node,
        name: resolveFunctionName(node, line),
        line,
        endLine,
        lines: Math.max(1, endLine - line + 1),
        parameterCount: node.getParameters().length,
      });
    }
  }

  return functions;
}

function resolveFunctionName(node: FunctionLikeNode, line: number): string {
  if (Node.isFunctionDeclaration(node) || Node.isMethodDeclaration(node)) {
    return node.getName() ?? `<anonymous:${line}>`;
  }

  if (Node.isFunctionExpression(node)) {
    const fnName = node.getName();
    if (fnName) {
      return fnName;
    }
  }

  const parent = node.getParent();
  if (parent && Node.isVariableDeclaration(parent)) {
    return parent.getName();
  }
  if (parent && Node.isPropertyAssignment(parent)) {
    return parent.getName();
  }
  if (parent && parent.getKind() === SyntaxKind.BinaryExpression) {
    const left = parent.getFirstChild();
    if (left) {
      return left.getText();
    }
  }

  return `<anonymous:${line}>`;
}
