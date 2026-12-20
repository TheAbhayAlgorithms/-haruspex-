import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { DiskCache, hashContent, hashFile } from '../../src/core/cache.js';

const tempDirs: string[] = [];

async function makeTempDir(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'haruspex-cache-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })));
});

describe('DiskCache', () => {
  it('stores and retrieves values by key and by file hash', async () => {
    const dir = await makeTempDir();
    const filePath = path.join(dir, 'sample.ts');
    await fs.writeFile(filePath, 'export const x = 42;\n', 'utf8');

    const digest = await hashFile(filePath);
    expect(digest).toBe(hashContent('export const x = 42;\n'));

    const cache = new DiskCache({ dir: path.join(dir, 'cache') });
    await cache.set('greeting', { hello: 'world' });
    expect(await cache.get<{ hello: string }>('greeting')).toEqual({ hello: 'world' });

    await cache.setByFileHash('code', digest, ['finding-1']);
    expect(await cache.getByFileHash<string[]>('code', digest)).toEqual(['finding-1']);
    expect(await cache.getByFileHash<string[]>('code', 'other-hash')).toBeUndefined();
  });

  it('expires entries when ttlMs has elapsed', async () => {
    const dir = await makeTempDir();
    const cache = new DiskCache({ dir: path.join(dir, 'cache'), defaultTtlMs: 1 });

    await cache.set('ephemeral', 'value', 1);
    await new Promise((resolve) => setTimeout(resolve, 15));

    expect(await cache.get('ephemeral')).toBeUndefined();
  });

  it('acts as a no-op when disabled and supports clear()', async () => {
    const dir = await makeTempDir();
    const disabled = new DiskCache({ dir: path.join(dir, 'disabled'), enabled: false });
    await disabled.set('k', 'v');
    expect(await disabled.get('k')).toBeUndefined();

    const cache = new DiskCache({ dir: path.join(dir, 'enabled') });
    await cache.set('k', 'v');
    expect(await cache.get('k')).toBe('v');
    await cache.clear();
    expect(await cache.get('k')).toBeUndefined();
  });
});
