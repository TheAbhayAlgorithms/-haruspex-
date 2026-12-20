import { describe, expect, it } from 'vitest';
import { collectLicenses, evaluateLicensePolicy } from '../../../src/analyzers/deps/licenses.js';
import type { PackageUpdateInfo, ResolvedPackage } from '../../../src/analyzers/deps/types.js';

describe('licenses', () => {
  it('collects licenses from lockfile and registry metadata and enforces allow/deny policies', () => {
    const resolved: ResolvedPackage[] = [
      { name: 'zod', version: '3.24.2', ecosystem: 'npm', dependencies: {}, license: 'MIT' },
      { name: 'gpl-lib', version: '1.0.0', ecosystem: 'npm', dependencies: {}, license: 'GPL-3.0' },
      { name: 'chalk', version: '5.4.1', ecosystem: 'npm', dependencies: {} },
    ];
    const updates: PackageUpdateInfo[] = [
      { name: 'chalk', currentVersion: '5.4.1', latestVersion: '5.4.1', license: 'Apache-2.0' },
    ];

    const collected = collectLicenses(resolved, updates);
    expect(collected).toHaveLength(3);

    const violations = evaluateLicensePolicy(collected, {
      allowedLicenses: ['MIT'],
      deniedLicenses: ['GPL-3.0'],
    });

    expect(violations).toEqual([
      { name: 'gpl-lib', version: '1.0.0', license: 'GPL-3.0', reason: 'denied' },
      { name: 'chalk', version: '5.4.1', license: 'Apache-2.0', reason: 'not-allowed' },
    ]);
  });
});
