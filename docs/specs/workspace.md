# Workspace and visual design

[Product specification index](../spec.md)

## Functional requirements

| ID | Requirement |
| --- | --- |
| FR-01 | Launch at the dashboard with sample data on a new database. All five sections are reachable through persistent navigation. |
| FR-16 | Switch between light and dark mode from the shared navigation rail on all five workspace sections and their detail routes. Default to light and restore the selected theme after reloads and browser restarts in the same profile. |

## Shell and navigation

The workspace has a fixed left navigation rail and a main content area, designed for desktop viewports from 1280 × 720 upward. The rail includes a keyboard-operable dark mode toggle with an accessible label, visible focus and a programmatically exposed state. Switching applies the theme immediately on the current page and preserves the current route. The theme applies to charts and tooltips, dialogs, status messages, and loading, empty and error states. Light mode preserves the existing design apart from the toggle and darker tooltip text on the Dashboard’s Deals won chart for readability. Page-level actions sit beside the page title. The six-column board scrolls horizontally within its own region when needed. Detail routes support direct URLs and browser refresh.

## Brand tokens

| Token | Value and use |
| --- | --- |
| Page | Light `#F0F4F5`. Dark `#04232E`. |
| Panel and card surfaces | White in light mode and black in dark mode. Panels are rounded with no outline. |
| Ink | Midnight `#073B4C` in light mode and Sea Mist `#CDD8DB` in dark mode. |
| Primary | Sea Green `#06D6A0`, Midnight text |
| Secondary | Marigold `#FFC145`, Midnight text |
| Tertiary | Coral `#F78C6B`, Midnight text |
| Information | Cerulean `#118AB2`, white text |
| Alert | Raspberry `#EF476F`, white text |

Use Instrument Sans for headings and body, JetBrains Mono for numbers, code and identifiers, and Instrument Serif only for an occasional meaningful accent. Bundle font files and icons locally. No font CDN or remote asset is needed at runtime.

Use Sea Green, Marigold and Coral for the first three chart series or stage accents, then Cerulean and Raspberry. The sixth stage uses a neutral Midnight treatment in light mode and a readable neutral treatment in dark mode, with its written label in both. Color does not replace stage names or status text. Darken Sea Green and Marigold for small text on light backgrounds and lighten them on dark backgrounds. Verify text contrast against the rendered background in each theme, including chart labels, tooltips, dialogs and messages. Centralize color values in theme tokens so components use the same semantic colors across the workspace. Use a restrained spacing scale (4, 8, 12, 16, 24, 32 pixels), 14–16 pixel body text and clear heading hierarchy. Panel rounding may vary with size; avoid repetitive decorative shadows.

No single-edge panel borders or page-top rules. Avoid excessive gradients. Write short sentence-case labels in plain business English, with no jargon, exclamation marks or promotional filler. Money always includes its currency. Late and overdue states combine an alert treatment with explicit text.

## Accessible interactions and feedback

All forms have labels, errors and keyboard operation. Dialogs manage focus and restore it on close. Actions have visible focus, and status is communicated with text as well as color. Charts provide numeric tooltips and an accessible textual summary. Respect reduced motion.

Loading, saving, empty, not-found and API-unavailable states are designed for every relevant screen. Disable duplicate submissions while saving. Report failure in context without losing edits; never claim that a failed mutation was saved.

## Acceptance

| Area | Required evidence |
| --- | --- |
| UI and failures | Inspect five sections, detail pages, dialogs, loading/empty/error states, readable charts, visible focus, brand treatment and preserved form input on failure. |
| Dark mode | Pass `npm run check`. Add an end-to-end test that switches themes and verifies the choice after reload. Review the shared toggle and themed surfaces across the workspace, verify persistence after a browser restart in the same profile, and save Dashboard and Pipeline screenshots in both themes under `docs/changes/dark-mode/`. |
