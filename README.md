# asset-ai-sdlc

Accountable is a shared sales CRM and an example of developing a product with an AI-assisted software development lifecycle. See the [multi-user setup guide](docs/changes/multi-user/multi-user-supabase.md) for running it with Supabase or starting the offline UI fixture.

## Development workflow

1. Start with the [Anthropic SDLC](#anthropic-sdlc) for the stages from intent through deployment and maintenance.
2. Use the [Harness Engineering guide](docs/harness-engineering.md) for coding standards, checks, hooks and improvements to the development workflow.
3. Follow the [Dark Mode worked example](docs/changes/dark-mode/AI%20SDLC%20implementation%20-%20Dark%20Mode.md) for prompts and outcomes from intent through deployment.
4. Use the [Subagents guide](docs/subagents.md) to set up and run the branch reviewer and browser-based UI checker.

## Codex development setup

### Session commands

We use these slash commands inside a Codex CLI conversation:

- `/status` shows session status, including token usage and available usage limits.
- `/compact` summarizes the conversation to reduce context usage while retaining the main working context. Use it when a conversation gets long.

Type these commands in the Codex prompt, rather than in PowerShell. See the [Codex command reference](https://developers.openai.com/codex/cli/slash-commands/).

### Python with uv

We use uv to manage Python dependencies and run Python commands. The workspace instructions tell Codex to use `uv run` and `uv add`, never `pip install`.

uv is installed on the development machine (`uv --version` reported `0.11.14`). To install it on another Windows machine, use the [official uv installer](https://docs.astral.sh/uv/getting-started/installation/):

```powershell
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
```

Open a new terminal after installation and verify:

```powershell
uv --version
```

Once the Python project is initialized, add dependencies with `uv add <package>` and run commands with `uv run <command>`. The application project has not been initialized yet.

### Playwright MCP

Playwright MCP gives Codex browser automation tools for opening pages, interacting with the UI, and inspecting results. Its tools are available in the Codex session used for this setup.

We added Playwright MCP to Codex using this exact command:

```powershell
codex mcp add playwright -- npx -y @playwright/mcp@latest
```

To check the registered servers:

```powershell
codex mcp list
```

This requires Codex CLI on PATH and Node.js 20 or newer.

The CLI stores MCP configuration in `~/.codex/config.toml` (`C:\Users\<username>\.codex\config.toml` on Windows). The equivalent manual entry is:

```toml
[mcp_servers.playwright]
command = "npx"
args = ["-y", "@playwright/mcp@latest"]
```

We initially created a `settings.local.json` example, but Codex does not read that file for MCP configuration. Use the CLI or TOML configuration above. Start a new Codex session after registration, then ask, for example: "Use Playwright to open http://localhost:3000 and inspect the page."

See the [official Playwright MCP setup instructions](https://github.com/microsoft/playwright-mcp#codex). Playwright MCP is separate from the application's planned Playwright end-to-end tests.

### Project brand skill

We moved all content from `docs/BRAND.md` into [`.agents/skills/brand/SKILL.md`](.agents/skills/brand/SKILL.md), then deleted the original document and removed its line from `AGENTS.md`.

The skill starts with YAML metadata:

```yaml
---
name: brand
description: Apply the project's brand guidelines. Use for any UI work.
---
```

The original fonts, colors, surfaces, styling constraints, and writing tone follow that metadata. Codex discovers the project skill from `.agents/skills/`; its description tells Codex to use it for any UI work. You can also request it explicitly in Codex CLI or the IDE with a prompt such as:

```text
Use $brand to style the dashboard.
```

The skill passed the skill-creator validator. See the [Codex skills documentation](https://developers.openai.com/codex/skills/) for how skills are selected and invoked.

### Frontend design skill

For project-level skills in Codex, run `npx skills add` from the project directory with `-a codex`. We installed the `frontend-design` skill from `anthropics/skills` this way:

```powershell
npx skills add anthropics/skills --skill frontend-design -a codex
```

`--skill frontend-design` selects the skill, and `-a codex` targets Codex. The installed project skill is at [`.agents/skills/frontend-design/SKILL.md`](.agents/skills/frontend-design/SKILL.md).

Use the same pattern to add other skills at project level:

```text
npx skills add <owner/repository> --skill <skill-name> -a codex
```

It guides visual design when building or reshaping UI, including typography, layout, and aesthetic direction. Use it alongside the project's `brand` skill to keep designs consistent with our brand guidelines. For example:

```text
Use $frontend-design and $brand to design the dashboard.
```

## Anthropic SDLC

### Plan stage: refine the project intent

The first step in the plan stage is to clarify the intent through an interview. We asked Codex to read the intent and interview us before updating it. Use this prompt to make `docs/changes/mvp/intent.md` more detailed:

```text
Read docs/changes/mvp/intent.md and interview me about anything unclear or missing:
scope, users, constraints, and what success looks like.
Ask yes/no questions one at a time, and ask a follow-up when an answer
needs more detail. Then update docs/changes/mvp/intent.md with my answers.
```

This helped us agree on the target user, required MVP features, record relationships, deletion rules, deal probabilities, offline use, and concrete success criteria.

### Design stage: write the specification and compare mockups

We used the clarified [intent](docs/changes/mvp/intent.md) to write [docs/spec.md](docs/spec.md), covering the MVP requirements, screen design, data model, business rules, API, and acceptance checks. The brand skill guided the visual design.

```text
Read docs/changes/mvp/intent.md and write docs/spec.md with the requirements
and the design for the MVP. Use the brand skill.
```

We then generated three HTML mockups of the dashboard and pipeline to compare different visual directions before implementation. Playwright captured a screenshot of each beside its HTML file in `docs/mockups`.

```text
Make three different mockups of the MVP dashboard and pipeline as HTML
files in docs/mockups, following spec.md and the brand skill.
Take a screenshot of each with Playwright and save it beside the HTML.
```

- **Sales workspace:** [HTML](docs/mockups/01-sales-workspace.html) · [Screenshot](docs/mockups/01-sales-workspace.png)
- **Daily focus:** [HTML](docs/mockups/02-daily-focus.html) · [Screenshot](docs/mockups/02-daily-focus.png)
- **Pipeline perspective:** [HTML](docs/mockups/03-pipeline-perspective.html) · [Screenshot](docs/mockups/03-pipeline-perspective.png)

We chose mockup 2's dashboard and navigation with mockup 3's pipeline board. The combined [selected mockup](docs/mockups/04-selected-direction.html) and its [screenshot](docs/mockups/04-selected-direction.png) are saved alongside the original options, and the decision is recorded in `docs/spec.md`. These mockups are visual references for implementation, with a few interactive controls rather than a complete application.

### Build stage

Before implementing the application, we used [docs/changes/mvp/intent.md](docs/changes/mvp/intent.md) and [docs/spec.md](docs/spec.md) to create [docs/changes/mvp/plan.md](docs/changes/mvp/plan.md) with four sections: files that change, order of work, risks, and proof. Proof lists the planned unit and end-to-end (E2E) tests.

```text
Read docs/changes/mvp/intent.md and docs/spec.md and write docs/changes/mvp/plan.md with four
sections: files that change, order of work, risks and proof.
Proof lists the unit and end-to-end tests. Don't write any code yet.
```

We then reviewed delivery feasibility and challenged the plan to expose missing decisions, failure modes, and alternatives:

```text
Review docs/changes/mvp/plan.md to be sure delivery is realistic.
```

```text
Interrogate the plan by asking what the change could break, which step
is most risky, and what other options Codex chose not to do.
Iterate until an engineer who has never seen the conversation could
implement the change from the plan alone.
```

This refined the work into end-to-end milestones and added explicit API contracts, business rules, transaction and recovery behavior, rejected alternatives, and concrete acceptance examples. At the end of this stage, `docs/changes/mvp/plan.md` is the implementation handoff; application code and the planned tests have not been implemented yet.

### Testing stage

We set up one command at the repository root to run Vitest, pytest, and Playwright. Use this prompt to reproduce the setup.

```text
Make npm test at the repository root run the full Vitest, pytest, and
Playwright suites in one command. Run pytest through uv. Continue through
all three suites if one fails, and exit nonzero if any suite fails.
Have Playwright start its own services with an isolated database, and
verify that the tests leave the local application database unchanged.
Run the command and verify both successful and failing runs.
```

Run `npm test` from the repository root. In Windows PowerShell, use `npm.cmd test` if script execution blocks `npm`. The browser tests start their own frontend and backend.

We used the following prompt to review the live Dashboard and Pipeline against the [selected mockup](docs/mockups/04-selected-direction.html).

```text
Start the application, use Playwright to compare it with our chosen mockup, and fix any material or unexpected differences. show me the screenshots
```

We captured the mockup and the app before and after the changes at 1280 × 720 and 1600 × 1100. The comparison led to updates to the sidebar, dashboard metrics, revenue chart, follow-up panel, and pipeline cards. Local captures are in `.cache/mockup-review/`. On Windows, the final run passed 11 Vitest tests, 48 pytest tests, and 20 Playwright scenarios. See [docs/STATUS.md](docs/STATUS.md) for verification details.

### Deploy stage

For future work, read [the current product spec](docs/spec.md) first. Each branch keeps its own intent and plan under `docs/changes/<branch name>/`. The [MVP intent](docs/changes/mvp/intent.md) and [MVP plan](docs/changes/mvp/plan.md) are historical records.

We use the [review policy](docs/REVIEW.md) to review a working branch against `main` before merging. It calls for separate passes for bugs, security, and conformance with the current product spec and the current change's plan. Important findings block the merge. The policy allows up to five optional nits.

```text
Review the current branch against main using docs/REVIEW.md.
Report only. Skip style.
```

In this project the implementation was already on `main`, so the branch comparison had no changes. We asked for a review of the implementation on `main` itself.

```text
Use docs/REVIEW.md to review the implementation currently on main.
Report only. Skip style.
```

After the review, we used a separate prompt to authorize fixes and retest. The follow-up also asked to include nits, which the first review had skipped.

```text
Record the issues discovered in docs/STATUS.md and fix them all,
including any remaining nits. Rerun the full test suite from the
repository root and record the results in docs/STATUS.md.
```

The review led to fixes for lost cents in large totals, case-insensitive search for accented names, and the startup error when `uv` is missing from PATH. The production build and all 80 tests passed after the fixes. [Review findings and verification](docs/STATUS.md#findings-from-the-review-of-main)

After the review fixes and before merging, review what the checks and review caught and improve the development workflow. The dark-mode example records the review fixes and the resulting change to the test guidance. [Harness improvement guide](docs/IMPROVE.md) · [Dark-mode deployment](docs/changes/dark-mode/AI%20SDLC%20implementation%20-%20Dark%20Mode.md#stage-6--deployment)

```text
Follow docs/IMPROVE.md for this change. Leave the commits to me.
```

### Maintain

Start the app and try it in both modes. Then use this prompt with your own notes.

```text
Here's what I noticed using the app: [your notes]. Add these to docs/STATUS.md under Ideas for later, one line each.
```

Record these observations as future ideas. [Ideas for later](docs/STATUS.md#ideas-for-later)
