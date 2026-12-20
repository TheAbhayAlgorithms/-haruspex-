import { describe, expect, it } from 'vitest';
import { parsePackageLock } from '../../../../src/analyzers/deps/parsers/npm-lock.js';

describe('parsePackageLock', () => {
  it('parses lockfileVersion 2/3 packages map including scoped and nested packages', () => {
    const lock = JSON.stringify({
      lockfileVersion: 3,
      packages: {
        '': { name: 'app', version: '1.0.0' },
        'node_modules/zod': {
          version: '3.24.2',
          license: 'MIT',
          dependencies: { 'sub-pkg': '^1.0.0' },
        },
        'node_modules/@scope/pkg': {
          version: '2.1.0',
          dev: true,
        },
      },
    });

    const packages = parsePackageLock(lock);
    expect(packages).toEqual([
      {
        name: 'zod',
        version: '3.24.2',
        ecosystem: 'npm',
        dependencies: { 'sub-pkg': '^1.0.0' },
        license: 'MIT',
        dev: false,
      },
      {
        name: '@scope/pkg',
        version: '2.1.0',
        ecosystem: 'npm',
        dependencies: {},
        license: undefined,
        dev: true,
      },
    ]);
  });

  it('parses lockfileVersion 1 dependencies tree', () => {
    const lock = JSON.stringify({
      lockfileVersion: 1,
      dependencies: {
        lodash: {
          version: '4.17.21',
          requires: { debug: '4.3.4' },
          dependencies: {
            debug: { version: '4.3.4', dev: true },
          },
        },
      },
    });

    const packages = parsePackageLock(lock);
    expect(packages).toHaveLength(2);
    expect(packages[0]?.name).toBe('lodash');
    expect(packages[1]).toMatchObject({ name: 'debug', version: '4.3.4', dev: true });
  });

  it('returns empty array on invalid JSON', () => {
    expect(parsePackageLock('not-json')).toEqual([]);
  });
});
