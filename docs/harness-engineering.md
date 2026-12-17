# Harness Engineering

## Gitleaks on Windows

We installed [Gitleaks](https://github.com/gitleaks/gitleaks) through Windows Package Manager to scan the repository for accidentally committed secrets.

```powershell
winget install -e --id Gitleaks.Gitleaks
```

## Documentation refactor

We used the following prompt to make the current product spec the starting point for future changes.

```text
Please reorganize the docs, ready for future changes. Move docs/intent.md and docs/plan.md into docs/changes/mvp/. Rewrite docs/spec.md so it describes the whole product as it stands today, bringing in the problem statement from the intent and removing anything that makes the intent the authority. Update AGENTS.md: spec.md is the first thing to read, each change has a folder docs/changes/<branch name>/ with its intent.md and plan.md, and only the current change's folder gets read. Add a line to docs/REVIEW.md to flag code that spec.md doesn't describe. Don't change any code.
```

## Coding standards

[STANDARDS.md](STANDARDS.md) covers expressive names, removing unused code, focused functions, comments that explain why, clear separation of concerns, and tests that avoid depending on implementation details.

[AGENTS.md](../AGENTS.md) directs agents to follow these standards when making changes. [REVIEW.md](REVIEW.md) directs reviewers to check changes against the standards and flag violations.

We used this prompt to connect the standards to both workflows.

```text
from AGENTS.md Point to docs/STANDARDS.md from AGENTS.md, and add a line to docs/REVIEW.md to check changes against it. Don't change docs/STANDARDS.md.
```

## Enforced code checks

Run `npm run check` from the repository root before handing off changes. It runs every check and exits nonzero if any check fails. Use `npm run check:quick` during development to skip Playwright, and `npm run format` to apply Prettier and Ruff formatting.

- **Frontend** runs Prettier, ESLint with the recommended TypeScript, React Hooks and accessibility rules, and `tsc --noEmit`.
- **Backend** runs `ruff format --check`, `ruff check` and `ty check`.
- **Complexity** is capped at 15 per function by ESLint's `complexity` rule and Ruff's `C901` rule.
- **Secrets** are scanned by Gitleaks in the working tree and Git history. The working-tree scan allows the Git-ignored `.env`.
- **Tests** run through `npm test`. Vitest requires 80% coverage each for statements, branches, functions and lines. pytest requires 80% line coverage. The full check also runs Playwright.

Fix violations while keeping the rules enabled. Ask before changing a rule that does not suit the project. Verification results are recorded in [STATUS.md](STATUS.md#quality-checks).

We used this prompt to introduce the checks.

```text
Add npm run check, which runs all of these and fails if any of them fails:
- Prettier and ESLint for the frontend, using the recommended TypeScript, React Hooks and accessibility rules
- ruff format and ruff check for the backend
- A maximum cyclomatic complexity of 15 per function, using ESLint's complexity rule and ruff's C901 rule
- tsc for the frontend and ty for the backend
- gitleaks across the repo, allowing the git-ignored .env
- npm test, with unit test coverage of at least 80%
Add npm run check:quick, which runs the same checks without the end-to-end tests. Add npm run format to fix the formatting. Fix what the checks find, without weakening any rule. If a rule doesn't suit this project, ask me first. Add npm run check to AGENTS.md, run it and show me the output.
```

## Git and Codex hooks

Lefthook installs the pre-commit hook during a local npm install. If you skipped npm lifecycle scripts, run `npx --no lefthook install` from the repository root. Gitleaks must be on PATH. The hook applies Prettier and Ruff to staged frontend and backend files and stages the formatting fixes. It then runs ESLint, Ruff lint, TypeScript, and ty for the project, and scans the staged diff with Gitleaks. It skips tests. [Lefthook configuration](../lefthook.yml)

The pre-commit jobs launch frontend checks through Node so they can run when Git Bash cannot find the Windows npm launcher.

For automatic execution in local Codex, review and trust the project hooks in **Settings → Hooks** or use `/hooks` in the CLI. [Project hook configuration](../.codex/hooks.json) · [Codex hook documentation](https://learn.chatgpt.com/docs/hooks)

- **Stop** runs `npm run check:quick` when Codex tries to end a turn. A failure sends the check output back to Codex for one repair pass. The next Stop event lets the turn end.
- **PreToolUse** denies patches that target `.env` and shell commands that explicitly reference it. Codex can still edit `.env.example`. The guard inspects tool inputs and cannot catch indirect writes made by a script.

On Windows, a disposable Git repository verified that both formatters updated the index, unstaged edits were preserved, tests were skipped, and Gitleaks blocked a synthetic token present only in the index. Sample Codex events verified the `.env` denials, the single Stop failure response, and the subsequent allowance. The configured Stop command also passed the real quick check when invoked from `frontend/`. [Verification record](STATUS.md#git-and-codex-hooks)

We used this prompt to introduce the hooks.

```text
Add three hooks:
- A lefthook pre-commit hook that formats the staged files, then runs lint, types and gitleaks. Skip the tests, so that it stays quick.
- A hook for this coding agent that runs npm run check:quick when you finish a turn and sends any failure back to you to fix. It should block once and then let you stop, so it can't loop forever.
- A hook for this coding agent that blocks any edit to .env.
Test each one and tell me how you tested it. If this coding agent doesn't support one of these hooks, tell me.
```

## GitHub Actions quality gate

The CI workflow runs a single `check` job on `ubuntu-latest` for every push to any branch. Validate runs the Windows and Ubuntu test matrix for pull requests from forks, where a branch push does not trigger CI in this repository. Maintainers can also dispatch Validate manually. [CI workflow](../.github/workflows/ci.yml) · [Validate workflow](../.github/workflows/validate.yml)

1. Check out the full Git history, install the checksum-verified Gitleaks binary, and scan Git history and the checkout. A finding fails the job before Node or uv setup.
2. Set up Node 24 and Python 3.12. The workflow pins `astral-sh/setup-uv` to `v10.4.2` and uses `version: latest` to install uv.
3. Install dependencies with `npm ci` and `uv sync --locked`, then run `npm run check`. Playwright uses the Google Chrome already installed on the runner.
4. If the job fails and Playwright generated a report, upload `playwright-report/` as the `playwright-report` artifact.

The workflow requires no repository secrets. Local verification covered the workflow YAML and step order, Gitleaks scans of the checkout and Git history, and the full Windows test suite. A hosted run remains unverified. [Verification record](STATUS.md#quality-checks)

We used this prompt to introduce the CI quality gate.

```text
Add .github/workflows/ci.yml with one job named check that runs on every push to any branch. It installs gitleaks and runs it across the repo first, so a leaked secret fails the run straight away. Then it installs Node and uv, and runs npm run check with the Google Chrome already on GitHub's runner. If it fails, upload the Playwright report. Add no secrets. astral-sh/setup-uv has no major version tags like v10, so use the full version number of its latest release, and let it install the latest uv.

only do this when we don't have it, if there's something missing add it
```

## Improve the harness at Deploy

After fixing the review findings and before merging, follow [IMPROVE.md](IMPROVE.md) as directed by [AGENTS.md](../AGENTS.md). Use review findings, user corrections, and check failures to identify mistakes that have happened twice. Add an automated check when a tool can catch the mistake. Record other recurring corrections in the agent or review instructions, or propose a change to the coding standards for the person to make.

Remove outdated guidance and update the improvement checklist as the final step. [Verification record](STATUS.md#implementation-and-verification)
