import type { AnalysisContext, Analyzer } from '../../core/plugin.js';
import type { Finding } from '../../core/types.js';
import { calculateAuthorStats } from './authors.js';
import { detectLongLivedBranches } from './branches.js';
import { calculateBusFactorByDirectory } from './bus-factor.js';
import { calculateFileChurn } from './churn.js';
import { GitClient } from './client.js';
import { detectCoChangeCoupling } from './coupling.js';
import { buildFileGitFindings } from './findings-files.js';
import { buildRepoGitFindings } from './findings-repo.js';
import { parseGitHistory } from './history.js';
import { rankHotspots } from './hotspots.js';
import { detectCommitOutliers } from './outliers.js';
import { findStaleFiles } from './stale.js';
import type {
  AuthorStats,
  BranchInfo,
  CoChangePair,
  CommitOutlier,
  DirectoryBusFactor,
  FileChurn,
  HotspotEntry,
  StaleFileInfo,
} from './types.js';

/**
 * Full git intelligence metrics computed for a repository.
 */
export interface GitMetrics {
  isGitRepo: boolean;
  isShallow: boolean;
  commitCount: number;
  churn: FileChurn[];
  hotspots: HotspotEntry[];
  staleFiles: StaleFileInfo[];
  authors: AuthorStats[];
  busFactors: DirectoryBusFactor[];
  coupling: CoChangePair[];
  outliers: CommitOutlier[];
  longLivedBranches: BranchInfo[];
}

/**
 * Run all git intelligence metrics against `ctx` and return both metrics and findings.
 */
export async function analyzeGitRepository(
  ctx: AnalysisContext,
  now: Date = new Date(),
): Promise<{ metrics: GitMetrics; findings: Finding[] }> {
  const client = new GitClient(ctx.rootDir);
  const isRepo = await client.isGitRepo();

  if (!isRepo) {
    return {
      metrics: {
        isGitRepo: false,
        isShallow: false,
        commitCount: 0,
        churn: [],
        hotspots: [],
        staleFiles: [],
        authors: [],
        busFactors: [],
        coupling: [],
        outliers: [],
        longLivedBranches: [],
      },
      findings: [],
    };
  }

  const [isShallow, commits, branchRefs] = await Promise.all([
    client.isShallowClone(),
    parseGitHistory(client, {
      since: ctx.config.git.since,
      until: ctx.config.git.until,
    }),
    client.getBranchRefs(),
  ]);

  const churn = calculateFileChurn(commits);
  const hotspots = await rankHotspots(churn, ctx.files);
  const staleFiles = findStaleFiles(churn, ctx.files, ctx.config.git.staleDays, now);
  const authors = calculateAuthorStats(commits);
  const busFactors = calculateBusFactorByDirectory(commits);
  const coupling = detectCoChangeCoupling(commits);
  const outliers = detectCommitOutliers(commits, ctx.config.git.maxCommitFiles);
  const longLivedBranches = detectLongLivedBranches(
    branchRefs,
    ctx.config.git.longLivedBranchDays,
    now,
  );

  const findings = [
    ...buildFileGitFindings({ isShallow, hotspots, staleFiles }),
    ...buildRepoGitFindings({ busFactors, coupling, outliers, longLivedBranches }),
  ];

  return {
    metrics: {
      isGitRepo: true,
      isShallow,
      commitCount: commits.length,
      churn,
      hotspots,
      staleFiles,
      authors,
      busFactors,
      coupling,
      outliers,
      longLivedBranches,
    },
    findings,
  };
}

/**
 * Built-in analyzer for git history, churn hotspots, bus-factor, coupling, and branches.
 */
export class GitAnalyzer implements Analyzer {
  readonly id = 'git' as const;

  /**
   * Execute git intelligence analysis on `ctx`.
   */
  async run(ctx: AnalysisContext): Promise<Finding[]> {
    const { findings } = await analyzeGitRepository(ctx);
    return findings;
  }
}

/**
 * Factory helper to create a {@link GitAnalyzer} instance.
 */
export function createGitAnalyzer(): GitAnalyzer {
  return new GitAnalyzer();
}

export * from './types.js';
