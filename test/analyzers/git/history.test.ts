import { afterEach, describe, expect, it } from 'vitest';
import { COMMIT_DELIMITER, FIELD_DELIMITER, GitClient } from '../../../src/analyzers/git/client.js';
import { parseGitHistory, parseRawLog } from '../../../src/analyzers/git/history.js';
import { GitFixtureRepo } from '../../fixtures/git-repo.js';

const cleanups: Array<() => Promise<void>> = [];

afterEach(async () => {
  await Promise.all(cleanups.splice(0).map((fn) => fn()));
});

describe('parseRawLog', () => {
  it('parses commits, binary numstat, and rename paths', () => {
    const header = [
      COMMIT_DELIMITER,
      'abc123',
      'Alice',
      'alice@example.com',
      '2026-01-10T12:00:00Z',
      'refactor: rename module',
    ].join(FIELD_DELIMITER);

    const raw = [
      header,
      '10\t2\tsrc/{old.ts => new.ts}',
      '-\t-\tassets/logo.png',
      '5\t0\told.md => docs/new.md',
    ].join('\n');

    const commits = parseRawLog(raw);
    expect(commits).toHaveLength(1);
    expect(commits[0]?.hash).toBe('abc123');
    expect(commits[0]?.files).toEqual([
      { path: 'src/new.ts', insertions: 10, deletions: 2 },
      { path: 'assets/logo.png', insertions: 0, deletions: 0 },
      { path: 'docs/new.md', insertions: 5, deletions: 0 },
    ]);
  });

  it('returns empty array for empty input', () => {
    expect(parseRawLog('   \n ')).toEqual([]);
  });
});

describe('parseGitHistory', () => {
  it('filters commits using since and until windows', async () => {
    const repo = await GitFixtureRepo.create();
    cleanups.push(() => repo.cleanup());

    await repo.commit({
      files: { 'a.ts': 'export const a = 1;\n' },
      message: 'feat: jan commit',
      authorName: 'Alice',
      authorEmail: 'alice@example.com',
      date: '2026-01-05T10:00:00Z',
    });
    await repo.commit({
      files: { 'b.ts': 'export const b = 2;\n' },
      message: 'feat: feb commit',
      authorName: 'Bob',
      authorEmail: 'bob@example.com',
      date: '2026-02-10T10:00:00Z',
    });
    await repo.commit({
      files: { 'c.ts': 'export const c = 3;\n' },
      message: 'feat: mar commit',
      authorName: 'Carol',
      authorEmail: 'carol@example.com',
      date: '2026-03-15T10:00:00Z',
    });

    const client = new GitClient(repo.dir);
    const all = await parseGitHistory(client);
    expect(all).toHaveLength(3);

    const windowed = await parseGitHistory(client, {
      since: '2026-02-01T00:00:00Z',
      until: '2026-02-28T23:59:59Z',
    });
    expect(windowed).toHaveLength(1);
    expect(windowed[0]?.subject).toBe('feat: feb commit');
    expect(windowed[0]?.authorName).toBe('Bob');
  });
});
