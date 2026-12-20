import { afterEach, describe, expect, it } from 'vitest';
import { createCodeAnalyzer } from '../../../src/analyzers/code/index.js';
import { DEFAULT_CONFIG } from '../../../src/core/config-schema.js';
import { AnalysisEngine } from '../../../src/core/engine.js';
import { Logger } from '../../../src/core/logger.js';
import { AnalyzerRegistry } from '../../../src/core/registry.js';
import { createCodeFixtureRepo } from '../../fixtures/code-repo.js';

const cleanups: Array<() => Promise<void>> = [];

afterEach(async () => {
  await Promise.all(cleanups.splice(0).map((fn) => fn()));
});

describe('CodeAnalyzer', () => {
  it('detects complexity, dead exports, unreachable code, cycles, duplicates, todos, and test ratio', async () => {
    const dupBlock = `
export function compute(items: number[], offset: number): number {
  let sum = offset;
  let count = 0;
  for (const x of items) {
    if (x > 0) {
      sum += x * 2 + 1;
      count += 1;
    } else if (x < 0) {
      sum -= x + 1;
      count += 1;
    } else {
      sum += count;
    }
  }
  return sum + count;
}
`;
    const fixture = await createCodeFixtureRepo({
      'src/a.ts': `
import { b } from './b.js';
// TODO: break this cycle
export const a = b;
export function unusedExport() {
  return 1;
  const dead = 2;
  return dead;
}
${dupBlock}
`,
      'src/b.ts': `
import { a } from './a.js';
export const b = a;
export function complex(p1: number, p2: number, p3: number, p4: number, p5: number, p6: number) {
  if (p1 > 0 && p2 > 0) {
    if (p3 > 0 || p4 > 0) {
      return p5 + p6;
    }
  }
  return 0;
}
${dupBlock}
`,
      'src/c.ts': 'export const c = 1;\n',
      'src/d.ts': 'export const d = 2;\n',
      'src/e.ts': 'export const e = 3;\n',
    });
    cleanups.push(fixture.cleanup);

    const registry = new AnalyzerRegistry().register(createCodeAnalyzer());
    const engine = new AnalysisEngine(registry, new Logger({ level: 'silent' }));

    const result = await engine.run({
      rootDir: fixture.dir,
      quiet: true,
      config: {
        ...DEFAULT_CONFIG,
        code: {
          ...DEFAULT_CONFIG.code,
          maxCyclomatic: 4,
          maxCognitive: 4,
          maxParams: 5,
        },
      },
    });

    const ids = new Set(result.findings.map((f) => f.id));
    expect(ids.has('code/high-cyclomatic')).toBe(true);
    expect(ids.has('code/high-cognitive')).toBe(true);
    expect(ids.has('code/too-many-params')).toBe(true);
    expect(ids.has('code/dead-export')).toBe(true);
    expect(ids.has('code/unreachable-code')).toBe(true);
    expect(ids.has('code/circular-dependency')).toBe(true);
    expect(ids.has('code/duplicate-code')).toBe(true);
    expect(ids.has('code/todo-debt')).toBe(true);
    expect(ids.has('code/low-test-ratio')).toBe(true);
  });
});
