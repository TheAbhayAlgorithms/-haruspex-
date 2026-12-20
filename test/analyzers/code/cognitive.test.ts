import { describe, expect, it } from 'vitest';
import { Project } from 'ts-morph';
import { calculateCognitiveComplexity } from '../../../src/analyzers/code/cognitive.js';
import { extractFunctions } from '../../../src/analyzers/code/functions.js';

describe('calculateCognitiveComplexity', () => {
  it('penalizes nested control flow more heavily than flat if/else chains', () => {
    const project = new Project({ useInMemoryFileSystem: true });
    const sf = project.createSourceFile(
      'cog.ts',
      `
function flat(x: number) {
  if (x === 1) {
    return 'a';
  } else if (x === 2) {
    return 'b';
  } else {
    return 'c';
  }
}

function nested(items: number[]) {
  for (const item of items) {
    if (item > 0) {
      if (item % 2 === 0 && item < 10) {
        return item;
      }
    }
  }
  return 0;
}
`,
    );

    const fns = extractFunctions(sf);
    const flatFn = fns[0];
    const nestedFn = fns[1];
    expect(flatFn).toBeDefined();
    expect(nestedFn).toBeDefined();

    if (flatFn && nestedFn) {
      // if(+1) + else-if(+1) + else(+1) = 3
      expect(calculateCognitiveComplexity(flatFn.node)).toBe(3);
      // for(+1, nest 0) + if(+2, nest 1) + if(+3, nest 2) + &&(+1) = 7
      expect(calculateCognitiveComplexity(nestedFn.node)).toBe(7);
    }
  });
});
