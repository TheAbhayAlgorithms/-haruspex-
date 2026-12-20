import { describe, expect, it } from 'vitest';

import { parseGoMod } from '../../src/analyzers/deps/parsers/go-mod.js';
import { parsePnpmLock, parseYarnLock } from '../../src/analyzers/deps/parsers/lockfiles.js';
import { parsePackageLock } from '../../src/analyzers/deps/parsers/npm-lock.js';
import { parsePackageJson } from '../../src/analyzers/deps/parsers/package-json.js';
import {
  parsePyprojectToml,
  parseRequirementsTxt,
} from '../../src/analyzers/deps/parsers/python.js';
import { parseGitPatchForSecrets } from '../../src/analyzers/secrets/git-history.js';
import { scanTextForSecrets } from '../../src/analyzers/secrets/scanner.js';

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FUZZ_TOKENS = [
  '{',
  '}',
  '[',
  ']',
  '"',
  ':',
  ',',
  '\n',
  '\r\n',
  '  ',
  '\t',
  '\\',
  '\0',
  '==',
  '>=',
  'dependencies',
  'packages',
  'require (',
  'COMMIT:',
  '+++ b/',
  '@@ -1,1 +1,1 @@',
  '+',
  'version',
  'foo@1.0.0',
  'haruspex-ignore',
];

function generateFuzzInputs(count: number): string[] {
  const rng = createRng(1337);
  const inputs: string[] = ['', '\0\0\0', '{{{{', '[]\n---\n===', 'a'.repeat(4096)];

  for (let i = 0; i < count; i++) {
    const length = Math.floor(rng() * 30) + 1;
    let buf = '';
    for (let j = 0; j < length; j++) {
      buf += FUZZ_TOKENS[Math.floor(rng() * FUZZ_TOKENS.length)] ?? 'x';
    }
    inputs.push(buf);
  }
  return inputs;
}

describe('parser fuzz tests', () => {
  const fuzzInputs = generateFuzzInputs(50);

  it('handles malformed and adversarial inputs across all dependency parsers without crashing', () => {
    for (const input of fuzzInputs) {
      expect(() => parsePackageJson(input, 'package.json')).not.toThrow();
      expect(() => parsePackageLock(input)).not.toThrow();
      expect(() => parseYarnLock(input)).not.toThrow();
      expect(() => parsePnpmLock(input)).not.toThrow();
      expect(() => parseRequirementsTxt(input, 'requirements.txt')).not.toThrow();
      expect(() => parsePyprojectToml(input, 'pyproject.toml')).not.toThrow();
      expect(() => parseGoMod(input, 'go.mod')).not.toThrow();
    }
  });

  it('handles malformed inputs across secret and git-patch scanners without crashing', () => {
    for (const input of fuzzInputs) {
      expect(() => scanTextForSecrets('fuzz.txt', input)).not.toThrow();
      expect(() => parseGitPatchForSecrets(input)).not.toThrow();
    }
  });
});
