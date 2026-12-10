# asset-ai-sdlc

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

The first step in the plan stage is to clarify the intent through an interview. We asked Codex to read the intent and interview us before updating it. Use this prompt to make `docs/intent.md` more detailed:

```text
Read docs/intent.md and interview me about anything unclear or missing:
scope, users, constraints, and what success looks like.
Ask yes/no questions one at a time, and ask a follow-up when an answer
needs more detail. Then update docs/intent.md with my answers.
```

This helped us agree on the target user, required MVP features, record relationships, deletion rules, deal probabilities, offline use, and concrete success criteria.
