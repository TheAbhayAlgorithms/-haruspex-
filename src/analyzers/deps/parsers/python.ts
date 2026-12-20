import type { DeclaredDependency, ParsedManifest } from '../types.js';

/**
 * Parse a `requirements.txt` file into declared PyPI dependencies.
 */
export function parseRequirementsTxt(
  content: string,
  manifestPath = 'requirements.txt',
): ParsedManifest {
  const dependencies: DeclaredDependency[] = [];

  for (const rawLine of content.split('\n')) {
    const withoutComment = rawLine.split('#')[0]?.trim() ?? '';
    if (!withoutComment || withoutComment.startsWith('-')) {
      continue;
    }

    const dep = parsePep508Requirement(withoutComment, 'prod', manifestPath);
    if (dep) {
      dependencies.push(dep);
    }
  }

  return {
    ecosystem: 'PyPI',
    manifestPath,
    dependencies,
  };
}

/**
 * Parse a `pyproject.toml` file (PEP 621 & Poetry sections) into declared PyPI dependencies.
 */
export function parsePyprojectToml(
  content: string,
  manifestPath = 'pyproject.toml',
): ParsedManifest {
  const dependencies: DeclaredDependency[] = [];
  const lines = content.split('\n');

  let section = '';
  let inArrayKey = false;
  let projectName: string | undefined;

  for (const rawLine of lines) {
    const trimmed = rawLine.split('#')[0]?.trim() ?? '';
    if (!trimmed) {
      continue;
    }

    const sectionMatch = trimmed.match(/^\[([^\]]+)\]$/);
    if (sectionMatch?.[1]) {
      section = sectionMatch[1].trim();
      inArrayKey = false;
      continue;
    }

    if (section === 'project' && trimmed.startsWith('name')) {
      const nameMatch = trimmed.match(/^name\s*=\s*["']([^"']+)["']/);
      if (nameMatch?.[1]) {
        projectName = nameMatch[1];
      }
      continue;
    }

    if (section === 'project' && trimmed.startsWith('dependencies')) {
      if (trimmed.includes('[')) {
        const inlineItems = extractQuotedStrings(trimmed);
        for (const item of inlineItems) {
          const dep = parsePep508Requirement(item, 'prod', manifestPath);
          if (dep) dependencies.push(dep);
        }
        inArrayKey = !trimmed.includes(']');
      }
      continue;
    }

    if (inArrayKey) {
      for (const item of extractQuotedStrings(trimmed)) {
        const dep = parsePep508Requirement(item, 'prod', manifestPath);
        if (dep) dependencies.push(dep);
      }
      if (trimmed.includes(']')) {
        inArrayKey = false;
      }
      continue;
    }

    if (section === 'tool.poetry.dependencies' || section === 'tool.poetry.dev-dependencies') {
      const kvMatch = trimmed.match(/^([A-Za-z0-9._-]+)\s*=\s*(.+)$/);
      if (kvMatch?.[1] && kvMatch[2]) {
        const name = kvMatch[1];
        if (name.toLowerCase() === 'python') {
          continue;
        }
        const versionRange = kvMatch[2].replace(/^["']|["']$/g, '').trim();
        dependencies.push({
          name,
          versionRange,
          scope: section.includes('dev') ? 'dev' : 'prod',
          ecosystem: 'PyPI',
          manifestPath,
        });
      }
    }
  }

  return {
    ecosystem: 'PyPI',
    manifestPath,
    name: projectName,
    dependencies,
  };
}

function parsePep508Requirement(
  spec: string,
  scope: 'prod' | 'dev',
  manifestPath: string,
): DeclaredDependency | undefined {
  const withoutMarker = spec.split(';')[0]?.trim() ?? '';
  if (!withoutMarker) {
    return undefined;
  }
  // Strip extras like `requests[security]>=2.0`
  const match = withoutMarker.match(/^([A-Za-z0-9._-]+)(?:\[[^\]]*\])?\s*(.*)$/);
  if (!match?.[1]) {
    return undefined;
  }
  const name = match[1].trim();
  const versionRange = (match[2] ?? '').trim() || '*';
  return {
    name,
    versionRange,
    scope,
    ecosystem: 'PyPI',
    manifestPath,
  };
}

function extractQuotedStrings(line: string): string[] {
  const items: string[] = [];
  const regex = /["']([^"']+)["']/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(line)) !== null) {
    if (match[1]) {
      items.push(match[1]);
    }
  }
  return items;
}
