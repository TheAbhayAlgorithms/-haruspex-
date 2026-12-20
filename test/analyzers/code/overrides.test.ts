import { afterEach, describe, expect, it } from 'vitest';
import { createCodeAnalyzer } from '../../../src/analyzers/code/index.js';
import { DEFAULT_CONFIG } from '../../../src/core/config-schema.js';
import { Logger } from '../../../src/core/logger.js';
import { walkFiles } from '../../../src/core/walker.js';
import { createCodeFixtureRepo } from '../../fixtures/code-repo.js';

const cleanups: Array<() => Promise<void>> = [];

afterEach(async () => {
  await Promise.all(cleanups.splice(0).map((fn) => fn()));
});

describe('CodeAnalyzer per-rule overrides', () => {
  it('respects disabled rules and severity overrides when run directly', async () => {
    const fixture = await createCodeFixtureRepo({
      'src/sample.ts': `
// TODO: should be suppressed
export function f() {
  return 1;
  const x = 2;
  return x;
}
`,
    });
    cleanups.push(fixture.cleanup);

    const files = await walkFiles(fixture.dir);
    const analyzer = createCodeAnalyzer();
    const findings = await analyzer.run({
      rootDir: fixture.dir,
      files,
      logger: new Logger({ level: 'silent' }),
      offline: false,
      config: {
        ...DEFAULT_CONFIG,
        rules: {
          'code/todo-debt': { enabled: false },
          'code/unreachable-code': { severity: 'critical' },
        },
      },
    });

    expect(findings.some((f) => f.id === 'code/todo-debt')).toBe(false);
    const unreachable = findings.find((f) => f.id === 'code/unreachable-code');
    expect(unreachable?.severity).toBe('critical');
  });
});
