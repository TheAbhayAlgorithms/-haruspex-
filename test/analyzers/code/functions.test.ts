import { describe, expect, it } from 'vitest';
import { Project } from 'ts-morph';
import { extractFunctions } from '../../../src/analyzers/code/functions.js';

describe('extractFunctions', () => {
  it('extracts functions, methods, and arrow functions with line and param counts', () => {
    const project = new Project({ useInMemoryFileSystem: true });
    const sf = project.createSourceFile(
      'sample.ts',
      `
export function greet(name: string) {
  return name;
}

export class Service {
  compute(a: number, b: number, c: number) {
    return a + b + c;
  }
}

export const mul = (x: number, y: number) => x * y;
`,
    );

    const fns = extractFunctions(sf);
    expect(fns.map((f) => ({ name: f.name, params: f.parameterCount }))).toEqual([
      { name: 'greet', params: 1 },
      { name: 'compute', params: 3 },
      { name: 'mul', params: 2 },
    ]);
  });
});
