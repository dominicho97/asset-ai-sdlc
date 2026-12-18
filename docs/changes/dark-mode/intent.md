# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle in the shared navigation rail across all five workspace sections and their detail pages.

## Constraints

- Light mode stays the default, and the app remembers the choice across page reloads and browser restarts in the same browser profile.
- Preserve the light design apart from the toggle and the contrast correction to the Dashboard’s Deals won tooltip.
- Colors stay in one place, as tokens, with no scattered overrides.
- Verify dark-mode text contrast using the qualitative guidance in [the product spec](../../spec.md#brand-tokens).
- Charts, dialogs and messages follow the mode too.
- No new dependencies unless the plan makes the case for one.

## Not in this change

- The `/feasibility` development fixture.
- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.
