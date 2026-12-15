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
