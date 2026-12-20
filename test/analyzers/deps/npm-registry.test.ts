import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NpmRegistryClient } from '../../../src/analyzers/deps/npm-registry.js';
import { DiskCache } from '../../../src/core/cache.js';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })));
});

describe('NpmRegistryClient', () => {
  it('fetches metadata, caches it, and serves subsequent calls from cache', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'haruspex-npm-'));
    tempDirs.push(dir);
    const cache = new DiskCache({ dir });

    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          'dist-tags': { latest: '3.24.2' },
          versions: {
            '3.24.2': { license: 'MIT' },
          },
        }),
        { status: 200 },
      ),
    );

    const client = new NpmRegistryClient({ cache, fetchFn: fetchMock, retryDelayMs: 0 });

    const first = await client.getPackageMetadata('zod');
    const second = await client.getPackageMetadata('zod');

    expect(first).toEqual({
      name: 'zod',
      latestVersion: '3.24.2',
      license: 'MIT',
      deprecated: undefined,
    });
    expect(second).toEqual(first);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('retries on 503 and returns metadata on recovery', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('unavailable', { status: 503 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            'dist-tags': { latest: '1.0.0' },
            versions: { '1.0.0': { deprecated: 'Use @scope/new instead' } },
          }),
          { status: 200 },
        ),
      );

    const client = new NpmRegistryClient({ fetchFn: fetchMock, retryDelayMs: 0 });
    const meta = await client.getPackageMetadata('@scope/old');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(meta?.deprecated).toBe('Use @scope/new instead');
  });

  it('never performs network calls in offline mode', async () => {
    const fetchMock = vi.fn<typeof fetch>();
    const client = new NpmRegistryClient({ offline: true, fetchFn: fetchMock });

    const meta = await client.getPackageMetadata('chalk');
    expect(meta).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
