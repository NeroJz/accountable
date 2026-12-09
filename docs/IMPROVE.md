# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's and `ui-check`'s findings, what the person corrected and what the checks caught. Run `npm run check` first if it hasn't been run since the review fixes, so its output is part of the evidence.
2. For a mistake that happened twice (in this change, or once here and once in an earlier change's findings in `docs/STATUS.md`), add the correction to @AGENTS.md or @docs/REVIEW.md, or suggest a change to @docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead. A mistake that happened once is not a rule yet: list it under the change in `docs/STATUS.md`, so a later round can see it happen again, and add no rule.
3. Remove anything out of date: a rule the code no longer follows, a path that moved, a step nobody uses. Compare how to run the app in `docs/STATUS.md` with the scripts in `package.json`.
4. Improve this file, so that the next round makes a better change. Keep this as the last step.
