import { simpleGit } from 'simple-git';
import type { TodoDebtItem } from './types.js';

const MS_PER_DAY = 86_400_000;

/**
 * Enrich TODO/FIXME/HACK items with author and age (in days) from `git blame`.
 */
export async function enrichTodosWithBlame(
  rootDir: string,
  items: readonly TodoDebtItem[],
  now: Date = new Date(),
): Promise<TodoDebtItem[]> {
  if (items.length === 0) {
    return [];
  }

  const git = simpleGit({ baseDir: rootDir });
  let isRepo = false;
  try {
    isRepo = await git.checkIsRepo();
  } catch {
    return [...items];
  }
  if (!isRepo) {
    return [...items];
  }

  const nowMs = now.getTime();
  const enriched: TodoDebtItem[] = [];

  for (const item of items) {
    try {
      const output = await git.raw([
        'blame',
        '--line-porcelain',
        '-L',
        `${item.line},${item.line}`,
        '--',
        item.file,
      ]);
      const parsed = parsePorcelainBlame(output, nowMs);
      enriched.push({
        ...item,
        author: parsed.author,
        ageDays: parsed.ageDays,
      });
    } catch {
      enriched.push(item);
    }
  }

  return enriched;
}

/**
 * Parse `git blame --line-porcelain` output for author and age in days.
 */
export function parsePorcelainBlame(
  output: string,
  nowMs: number = Date.now(),
): { author?: string; ageDays?: number } {
  let author: string | undefined;
  let authorTimeSec: number | undefined;

  for (const line of output.split('\n')) {
    if (line.startsWith('author ')) {
      author = line.slice('author '.length).trim();
    } else if (line.startsWith('author-time ')) {
      const val = Number.parseInt(line.slice('author-time '.length).trim(), 10);
      if (!Number.isNaN(val)) {
        authorTimeSec = val;
      }
    }
  }

  const ageDays =
    authorTimeSec !== undefined
      ? Math.max(0, Math.floor((nowMs - authorTimeSec * 1000) / MS_PER_DAY))
      : undefined;

  return { author, ageDays };
}
