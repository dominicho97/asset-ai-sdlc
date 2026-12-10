The project has not yet started.

- Created `docs/spec.md` with MVP requirements, domain rules, explicit implementation decisions, brand-led screen design, API and persistence design, sample data, offline operation and release acceptance checks. Application implementation has not started.

- Moved the README intent interview section to the bottom under `Anthropic SDLC`, as the first step of the plan stage.

- Added the intent-refinement interview prompt to `README.md`, including the preference for yes/no questions one at a time.

- Updated `docs/intent.md` after the scope interview: B2B salesperson workflow, all listed features required with no fixed deadline, optional contact organizations, required deal main contacts, blocked deletion of linked organizations/contacts, stage probability defaults with editable Won/Lost values, automatic customer status on a win, offline use after installation, fictional data and a full-sales-day acceptance scenario.

- Added README notes on `/status` for usage and `/compact` for reducing conversation context in Codex CLI.

- Added root `settings.local.json` with the standard Playwright MCP server definition. Codex uses `config.toml` rather than this JSON file; client registration is separate.
- Moved all brand guidelines into the project skill `.agents/skills/brand/SKILL.md`, for any UI work; removed `docs/BRAND.md` and its entry in `AGENTS.md`.
- Documented uv usage, Playwright MCP configuration for Codex, and the project brand skill in `README.md`. Verified uv is installed; Codex CLI is not on the terminal PATH, so CLI MCP registration remains unverified.
- Documented the `frontend-design` skill installation command, project location, and usage alongside `brand` in `README.md`.
- Updated `README.md` to record the Playwright MCP command used and clarify the command pattern for installing project-level skills for Codex.
