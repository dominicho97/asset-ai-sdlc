The project has not yet started.

- Added README notes on `/status` for usage and `/compact` for reducing conversation context in Codex CLI.

- Added root `settings.local.json` with the standard Playwright MCP server definition. Codex uses `config.toml` rather than this JSON file; client registration is separate.
- Moved all brand guidelines into the project skill `.agents/skills/brand/SKILL.md`, for any UI work; removed `docs/BRAND.md` and its entry in `AGENTS.md`.
- Documented uv usage, Playwright MCP configuration for Codex, and the project brand skill in `README.md`. Verified uv is installed; Codex CLI is not on the terminal PATH, so CLI MCP registration remains unverified.
- Documented the `frontend-design` skill installation command, project location, and usage alongside `brand` in `README.md`.
- Updated `README.md` to record the Playwright MCP command used and clarify the command pattern for installing project-level skills for Codex.
