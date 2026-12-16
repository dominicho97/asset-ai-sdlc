# Accountable

example GTM-pipeline dashboard

## Where to find things

Read `docs/spec.md` first. It describes the current product and is the baseline for future changes.

Each change has a folder at `docs/changes/<branch name>/` containing its `intent.md` and `plan.md`. Read only the current change's folder. If there is no folder for the current change, start from the product spec.

- `docs/TECH_STACK.md` describes the stack.
- Follow [docs/STANDARDS.md](docs/STANDARDS.md) when making changes.
- `docs/STATUS.md` records completed work and verification.

Update `docs/STATUS.md` when you finish a piece of work

## Tests

Run `npm test` from the repository root before handing off changes. It must run the full Vitest, pytest, and Playwright suites, continue through every suite after a failure, and exit nonzero if any suite fails. On Windows PowerShell, use `npm.cmd test` if script execution blocks `npm`.

Run `npm run check` from the repository root before handing off changes. It runs formatting checks, lint, type checks, Gitleaks and the complete test suite with unit coverage gates. Use `npm run check:quick` to skip Playwright during iteration and `npm run format` to apply formatting.
