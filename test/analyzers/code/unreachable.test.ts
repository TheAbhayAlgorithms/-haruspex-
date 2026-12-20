import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { Project } from 'ts-morph';
import { detectUnreachableCode } from '../../../src/analyzers/code/unreachable.js';

describe('detectUnreachableCode', () => {
  it('detects statements after return/throw while allowing hoisted function declarations', () => {
    const project = new Project({ useInMemoryFileSystem: true });
    const sf = project.createSourceFile(
      '/repo/src/flow.ts',
      `
function demo(x: number) {
  if (x < 0) {
    throw new Error('negative');
    console.log('unreachable throw');
  }
  return helper();
  const dead = 42;
  function helper() {
    return 1;
  }
}
`,
    );

    const map = new Map([[path.resolve('/repo/src/flow.ts'), 'src/flow.ts']]);
    const issues = detectUnreachableCode([sf], map);

    expect(issues).toEqual([
      { file: 'src/flow.ts', line: 8, snippet: 'const dead = 42;' },
      { file: 'src/flow.ts', line: 5, snippet: "console.log('unreachable throw');" },
    ]);
  });
});
