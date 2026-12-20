import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  collectImportedPackages,
  extractPackageName,
} from '../../../src/analyzers/deps/import-graph.js';
import type { FileEntry } from '../../../src/core/plugin.js';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })));
});

describe('extractPackageName', () => {
  it('normalizes package specifiers and ignores relative and node builtins', () => {
    expect(extractPackageName('lodash/debounce')).toBe('lodash');
    expect(extractPackageName('@scope/pkg/subpath')).toBe('@scope/pkg');
    expect(extractPackageName('./local')).toBeUndefined();
    expect(extractPackageName('node:fs/promises')).toBeUndefined();
    expect(extractPackageName('path')).toBeUndefined();
  });
});

describe('collectImportedPackages', () => {
  it('collects static imports, re-exports, dynamic imports, and require calls', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'haruspex-imports-'));
    tempDirs.push(dir);

    const tsPath = path.join(dir, 'index.ts');
    const jsPath = path.join(dir, 'legacy.js');

    await fs.writeFile(
      tsPath,
      `
import { z } from 'zod';
import fs from 'node:fs';
export { chalk } from 'chalk/source';
const p = import('p-limit');
`,
    );
    await fs.writeFile(
      jsPath,
      `
const pkg = require('@scope/util/helper');
const rel = require('./local');
`,
    );

    const files: FileEntry[] = [
      { path: 'index.ts', absolutePath: tsPath, language: 'typescript', size: 100 },
      { path: 'legacy.js', absolutePath: jsPath, language: 'javascript', size: 50 },
    ];

    const imported = collectImportedPackages(files);
    expect([...imported].sort()).toEqual(['@scope/util', 'chalk', 'p-limit', 'zod']);
  });
});
