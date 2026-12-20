import { describe, expect, it } from 'vitest';
import { buildStructuralCodeFindings } from '../../../src/analyzers/code/findings-structure.js';

describe('buildStructuralCodeFindings', () => {
  it('maps dead exports, unreachable, duplicates, circular, todos, and test ratio', () => {
    const findings = buildStructuralCodeFindings({
      deadExports: [{ file: 'src/a.ts', name: 'unused', line: 3 }],
      unreachable: [{ file: 'src/b.ts', line: 10, snippet: 'const x = 1;' }],
      duplicates: [{ fileA: 'src/a.ts', lineA: 1, fileB: 'src/b.ts', lineB: 5, tokenCount: 30 }],
      circular: [{ files: ['src/a.ts', 'src/b.ts'] }],
      todos: [
        { file: 'src/c.ts', line: 2, tag: 'TODO', text: 'old item', ageDays: 120, author: 'Alice' },
        { file: 'src/c.ts', line: 4, tag: 'FIXME', text: 'broken' },
      ],
      testRatio: { sourceFiles: 10, testFiles: 1, fileRatio: 0.1 },
    });

    expect(findings.map((f) => ({ id: f.id, severity: f.severity }))).toEqual([
      { id: 'code/dead-export', severity: 'low' },
      { id: 'code/unreachable-code', severity: 'medium' },
      { id: 'code/duplicate-code', severity: 'low' },
      { id: 'code/circular-dependency', severity: 'medium' },
      { id: 'code/todo-debt', severity: 'low' },
      { id: 'code/todo-debt', severity: 'low' },
      { id: 'code/low-test-ratio', severity: 'medium' },
    ]);
  });
});
