import { builtinModules } from 'node:module';
import { Project, SyntaxKind } from 'ts-morph';
import type { FileEntry } from '../../core/plugin.js';

const NODE_BUILTINS = new Set([...builtinModules, ...builtinModules.map((m) => `node:${m}`)]);

/**
 * Normalize an import specifier to its npm package name, or `undefined` for relative/builtin imports.
 */
export function extractPackageName(specifier: string): string | undefined {
  const trimmed = specifier.trim();
  if (
    !trimmed ||
    trimmed.startsWith('.') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('node:') ||
    NODE_BUILTINS.has(trimmed)
  ) {
    return undefined;
  }

  if (trimmed.startsWith('@')) {
    const parts = trimmed.split('/');
    if (parts.length < 2 || !parts[0] || !parts[1]) {
      return undefined;
    }
    return `${parts[0]}/${parts[1]}`;
  }

  return trimmed.split('/')[0];
}

/**
 * Collect all external npm package names imported or required across TS/JS files using `ts-morph`.
 */
export function collectImportedPackages(files: readonly FileEntry[]): Set<string> {
  const codeFiles = files.filter((f) => f.language === 'typescript' || f.language === 'javascript');
  const imported = new Set<string>();
  if (codeFiles.length === 0) {
    return imported;
  }

  const project = new Project({
    skipAddingFilesFromTsConfig: true,
    skipFileDependencyResolution: true,
    compilerOptions: { allowJs: true },
  });

  for (const file of codeFiles) {
    try {
      project.addSourceFileAtPath(file.absolutePath);
    } catch {
      // Skip unreadable files
    }
  }

  for (const sourceFile of project.getSourceFiles()) {
    for (const decl of sourceFile.getImportDeclarations()) {
      const pkg = extractPackageName(decl.getModuleSpecifierValue());
      if (pkg) imported.add(pkg);
    }

    for (const decl of sourceFile.getExportDeclarations()) {
      const spec = decl.getModuleSpecifierValue();
      if (spec) {
        const pkg = extractPackageName(spec);
        if (pkg) imported.add(pkg);
      }
    }

    for (const call of sourceFile.getDescendantsOfKind(SyntaxKind.CallExpression)) {
      const exprText = call.getExpression().getText();
      if (exprText !== 'require' && exprText !== 'import') {
        continue;
      }
      const firstArg = call.getArguments()[0];
      if (firstArg && firstArg.getKind() === SyntaxKind.StringLiteral) {
        const raw = firstArg.getText().slice(1, -1);
        const pkg = extractPackageName(raw);
        if (pkg) imported.add(pkg);
      }
    }
  }

  return imported;
}
