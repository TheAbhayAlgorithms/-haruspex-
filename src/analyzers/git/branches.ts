import type { RawBranchRef } from './client.js';
import type { BranchInfo } from './types.js';

const MS_PER_DAY = 86_400_000;
const DEFAULT_BRANCHES = new Set(['main', 'master', 'develop']);

/**
 * Identify non-default local branches whose latest commit is older than `longLivedBranchDays`.
 */
export function detectLongLivedBranches(
  branches: readonly RawBranchRef[],
  longLivedBranchDays: number,
  now: Date = new Date(),
): BranchInfo[] {
  const nowMs = now.getTime();
  const staleBranches: BranchInfo[] = [];

  for (const branch of branches) {
    if (DEFAULT_BRANCHES.has(branch.name)) {
      continue;
    }
    const commitMs = Date.parse(branch.lastCommitDate);
    if (Number.isNaN(commitMs)) {
      continue;
    }
    const ageDays = Math.floor((nowMs - commitMs) / MS_PER_DAY);
    if (ageDays >= longLivedBranchDays) {
      staleBranches.push({
        name: branch.name,
        current: branch.current,
        lastCommitDate: branch.lastCommitDate,
        ageDays,
      });
    }
  }

  return staleBranches.sort((a, b) => b.ageDays - a.ageDays || a.name.localeCompare(b.name));
}
