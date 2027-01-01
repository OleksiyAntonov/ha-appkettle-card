<!--
SPDX-FileCopyrightText: 2026 Oleksiy Antonov
SPDX-License-Identifier: Apache-2.0
-->

# appkettle-card — Requirements specification

| Item | Value |
| --- | --- |
| Document | Requirements specification overview |
| Product | `appkettle-card` Lovelace card |
| Version | 0.1 (draft) |
| Author | Oleksiy Antonov |
| Related | [Design](../design.md) |

## Purpose

This repository specifies the software requirements of the `appkettle-card`
Lovelace card. Each requirement has a stable ID and is traced to design
elements and verification in the Traceability section of its own document.
The [traceability matrix](traceability.md) is generated from these sections.

## Documents

| Document | Content | ID prefixes |
| --- | --- | --- |
| [Functional](functional.md) | Behaviour of the card. | `FR-CARD` |
| [Non-functional](non-functional.md) | Security, packaging, versioning and compatibility of the card. | `NFR-CARD` |
| [Constraints and assumptions](constraints.md) | Home Assistant frontend and integration facts the requirements rely on. | — |
| [Writing requirements](writing.md) | Quality checklist and EARS sentence templates for new and changed requirements. | — |
| [Traceability matrix](traceability.md) | Generated requirement → source → design → verification matrix. | — |

```{toctree}
:hidden:

functional
non-functional
constraints
writing
traceability
```

## Ownership

The card is a component of the AppKettle system. The system level is owned
by the system repository
[`ha-appkettle`](https://github.com/OleksiyAntonov/ha-appkettle):
stakeholder needs (`STK`), safety requirements (`SR`), user-interface
requirements of the integration (`UI`) and the remaining quality, security
and legal requirements. Those documents live there and are not copied here.

- Every requirement in this repository belongs to the card; source tables
  and the generated matrix omit the redundant Owner column.
- The `Source` column cites system stakeholder needs (`STK-*`). They are
  validated against `ha-appkettle.json`, a committed snapshot of the system
  repository's requirements manifest at a pinned `ref` in `pyproject.toml`.
  To take over changed needs, update `ref` and run `uv run belaypin pull`
  and `make traceability`.
- The card never talks to the kettle. It reads and controls only the
  entities of the AppKettle integration through Home Assistant; the system
  safety requirements (`SR`) stay enforced by the integration and library.

IDs are never renumbered or reused, including when a requirement moves
between repositories.

## Requirement attributes

| Attribute | Values |
| --- | --- |
| Priority | Critical, High, Medium, Low |
| Verification | T = test, I = inspection, A = analysis, D = demonstration |
| Status | Draft, Implemented, Verified, Open (blocked by an open point), Rejected, Obsolete |

Rationale columns use a 100px minimum width and otherwise auto-size.

A requirement is **Verified** when its listed tests pass and its visible
behaviour has been confirmed on the owner's Home Assistant dashboard. Until
then the status stays `Implemented`, with the missing checks in brackets.
Every requirement is Verified before a public release.

## Definitions

| Term | Meaning |
| --- | --- |
| Card | Custom Lovelace element registered as `custom:appkettle-card`. |
| Resource | JavaScript module that Home Assistant loads for dashboards (served and registered by the AppKettle integration). |
| Entity | Home Assistant entity created by the AppKettle integration. |
