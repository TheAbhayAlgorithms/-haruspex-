import { afterEach, describe, expect, it } from 'vitest';
import {
  enrichTodosWithBlame,
  parsePorcelainBlame,
} from '../../../src/analyzers/code/todo-blame.js';
import { GitFixtureRepo } from '../../fixtures/git-repo.js';

const cleanups: Array<() => Promise<void>> = [];

afterEach(async () => {
  await Promise.all(cleanups.splice(0).map((fn) => fn()));
});

describe('parsePorcelainBlame', () => {
  it('extracts author and ageDays from porcelain blame output', () => {
    const nowMs = Date.parse('2026-04-01T00:00:00Z');
    const authorTimeSec = Math.floor(Date.parse('2026-01-01T00:00:00Z') / 1000);
    const output = `abc123 1 1 1\nauthor Alice\nauthor-time ${authorTimeSec}\n`;

    expect(parsePorcelainBlame(output, nowMs)).toEqual({
      author: 'Alice',
      ageDays: 90,
    });
  });
});

describe('enrichTodosWithBlame', () => {
  it('attaches author and ageDays from git blame in a real git repo', async () => {
    const repo = await GitFixtureRepo.create();
    cleanups.push(() => repo.cleanup());

    await repo.commit({
      files: { 'src/app.ts': '// TODO: clean up\nexport const x = 1;\n' },
      message: 'feat: add todo',
      authorName: 'Alice',
      authorEmail: 'alice@example.com',
      date: '2026-01-01T00:00:00Z',
    });

    const enriched = await enrichTodosWithBlame(
      repo.dir,
      [{ file: 'src/app.ts', line: 1, tag: 'TODO', text: 'clean up' }],
      new Date('2026-02-01T00:00:00Z'),
    );

    expect(enriched).toEqual([
      {
        file: 'src/app.ts',
        line: 1,
        tag: 'TODO',
        text: 'clean up',
        author: 'Alice',
        ageDays: 31,
      },
    ]);
  });
});
