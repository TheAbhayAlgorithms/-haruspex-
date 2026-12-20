import type { DeclaredDependency, ParsedManifest } from '../types.js';

/**
 * Parse a `go.mod` file into declared Go module dependencies.
 */
export function parseGoMod(content: string, manifestPath = 'go.mod'): ParsedManifest {
  const dependencies: DeclaredDependency[] = [];
  let moduleName: string | undefined;
  let inRequireBlock = false;

  for (const rawLine of content.split('\n')) {
    const trimmed = rawLine.split('//')[0]?.trim() ?? '';
    if (!trimmed) {
      continue;
    }

    if (trimmed.startsWith('module ')) {
      moduleName = trimmed.slice('module '.length).trim();
      continue;
    }

    if (trimmed === 'require (') {
      inRequireBlock = true;
      continue;
    }

    if (inRequireBlock && trimmed === ')') {
      inRequireBlock = false;
      continue;
    }

    if (inRequireBlock) {
      const dep = parseRequirePair(trimmed, manifestPath);
      if (dep) dependencies.push(dep);
      continue;
    }

    if (trimmed.startsWith('require ')) {
      const dep = parseRequirePair(trimmed.slice('require '.length).trim(), manifestPath);
      if (dep) dependencies.push(dep);
    }
  }

  return {
    ecosystem: 'Go',
    manifestPath,
    name: moduleName,
    dependencies,
  };
}

function parseRequirePair(line: string, manifestPath: string): DeclaredDependency | undefined {
  const parts = line.split(/\s+/);
  const name = parts[0];
  const versionRange = parts[1];
  if (!name || !versionRange) {
    return undefined;
  }
  return {
    name,
    versionRange,
    scope: 'prod',
    ecosystem: 'Go',
    manifestPath,
  };
}
