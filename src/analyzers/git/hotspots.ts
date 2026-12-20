import fs from 'node:fs/promises';
import type { FileEntry } from '../../core/plugin.js';
import type { FileChurn, HotspotEntry } from './types.js';

const BRANCH_TOKEN_REGEX = /\b(if|else|for|while|switch|case|catch|elif|except)\b|&&|\|\||\?/g;

/**
 * Estimate lightweight structural complexity for a file from branch tokens.
 */
export function estimateStructuralComplexity(content: string): number {
  const matches = content.match(BRANCH_TOKEN_REGEX);
  return 1 + (matches ? matches.length : 0);
}

/**
 * Rank repository files by hotspot score (`commits * complexity`).
 */
export async function rankHotspots(
  churnList: readonly FileChurn[],
  files: readonly FileEntry[],
  complexityOverrides?: ReadonlyMap<string, number>,
): Promise<HotspotEntry[]> {
  const fileMap = new Map<string, FileEntry>();
  for (const file of files) {
    fileMap.set(file.path, file);
  }

  const entries: HotspotEntry[] = [];
  for (const churn of churnList) {
    const file = fileMap.get(churn.path);
    if (!file) {
      continue;
    }

    let complexity = complexityOverrides?.get(churn.path);
    if (complexity === undefined) {
      complexity = await readFileComplexity(file);
    }

    const score = churn.commits * complexity;
    entries.push({
      path: churn.path,
      commits: churn.commits,
      totalChurn: churn.totalChurn,
      complexity,
      score,
    });
  }

  entries.sort(
    (a, b) => b.score - a.score || b.totalChurn - a.totalChurn || a.path.localeCompare(b.path),
  );
  return entries;
}

async function readFileComplexity(file: FileEntry): Promise<number> {
  if (file.language === 'json' || file.language === 'markdown' || file.language === 'other') {
    return 1;
  }
  try {
    const content = await fs.readFile(file.absolutePath, 'utf8');
    return estimateStructuralComplexity(content);
  } catch {
    return 1;
  }
}
