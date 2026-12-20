import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { walkFiles } from '../../src/core/walker.js';

const tempDirs: string[] = [];

async function makeTempDir(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'haruspex-walker-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })));
});

describe('walkFiles', () => {
  it('discovers files, detects languages, and honors ignore files', async () => {
    const dir = await makeTempDir();
    await fs.mkdir(path.join(dir, 'src'), { recursive: true });
    await fs.mkdir(path.join(dir, 'dist'), { recursive: true });
    await fs.mkdir(path.join(dir, 'node_modules/pkg'), { recursive: true });

    await fs.writeFile(path.join(dir, '.gitignore'), 'dist/\n');
    await fs.writeFile(path.join(dir, '.haruspexignore'), '*.tmp\n');
    await fs.writeFile(path.join(dir, 'src/index.ts'), 'export const a = 1;\n');
    await fs.writeFile(path.join(dir, 'src/helper.py'), 'print(1)\n');
    await fs.writeFile(path.join(dir, 'dist/index.js'), 'var a = 1;\n');
    await fs.writeFile(path.join(dir, 'node_modules/pkg/index.js'), 'module.exports = {};\n');
    await fs.writeFile(path.join(dir, 'scratch.tmp'), 'temp\n');

    const files = await walkFiles(dir, { ignore: ['.gitignore', '.haruspexignore'] });
    const paths = files.map((f) => f.path);

    expect(paths).toEqual(['src/helper.py', 'src/index.ts']);
    expect(files[0]?.language).toBe('python');
    expect(files[1]?.language).toBe('typescript');
    expect(files[1]?.size).toBeGreaterThan(0);
    expect(files[1]?.absolutePath).toBe(path.resolve(dir, 'src/index.ts'));
  });
});
