import { describe, expect, it } from 'vitest';
import type { Analyzer } from '../../src/core/plugin.js';
import { AnalyzerRegistry } from '../../src/core/registry.js';

function makeStubAnalyzer(id: string): Analyzer {
  return {
    id,
    async run() {
      return [];
    },
  };
}

describe('AnalyzerRegistry', () => {
  it('registers, retrieves, lists, and unregisters analyzers', () => {
    const registry = new AnalyzerRegistry();
    const git = makeStubAnalyzer('git');
    const code = makeStubAnalyzer('code');

    registry.register(git).register(code);

    expect(registry.has('git')).toBe(true);
    expect(registry.get('code')).toBe(code);
    expect(registry.list()).toEqual([git, code]);

    expect(registry.unregister('git')).toBe(true);
    expect(registry.unregister('git')).toBe(false);
    expect(registry.has('git')).toBe(false);
    expect(registry.list()).toEqual([code]);
  });

  it('throws when registering a duplicate analyzer id', () => {
    const registry = new AnalyzerRegistry();
    registry.register(makeStubAnalyzer('secrets'));

    expect(() => registry.register(makeStubAnalyzer('secrets'))).toThrow(
      'Analyzer "secrets" is already registered',
    );
  });
});
