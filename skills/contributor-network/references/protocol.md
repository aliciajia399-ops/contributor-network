# Contributor Network v0.1 contract

## Consent ladder

`processing_consent` permits private handling of one approved transcript.

`disclosure_consent` permits a specific approved projection.

`contact_consent` permits asking the person or their Agent.

`contact_consent` never follows automatically from either preceding consent.

## CLI mapping

| Intent | Command | Result |
| --- | --- | --- |
| Prepare a transcript | `cn ingest <file>` | Local draft; no public content |
| Approve processing | `cn confirm <draft-id>` | `kb_private` metadata projection |
| Prepare a Reviewer invite | `cn invite <person>` | Pending invitation; no automatic delivery |
| Record acceptance | `cn accept-invite <token>` | Reviewer-only branch access |
| Create an upgrade path | `cn invite-reviewer <reviewer> <name>` | Reviewer becomes upgrade-eligible |
| Upgrade | `cn upgrade <reviewer>` | Independent Contributor access |
| Find fit | `cn query fit <intent>` | Anonymous signals only |
| Ask interest | `cn request-introduction <person> <purpose>` | `paid_action` task awaiting approval |

## Never expose

- Raw transcript text
- Contributor private impressions
- Unconfirmed identity or contact details
- Full relationship graph
- Other agents’ private Context
- Paid content before task approval
