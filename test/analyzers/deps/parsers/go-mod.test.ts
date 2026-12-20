import { describe, expect, it } from 'vitest';
import { parseGoMod } from '../../../../src/analyzers/deps/parsers/go-mod.js';

describe('parseGoMod', () => {
  it('parses module name, block require, and single-line require statements', () => {
    const goMod = `
module github.com/acme/service

go 1.22

require (
  github.com/gin-gonic/gin v1.10.0
  golang.org/x/sync v0.8.0 // indirect
)

require github.com/google/uuid v1.6.0
`;

    const manifest = parseGoMod(goMod);
    expect(manifest.name).toBe('github.com/acme/service');
    expect(manifest.ecosystem).toBe('Go');
    expect(manifest.dependencies).toEqual([
      {
        name: 'github.com/gin-gonic/gin',
        versionRange: 'v1.10.0',
        scope: 'prod',
        ecosystem: 'Go',
        manifestPath: 'go.mod',
      },
      {
        name: 'golang.org/x/sync',
        versionRange: 'v0.8.0',
        scope: 'prod',
        ecosystem: 'Go',
        manifestPath: 'go.mod',
      },
      {
        name: 'github.com/google/uuid',
        versionRange: 'v1.6.0',
        scope: 'prod',
        ecosystem: 'Go',
        manifestPath: 'go.mod',
      },
    ]);
  });
});
