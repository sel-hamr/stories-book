# Agent instructions

Packages are deep modules: see [src/packages/README.md](./src/packages/README.md) before adding or importing one.

Keep every file under ~5000 tokens (~20k chars). `npm run lint:tokens` and the pre-commit hook enforce it, so split large files into smaller modules.

`npm run check` runs typecheck, oxlint, biome, boundaries, the token check and tests in parallel. `npm run fix` auto-fixes lint and formatting.

## Agent skills

### Issue tracker

Issues live in GitHub Issues for `sel-hamr/stories-book`, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
