# Contributing to Haruspex

Thank you for your interest in contributing to Haruspex!

## Development Setup

Requirements: **Node.js 20+** and **npm**.

```bash
git clone https://github.com/TheAbhayAlgorithms/-haruspex-.git
cd -haruspex-
npm install
npm run build
npm test
```

## Scripts

| Command                 | Purpose                                              |
| ----------------------- | ---------------------------------------------------- |
| `npm run typecheck`     | Run strict TypeScript type-checking (`tsc --noEmit`) |
| `npm run lint`          | Run ESLint across the repository                     |
| `npm run format:check`  | Check formatting with Prettier                       |
| `npm run build`         | Bundle ESM CLI and type definitions with `tsup`      |
| `npm test`              | Run Vitest unit, integration, and E2E suites         |
| `npm run test:coverage` | Run tests with V8 coverage thresholds (85%+)         |

## Architecture & Code Standards

- **Strict TypeScript**: No `any`. Document every public function and interface with JSDoc.
- **No unplanned network calls**: Analyzers must remain offline-safe; only the npm registry and OSV.dev batch API are permitted, behind cache and `--offline`.
- **Tests**: Add Vitest tests alongside every new analyzer rule, reporter, or CLI flag.
- **Commits**: Use [Conventional Commits](https://www.conventionalcommits.org/) with a scope (e.g. `feat(git): ...`, `fix(reporters): ...`, `docs(config): ...`). Husky + `lint-staged` run ESLint and Prettier automatically on commit.
- **Self-audit**: Verify Haruspex passes its own health threshold (`haruspex scan --offline`) before opening a pull request.
