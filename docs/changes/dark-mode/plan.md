# Dark mode build plan

## Files that change

| File | Planned change |
| --- | --- |
| `frontend/src/main.tsx` and `frontend/src/lib/theme.ts` | Add the shared navigation toggle and manage the workspace theme. Read and save the browser preference with the existing Web Storage API. |
| `frontend/src/styles.css`, `frontend/src/forms.css` and `frontend/src/crm.css` | Define both palettes in `styles.css` and use those tokens for workspace, pipeline, form, dialog and feedback styles. Scope the dark palette to workspace routes. |
| `frontend/src/pages/DashboardPage.tsx` | Use theme tokens for chart series, axes, grid and tooltip colors. |
| `frontend/src/main.test.tsx` and `frontend/src/lib/theme.test.ts` | Verify toggle behavior and browser preference handling with Vitest. |
| `e2e/dark-mode.spec.ts` and `e2e/visual.spec.ts` | Add the browser workflow and reuse the visual test setup for paired captures. |
| `docs/changes/dark-mode/` and `docs/STATUS.md` | Save the four reference screenshots and record verification. |

## Order of work

1. **Phase 1 — Theme and persistence.** Capture the current light Dashboard and Pipeline at a supported desktop viewport. Add the accessible toggle in the shared rail. Restore a valid saved theme at workspace startup and default to light when there is no usable preference. Keep switching responsive when storage is unavailable. Leave the feasibility fixture in light mode.
2. **Phase 2 — Apply the brand tokens.** Preserve existing light values apart from the darker text in the Dashboard’s Deals won tooltip. Add the dark page, surface and ink tokens from the spec. Apply the theme to the pipeline, tables, forms, dialogs, status messages and loading, empty and error states. Check chart-specific rendering, keyboard focus and the sixth pipeline stage.
3. **Phase 3 — Verify and capture.** Add the unit and browser tests below. Compare light mode with the baseline, review dark-mode contrast, and capture both themes with the same viewport and sample data. Run `npm test` and `npm run check` from the repository root and record results.

## Risks

- **Light-mode drift.** Moving colors into tokens can change visual defaults. Compare paired light captures and inspect forms, controls and status states against the baseline.
- **Theme startup and scope.** A late preference read can flash light on reload, and applying it too broadly can theme the development fixture. Resolve the saved theme before rendering the workspace and verify direct routes in both modes.
- **Third-party and native rendering.** Recharts, tooltips and native form controls may render colors outside the base stylesheet. Inspect their rendered colors, focus indicators and backgrounds in both themes. Use existing browser and library capabilities.
- **Contrast on secondary surfaces.** Check muted copy, focus, form errors, stage labels and chart tooltips against the actual rendered background. Preserve written labels and use the spec’s qualitative contrast requirement.
- **Existing check failures.** The previous full check reported frontend formatting issues and one historical Gitleaks finding. Recheck the branch baseline so those failures can be accounted for before accepting the change.

## Proof

- **Unit tests (Vitest).** Verify light with missing or invalid preferences, restoration of saved light and dark values, saving both selections, and fallback when storage access fails. Verify that the shared toggle exposes its state and switches the workspace theme.
- **End-to-end tests (Playwright).** From a fresh profile, verify the light default, switch with the keyboard, and check dark mode on the Dashboard, Pipeline, a list and a direct detail route. Reload and verify the chosen theme and toggle state. Switch back to light and verify that choice survives reload. Check the feasibility fixture stays light with a saved dark preference.
- **Browser and visual review.** Reopen the browser with the same profile to verify persistence across browser restart. Inspect the remaining workspace routes, an open dialog, chart tooltips and representative feedback states. Save `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png` and `pipeline-dark.png` in this directory.
- **Release checks.** Run the complete root test suite and full check. Record the results and any unresolved failures in `docs/STATUS.md`.
