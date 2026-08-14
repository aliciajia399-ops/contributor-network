# Graph v0.2 research and decisions

## Reusable product principles

### Monica CRM — take the record shapes, not the CRM

[Monica's Contact API](https://www.monicahq.com/api/contacts) treats people as contact objects and distinguishes a fully developed person record from a lightweight relationship-only record. Its [relationship API](https://www.monicahq.com/api/relationships) models a relationship as a typed link between two people. Its [activity API](https://www.monicahq.com/api/activities) links an event to one or more people, while [the product feature guide](https://www.monicahq.com/features) separates notes, interaction history, and reminders.

Contributor Network reuses only these principles:

- a **Person** is an independent object, not a permanent folder or status;
- a relationship is a scoped link that can carry role and permission;
- an **Interaction** is a dated event linked to people, not a blob on a profile;
- **Claim** and private notes remain separate from source evidence; and
- a **Request** can have a reminder/task lifecycle without turning the product into a sales CRM.

We explicitly do not import CRM pipelines, contact enrichment, activity quotas, outreach automation, or a universal address-book UI.

### Obsidian Graph View — workspace grammar

[Obsidian's Graph View documentation](https://help.obsidian.md/plugins/graph) establishes the interaction grammar used here: global versus local graph scope; filtering and color groups; scroll/keyboard zoom and drag pan; and adjustable center, repel, link-force, and link-distance controls. It also documents that Local Graph expands from the active item by configurable depth.

This demo keeps the small, discoverable subset: a permitted global graph, an explicit **Focus selected** local branch, a back/zoom-out return to the global scope, native canvas pan/zoom, and one **Reset layout** action. Obsidian documents panning but not manual node placement. [Juggl](https://github.com/HEmile/juggl) is the relevant precedent for a local workspace that lets an owner selectively browse, hide, and pin node locations; v0.2 adopts only local pinning.

### Graph implementation choice

| Option | Assessment | Decision |
| --- | --- | --- |
| [Cytoscape.js](https://js.cytoscape.org/) | Strong general-purpose graph toolkit with rich selectors, layouts, and style rules. It would be justified for a large, heavily queryable graph editor. | Not chosen for this small React/Vinext demo. |
| [react-force-graph-2d](https://github.com/vasturiano/react-force-graph) | React component over Canvas and d3-force; the project documents force-directed layout, pan/zoom, node drag, and node/link hover/click. | Chosen. It maps directly to the intended interaction surface without an integration blocker. |

## v0.2 object model and projection boundary

The model is flexible objects and saved/live views, not mutually exclusive folders:

| Object | Purpose in Contributor Network |
| --- | --- |
| **Person** | Primary public graph node. |
| **Organization** | Optional affiliation/context linked to people. |
| **Interaction** | Dated event linking one or more people. |
| **Opportunity / Request** | A consent- and policy-routed action or follow-up. |
| **Claim** | A traceable statement whose evidence stays protected. |

`Contributor`, `Sourcer`, and `Reviewer` are relationship roles and permissions scoped to a Contributor–Person branch. They are not immutable person categories.

The browser receives an allow-listed graph-safe projection only: identifiers, names, relationship shape, visibility, tags, counts, and task state. It never receives raw transcripts, local source paths, private notes, evidence, branch observations, event summaries, or local layout pins. Dragged positions stay only in browser `localStorage` under a versioned local key; the repository ignores generated local state and public projections.
