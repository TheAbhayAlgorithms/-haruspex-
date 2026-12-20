import type { Finding } from '../../core/types.js';
import type { BranchInfo, CoChangePair, CommitOutlier, DirectoryBusFactor } from './types.js';

const MIN_COMMITS_FOR_BUS_FACTOR = 5;
const MAX_FINDINGS_PER_RULE = 10;

/**
 * Convert bus-factor, co-change coupling, commit outlier, and branch metrics into {@link Finding}s.
 */
export function buildRepoGitFindings(params: {
  busFactors: readonly DirectoryBusFactor[];
  coupling: readonly CoChangePair[];
  outliers: readonly CommitOutlier[];
  longLivedBranches: readonly BranchInfo[];
}): Finding[] {
  const findings: Finding[] = [];

  const lowBusFactors = params.busFactors
    .filter((d) => d.busFactor <= 1 && d.totalCommits >= MIN_COMMITS_FOR_BUS_FACTOR)
    .slice(0, MAX_FINDINGS_PER_RULE);

  for (const dir of lowBusFactors) {
    findings.push({
      id: 'git/low-bus-factor',
      analyzer: 'git',
      severity: 'medium',
      message: `Directory "${dir.directory}" has a bus factor of ${dir.busFactor}`,
      evidence: `${dir.topAuthor} authored ${Math.round(dir.topAuthorShare * 100)}% of ${dir.totalCommits} commits`,
      fix: 'Share ownership via pair programming, code reviews, and documentation for this directory',
      effort: 'medium',
    });
  }

  for (const pair of params.coupling.slice(0, MAX_FINDINGS_PER_RULE)) {
    findings.push({
      id: 'git/co-change-coupling',
      analyzer: 'git',
      severity: pair.confidence >= 0.8 ? 'medium' : 'low',
      file: pair.fileA,
      message: `"${pair.fileA}" and "${pair.fileB}" frequently change together (${Math.round(pair.confidence * 100)}% coupling)`,
      evidence: `Modified together in ${pair.sharedCommits} commit(s)`,
      fix: 'Consider extracting shared abstractions or co-locating tightly coupled modules',
      effort: 'medium',
    });
  }

  for (const outlier of params.outliers.slice(0, MAX_FINDINGS_PER_RULE)) {
    findings.push({
      id: 'git/commit-outlier',
      analyzer: 'git',
      severity: 'low',
      message: `Large commit ${outlier.hash.slice(0, 7)} modified ${outlier.fileCount} files`,
      evidence: `"${outlier.subject}" by ${outlier.authorName} on ${outlier.date}`,
      fix: 'Prefer smaller, atomic commits to simplify code review and bisecting',
      effort: 'trivial',
    });
  }

  for (const branch of params.longLivedBranches.slice(0, MAX_FINDINGS_PER_RULE)) {
    findings.push({
      id: 'git/long-lived-branch',
      analyzer: 'git',
      severity: 'low',
      message: `Branch "${branch.name}" has been inactive for ${branch.ageDays} days`,
      evidence: `Last commit on ${branch.lastCommitDate}`,
      fix: 'Merge, rebase, or delete stale branches to reduce branch divergence',
      effort: 'small',
    });
  }

  return findings;
}
