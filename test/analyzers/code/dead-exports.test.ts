import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { Project } from 'ts-morph';
import { detectDeadExports } from '../../../src/analyzers/code/dead-exports.js';

describe('detectDeadExports', () => {
  it('detects unused exports while tracking ESM .js imports and barrel files', () => {
    const project = new Project({ useInMemoryFileSystem: true });
    const sfUtil = project.createSourceFile(
      '/repo/src/util.ts',
      `
export function usedFn() { return 1; }
export function deadFn() { return 2; }
`,
    );
    const sfIndex = project.createSourceFile(
      '/repo/src/index.ts',
      `
import { usedFn } from './util.js';
export const value = usedFn();
`,
    );

    const map = new Map([
      [path.resolve('/repo/src/util.ts'), 'src/util.ts'],
      [path.resolve('/repo/src/index.ts'), 'src/index.ts'],
    ]);

    const dead = detectDeadExports([sfUtil, sfIndex], map);
    expect(dead).toEqual([{ file: 'src/util.ts', name: 'deadFn', line: 3 }]);
  });
});
