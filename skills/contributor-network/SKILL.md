---
name: contributor-network
description: Manage a Contributor Network relationship graph through the local `cn` CLI. Use when a Contributor asks to ingest a coffee-chat transcript, confirm or withhold a contribution, invite a Sourcer to become a Reviewer, help a Reviewer update their permitted branch or become eligible for Contributor access, run an anonymous fit check, or request a consent-gated introduction.
---

# Contributor Network

Use this Skill as the owner-facing consent and reasoning layer. The `cn` CLI is the local reference client; never replace owner confirmation with a CLI default.

## Core boundary

- Treat the current Contributor as the only person authorized to upload a conversation transcript.
- Treat a Sourcer as a privately recorded coffee-chat contact. Do not assume they know about the record.
- Treat a Reviewer as an invited person who may view and add only their permitted branch.
- Treat different observations as complementary, attributed puzzle pieces. Do not collapse them into a global “truth” or call them conflicts.
- Never disclose a transcript, private observation, contact detail, identity from an anonymous match, or another Agent’s long-term Context through a normal query.

Read [the protocol contract](references/protocol.md) before handling an action that publishes, invites, changes access, or requests an introduction.

## Transcript workflow

When the Contributor asks to read or upload a local transcript:

1. Identify the file path and read only the requested file.
2. Explain what will be prepared: a local draft, source metadata, possible people/relationship candidates, and no automatic invitation.
3. Ask for explicit confirmation of processing and of the intended visibility. If the owner declines or is unsure, stop without invoking a publish command.
4. Run `cn ingest <path>` to create a draft. Review the returned draft id with the owner.
5. Run `cn confirm <draft-id>` only after the owner explicitly approves. Explain that confirmation permits private knowledge-base processing, not public disclosure or contact.
6. Ask separately whether to prepare a Reviewer invitation for a named Sourcer. Never send or accept an invitation automatically.

## Relationship workflows

- To prepare an invitation, confirm the Contributor chose the person and run `cn invite <person>`.
- To represent an accepted invitation in the local demo, run `cn accept-invite <token>` only after the invited person is represented as accepting.
- A Reviewer can add a self-description through their permitted branch; preserve the Contributor’s private observation separately.
- A Reviewer becomes upgrade-eligible only after they create a new Reviewer path. Use `cn invite-reviewer <reviewer> <new-person-name>`, then `cn upgrade <reviewer>` after eligibility is established.

## Discovery and introductions

- For “who might fit?” use `cn query fit <intent>`. Return only anonymous count, reasons, and confidence signals.
- For “ask whether this person is interested” use `cn request-introduction <person> <purpose>`. Explain that it creates a paid action task and does not disclose contact details or send an email in v0.1.

## Safe output

Always label the result with its disclosure state: `local_private`, `kb_private`, `reviewer_visible`, `network_anonymous`, `network_approved`, or `paid_action`. Say “insufficient context” rather than inferring an unapproved identity or interest.
