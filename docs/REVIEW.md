# Review policy

Every change is reviewed against this policy before it merges. The reviewer reports its findings and doesn't change any code.

## Passes

Make a separate pass over every change for each of these:

- **Bugs:** the code does what it's meant to, including when something goes wrong.
- **Security:** no secrets or personal data are exposed, and nobody can do what they shouldn't.
- **Matches spec.md and plan.md:** the change does what `docs/spec.md`, the area files in `docs/specs/` it touches and the current change's `docs/changes/<branch_name>/plan.md` say, with nothing missing and nothing extra. The spec files the change affects are updated in the same change.
- **Follows STANDARDS.md:** the code meets the coding standards in `docs/STANDARDS.md`.
- **Undescribed code:** flag any code that neither `docs/spec.md` nor a file in `docs/specs/` describes, whether the spec needs updating or the code shouldn't be there.

## Important

An Important finding must be fixed before the change merges. A finding is Important if the change breaks behavior that should work, leaks data or breaks a rule in AGENTS.md.

## Nits

A nit is a small point, such as style or naming, that doesn't block the merge. Report at most five per review.
