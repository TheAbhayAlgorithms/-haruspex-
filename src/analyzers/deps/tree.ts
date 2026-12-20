import type {
  DependencyScope,
  DependencyTreeNode,
  ParsedManifest,
  ResolvedPackage,
} from './types.js';

/**
 * Build a cycle-safe dependency tree from a parsed manifest and resolved lockfile packages.
 */
export function buildDependencyTree(
  manifest: ParsedManifest,
  resolved: readonly ResolvedPackage[],
): DependencyTreeNode[] {
  const byName = new Map<string, ResolvedPackage>();
  for (const pkg of resolved) {
    if (!byName.has(pkg.name)) {
      byName.set(pkg.name, pkg);
    }
  }

  const buildNode = (
    name: string,
    versionRange: string,
    direct: boolean,
    scope: DependencyScope | undefined,
    ancestors: Set<string>,
  ): DependencyTreeNode => {
    const pkg = byName.get(name);
    const version = pkg?.version ?? cleanVersionRange(versionRange);

    if (!pkg || ancestors.has(name)) {
      return {
        name,
        version,
        ecosystem: manifest.ecosystem,
        direct,
        scope,
        children: [],
      };
    }

    const nextAncestors = new Set(ancestors);
    nextAncestors.add(name);

    const children: DependencyTreeNode[] = [];
    for (const [depName, depRange] of Object.entries(pkg.dependencies)) {
      children.push(buildNode(depName, depRange, false, undefined, nextAncestors));
    }

    return {
      name,
      version,
      ecosystem: manifest.ecosystem,
      direct,
      scope,
      children,
    };
  };

  return manifest.dependencies.map((dep) =>
    buildNode(dep.name, dep.versionRange, true, dep.scope, new Set()),
  );
}

function cleanVersionRange(range: string): string {
  return range.replace(/^[\^~>=<=\s]+/, '') || range;
}
