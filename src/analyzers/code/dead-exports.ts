import path from 'node:path';
import type { SourceFile } from 'ts-morph';
import type { DeadExportInfo } from './types.js';

/**
 * Detect exported symbols that are never imported by any other file in the project.
 * Skips barrel entrypoints (`index.ts`/`index.js`) and test files.
 */
export function detectDeadExports(
  sourceFiles: readonly SourceFile[],
  relativePathByAbsolute: ReadonlyMap<string, string>,
): DeadExportInfo[] {
  const sfByRelPath = new Map<string, SourceFile>();
  for (const sf of sourceFiles) {
    const rel = relativePathByAbsolute.get(path.resolve(sf.getFilePath())) ?? sf.getBaseName();
    sfByRelPath.set(rel, sf);
  }

  const usedByFile = new Map<string, Set<string>>();
  const wildcardUsedFiles = new Set<string>();

  const markUsed = (targetRel: string, symbolName: string): void => {
    let set = usedByFile.get(targetRel);
    if (!set) {
      set = new Set();
      usedByFile.set(targetRel, set);
    }
    set.add(symbolName);
  };

  for (const sf of sourceFiles) {
    const fromRel = relativePathByAbsolute.get(path.resolve(sf.getFilePath())) ?? sf.getBaseName();

    for (const decl of sf.getImportDeclarations()) {
      const targetRel = resolveRelativeImport(fromRel, decl.getModuleSpecifierValue(), sfByRelPath);
      if (!targetRel) continue;

      if (decl.getNamespaceImport()) {
        wildcardUsedFiles.add(targetRel);
      }
      if (decl.getDefaultImport()) {
        markUsed(targetRel, 'default');
      }
      for (const named of decl.getNamedImports()) {
        markUsed(targetRel, named.getName());
      }
    }

    for (const decl of sf.getExportDeclarations()) {
      const spec = decl.getModuleSpecifierValue();
      if (!spec) continue;
      const targetRel = resolveRelativeImport(fromRel, spec, sfByRelPath);
      if (!targetRel) continue;

      if (decl.isNamespaceExport() || decl.getNamedExports().length === 0) {
        wildcardUsedFiles.add(targetRel);
      }
      for (const named of decl.getNamedExports()) {
        markUsed(targetRel, named.getName());
      }
    }
  }

  const dead: DeadExportInfo[] = [];
  for (const [rel, sf] of sfByRelPath.entries()) {
    if (isEntryOrTestFile(rel) || wildcardUsedFiles.has(rel)) {
      continue;
    }

    const used = usedByFile.get(rel);
    const exported = sf.getExportedDeclarations();

    for (const [name, declarations] of exported.entries()) {
      if (used?.has(name)) {
        continue;
      }
      const firstDecl = declarations[0];
      const line = firstDecl ? firstDecl.getStartLineNumber() : 1;
      dead.push({ file: rel, name, line });
    }
  }

  return dead.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
}

/**
 * Resolve a relative import/export specifier (including `.js` -> `.ts` ESM mapping) to a project-relative path.
 */
export function resolveRelativeImport(
  fromRelPath: string,
  specifier: string,
  sfByRelPath: ReadonlyMap<string, SourceFile>,
): string | undefined {
  if (!specifier.startsWith('.')) {
    return undefined;
  }

  const fromDir = path.posix.dirname(fromRelPath);
  const joined = path.posix.normalize(path.posix.join(fromDir, specifier));

  const candidates = buildExtensionCandidates(joined);
  for (const candidate of candidates) {
    if (sfByRelPath.has(candidate)) {
      return candidate;
    }
  }
  return undefined;
}

function buildExtensionCandidates(base: string): string[] {
  const candidates = [base];
  if (base.endsWith('.js')) {
    const stem = base.slice(0, -3);
    candidates.push(`${stem}.ts`, `${stem}.tsx`);
  } else if (base.endsWith('.mjs')) {
    candidates.push(`${base.slice(0, -4)}.mts`);
  } else if (base.endsWith('.cjs')) {
    candidates.push(`${base.slice(0, -4)}.cts`);
  } else {
    candidates.push(
      `${base}.ts`,
      `${base}.tsx`,
      `${base}.js`,
      `${base}.jsx`,
      `${base}/index.ts`,
      `${base}/index.tsx`,
      `${base}/index.js`,
    );
  }
  return candidates;
}

function isEntryOrTestFile(relPath: string): boolean {
  const base = path.posix.basename(relPath);
  return (
    base === 'index.ts' || base === 'index.js' || base.includes('.test.') || base.includes('.spec.')
  );
}
