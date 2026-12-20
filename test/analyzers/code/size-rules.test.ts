import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { Project } from 'ts-morph';
import { collectFunctionAndFileMetrics } from '../../../src/analyzers/code/size-rules.js';

describe('collectFunctionAndFileMetrics', () => {
  it('collects function line counts, parameter counts, and long files', () => {
    const project = new Project({ useInMemoryFileSystem: true });
    const bodyLines = Array.from({ length: 12 }, (_, i) => `  const v${i} = ${i};`).join('\n');
    const sf = project.createSourceFile(
      '/repo/src/big.ts',
      `export function tooMany(a: number, b: number, c: number, d: number, e: number, f: number) {\n${bodyLines}\n  return a;\n}\n`,
    );

    const map = new Map([[path.resolve('/repo/src/big.ts'), 'src/big.ts']]);
    const { functions, longFiles } = collectFunctionAndFileMetrics([sf], map, {
      maxFileLines: 10,
    });

    expect(longFiles).toEqual([{ file: 'src/big.ts', lines: 16 }]);
    expect(functions).toHaveLength(1);
    expect(functions[0]?.parameterCount).toBe(6);
    expect(functions[0]?.lines).toBe(15);
  });
});
