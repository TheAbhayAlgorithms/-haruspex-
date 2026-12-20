import crypto from 'node:crypto';
import path from 'node:path';
import { Node, SyntaxKind, type SourceFile } from 'ts-morph';
import type { DuplicateCodeBlock } from './types.js';

interface TokenRef {
  text: string;
  line: number;
}

interface WindowLocation {
  file: string;
  line: number;
  startIdx: number;
}

/**
 * Detect duplicated code blocks across files using sliding token-hash windows.
 */
export function detectDuplicateCode(
  sourceFiles: readonly SourceFile[],
  relativePathByAbsolute: ReadonlyMap<string, string>,
  windowSize = 30,
): DuplicateCodeBlock[] {
  if (windowSize < 5) {
    return [];
  }

  const seenHashes = new Map<string, WindowLocation>();
  const duplicates: DuplicateCodeBlock[] = [];
  const reportedPairs = new Set<string>();

  for (const sf of sourceFiles) {
    const file = relativePathByAbsolute.get(path.resolve(sf.getFilePath())) ?? sf.getBaseName();
    const tokens = tokenizeSourceFile(sf);
    if (tokens.length < windowSize) {
      continue;
    }

    for (let i = 0; i <= tokens.length - windowSize; i++) {
      const windowTokens = tokens.slice(i, i + windowSize);
      const firstToken = windowTokens[0];
      if (!firstToken) continue;

      const signature = windowTokens.map((t) => t.text).join('\0');
      const hash = crypto.createHash('sha1').update(signature).digest('hex');

      const existing = seenHashes.get(hash);
      if (!existing) {
        seenHashes.set(hash, { file, line: firstToken.line, startIdx: i });
        continue;
      }

      // Skip overlapping windows within the same file
      if (existing.file === file && Math.abs(i - existing.startIdx) < windowSize) {
        continue;
      }

      const pairKey = `${existing.file}:${existing.line}->${file}:${firstToken.line}`;
      if (reportedPairs.has(pairKey)) {
        continue;
      }
      reportedPairs.add(pairKey);

      duplicates.push({
        fileA: existing.file,
        lineA: existing.line,
        fileB: file,
        lineB: firstToken.line,
        tokenCount: windowSize,
      });

      // Advance past this matched window to avoid emitting every consecutive shifted offset
      i += windowSize - 1;
    }
  }

  return duplicates;
}

function tokenizeSourceFile(sf: SourceFile): TokenRef[] {
  const tokens: TokenRef[] = [];

  const visit = (node: Node): void => {
    if (Node.isImportDeclaration(node) || Node.isExportDeclaration(node)) {
      return;
    }

    if (node.getChildCount() === 0) {
      const kind = node.getKind();
      if (
        kind !== SyntaxKind.EndOfFileToken &&
        kind !== SyntaxKind.SingleLineCommentTrivia &&
        kind !== SyntaxKind.MultiLineCommentTrivia
      ) {
        const text = node.getText().trim();
        if (text.length > 0) {
          tokens.push({ text, line: node.getStartLineNumber() });
        }
      }
      return;
    }

    node.forEachChild(visit);
  };

  visit(sf);
  return tokens;
}
