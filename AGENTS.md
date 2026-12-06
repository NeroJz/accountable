# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: read this first. It describes the whole product as it stands today, and it is the source of truth.
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: the coding standards every change follows
- `docs/STATUS.md`: what's done so far
- `docs/changes/<branch_name>/`: one folder per change, named after its git branch, holding that change's `intent.md` (what the change is for) and `plan.md` (how it will be built)

## Working on a change

- Read only the current change's folder: `docs/changes/<branch_name>/` for the branch you are on (`git branch --show-current`). Don't read the folders of other changes; they are history, and `docs/spec.md` already reflects what they built.
- When a change alters what the product does or how it's built, update `docs/spec.md` in the same change, so it keeps describing the product as it stands.
- At Deploy, after the review fixes and before the merge, follow `docs/IMPROVE.md`.

## Testing

- `npm test` runs all the tests: backend unit (pytest), frontend unit (Vitest), then end-to-end (Playwright). It stops and exits non-zero at the first failing suite. The e2e tests start the app themselves on their own database, so nothing else needs to be running.
- `npm run check` runs every check: formatting, linting (complexity at most 15), type checks (tsc and ty), gitleaks, then `npm test` with at least 80% unit test coverage. `npm run check:quick` does the same without the end-to-end tests; `npm run format` fixes formatting.
- Run `npm run check` after every change and make sure it passes before calling the work done. Never weaken a rule to make it pass; ask first if a rule doesn't suit.
- Hooks back this up: a lefthook pre-commit hook formats staged files and runs lint, types and gitleaks; a Claude Code Stop hook runs `npm run check:quick` and sends failures back once; a PreToolUse hook blocks edits to `.env`.

Update `docs/STATUS.md` when you finish a piece of work
