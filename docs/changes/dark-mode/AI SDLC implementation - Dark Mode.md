# AI SDLC implementation: Dark Mode

## Stage 1 — Intent

Accountable currently offers light mode. The proposed change gives people a dark theme while keeping light mode as the default.

- Put the theme toggle in the shared navigation rail across all five workspace sections and their detail pages.
- Remember the choice across reloads and browser restarts in the same browser profile.
- Verify dark-mode text contrast using the product spec’s qualitative guidance.

The [dark mode intent](intent.md) records the scope and acceptance criteria. The planned evidence includes a passing full check, an end-to-end test for the toggle and persistence after reload, and Dashboard and Pipeline screenshots in both themes.

Consistent placement helps people find the toggle across pages. Browser storage can retain a preference across sessions. Measurable contrast thresholds are available as a reference for implementation review. [W3C consistent navigation](https://www.w3.org/WAI/WCAG22/Understanding/consistent-navigation.html) · [MDN browser storage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage) · [W3C text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

## Stage 2 — Design

The [product specification diff](../../spec.md) defines the design for the merged product. The dark theme uses the brand’s dark page background, black panels and cards, and Sea Mist text. Shared tokens cover the workspace, charts, dialogs and feedback, with the current light palette retained.

The navigation rail keeps the keyboard-operable toggle in the same location across workspace routes. The theme applies immediately and persists within the browser profile. The spec keeps device theme matching outside scope and describes the development fixture as light mode.

The design resolves the sixth pipeline stage’s dark-mode treatment with a readable neutral accent and a written label. Contrast review covers rendered text and backgrounds, including chart labels, tooltips, dialogs and messages, using the qualitative requirement from the intent.

## Stage 3 — Build

The [build plan](plan.md) lays out three phases covering the toggle and persistence, brand token application, and verification. It records planned unit and browser tests, screenshot evidence and the existing full-check failures to account for. Implementation is pending.
