# AI SDLC implementation: Dark Mode

## Stage 1 — Intent

### Prompt used

```text
Create docs/changes/dark-mode/intent.md with the text below. Then read it with docs/spec.md and ask me about anything unclear, at most three questions. Update the intent with my answers.

# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section.

## Constraints

- Light mode stays the default, and the app remembers the choice.
- Light mode looks exactly as it does today, apart from the toggle.
- Colors stay in one place, as tokens, with no scattered overrides.
- Text in dark mode meets the same contrast rules as spec.md.
- Charts, dialogs and messages follow the mode too.
- No new dependencies unless the plan makes the case for one.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.
```

Accountable currently offers light mode. The proposed change gives people a dark theme while keeping light mode as the default.

- Put the theme toggle in the shared navigation rail across all five workspace sections and their detail pages.
- Remember the choice across reloads and browser restarts in the same browser profile.
- Verify dark-mode text contrast using the product spec’s qualitative guidance.

The [dark mode intent](intent.md) records the scope and acceptance criteria. The planned evidence includes a passing full check, an end-to-end test for the toggle and persistence after reload, and Dashboard and Pipeline screenshots in both themes.

Consistent placement helps people find the toggle across pages. Browser storage can retain a preference across sessions. Measurable contrast thresholds are available as a reference for implementation review. [W3C consistent navigation](https://www.w3.org/WAI/WCAG22/Understanding/consistent-navigation.html) · [MDN browser storage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage) · [W3C text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

## Stage 2 — Design

### Prompt used

```text
Read docs/changes/dark-mode/intent.md and update docs/spec.md so it describes the product with dark mode, as it will be once this change is merged. Use the brand skill. List any concerns at the top of your reply.
```

The design instruction also called for resolving the concerns and reviewing the specification diff in VS Code’s Source Control view.

The [product specification diff](../../spec.md) defines the design for the merged product. The dark theme uses the brand’s dark page background, black panels and cards, and Sea Mist text. Shared tokens cover the workspace, charts, dialogs and feedback, with the current light palette retained.

The navigation rail keeps the keyboard-operable toggle in the same location across workspace routes. The theme applies immediately and persists within the browser profile. The spec keeps device theme matching outside scope and describes the development fixture as light mode.

The design resolves the sixth pipeline stage’s dark-mode treatment with a readable neutral accent and a written label. Contrast review covers rendered text and backgrounds, including chart labels, tooltips, dialogs and messages, using the qualitative requirement from the intent.

## Stage 3 — Build

### Planning prompt used

```text
Read docs/changes/dark-mode/intent.md and docs/spec.md and write docs/changes/dark-mode/plan.md with four sections: Files that change, Order of work, Risks and Proof. Order the work in phases. Proof lists the unit and end-to-end tests. Don't write any code yet.
```

The [build plan](plan.md) lays out three phases covering the toggle and persistence, brand token application, and verification. It records planned unit and browser tests, screenshot evidence and the existing full-check failures to account for.

### Implementation prompt used

```text
Implement docs/changes/dark-mode/plan.md, following its order of work. Write the tests in its Proof section and run them as you go. Leave the commits to me.
```

## Stage 4 — Testing

### Prompt used

```text
Run npm run check and fix failures until it passes. Then take the screenshots in the intent's success criteria with Playwright, and show me the output and the screenshots.

Run `npm run check` yourself, open the app and go through the success criteria in the intent.
```

### Check results

The first Windows run found two blockers. Prettier flagged 37 files checked out with CRLF line endings. The frontend files were normalized to LF, and [Git attributes](../../../frontend/.gitattributes) now keep frontend text files in LF on checkout. Gitleaks traced its only finding to an old local test stash whose sole edit was the flagged comment. The stash was removed with approval, and both Gitleaks scans passed.

The final `npm run check` exited 0. Formatting, lint and type checks passed, and the test suites passed all 113 tests with coverage gates enabled.

| Suite | Tests passed |
| --- | ---: |
| Vitest | 42 |
| pytest | 49 |
| Playwright | 22 |

### Browser verification and screenshots

After the full check passed, a separate four-test Playwright run opened the app in Chrome. It confirmed the light default, keyboard switching, and persistence after reload and after reopening Chrome with the same profile. It also checked that the feasibility fixture stayed light with dark mode saved.

Playwright captured the Dashboard and Pipeline in both themes at a 1600 × 1100 viewport using the same sample database.

| Screen | Light mode | Dark mode |
| --- | --- | --- |
| Dashboard | [Screenshot](dashboard-light.png) | [Screenshot](dashboard-dark.png) |
| Pipeline | [Screenshot](pipeline-light.png) | [Screenshot](pipeline-dark.png) |

## Stage 6 — Deployment

### Review fixes

```text
Review this branch against main with docs/REVIEW.md. Report only, skip style.
```

The review compared `darkmode` with `main` and found two discrepancies. The Dashboard’s Deals won tooltip deliberately darkened its light-mode text for readability, so the spec, intent and plan now record that exception. The README initially went back to the version on `main` during the review fixes. The course guide keeps the newer development workflow, the stage prompts and the link to this worked example. The technical guide now reflects that purpose. [Review policy](../../REVIEW.md) · [Course guide](../../../README.md) · [Technical guide](../../TECH_STACK.md)

### Harness improvement

```text
Follow docs/IMPROVE.md for this change. Leave the commits to me.
```

The repository previously recorded Vitest timeouts during a concurrent browser run. During this review, a coverage write from a concurrent full check triggered a Vite reload in the running Playwright suite. [AGENTS.md](../../../AGENTS.md) now asks for sequential runs within a checkout because both commands share output directories.

[The harness improvement guide](../../IMPROVE.md) now asks for earlier evidence before treating an issue as recurring and records where to document the outcome. The tooltip and README fixes are recorded here. Stage 4 already addressed the Windows checkout line endings through Git attributes.

### Deployment verification

The root `npm run check` exited 0 on Windows. Formatting, lint, type checks and both Gitleaks scans passed. The root `npm test` run within that check passed 42 Vitest, 49 pytest and 22 Playwright tests.

## Stage 7 — Maintain

Start the app and try it in both modes. Then use this prompt with your own notes.

```text
Here's what I noticed using the app: [your notes]. Add these to docs/STATUS.md under Ideas for later, one line each.
```

Record these observations as future ideas. [Ideas for later](../../STATUS.md#ideas-for-later)
