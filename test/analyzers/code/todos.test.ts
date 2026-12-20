import { describe, expect, it } from 'vitest';
import { extractTodosFromText } from '../../../src/analyzers/code/todos.js';

describe('extractTodosFromText', () => {
  it('extracts TODO, FIXME, and HACK comments with line numbers', () => {
    const code = `
// TODO: refactor this helper
const a = 1;
/* FIXME: handle edge case */
# HACK: temporary workaround
`;

    expect(extractTodosFromText('src/app.ts', code)).toEqual([
      { file: 'src/app.ts', line: 2, tag: 'TODO', text: 'refactor this helper' },
      { file: 'src/app.ts', line: 4, tag: 'FIXME', text: 'handle edge case' },
      { file: 'src/app.ts', line: 5, tag: 'HACK', text: 'temporary workaround' },
    ]);
  });
});
