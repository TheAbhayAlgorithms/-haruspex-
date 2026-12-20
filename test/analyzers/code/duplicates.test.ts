import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { Project } from 'ts-morph';
import { detectDuplicateCode } from '../../../src/analyzers/code/duplicates.js';

describe('detectDuplicateCode', () => {
  it('detects duplicated code blocks across files via token-hash windows', () => {
    const project = new Project({ useInMemoryFileSystem: true });
    const sharedLogic = `
export function processItems(items: number[]): number {
  let total = 0;
  for (const item of items) {
    if (item > 0) {
      total += item * 2;
    } else {
      total -= 1;
    }
  }
  return total;
}
`;

    const sfA = project.createSourceFile('/repo/src/a.ts', sharedLogic);
    const sfB = project.createSourceFile('/repo/src/b.ts', sharedLogic);

    const map = new Map([
      [path.resolve('/repo/src/a.ts'), 'src/a.ts'],
      [path.resolve('/repo/src/b.ts'), 'src/b.ts'],
    ]);

    const dups = detectDuplicateCode([sfA, sfB], map, 20);
    expect(dups).toHaveLength(1);
    expect(dups[0]?.fileA).toBe('src/a.ts');
    expect(dups[0]?.fileB).toBe('src/b.ts');
    expect(dups[0]?.tokenCount).toBe(20);
  });
});
