# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/intent.md`: what we're building
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far

## Testing

- `npm test` runs all the tests: backend unit (pytest), frontend unit (Vitest), then end-to-end (Playwright). It stops and exits non-zero at the first failing suite. The e2e tests start the app themselves on their own database, so nothing else needs to be running.
- Run `npm test` after every change and make sure it passes before calling the work done.

Update `docs/STATUS.md` when you finish a piece of work
