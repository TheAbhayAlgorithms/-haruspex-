import path from 'node:path';
import type { SourceFile } from 'ts-morph';
import { resolveRelativeImport } from './dead-exports.js';
import type { CircularDependencyCycle } from './types.js';

/**
 * Detect circular module dependency cycles using Tarjan's strongly connected components algorithm.
 */
export function detectCircularDependencies(
  sourceFiles: readonly SourceFile[],
  relativePathByAbsolute: ReadonlyMap<string, string>,
): CircularDependencyCycle[] {
  const sfByRelPath = new Map<string, SourceFile>();
  for (const sf of sourceFiles) {
    const rel = relativePathByAbsolute.get(path.resolve(sf.getFilePath())) ?? sf.getBaseName();
    sfByRelPath.set(rel, sf);
  }

  const adj = new Map<string, Set<string>>();
  for (const [fromRel, sf] of sfByRelPath.entries()) {
    const edges = new Set<string>();
    for (const decl of sf.getImportDeclarations()) {
      const target = resolveRelativeImport(fromRel, decl.getModuleSpecifierValue(), sfByRelPath);
      if (target) edges.add(target);
    }
    for (const decl of sf.getExportDeclarations()) {
      const spec = decl.getModuleSpecifierValue();
      if (!spec) continue;
      const target = resolveRelativeImport(fromRel, spec, sfByRelPath);
      if (target) edges.add(target);
    }
    adj.set(fromRel, edges);
  }

  return tarjanScc(adj);
}

/**
 * Tarjan's SCC algorithm returning cycles (SCCs of size > 1 or self-loops).
 */
export function tarjanScc(
  adj: ReadonlyMap<string, ReadonlySet<string>>,
): CircularDependencyCycle[] {
  let index = 0;
  const indices = new Map<string, number>();
  const lowlink = new Map<string, number>();
  const onStack = new Set<string>();
  const stack: string[] = [];
  const cycles: CircularDependencyCycle[] = [];

  const strongConnect = (node: string): void => {
    indices.set(node, index);
    lowlink.set(node, index);
    index += 1;
    stack.push(node);
    onStack.add(node);

    for (const neighbor of adj.get(node) ?? []) {
      if (!indices.has(neighbor)) {
        strongConnect(neighbor);
        lowlink.set(node, Math.min(lowlink.get(node) ?? 0, lowlink.get(neighbor) ?? 0));
      } else if (onStack.has(neighbor)) {
        lowlink.set(node, Math.min(lowlink.get(node) ?? 0, indices.get(neighbor) ?? 0));
      }
    }

    if (lowlink.get(node) === indices.get(node)) {
      const component: string[] = [];
      while (stack.length > 0) {
        const w = stack.pop();
        if (w === undefined) break;
        onStack.delete(w);
        component.push(w);
        if (w === node) break;
      }

      const hasSelfLoop = component.length === 1 && (adj.get(node)?.has(node) ?? false);
      if (component.length > 1 || hasSelfLoop) {
        component.sort();
        cycles.push({ files: component });
      }
    }
  };

  for (const node of [...adj.keys()].sort()) {
    if (!indices.has(node)) {
      strongConnect(node);
    }
  }

  return cycles;
}
