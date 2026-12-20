# Haruspex Analyzers and Rules

Haruspex runs four independent analyzers in parallel, each producing normalized `Finding` records with a category, severity (`info`, `low`, `medium`, `high`, `critical`), evidence, remediation guidance, and effort estimate.

Use `haruspex explain <rule-id>` in your terminal to inspect any rule interactively.

---

## 1. Git Analyzer (`git`)

Analyzes repository history, churn, authorship, and branch hygiene using `simple-git`.

| Rule ID                  | Severity          | Description                                                                                |
| ------------------------ | ----------------- | ------------------------------------------------------------------------------------------ |
| `git/hotspot`            | `medium` / `high` | Files with both high commit churn and elevated code complexity.                            |
| `git/low-bus-factor`     | `medium`          | Directories where a single contributor accounts for nearly all commits.                    |
| `git/co-change-coupling` | `low` / `medium`  | Pairs of files that frequently change together across commits, indicating hidden coupling. |
| `git/stale-file`         | `info` / `low`    | Tracked files untouched beyond `git.staleDays` (default: 180 days).                        |
| `git/commit-outlier`     | `low`             | Commits touching more than `git.maxCommitFiles` files (default: 50).                       |
| `git/long-lived-branch`  | `low`             | Local/remote branches older than `git.longLivedBranchDays` (default: 30 days).             |
| `git/shallow-clone`      | `info`            | Warns when the repository is a shallow clone, which limits historical accuracy.            |

---

## 2. Dependency Analyzer (`deps`)

Parses `package.json`, `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`, `requirements.txt`, `pyproject.toml`, and `go.mod`. Network calls are strictly limited to the npm registry and OSV.dev batch API (both cached on disk and disabled under `--offline`).

| Rule ID                  | Severity                  | Description                                                                           |
| ------------------------ | ------------------------- | ------------------------------------------------------------------------------------- |
| `deps/vulnerability`     | `low` – `critical`        | Known security advisories from OSV.dev mapped from CVSS/ecosystem severity.           |
| `deps/outdated`          | `info` / `low` / `medium` | Installed packages behind the latest npm registry version (patch/minor/major).        |
| `deps/deprecated`        | `medium`                  | Packages marked deprecated in the npm registry.                                       |
| `deps/unused`            | `low`                     | Direct dependencies in `package.json` not imported in the TypeScript/JS import graph. |
| `deps/missing`           | `high`                    | Packages imported in source files but missing from `package.json`.                    |
| `deps/duplicate-version` | `low`                     | Multiple versions of the same package present in the lockfile.                        |
| `deps/license-violation` | `high`                    | Package license violates `deps.allowedLicenses` or matches `deps.deniedLicenses`.     |

---

## 3. Code Analyzer (`code`)

Uses `ts-morph` and token/AST analysis to measure maintainability, coupling, and technical debt.

| Rule ID                    | Severity          | Description                                                                             |
| -------------------------- | ----------------- | --------------------------------------------------------------------------------------- |
| `code/high-cyclomatic`     | `medium` / `high` | Function exceeds `code.maxCyclomatic` (default: 15).                                    |
| `code/high-cognitive`      | `medium` / `high` | Function exceeds `code.maxCognitive` (default: 20).                                     |
| `code/long-function`       | `low` / `medium`  | Function exceeds `code.maxFunctionLines` (default: 80).                                 |
| `code/long-file`           | `low` / `medium`  | File exceeds `code.maxFileLines` (default: 500).                                        |
| `code/too-many-params`     | `low`             | Function declares more than `code.maxParams` parameters (default: 5).                   |
| `code/dead-export`         | `low`             | Exported symbol is never imported by another module in the project.                     |
| `code/unreachable-code`    | `medium`          | Statements after `return`, `throw`, `break`, or `continue`.                             |
| `code/duplicate-code`      | `low`             | Repeated token-hash windows across files.                                               |
| `code/circular-dependency` | `medium` / `high` | Strongly connected component (cycle) in the module import graph via Tarjan's algorithm. |
| `code/todo-debt`           | `info` / `low`    | `TODO`, `FIXME`, or `HACK` comments enriched with age from `git blame`.                 |
| `code/low-test-ratio`      | `medium`          | Test-to-source file ratio falls below healthy threshold.                                |

---

## 4. Secret Scanner (`secrets`)

Scans working-tree files and git commit history for credential leaks, applying context filters to minimize false positives and redacting matched values in output.

| Rule ID                  | Severity   | Description                                                                                               |
| ------------------------ | ---------- | --------------------------------------------------------------------------------------------------------- |
| `secrets/aws-access-key` | `critical` | AWS access key IDs (`AKIA...`).                                                                           |
| `secrets/github-token`   | `critical` | GitHub personal access, OAuth, or fine-grained tokens (`ghp_`, `gho_`, `github_pat_`).                    |
| `secrets/stripe-key`     | `critical` | Stripe live/test secret keys (`sk_live_`, `rk_live_`).                                                    |
| `secrets/slack-token`    | `high`     | Slack bot/user/webhook tokens (`xoxb-`, `xoxp-`, etc.).                                                   |
| `secrets/private-key`    | `critical` | PEM-encoded RSA/EC/OpenSSH private key headers.                                                           |
| `secrets/jwt`            | `high`     | Hardcoded JSON Web Tokens.                                                                                |
| `secrets/high-entropy`   | `medium`   | High Shannon-entropy strings (`>= 4.3` bits/char) not filtered as UUIDs, hex hashes, URLs, or SRI hashes. |

### Suppressing Intentional Test Fixtures

Add `// haruspex-ignore` (or `# haruspex-ignore`) on the same line to suppress working-tree secret matches on safe synthetic test fixtures. For historical git commits, use `haruspex baseline`.
