import { describe, expect, it } from 'vitest';
import {
  parsePyprojectToml,
  parseRequirementsTxt,
} from '../../../../src/analyzers/deps/parsers/python.js';

describe('parseRequirementsTxt', () => {
  it('parses pinned, ranged, extras, and marker requirements while skipping comments/flags', () => {
    const content = `
# Core deps
-r base.txt
requests[security]>=2.31.0 ; python_version >= "3.10"
fastapi==0.115.0 # web framework
uvicorn
`;

    const manifest = parseRequirementsTxt(content);
    expect(manifest.ecosystem).toBe('PyPI');
    expect(manifest.dependencies).toEqual([
      {
        name: 'requests',
        versionRange: '>=2.31.0',
        scope: 'prod',
        ecosystem: 'PyPI',
        manifestPath: 'requirements.txt',
      },
      {
        name: 'fastapi',
        versionRange: '==0.115.0',
        scope: 'prod',
        ecosystem: 'PyPI',
        manifestPath: 'requirements.txt',
      },
      {
        name: 'uvicorn',
        versionRange: '*',
        scope: 'prod',
        ecosystem: 'PyPI',
        manifestPath: 'requirements.txt',
      },
    ]);
  });
});

describe('parsePyprojectToml', () => {
  it('parses PEP 621 [project] dependencies and Poetry sections', () => {
    const toml = `
[project]
name = "py-service"
dependencies = [
  "httpx>=0.27.0",
  "pydantic==2.9.0",
]

[tool.poetry.dev-dependencies]
pytest = "^8.3.0"
`;

    const manifest = parsePyprojectToml(toml);
    expect(manifest.name).toBe('py-service');
    expect(manifest.dependencies).toEqual([
      {
        name: 'httpx',
        versionRange: '>=0.27.0',
        scope: 'prod',
        ecosystem: 'PyPI',
        manifestPath: 'pyproject.toml',
      },
      {
        name: 'pydantic',
        versionRange: '==2.9.0',
        scope: 'prod',
        ecosystem: 'PyPI',
        manifestPath: 'pyproject.toml',
      },
      {
        name: 'pytest',
        versionRange: '^8.3.0',
        scope: 'dev',
        ecosystem: 'PyPI',
        manifestPath: 'pyproject.toml',
      },
    ]);
  });
});
