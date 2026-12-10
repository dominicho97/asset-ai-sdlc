The project has not yet started.

- Added the README Build plan stage, documenting intent/spec inputs, the four-section plan and unit/E2E proof, feasibility review and further interrogation prompts. Clarified that application code and planned tests are not implemented yet.

- Interrogated and expanded `docs/plan.md` for a standalone engineering handoff: explicit scope/fields/API contracts, atomic board movement, cache invalidation, network ambiguity, reset safety, startup/test lifecycle, highest-risk milestone, rejected alternatives and concrete acceptance examples. Remaining feasibility checks are identified; no application code or tests were implemented in this documentation step.

- Reviewed `docs/plan.md` for delivery feasibility and revised sequencing into end-to-end milestones. Added early drag-and-drop/offline feasibility checks, explicit browser restart fixtures, cross-platform validation infrastructure/dependencies and guidance to avoid duplicated test coverage. No application code was written; no delivery date is committed.

- Created `docs/plan.md` from intent and specification with four sections: files that change, order of work, risks and proof. Proof lists planned pytest, Vitest, API/database integration and Playwright end-to-end coverage plus manual release checks. No application code was written for this planning step.

- Added the Design stage to the README's Anthropic SDLC workflow: intent-to-spec prompt, HTML mockup and Playwright screenshot prompt, links to all options, and the selected dashboard 02 / pipeline 03 combination.

- Selected visual direction: mockup 02's dashboard and navigation with mockup 03's pipeline board (muted columns, white cards and dot stage headers). Combined in `docs/mockups/04-selected-direction.html` with a visually reviewed Playwright screenshot beside it. Original options remain available.

- Created three brand-based HTML design studies in `docs/mockups/`, each with dashboard and pipeline sections and a full-page Playwright screenshot beside it: `01-sales-workspace`, `02-daily-focus`, and `03-pipeline-perspective` (`.html` / `.png`). Open an HTML file directly in a browser; brand fonts are bundled in `assets/` with their licenses. `uv run --no-project docs/mockups/generate.py` regenerates the HTML.
- Mockup validation: visually reviewed screenshots at 1600px, checked 1280px layouts for page overflow, and exercised follow-up completion and stage-menu movement with updated open/weighted totals and timeline entries. No JavaScript page errors. These are visual prototypes: no backend, persistent changes, full forms or drag-and-drop; monthly charts are illustrative. Application implementation has not started.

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
