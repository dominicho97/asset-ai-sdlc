# Subagents

## Setup prompt

The course uses Sonnet for both agents so a different model can review the main session’s work. If the main session already uses Sonnet, change the reviewer to Haiku. Checking every page can take up to 40 minutes with a larger model.

```text
Create two project subagents for this coding agent:
- reviewer: reviews the changes on a branch with docs/REVIEW.md and reports its findings by severity. It reads files and runs commands that only read, such as git diff, git log, git show and grep, and it never changes anything. It runs on Sonnet.
- ui-check: checks the running app in the browser with the Playwright MCP server. It opens each page, takes a screenshot, checks it against the brand skill and docs/spec.md, and reports anything off-brand or broken. It saves its screenshots in .playwright-mcp/, which git ignores, and it doesn't change any code. It runs on Sonnet.
Leave the commits to me.
```

## Project configuration

- The reviewer follows the project review policy and reports Important findings before Nits. [Reviewer configuration](../.codex/agents/reviewer.toml) · [Review policy](REVIEW.md)
- The UI checker inspects the running app with Playwright MCP, checks the product spec and brand skill, and saves screenshots under the Git-ignored `.playwright-mcp/` directory. [UI checker configuration](../.codex/agents/ui-check.toml)

Sonnet and Haiku are unavailable in this Codex session. Both project configurations inherit the session model.

## Smoke test prompt

Restart the coding agent after adding or changing the project agents so it loads their definitions. In Claude Code, type `/exit`, then run `claude` from the repository root.

```text
Start the app, ask ui-check to look at the dashboard and the pipeline, and ask reviewer to review the commit "Deploy: harness improved". Then stop the app.
```

## Quicker CI

The push workflow uses `npm run check:quick` to skip automated browser tests. Run `npm run check` locally for the full suite. UI checks through the `ui-check` subagent are a separate browser review. [CI guide](harness-engineering.md#github-actions-quality-gate)

```text
Change .github/workflows/ci.yml to run npm run check:quick instead of npm run check, so that CI leaves out the end-to-end tests. Take out any step that only the end-to-end tests need, and update the docs that describe CI. Leave the commits to me.
```

## Change record

- Switched push CI to the quick check and removed its Playwright report upload. Local verification ran 83 tests without Playwright in the quick check and passed all 20 browser tests in the full check. [Verification details](STATUS.md#quality-checks)

- Documented the existing project agents, the course model choices, and the smoke-test prompt. Verified that both agent definitions are tracked and Git ignores `.playwright-mcp/`. The example commit subject was absent from the local Git refs, and the Sonnet smoke test remains unverified.

Append an entry after each subagent change describing what changed, how it was verified, and any remaining blockers.
