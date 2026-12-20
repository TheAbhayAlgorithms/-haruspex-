import { describe, expect, it } from 'vitest';
import { buildDependencyFindings } from '../../../src/analyzers/deps/findings.js';

describe('buildDependencyFindings', () => {
  it('maps vulnerabilities, deprecations, outdated, usage, duplicates, and licenses to findings', () => {
    const findings = buildDependencyFindings({
      vulnerabilities: [
        {
          id: 'GHSA-1',
          packageName: 'lodash',
          packageVersion: '4.17.20',
          ecosystem: 'npm',
          summary: 'Prototype pollution',
          severity: 'high',
          fixedVersion: '4.17.21',
          aliases: ['CVE-2021-23337'],
        },
      ],
      updates: [
        {
          name: 'request',
          currentVersion: '2.88.2',
          latestVersion: '2.88.2',
          deprecated: 'Deprecated package',
        },
        {
          name: 'chalk',
          currentVersion: '4.1.2',
          latestVersion: '5.4.1',
          updateKind: 'major',
        },
      ],
      unused: [
        {
          name: 'moment',
          versionRange: '^2.30.0',
          scope: 'prod',
          ecosystem: 'npm',
          manifestPath: 'package.json',
        },
      ],
      missing: ['fast-glob'],
      duplicates: [{ name: 'debug', versions: ['3.2.7', '4.3.4'] }],
      licenseViolations: [
        { name: 'gpl-pkg', version: '1.0.0', license: 'GPL-3.0', reason: 'denied' },
      ],
    });

    expect(findings.map((f) => ({ id: f.id, severity: f.severity }))).toEqual([
      { id: 'deps/vulnerability', severity: 'high' },
      { id: 'deps/deprecated', severity: 'high' },
      { id: 'deps/outdated', severity: 'medium' },
      { id: 'deps/unused', severity: 'low' },
      { id: 'deps/missing', severity: 'high' },
      { id: 'deps/duplicate-version', severity: 'low' },
      { id: 'deps/license-violation', severity: 'high' },
    ]);
  });
});
