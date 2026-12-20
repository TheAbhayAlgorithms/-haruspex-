import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OsvClient, mapOsvSeverity } from '../../../src/analyzers/deps/osv.js';
import { DiskCache } from '../../../src/core/cache.js';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })));
});

describe('mapOsvSeverity', () => {
  it('maps database_specific and CVSS numeric scores', () => {
    expect(mapOsvSeverity({ database_specific: { severity: 'CRITICAL' } })).toBe('critical');
    expect(mapOsvSeverity({ database_specific: { severity: 'HIGH' } })).toBe('high');
    expect(mapOsvSeverity({ database_specific: { severity: 'MODERATE' } })).toBe('medium');
    expect(mapOsvSeverity({ severity: [{ type: 'CVSS_V3', score: '9.8' }] })).toBe('critical');
    expect(mapOsvSeverity({ severity: [{ type: 'CVSS_V3', score: '7.5' }] })).toBe('high');
    expect(mapOsvSeverity({ severity: [{ type: 'CVSS_V3', score: '3.1' }] })).toBe('low');
    expect(mapOsvSeverity(undefined)).toBe('medium');
  });
});

describe('OsvClient', () => {
  it('queries OSV batch API, fetches details, and caches results', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'haruspex-osv-'));
    tempDirs.push(dir);
    const cache = new DiskCache({ dir });

    const fetchMock = vi.fn<typeof fetch>(async (url) => {
      const target = String(url);
      if (target.endsWith('/querybatch')) {
        return new Response(
          JSON.stringify({
            results: [{ vulns: [{ id: 'GHSA-1234' }] }, { vulns: [] }],
          }),
          { status: 200 },
        );
      }
      if (target.endsWith('/vulns/GHSA-1234')) {
        return new Response(
          JSON.stringify({
            id: 'GHSA-1234',
            summary: 'Prototype pollution in lodash',
            aliases: ['CVE-2021-23337'],
            database_specific: { severity: 'HIGH' },
            affected: [{ ranges: [{ events: [{ fixed: '4.17.21' }] }] }],
          }),
          { status: 200 },
        );
      }
      return new Response('not found', { status: 404 });
    });

    const client = new OsvClient({ cache, fetchFn: fetchMock });
    const queries = [
      { name: 'lodash', version: '4.17.20', ecosystem: 'npm' as const },
      { name: 'zod', version: '3.24.2', ecosystem: 'npm' as const },
    ];

    const first = await client.queryBatch(queries);
    const second = await client.queryBatch(queries);

    expect(first).toEqual([
      {
        id: 'GHSA-1234',
        packageName: 'lodash',
        packageVersion: '4.17.20',
        ecosystem: 'npm',
        summary: 'Prototype pollution in lodash',
        severity: 'high',
        fixedVersion: '4.17.21',
        aliases: ['CVE-2021-23337'],
      },
    ]);
    expect(second).toEqual(first);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('skips network calls when offline is true', async () => {
    const fetchMock = vi.fn<typeof fetch>();
    const client = new OsvClient({ offline: true, fetchFn: fetchMock });

    const vulns = await client.queryBatch([
      { name: 'lodash', version: '4.17.20', ecosystem: 'npm' },
    ]);
    expect(vulns).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
