<!--
SPDX-FileCopyrightText: 2026 Oleksiy Antonov
SPDX-License-Identifier: Apache-2.0
-->

# Design

| Item | Value |
| --- | --- |
| Document | Architecture and detailed design |
| Product | `appkettle-card` Lovelace card |
| Author | Oleksiy Antonov |
| Related | [Requirements](requirements/index.md) |

## Architecture

```mermaid
flowchart LR
    user([User]) --> card["appkettle-card<br/>(browser)"]
    card -- "states, actions" --> ha["Home Assistant<br/>frontend API"]
    ha --> integration["ha-appkettle<br/>integration"]
    integration --> library["aioappkettle"]
    library --> kettle[(Kettle)]
```

The card is a custom element in the Home Assistant frontend. It receives the
`hass` object, reads the states of the integration's entities and, once
controls exist, calls Home Assistant actions. Command validation, identity
checks and the safety requirements (`SR-*`) stay in the integration and the
library; the card adds no second path to the kettle.

## Elements

| Element | Responsibility | Requirements |
| --- | --- | --- |
| `register()` in `src/appkettle-card.ts` | Defines `appkettle-card` once and adds one `window.customCards` entry. | FR-CARD-001 |
| `validateConfig()` | Checks that the configuration is an object with an entity ID; errors are shown by Home Assistant. | FR-CARD-002 |
| `AppKettleCard` | Renders the entity name and state with `textContent`; shows unavailable for a missing entity. | FR-CARD-003, NFR-CARD-001 |
| esbuild bundle | Produces the single ES module `dist/appkettle-card.js` (ES2022, minified, source map). | NFR-CARD-002 |
| `hacs.json`, `validate.yml` | HACS dashboard-plugin metadata and validation. | NFR-CARD-004 |
| `scripts/versioning.py` | Version in `package.json` and `package-lock.json`, changelog release, tag checks. | NFR-CARD-003 |
| `scripts/traceability.py` | Generates the [traceability matrix](requirements/traceability.md). | — |

## Dependencies

The card has no runtime dependencies. Development tools (TypeScript,
ESLint, esbuild, Vitest, happy-dom) are pinned exactly in `package.json`
and locked in `package-lock.json`; Python is used only for documentation and
repository tooling, locked in `uv.lock`.

## Planned migration

The kettle UI currently maintained in a private Home Assistant configuration
will move into this card (see `TODO.md`, TODO-001). Before migration, each
control is specified as an `FR-CARD` requirement. FR-CARD-004 requires one
Home Assistant action per user action, never automatic heating and no
automatic retries.
