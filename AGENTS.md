# Accountable

example GTM-pipeline dashboard

## Where to find things

Read `docs/spec.md` first for the product overview and index. Then read only the files in `docs/specs/` that the current change touches. Keep the overview and any affected area files up to date in the same change.

Each change has a folder at `docs/changes/<branch name>/` containing its `intent.md` and `plan.md`. Read only the current change's folder. If there is no folder for the current change, start from the product spec.

- `docs/TECH_STACK.md` describes the stack.
- Follow [docs/STANDARDS.md](docs/STANDARDS.md) when making changes.
- `docs/STATUS.md` records completed work and verification.

Update `docs/STATUS.md` when you finish a piece of work

Update [docs/subagents.md](docs/subagents.md) whenever project subagent configuration, workflow, or verification changes.

At Deploy, follow [docs/IMPROVE.md](docs/IMPROVE.md) after the review fixes and before the merge.

## Tests

Run `npm test` from the repository root before handing off changes. It must run the full Vitest, pytest, and Playwright suites, continue through every suite after a failure, and exit nonzero if any suite fails. On Windows PowerShell, use `npm.cmd test` if script execution blocks `npm`.

Run `npm run check` from the repository root before handing off changes. It runs formatting checks, lint, type checks, Gitleaks and the complete test suite with unit coverage gates. Use `npm run check:quick` to skip Playwright during iteration and `npm run format` to apply formatting.

Run the root test and check commands one at a time in the same checkout. They share coverage and browser output directories, and a coverage write can trigger a Vite reload during a browser test.

## Hooks

Lefthook formats staged frontend and backend files, stages the formatting fixes, then runs lint, type checks and Gitleaks on the staged diff. It skips tests. Run `npx --no lefthook install` if npm lifecycle scripts were skipped during installation.

Review and trust the project hooks in Codex under Settings > Hooks or through `/hooks` in the CLI. The Stop hook runs `npm run check:quick` and requests one repair pass if it fails.

Leave all `.env` files to the user. The Codex tool hook blocks patches that target them and shell commands that explicitly reference them. Use `.env.example` for changes to documented configuration.
