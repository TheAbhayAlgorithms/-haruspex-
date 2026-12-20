import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDepsAnalyzer } from '../../../src/analyzers/deps/index.js';
import { DEFAULT_CONFIG } from '../../../src/core/config-schema.js';
import { AnalysisEngine } from '../../../src/core/engine.js';
import { Logger } from '../../../src/core/logger.js';
import { AnalyzerRegistry } from '../../../src/core/registry.js';
import { createDepsFixtureRepo } from '../../fixtures/deps-repo.js';

const cleanups: Array<() => Promise<void>> = [];

afterEach(async () => {
  await Promise.all(cleanups.splice(0).map((fn) => fn()));
});

describe('DepsAnalyzer', () => {
  it('detects vulnerabilities, outdated, unused, missing, duplicates, and license violations', async () => {
    const fixture = await createDepsFixtureRepo({
      packageJson: {
        name: 'demo',
        dependencies: {
          lodash: '^4.17.20',
          unusedpkg: '^1.0.0',
        },
      },
      packageLock: {
        lockfileVersion: 3,
        packages: {
          '': { name: 'demo', version: '1.0.0' },
          'node_modules/lodash': { version: '4.17.20', license: 'MIT' },
          'node_modules/unusedpkg': { version: '1.0.0', license: 'GPL-3.0' },
          'node_modules/debug': { version: '3.2.7', license: 'MIT' },
          'node_modules/sub/node_modules/debug': { version: '4.3.4', license: 'MIT' },
        },
      },
      sourceFiles: {
        'src/index.ts': `
import _ from 'lodash';
import chalk from 'chalk';
export const x = [_, chalk];
`,
      },
    });
    cleanups.push(fixture.cleanup);

    const fetchMock = vi.fn<typeof fetch>(async (url) => {
      const target = String(url);
      if (target.endsWith('/querybatch')) {
        return new Response(
          JSON.stringify({
            results: [{ vulns: [{ id: 'GHSA-test-1' }] }, {}, {}, {}],
          }),
          { status: 200 },
        );
      }
      if (target.endsWith('/vulns/GHSA-test-1')) {
        return new Response(
          JSON.stringify({
            id: 'GHSA-test-1',
            summary: 'Test vuln',
            database_specific: { severity: 'CRITICAL' },
          }),
          { status: 200 },
        );
      }
      if (target.endsWith('/lodash')) {
        return new Response(
          JSON.stringify({ 'dist-tags': { latest: '4.17.21' }, versions: { '4.17.21': {} } }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({ 'dist-tags': { latest: '1.0.0' }, versions: { '1.0.0': {} } }),
        { status: 200 },
      );
    });

    const registry = new AnalyzerRegistry().register(createDepsAnalyzer(fetchMock));
    const engine = new AnalysisEngine(registry, new Logger({ level: 'silent' }));

    const result = await engine.run({
      rootDir: fixture.dir,
      quiet: true,
      config: {
        ...DEFAULT_CONFIG,
        deps: { allowedLicenses: [], deniedLicenses: ['GPL-3.0'] },
      },
    });

    const ids = new Set(result.findings.map((f) => f.id));
    expect(ids.has('deps/vulnerability')).toBe(true);
    expect(ids.has('deps/outdated')).toBe(true);
    expect(ids.has('deps/unused')).toBe(true);
    expect(ids.has('deps/missing')).toBe(true);
    expect(ids.has('deps/duplicate-version')).toBe(true);
    expect(ids.has('deps/license-violation')).toBe(true);
  });
});
