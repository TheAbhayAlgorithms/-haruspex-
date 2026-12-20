import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

/**
 * Specification for a commit in a generated test git repository.
 */
export interface FixtureCommitSpec {
  files: Record<string, string>;
  message: string;
  authorName?: string;
  authorEmail?: string;
  date?: string;
}

/**
 * Helper for creating disposable git repositories in tests.
 */
export class GitFixtureRepo {
  readonly dir: string;

  private constructor(dir: string) {
    this.dir = dir;
  }

  /**
   * Create and initialize a new temporary git repository on `main`.
   */
  static async create(prefix = 'haruspex-git-fixture-'): Promise<GitFixtureRepo> {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), prefix));
    const repo = new GitFixtureRepo(dir);
    await repo.git(['init', '-b', 'main']);
    await repo.git(['config', 'user.name', 'Test User']);
    await repo.git(['config', 'user.email', 'test@example.com']);
    return repo;
  }

  /**
   * Create a shallow clone (`--depth=1`) of this repository in a new temp directory.
   */
  async createShallowClone(): Promise<GitFixtureRepo> {
    const cloneDir = await fs.mkdtemp(path.join(os.tmpdir(), 'haruspex-git-shallow-'));
    await execFileAsync('git', ['clone', '--depth=1', `file://${this.dir}`, cloneDir]);
    return new GitFixtureRepo(cloneDir);
  }

  /**
   * Write files and create a commit with optional author and timestamp overrides.
   */
  async commit(spec: FixtureCommitSpec): Promise<void> {
    for (const [relPath, content] of Object.entries(spec.files)) {
      const fullPath = path.join(this.dir, relPath);
      await fs.mkdir(path.dirname(fullPath), { recursive: true });
      await fs.writeFile(fullPath, content, 'utf8');
    }

    await this.git(['add', '.']);

    const authorName = spec.authorName ?? 'Test User';
    const authorEmail = spec.authorEmail ?? 'test@example.com';
    const env: NodeJS.ProcessEnv = {
      ...process.env,
      GIT_AUTHOR_NAME: authorName,
      GIT_AUTHOR_EMAIL: authorEmail,
      GIT_COMMITTER_NAME: authorName,
      GIT_COMMITTER_EMAIL: authorEmail,
    };

    if (spec.date) {
      env.GIT_AUTHOR_DATE = spec.date;
      env.GIT_COMMITTER_DATE = spec.date;
    }

    await execFileAsync('git', ['commit', '-m', spec.message, '--allow-empty'], {
      cwd: this.dir,
      env,
    });
  }

  /**
   * Create and checkout a branch, or checkout an existing branch.
   */
  async checkout(branch: string, create = false): Promise<void> {
    await this.git(create ? ['checkout', '-b', branch] : ['checkout', branch]);
  }

  /**
   * Execute a raw git command inside the fixture repository.
   */
  async git(args: string[]): Promise<string> {
    const { stdout } = await execFileAsync('git', args, { cwd: this.dir });
    return stdout;
  }

  /**
   * Remove the temporary repository directory.
   */
  async cleanup(): Promise<void> {
    await fs.rm(this.dir, { recursive: true, force: true });
  }
}
