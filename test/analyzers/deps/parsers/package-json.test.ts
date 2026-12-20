import { describe, expect, it } from 'vitest';
import { parsePackageJson } from '../../../../src/analyzers/deps/parsers/package-json.js';

describe('parsePackageJson', () => {
  it('extracts prod, dev, peer, and optional dependencies', () => {
    const manifest = parsePackageJson(
      JSON.stringify({
        name: 'demo-app',
        dependencies: { zod: '^3.24.0' },
        devDependencies: { vitest: '^3.0.0' },
        peerDependencies: { typescript: '>=5.0.0' },
        optionalDependencies: { fsevents: '^2.3.0' },
      }),
    );

    expect(manifest?.name).toBe('demo-app');
    expect(manifest?.ecosystem).toBe('npm');
    expect(manifest?.dependencies).toEqual([
      {
        name: 'zod',
        versionRange: '^3.24.0',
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
      {
        name: 'typescript',
        versionRange: '>=5.0.0',
        scope: 'peer',
        ecosystem: 'npm',
        manifestPath: 'package.json',
      },
      {
        name: 'fsevents',
        versionRange: '^2.3.0',
        scope: 'optional',
        ecosystem: 'npm',
        manifestPath: 'package.json',
      },
    ]);
  });

  it('returns undefined on invalid or non-object JSON', () => {
    expect(parsePackageJson('{bad json')).toBeUndefined();
    expect(parsePackageJson('[]')).toBeUndefined();
  });
});
