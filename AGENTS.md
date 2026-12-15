# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

Read `docs/spec.md` first. It describes the current product and is the baseline for future changes.

Each change has a folder at `docs/changes/<branch name>/` containing its `intent.md` and `plan.md`. Read only the current change's folder. If there is no folder for the current change, start from the product spec.

- `docs/TECH_STACK.md` describes the stack.
- `docs/STATUS.md` records completed work and verification.

Update `docs/STATUS.md` when you finish a piece of work

## Tests

Run `npm test` from the repository root before handing off changes. It must run the full Vitest, pytest, and Playwright suites, continue through every suite after a failure, and exit nonzero if any suite fails. On Windows PowerShell, use `npm.cmd test` if script execution blocks `npm`.
