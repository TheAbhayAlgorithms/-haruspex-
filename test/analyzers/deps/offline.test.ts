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

describe('DepsAnalyzer --offline mode', () => {
  it('makes zero network calls in offline mode while still running local checks', async () => {
    const fixture = await createDepsFixtureRepo({
      packageJson: {
        name: 'offline-demo',
        dependencies: {
          unusedpkg: '^1.0.0',
        },
      },
      packageLock: {
        lockfileVersion: 3,
        packages: {
          '': { name: 'offline-demo', version: '1.0.0' },
          'node_modules/unusedpkg': { version: '1.0.0', license: 'GPL-3.0' },
        },
      },
      sourceFiles: {
        'src/index.ts': `import chalk from 'chalk'; export const x = chalk;\n`,
      },
    });
    cleanups.push(fixture.cleanup);

    const fetchMock = vi.fn<typeof fetch>();
    const registry = new AnalyzerRegistry().register(createDepsAnalyzer(fetchMock));
    const engine = new AnalysisEngine(registry, new Logger({ level: 'silent' }));

    const result = await engine.run({
      rootDir: fixture.dir,
      quiet: true,
      config: {
        ...DEFAULT_CONFIG,
        offline: true,
        deps: { allowedLicenses: [], deniedLicenses: ['GPL-3.0'] },
      },
    });

    expect(fetchMock).not.toHaveBeenCalled();
    const ids = new Set(result.findings.map((f) => f.id));
    expect(ids.has('deps/unused')).toBe(true);
    expect(ids.has('deps/missing')).toBe(true);
    expect(ids.has('deps/license-violation')).toBe(true);
  });
});
