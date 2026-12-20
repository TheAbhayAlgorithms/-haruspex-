import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

/**
 * Create a temporary repository populated with `package.json`, `package-lock.json`, and source files.
 */
export async function createDepsFixtureRepo(options: {
  packageJson: Record<string, unknown>;
  packageLock?: Record<string, unknown>;
  sourceFiles?: Record<string, string>;
}): Promise<{ dir: string; cleanup: () => Promise<void> }> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'haruspex-deps-fixture-'));

  await fs.writeFile(
    path.join(dir, 'package.json'),
    JSON.stringify(options.packageJson, null, 2),
    'utf8',
  );

  if (options.packageLock) {
    await fs.writeFile(
      path.join(dir, 'package-lock.json'),
      JSON.stringify(options.packageLock, null, 2),
      'utf8',
    );
  }

  for (const [relPath, content] of Object.entries(options.sourceFiles ?? {})) {
    const fullPath = path.join(dir, relPath);
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, content, 'utf8');
  }

  return {
    dir,
    cleanup: () => fs.rm(dir, { recursive: true, force: true }),
  };
}
