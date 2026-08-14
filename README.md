# Contributor Network

An agent-managed, consent-aware people knowledge workspace. Contributors begin in their local Codex, confirm what may be processed, and use the visual Workspace to understand relationships, permissions, Reviewer branches, and action requests.

This public repository contains **only fictional demo data and tooling**. Never add a real transcript, personal relationship graph, credential, or generated local state to Git.

## Run the local Demo

```bash
npm install
npm run dev
```

Open the local URL shown by the development server. The graph falls back to the included fictional story until the CLI creates a local projection. It is a true Canvas force graph: drag the open canvas to pan, scroll to zoom, click/hover a person to inspect it, drag a person to pin it only in this browser, and use the small reset control to re-run the layout. **Focus selected** opens that person’s permitted local branch; zooming back out or using Back restores the whole permitted graph.

## Install and use the local Skill / CLI

```bash
npm run cn -- init --no-install
npm run cn -- ingest examples/transcripts/maya-coffee-chat.txt
npm run cn -- status
```

To install the checked-out Skill, review the package under `skills/contributor-network/`, then run:

```bash
npm run cn -- init --yes
```

`cn init` displays the personal Codex Skills destination before it writes anything. Use `--skill-target <directory>` to test a different destination.

The normal consent-aware lifecycle is:

```text
cn ingest <file> → cn confirm <draft-id> → cn invite <sourcer>
→ cn accept-invite <token> → cn invite-reviewer <reviewer> <friend>
→ cn upgrade <reviewer>
```

Run `npm run cn -- help` for the full command reference. `cn query fit <intent>` produces anonymous signals only; `cn request-introduction <person> <purpose>` creates a paid-action task and never sends email in v0.1.

## Privacy boundary

- Raw transcripts remain local in this Demo.
- The CLI writes an allow-listed graph-safe projection to `public/contributor-network-state.json`; it excludes raw transcript records, source paths, private notes, evidence, branch observations, and event detail.
- `.contributor-network/` and the generated public projection are ignored by Git.
- Pinned graph positions stay in browser `localStorage` only; they are never placed in a projection or repository data file.
- The visual graph is not an authorization bypass. Protected content directs people back to local Codex and the Agent policy layer.

## Documentation

- [Demo PRD](docs/PRD-v0.1.md)
- [Agent Collaboration Protocol](docs/Agent-Collaboration-Protocol-v0.1.md)
- [Graph v0.2 research, interaction decisions, and object model](docs/GRAPH-V0.2-RESEARCH.md)
- [GitHub distribution notes](docs/GITHUB-DISTRIBUTION.md)

## GitHub distribution

Publish this repository publicly after passing the checks below. GitHub is the distribution source for code, the Skill, the CLI, fictional seed data, and sample transcripts—not a storage location for contributor data.

```bash
npm run lint
npm test
npm run test:cli
git status --ignored
```
