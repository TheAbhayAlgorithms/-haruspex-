import { describe, expect, it } from 'vitest';
import { detectLanguage } from '../../src/core/language.js';

describe('detectLanguage', () => {
  it('detects TypeScript and JavaScript variants', () => {
    expect(detectLanguage('src/index.ts')).toBe('typescript');
    expect(detectLanguage('src/App.tsx')).toBe('typescript');
    expect(detectLanguage('src/mod.mts')).toBe('typescript');
    expect(detectLanguage('lib/index.js')).toBe('javascript');
    expect(detectLanguage('lib/mod.mjs')).toBe('javascript');
    expect(detectLanguage('lib/mod.cjs')).toBe('javascript');
  });

  it('detects Python, Go, JSON, YAML, and Markdown', () => {
    expect(detectLanguage('app.py')).toBe('python');
    expect(detectLanguage('main.go')).toBe('go');
    expect(detectLanguage('package.json')).toBe('json');
    expect(detectLanguage('.github/workflows/ci.yml')).toBe('yaml');
    expect(detectLanguage('README.MD')).toBe('markdown');
  });

  it('returns other for unknown or missing extensions', () => {
    expect(detectLanguage('Makefile')).toBe('other');
    expect(detectLanguage('logo.png')).toBe('other');
  });
});
