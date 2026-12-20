import { describe, expect, it } from 'vitest';
import { Project } from 'ts-morph';
import { calculateCyclomaticComplexity } from '../../../src/analyzers/code/cyclomatic.js';
import { extractFunctions } from '../../../src/analyzers/code/functions.js';

describe('calculateCyclomaticComplexity', () => {
  it('computes complexity 1 for linear functions and increments per branch/logical op', () => {
    const project = new Project({ useInMemoryFileSystem: true });
    const sf = project.createSourceFile(
      'cc.ts',
      `
function simple(x: number) {
  return x + 1;
}

function branched(a: number, b: boolean) {
  if (a > 0 && b) {
    for (let i = 0; i < a; i++) {
      if (i % 2 === 0 || i === 5) {
        return i;
      }
    }
  }
  return a > 10 ? 10 : 0;
}
`,
    );

    const fns = extractFunctions(sf);
    const simpleFn = fns[0];
    const branchedFn = fns[1];
    expect(simpleFn).toBeDefined();
    expect(branchedFn).toBeDefined();
    if (simpleFn && branchedFn) {
      expect(calculateCyclomaticComplexity(simpleFn.node)).toBe(1);
      // 1 + if(1) + &&(1) + for(1) + if(1) + ||(1) + ?:(1) = 7
      expect(calculateCyclomaticComplexity(branchedFn.node)).toBe(7);
    }
  });
});
