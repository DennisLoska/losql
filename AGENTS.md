# AGENTS.md

Project rules for AI agents working on `losql`.

## Architecture & Language

Read before changing code:

- [`GLOSSARY.md`](GLOSSARY.md) - ubiquitous language shared by code, docs, and UI (**Connection**, **Session**, **Driver**, **Schema snapshot**, **Relation**, **Buffer**, **Statement**, **Run**, **Result**, and related terms). Use these words; do not invent synonyms.
- [`CONTRIBUTING.md`](CONTRIBUTING.md) - setup, layering rules, and verification.
- [`docs/adr/`](docs/adr/) - Architecture Decision Records (`0001` through `0004`).
- [`docs/specs/`](docs/specs/) - architectural and feature specifications.

### Core layering rules

1. `src/core` never imports from `src/tui` or `@opentui/*`. External dependencies are injected as arguments so core stays deterministic under test.
2. `src/tui` never talks to a database or spawns a child process directly; it calls `src/core`.
3. Single-process invariant: no background daemon, no local HTTP server, and no unexpected network requests. The only permitted network traffic is the PostgreSQL database the user specifies ([`test/e2e/no-network.test.ts`](test/e2e/no-network.test.ts) enforces this).

## Verification & Build Commands

Run these before claiming work is done:

```bash
bun run typecheck      # TypeScript strict typecheck
bun run test           # Unit, component, landing page, and E2E tests
bun run check          # typecheck + test
bun run build          # Compile standalone ./losql binary
bun run landing:build  # Build the landing page
bun run verify:tui     # Drive the compiled binary in an isolated tmux session
bun run release:check  # Verify version consistency and CHANGELOG.md entry
```

## Tickets & PRs (GitHub Issues)

GitHub Issues on [`DennisLoska/losql`](https://github.com/DennisLoska/losql) is the sole issue and backlog tracker. Linear is not used and is retired: do not create Linear tickets, invoke `linear_*` tools, or invent external ticket keys. Manage issues with `gh issue` (or GitHub issue MCP tools when configured).

Security exception: never file an undisclosed security vulnerability as a public GitHub Issue. Report it privately as described in [`SECURITY.md`](SECURITY.md), typically through GitHub Private Vulnerability Reporting on this repository.

### PR titles

Use `type(scope): short imperative title`, for example `feat(structure): add relation picker` or `fix(landing): correct install command`.

Allowed types: `feat`, `fix`, `docs`, `test`, `refactor`, `style`, `perf`, `chore`.

### Link PRs to issues

Reference tracked issues in the PR body:

- `Closes #<n>` - auto-closes the issue on merge.
- `Refs #<n>` - related or partial work that does not complete the issue.

### Backlog items in PRs and on merge

Deferred or follow-up work may be listed under `## Backlog` in the PR description for review visibility, and **must** also exist as GitHub Issues immediately on merge, or earlier when opening the PR. A merged PR body alone is never sufficient tracking.

- Label every deferred issue with `backlog`, plus `bug`, `enhancement`, or `documentation` as appropriate.
- Include concrete `file:line` references, a clear problem or scope statement, and a link back to the originating PR (`Deferred from PR #<n>`).
- Check existing open issues first so duplicates are consolidated instead of re-created.
- Security exception: an undisclosed security vulnerability never goes in a public `## Backlog` entry or a public GitHub Issue. Report it privately per [`SECURITY.md`](SECURITY.md) (GitHub Private Vulnerability Reporting) and keep the public PR body free of exploit detail.

### Backlog hygiene

When a PR fixes, supersedes, or makes an open issue obsolete, close it via `Closes #<n>` in the PR body or `gh issue close` with a brief reference to the resolving PR or commit.
