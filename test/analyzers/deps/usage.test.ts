import { describe, expect, it } from 'vitest';
import { analyzeDependencyUsage } from '../../../src/analyzers/deps/usage.js';
import type { ParsedManifest } from '../../../src/analyzers/deps/types.js';

describe('analyzeDependencyUsage', () => {
  it('identifies unused prod dependencies and undeclared imported packages', () => {
    const manifest: ParsedManifest = {
      ecosystem: 'npm',
      manifestPath: 'package.json',
      dependencies: [
        {
          name: 'zod',
          versionRange: '^3.24.0',
          scope: 'prod',
          ecosystem: 'npm',
          manifestPath: 'package.json',
        },
        {
          name: 'lodash',
          versionRange: '^4.17.21',
          scope: 'prod',
          ecosystem: 'npm',
          manifestPath: 'package.json',
        },
        {
          name: '@types/node',
          versionRange: '^22.0.0',
          scope: 'prod',
          ecosystem: 'npm',
          manifestPath: 'package.json',
        },
        {
          name: 'vitest',
          versionRange: '^3.0.0',
          scope: 'dev',
          ecosystem: 'npm',
          manifestPath: 'package.json',
        },
      ],
    };

    const imported = new Set(['zod', 'chalk']);
    const result = analyzeDependencyUsage(manifest, imported);

    expect(result.unused.map((d) => d.name)).toEqual(['lodash']);
    expect(result.missing).toEqual(['chalk']);
  });
});
