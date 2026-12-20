import { describe, expect, it } from 'vitest';
import { buildDependencyTree } from '../../../src/analyzers/deps/tree.js';
import type { ParsedManifest, ResolvedPackage } from '../../../src/analyzers/deps/types.js';

describe('buildDependencyTree', () => {
  it('builds a tree of direct and transitive dependencies and handles cycles safely', () => {
    const manifest: ParsedManifest = {
      ecosystem: 'npm',
      manifestPath: 'package.json',
      dependencies: [
        {
          name: 'a',
          versionRange: '^1.0.0',
          scope: 'prod',
          ecosystem: 'npm',
          manifestPath: 'package.json',
        },
      ],
    };

    const resolved: ResolvedPackage[] = [
      {
        name: 'a',
        version: '1.2.0',
        ecosystem: 'npm',
        dependencies: { b: '^2.0.0' },
      },
      {
        name: 'b',
        version: '2.0.1',
        ecosystem: 'npm',
        dependencies: { a: '^1.0.0' }, // cycle back to a
      },
    ];

    const tree = buildDependencyTree(manifest, resolved);
    expect(tree).toHaveLength(1);
    expect(tree[0]?.name).toBe('a');
    expect(tree[0]?.version).toBe('1.2.0');
    expect(tree[0]?.direct).toBe(true);
    expect(tree[0]?.children[0]?.name).toBe('b');
    expect(tree[0]?.children[0]?.direct).toBe(false);
    // Cycle stops at repeated 'a'
    expect(tree[0]?.children[0]?.children[0]?.children).toEqual([]);
  });
});
