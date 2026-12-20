import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { loadCodeProject } from '../../../src/analyzers/code/loader.js';
import type { FileEntry } from '../../../src/core/plugin.js';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })));
});

describe('loadCodeProject', () => {
  it('loads TS/JS files and ignores non-code files', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'haruspex-code-loader-'));
    tempDirs.push(dir);

    const tsPath = path.join(dir, 'a.ts');
    const mdPath = path.join(dir, 'README.md');
    await fs.writeFile(tsPath, 'export const a = 1;\n');
    await fs.writeFile(mdPath, '# readme\n');

    const files: FileEntry[] = [
      { path: 'a.ts', absolutePath: tsPath, language: 'typescript', size: 20 },
      { path: 'README.md', absolutePath: mdPath, language: 'markdown', size: 10 },
    ];

    const loaded = loadCodeProject(dir, files);
    expect(loaded.sourceFiles).toHaveLength(1);
    expect(loaded.relativePathByAbsolute.get(path.resolve(tsPath))).toBe('a.ts');
  });
});
