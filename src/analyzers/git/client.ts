import { simpleGit, type SimpleGit } from 'simple-git';
import type { GitHistoryOptions } from './types.js';

export const COMMIT_DELIMITER = '---HARUSPEX-COMMIT---';
export const FIELD_DELIMITER = '---HARUSPEX-FIELD---';

/**
 * Raw branch reference record returned by {@link GitClient.getBranchRefs}.
 */
export interface RawBranchRef {
  name: string;
  current: boolean;
  lastCommitDate: string;
}

/**
 * Thin wrapper around `simple-git` for repository metadata and log extraction.
 */
export class GitClient {
  private readonly git: SimpleGit;

  /**
   * Create a {@link GitClient} bound to `rootDir`.
   */
  constructor(rootDir: string) {
    this.git = simpleGit({ baseDir: rootDir });
  }

  /**
   * Return `true` if `rootDir` is inside a valid git work tree.
   */
  async isGitRepo(): Promise<boolean> {
    try {
      return await this.git.checkIsRepo();
    } catch {
      return false;
    }
  }

  /**
   * Return `true` if the repository is a shallow clone.
   */
  async isShallowClone(): Promise<boolean> {
    try {
      const output = await this.git.raw(['rev-parse', '--is-shallow-repository']);
      return output.trim() === 'true';
    } catch {
      return false;
    }
  }

  /**
   * Fetch raw `git log --numstat` output with structured delimiters.
   */
  async getRawLog(options: GitHistoryOptions = {}): Promise<string> {
    const format = [COMMIT_DELIMITER, '%H', '%an', '%ae', '%aI', '%s'].join(FIELD_DELIMITER);

    const args = ['log', `--format=${format}`, '--numstat'];
    if (options.since) {
      args.push(`--since=${options.since}`);
    }
    if (options.until) {
      args.push(`--until=${options.until}`);
    }

    try {
      return await this.git.raw(args);
    } catch {
      return '';
    }
  }

  /**
   * List local branches with their latest commit date.
   */
  async getBranchRefs(): Promise<RawBranchRef[]> {
    try {
      const branchSummary = await this.git.branchLocal();
      const currentName = branchSummary.current;

      const raw = await this.git.raw([
        'for-each-ref',
        '--format=%(refname:short)|%(committerdate:iso-strict)',
        'refs/heads/',
      ]);

      const refs: RawBranchRef[] = [];
      for (const line of raw.split('\n')) {
        const trimmed = line.trim();
        if (!trimmed) {
          continue;
        }
        const sepIdx = trimmed.indexOf('|');
        if (sepIdx === -1) {
          continue;
        }
        const name = trimmed.slice(0, sepIdx);
        const lastCommitDate = trimmed.slice(sepIdx + 1);
        refs.push({
          name,
          current: name === currentName,
          lastCommitDate,
        });
      }
      return refs;
    } catch {
      return [];
    }
  }
}
