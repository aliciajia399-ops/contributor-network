# GitHub distribution v0.1

## What is public

- The `contributor-network` Skill source
- The `cn` CLI source and tests
- Fictional seed data and fictional sample transcripts
- The visual Workspace and protocol documentation

## What never enters Git

- Any real transcript or its derived local state
- A real Contributor’s private graph, notes, contact details, or local Context
- Credentials, tokens, generated projections, and personal configuration

The repository `.gitignore` blocks the local provider directory and the generated graph projection. Before every release, inspect `git status --ignored` and confirm only examples are tracked.

## Installation model

For a checked-out repository, the owner reviews `skills/contributor-network/` and runs:

```bash
npm run cn -- init --yes
```

The command copies that exact checked-out Skill version to the user’s personal Codex Skills directory and records the install in local state. It does not download a moving target and it does not install silently.

For a future GitHub Release, distribute the same repository at a version tag and instruct users to clone that tag before running `cn init`. A hosted installer, model extraction service, cloud transcript vault, email delivery, payment, and A2A endpoint are deliberately out of scope for v0.1.
