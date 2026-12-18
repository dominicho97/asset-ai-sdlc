# AI SDLC implementation: Dark Mode

## Stage 1 — Intent

Accountable currently offers light mode. The proposed change gives people a dark theme while keeping light mode as the default.

- Put the theme toggle in the shared navigation rail across all five workspace sections and their detail pages.
- Remember the choice across reloads and browser restarts in the same browser profile.
- Verify dark-mode text contrast using the product spec’s qualitative guidance.

The [dark mode intent](intent.md) records the scope and acceptance criteria. The planned evidence includes a passing full check, an end-to-end test for the toggle and persistence after reload, and Dashboard and Pipeline screenshots in both themes.

Consistent placement helps people find the toggle across pages. Browser storage can retain a preference across sessions. Measurable contrast thresholds are available as a reference for implementation review. [W3C consistent navigation](https://www.w3.org/WAI/WCAG22/Understanding/consistent-navigation.html) · [MDN browser storage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage) · [W3C text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
