# Workspace and visual design

[Product specification index](../spec.md)

## Functional requirements

| ID | Requirement |
| --- | --- |
| FR-01 | After sign-in, launch at the dashboard unless opening a workspace deep link. A new database has sample data. All five sections are reachable through persistent navigation. |
| FR-16 | Choose Light, Dark or System from the user menu on all five workspace sections and their detail routes. Default to Light and restore the selected option after reloads and browser restarts in the same profile. |

## Shell and navigation

The workspace has a fixed left navigation rail and a main content area, designed for desktop viewports from 1280 × 720 upward. A shared top bar contains [workspace search](records.md#workspace-search) and the user menu, opened from a button showing the signed-in user's initials. Page-level actions sit beside the page title. The six-column board scrolls horizontally within its own region when needed. Detail routes support direct URLs and browser refresh.

## User menu and theme

Use the person's display name where available and email as the fallback. Derive initials from the display name or the email's local part. Give the initials button the accessible label **User menu**.

The menu offers **Light**, **Dark**, **System** and **Sign out**. Expose the selected theme to assistive technology. The theme applies immediately without changing the route, including on charts, tooltips, dialogs, status messages and loading, empty and error states. Preserve the darker tooltip text on the Dashboard’s Deals won chart in Light. System follows the device preference and responds when it changes. Store the choice in the browser profile and apply it on the sign-in screen too.

The top bar fits within the existing shell. Use the shared typography, theme colors and rounded panel surfaces for the search results and menu. Both controls support keyboard navigation, visible focus and Escape to close and return focus to their trigger or input.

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
| User menu and theme | Pass `npm run check`. Verify keyboard operation, sign-out, Light and Dark, System reacting to device changes, and persistence after reload and browser restart in the same profile. Review the sign-in screen, search, user menu and workspace surfaces in both themes. |
