# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Compare the review findings, user corrections and check failures with earlier evidence in [STATUS.md](STATUS.md). Record the symptom, cause and outcome for each relevant issue.
2. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. Add a check when a tool can reliably detect the mistake. Record one-off fixes in the change history.
3. Remove guidance made obsolete by the changes and record the verification and harness decisions in [STATUS.md](STATUS.md).
4. Improve this file with what would make the next pass more effective. Keep this as the last step.
