import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

/**
 * Create a temporary directory populated with source files for code analysis tests.
 */
export async function createCodeFixtureRepo(
  files: Record<string, string>,
): Promise<{ dir: string; cleanup: () => Promise<void> }> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'haruspex-code-fixture-'));

  for (const [relPath, content] of Object.entries(files)) {
    const fullPath = path.join(dir, relPath);
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, content, 'utf8');
  }

  return {
    dir,
    cleanup: () => fs.rm(dir, { recursive: true, force: true }),
  };
}
