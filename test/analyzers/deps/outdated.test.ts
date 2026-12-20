import { describe, expect, it, vi } from 'vitest';
import { NpmRegistryClient } from '../../../src/analyzers/deps/npm-registry.js';
import {
  checkOutdatedPackages,
  classifySemverUpdate,
} from '../../../src/analyzers/deps/outdated.js';
import type { DeclaredDependency, ResolvedPackage } from '../../../src/analyzers/deps/types.js';

describe('classifySemverUpdate', () => {
  it('classifies major, minor, patch, and up-to-date versions', () => {
    expect(classifySemverUpdate('1.2.3', '2.0.0')).toBe('major');
    expect(classifySemverUpdate('1.2.3', '1.3.0')).toBe('minor');
    expect(classifySemverUpdate('1.2.3', '1.2.4')).toBe('patch');
    expect(classifySemverUpdate('1.2.3', '1.2.3')).toBeUndefined();
    expect(classifySemverUpdate('2.0.0', '1.9.9')).toBeUndefined();
  });
});

describe('checkOutdatedPackages', () => {
  it('detects outdated and deprecated packages using resolved lockfile versions', async () => {
    const declared: DeclaredDependency[] = [
      {
        name: 'chalk',
        versionRange: '^4.1.0',
        scope: 'prod',
        ecosystem: 'npm',
        manifestPath: 'package.json',
      },
      {
        name: 'request',
        versionRange: '^2.88.2',
        scope: 'prod',
        ecosystem: 'npm',
        manifestPath: 'package.json',
      },
      {
        name: 'zod',
        versionRange: '^3.24.2',
        scope: 'prod',
        ecosystem: 'npm',
        manifestPath: 'package.json',
      },
    ];
    const resolved: ResolvedPackage[] = [
      { name: 'chalk', version: '4.1.2', ecosystem: 'npm', dependencies: {} },
      { name: 'request', version: '2.88.2', ecosystem: 'npm', dependencies: {} },
      { name: 'zod', version: '3.24.2', ecosystem: 'npm', dependencies: {} },
    ];

    const fetchMock = vi.fn<typeof fetch>(async (url) => {
      const target = String(url);
      if (target.endsWith('/chalk')) {
        return new Response(
          JSON.stringify({
            'dist-tags': { latest: '5.4.1' },
            versions: { '5.4.1': { license: 'MIT' } },
          }),
          { status: 200 },
        );
      }
      if (target.endsWith('/request')) {
        return new Response(
          JSON.stringify({
            'dist-tags': { latest: '2.88.2' },
            versions: { '2.88.2': { deprecated: 'request has been deprecated' } },
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          'dist-tags': { latest: '3.24.2' },
          versions: { '3.24.2': { license: 'MIT' } },
        }),
        { status: 200 },
      );
    });

    const registry = new NpmRegistryClient({ fetchFn: fetchMock });
    const updates = await checkOutdatedPackages(declared, resolved, registry);

    expect(updates).toEqual([
      {
        name: 'chalk',
        currentVersion: '4.1.2',
        latestVersion: '5.4.1',
        updateKind: 'major',
        deprecated: undefined,
        license: 'MIT',
      },
      {
        name: 'request',
        currentVersion: '2.88.2',
        latestVersion: '2.88.2',
        updateKind: undefined,
        deprecated: 'request has been deprecated',
        license: undefined,
      },
    ]);
  });
});
