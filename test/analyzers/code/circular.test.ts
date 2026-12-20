import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { Project } from 'ts-morph';
import { detectCircularDependencies, tarjanScc } from '../../../src/analyzers/code/circular.js';

describe('tarjanScc', () => {
  it('finds strongly connected components with cycles and excludes acyclic nodes', () => {
    const adj = new Map<string, Set<string>>([
      ['a.ts', new Set(['b.ts'])],
      ['b.ts', new Set(['c.ts'])],
      ['c.ts', new Set(['a.ts'])],
      ['d.ts', new Set(['a.ts'])],
    ]);

    expect(tarjanScc(adj)).toEqual([{ files: ['a.ts', 'b.ts', 'c.ts'] }]);
  });
});

describe('detectCircularDependencies', () => {
  it('detects import cycles across source files', () => {
    const project = new Project({ useInMemoryFileSystem: true });
    const sfA = project.createSourceFile(
      '/repo/src/a.ts',
      `import { b } from './b.js'; export const a = b;`,
    );
    const sfB = project.createSourceFile(
      '/repo/src/b.ts',
      `import { a } from './a.js'; export const b = a;`,
    );
    const sfC = project.createSourceFile('/repo/src/c.ts', `export const c = 1;`);

    const map = new Map([
      [path.resolve('/repo/src/a.ts'), 'src/a.ts'],
      [path.resolve('/repo/src/b.ts'), 'src/b.ts'],
      [path.resolve('/repo/src/c.ts'), 'src/c.ts'],
    ]);

    expect(detectCircularDependencies([sfA, sfB, sfC], map)).toEqual([
      { files: ['src/a.ts', 'src/b.ts'] },
    ]);
  });
});
