import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { loadIgnoreMatcher } from '../../src/core/ignore.js';

const tempDirs: string[] = [];

async function makeTempDir(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'haruspex-ignore-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })));
});

describe('loadIgnoreMatcher', () => {
  it('always ignores .git, .haruspex, and node_modules', async () => {
    const dir = await makeTempDir();
    const matcher = await loadIgnoreMatcher(dir);

    expect(matcher.isIgnored('.git/config')).toBe(true);
    expect(matcher.isIgnored('.haruspex/cache/abc.json')).toBe(true);
    expect(matcher.isIgnored('node_modules/pkg/index.js')).toBe(true);
    expect(matcher.isIgnored('src/index.ts')).toBe(false);
  });

  it('honors .gitignore, .haruspexignore, and extra patterns', async () => {
    const dir = await makeTempDir();
    await fs.writeFile(path.join(dir, '.gitignore'), 'dist/\n*.log\n');
    await fs.writeFile(path.join(dir, '.haruspexignore'), 'fixtures/\n');

    const matcher = await loadIgnoreMatcher(dir, ['**/*.generated.ts']);

    expect(matcher.isIgnored('dist/index.js')).toBe(true);
    expect(matcher.isIgnored('error.log')).toBe(true);
    expect(matcher.isIgnored('fixtures/repo/a.ts')).toBe(true);
    expect(matcher.isIgnored('src/api.generated.ts')).toBe(true);
    expect(matcher.isIgnored('src/api.ts')).toBe(false);
  });

  it('normalizes Windows-style backslashes and leading slashes', async () => {
    const dir = await makeTempDir();
    await fs.writeFile(path.join(dir, '.haruspexignore'), 'secret/**\n');
    const matcher = await loadIgnoreMatcher(dir);

    expect(matcher.isIgnored('secret\\key.txt')).toBe(true);
    expect(matcher.isIgnored('./secret/key.txt')).toBe(true);
    expect(matcher.isIgnored('')).toBe(false);
  });
});
