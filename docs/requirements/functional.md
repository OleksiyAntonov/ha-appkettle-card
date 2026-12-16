<!--
SPDX-FileCopyrightText: 2026 Oleksiy Antonov
SPDX-License-Identifier: Apache-2.0
-->

# Functional requirements

| Item | Value |
| --- | --- |
| Document | Functional requirements |
| Product | `appkettle-card` Lovelace card |
| Version | 0.1 (draft) |
| Author | Oleksiy Antonov |
| ID prefixes | `FR-CARD` |
| Related | [Requirements overview](index.md), [Design](../design.md) |

The current card is a placeholder that proves the build, test and release
path. The kettle controls will be specified here when the existing dashboard
UI is migrated (see the repository `TODO.md`).

## Card

| ID | Requirement | Rationale | Prio | Verif. | Status | Source |
| --- | --- | --- | --- | --- | --- | --- |
| FR-CARD-001 | The card shall register the custom element `appkettle-card` and one card-picker entry, even when its resource is loaded more than once. | Dashboards reference the card as `custom:appkettle-card`; a second load must not throw. | High | T | Implemented | STK-001 |
| FR-CARD-002 | If the configuration is not an object or `entity` is not an entity ID, then the card shall raise an error that Home Assistant shows in place of the card. | Configuration mistakes are visible instead of rendering an empty card. | High | T | Implemented | STK-001 |
| FR-CARD-003 | The card shall show the configured entity's name and state; while the entity is missing, it shall show the entity as unavailable. | Users see the kettle state on the dashboard. | High | T | Implemented | STK-001 |
| FR-CARD-004 | When the user activates a kettle control, the card shall call exactly one Home Assistant action of the integration's matching entity; it shall never call an action without a user action. | The card must not weaken the integration's command safety. | Critical | T | Draft | STK-002, STK-004 |

## Traceability

| Requirement | Design element | Verification |
| --- | --- | --- |
| FR-CARD-001 | `register()` in `src/appkettle-card.ts` | `tests/card/appkettle-card.test.ts` registration |
| FR-CARD-002 | `validateConfig()` in `src/appkettle-card.ts` | `tests/card/appkettle-card.test.ts` configuration |
| FR-CARD-003 | `AppKettleCard` rendering in `src/appkettle-card.ts` | `tests/card/appkettle-card.test.ts` rendering |
| FR-CARD-004 | Planned with the UI migration ([design](../design.md#planned-migration)) | Planned |
