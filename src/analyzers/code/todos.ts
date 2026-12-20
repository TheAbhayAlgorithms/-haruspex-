import fs from 'node:fs/promises';
import type { FileEntry } from '../../core/plugin.js';
import type { TodoDebtItem } from './types.js';

const TODO_PATTERN = /(?:\/\/|#|\/\*)\s*(TODO|FIXME|HACK)\b[:\s-]*(.*)$/i;

/**
 * Scan source text for `TODO`, `FIXME`, and `HACK` comments.
 */
export function extractTodosFromText(file: string, content: string): TodoDebtItem[] {
  const items: TodoDebtItem[] = [];
  const lines = content.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const lineText = lines[i] ?? '';
    const match = lineText.match(TODO_PATTERN);
    if (match?.[1]) {
      const tag = match[1].toUpperCase() as TodoDebtItem['tag'];
      const text = (match[2] ?? '').replace(/\*\/\s*$/, '').trim();
      items.push({
        file,
        line: i + 1,
        tag,
        text: text || tag,
      });
    }
  }

  return items;
}

/**
 * Scan code files for `TODO`, `FIXME`, and `HACK` comments.
 */
export async function scanTodoComments(files: readonly FileEntry[]): Promise<TodoDebtItem[]> {
  const items: TodoDebtItem[] = [];

  for (const file of files) {
    if (
      file.language !== 'typescript' &&
      file.language !== 'javascript' &&
      file.language !== 'python' &&
      file.language !== 'go'
    ) {
      continue;
    }

    try {
      const content = await fs.readFile(file.absolutePath, 'utf8');
      items.push(...extractTodosFromText(file.path, content));
    } catch {
      // Skip unreadable files
    }
  }

  return items;
}
