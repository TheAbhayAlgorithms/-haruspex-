import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { estimateStructuralComplexity, rankHotspots } from '../../../src/analyzers/git/hotspots.js';
import type { FileChurn } from '../../../src/analyzers/git/types.js';
import type { FileEntry } from '../../../src/core/plugin.js';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })));
});

describe('hotspots', () => {
  it('estimates structural complexity from control-flow tokens', () => {
    expect(estimateStructuralComplexity('export const x = 1;')).toBe(1);
    expect(
      estimateStructuralComplexity('if (a && b) { for (const x of y) { return x ? 1 : 2; } }'),
    ).toBe(5);
  });

  it('ranks hotspots by commits * complexity for existing files', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'haruspex-hotspot-'));
    tempDirs.push(dir);

    const complexPath = path.join(dir, 'complex.ts');
    const simplePath = path.join(dir, 'simple.ts');
    await fs.writeFile(
      complexPath,
      'export function f(a: number) { if (a > 0) { if (a < 10) { return 1; } } return 0; }\n',
    );
    await fs.writeFile(simplePath, 'export const simple = 1;\n');

    const files: FileEntry[] = [
      { path: 'complex.ts', absolutePath: complexPath, language: 'typescript', size: 80 },
      { path: 'simple.ts', absolutePath: simplePath, language: 'typescript', size: 25 },
    ];

    const churn: FileChurn[] = [
      {
        path: 'simple.ts',
        commits: 5,
        insertions: 50,
        deletions: 10,
        totalChurn: 60,
        lastModified: '2026-01-01T00:00:00Z',
      },
      {
        path: 'complex.ts',
        commits: 4,
        insertions: 40,
        deletions: 5,
        totalChurn: 45,
        lastModified: '2026-01-02T00:00:00Z',
      },
      {
        path: 'deleted.ts',
        commits: 20,
        insertions: 200,
        deletions: 200,
        totalChurn: 400,
        lastModified: '2026-01-03T00:00:00Z',
      },
    ];

    const hotspots = await rankHotspots(churn, files);
    expect(hotspots).toHaveLength(2);
    expect(hotspots[0]?.path).toBe('complex.ts');
    expect(hotspots[0]?.score).toBe(12); // 4 commits * complexity 3
    expect(hotspots[1]?.path).toBe('simple.ts');
    expect(hotspots[1]?.score).toBe(5);
  });
});
