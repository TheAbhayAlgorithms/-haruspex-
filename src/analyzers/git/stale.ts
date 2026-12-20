import type { FileEntry } from '../../core/plugin.js';
import type { FileChurn, StaleFileInfo } from './types.js';

const MS_PER_DAY = 86_400_000;

/**
 * Identify existing repository files that have not been modified in at least `staleDays` days.
 */
export function findStaleFiles(
  churnList: readonly FileChurn[],
  files: readonly FileEntry[],
  staleDays: number,
  now: Date = new Date(),
): StaleFileInfo[] {
  const existingPaths = new Set(files.map((f) => f.path));
  const nowMs = now.getTime();
  const stale: StaleFileInfo[] = [];

  for (const churn of churnList) {
    if (!existingPaths.has(churn.path)) {
      continue;
    }
    const modifiedMs = Date.parse(churn.lastModified);
    if (Number.isNaN(modifiedMs)) {
      continue;
    }
    const ageDays = Math.floor((nowMs - modifiedMs) / MS_PER_DAY);
    if (ageDays >= staleDays) {
      stale.push({
        path: churn.path,
        lastModified: churn.lastModified,
        ageDays,
      });
    }
  }

  stale.sort((a, b) => b.ageDays - a.ageDays || a.path.localeCompare(b.path));
  return stale;
}
