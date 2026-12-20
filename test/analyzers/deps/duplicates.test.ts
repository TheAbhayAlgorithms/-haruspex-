import { describe, expect, it } from 'vitest';
import { detectDuplicateVersions } from '../../../src/analyzers/deps/duplicates.js';
import type { ResolvedPackage } from '../../../src/analyzers/deps/types.js';

describe('detectDuplicateVersions', () => {
  it('flags packages resolved to multiple distinct versions', () => {
    const resolved: ResolvedPackage[] = [
      { name: 'chalk', version: '4.1.2', ecosystem: 'npm', dependencies: {} },
      { name: 'chalk', version: '5.4.1', ecosystem: 'npm', dependencies: {} },
      { name: 'zod', version: '3.24.2', ecosystem: 'npm', dependencies: {} },
      { name: 'zod', version: '3.24.2', ecosystem: 'npm', dependencies: {} },
    ];

    expect(detectDuplicateVersions(resolved)).toEqual([
      { name: 'chalk', versions: ['4.1.2', '5.4.1'] },
    ]);
  });
});
