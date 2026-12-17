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

The card is the kettle control panel for one AppKettle kettle. It reads the
states of the integration's entities and calls only the integration's
`number` and `button` entities; command safety stays in the integration.

## Card

| ID | Requirement | Rationale | Prio | Verif. | Status | Source |
| --- | --- | --- | --- | --- | --- | --- |
| FR-CARD-001 | The card shall register the custom element `appkettle-card` and one card-picker entry, even when its resource is loaded more than once. | Dashboards reference the card as `custom:appkettle-card`; a second load must not throw. | High | T | Implemented | STK-001 |
| FR-CARD-002 | If the configuration is not an object, `entity` is not an entity ID or `fullscreen` is not a boolean, then the card shall raise an error that Home Assistant shows in place of the card. | Configuration mistakes are visible instead of rendering an empty card. | High | T | Implemented | STK-001 |
| FR-CARD-003 | The card shall show the water volume, the kettle status, the current temperature, the boil target and the keep-warm duration of the resolved kettle; while the kettle is disconnected, or the Home Assistant connection has been down for more than 5 seconds, it shall not present cached readings; during the first 5 seconds of a Home Assistant disconnection it shall keep the last readings visibly dimmed and marked as reconnecting, with all settings and commands disabled; while the kettle is not on its base, it shall show no live volume or temperature. | Users see the kettle state at a glance and never a stale value as live. | High | T | Implemented | STK-001 |
| FR-CARD-004 | When the user activates a kettle control, the card shall call at most one Home Assistant action of the integration's matching entity. It shall never call an action without a user action or retry a failed action. It shall display failures in the current view of the same configuration. | The card must not weaken the integration's command safety. | Critical | T | Implemented | STK-002, STK-004 |
| FR-CARD-005 | If a reading is unknown, unavailable, not finite, outside its plausible range or in an unexpected unit, then the card shall show it as no data instead of a number. | Wrong or missing data is never presented as a measurement. | High | T | Implemented | STK-001 |
| FR-CARD-006 | While the kettle is off its base, the card shall show the integration's last measured temperature, labelled as last value with its age, for at most 10 minutes; while heating or keeping warm, it shall mark the target reported by the kettle. | The user knows how hot the lifted kettle was without mistaking it for a live value. | Medium | T | Implemented | STK-001 |
| FR-CARD-007 | The card shall draw the measured volume as a schematic water level in the kettle window of its artwork, aligned with the 0.5 L, 1.0 L and 1.7 L marks, and hide it when the volume is unknown. | The level is readable at a glance; the measured number stays authoritative. | Medium | T, I | Implemented | STK-001 |
| FR-CARD-008 | While heating, the card shall show the integration's estimated heating time as `mm:ss`, or a dash when unknown; while keeping warm, the remaining keep-warm minutes. The card shall not calculate an estimate itself. | Estimates come from one place, the integration. | Medium | T | Implemented | STK-001 |
| FR-CARD-009 | The card shall enable a control only while the integration's entity is available and its preconditions hold: boil with the kettle on its base, not heating, with water and valid settings; keep warm on the base, not in standby, at 60 °C or more, with water and a duration above zero; the duration not while keeping warm; stop while connected. It shall recheck these preconditions before dispatch. Stop shall remain available during other requests but prevent duplicate Stop calls. A temporary request lock shall not remove keyboard focus from a slider. | Unavailable commands are not offered; the integration enforces its gates again. | Critical | T | Implemented | STK-002, STK-004 |
| FR-CARD-010 | The card shall find the kettle's entities from any configured AppKettle entity, including diagnostics, through the Home Assistant entity registry (same device and configuration entry, exact AppKettle unique IDs). It shall refresh bindings after registry changes, reconnect, or successful recovery from a failed registry-event subscription, without adopting a recycled entity ID as a different kettle. It shall verify the original binding and selected control against a fresh registry snapshot before dispatching an action. If display lookup fails, it shall show the error and retry after 5 seconds; failed registry event subscriptions shall retry after 5 seconds or immediately on reconnect. Removal or entity change shall cancel pending retries and ignore stale results. | The card must verify that a command targets the configured kettle. | Critical | T | Implemented | STK-001, STK-002 |
| FR-CARD-011 | Before starting a boil or keep warm, the card shall ask the user to confirm the action with its settings. It shall not dispatch a confirmed start if those settings change or the user requests Stop before dispatch. Stop and settings shall need no confirmation. | Heating starts only deliberately and under supervision. | Critical | T | Implemented | STK-002, STK-004 |
| FR-CARD-012 | Where `fullscreen: true` is configured, the card shall fill the dashboard view, leaving configurable insets for dashboard overlays. At every width the card shall stack the temperature settings and kettle scene above the keep-warm settings and actions, in one centered column no wider than 480 px. | Keep the same reading and control order on phone and desktop dashboards without stretching the controls across a wide screen. | Medium | T, I | Implemented | STK-001 |
| FR-CARD-013 | The card shall show user-facing text, including locally generated entity-resolution and action-validation errors, in German when the Home Assistant language is German and in English otherwise. Backend-provided error messages shall remain unchanged; when no usable message exists, show the backend code when available. Alert and setting live-region text shall not be recreated or updated when the role and displayed text are unchanged. Accessible names shall retain visible short control labels alongside contextual descriptions. | The card matches the user's language without obscuring backend error details, repeatedly announcing unchanged text, or losing visible labels for assistive-technology users. | Medium | T | Implemented | STK-001 |

## Traceability

| Requirement | Design element | Verification |
| --- | --- | --- |
| FR-CARD-001 | `register()` in `src/appkettle-card.ts` | `tests/card/appkettle-card.test.ts` registration |
| FR-CARD-002 | `validateConfig()` in `src/appkettle-card.ts` | `tests/card/appkettle-card.test.ts` configuration |
| FR-CARD-003 | `model()` in `src/model.ts`, `AppKettleCard` rendering | `tests/card/appkettle-card.test.ts` display, `tests/card/model.test.ts` model |
| FR-CARD-004 | `AppKettleCard` event handlers, `sendAction()` in `src/appkettle-card.ts` | `tests/card/appkettle-card.test.ts` settings and commands, sendAction |
| FR-CARD-005 | `numberState()` in `src/model.ts` | `tests/card/model.test.ts` numberState |
| FR-CARD-006 | `lastTemperature()`, `reportedTarget` in `src/model.ts` | `tests/card/model.test.ts` lastTemperature, `tests/card/appkettle-card.test.ts` display |
| FR-CARD-007 | `waterLevel()` in `src/model.ts`, `WATER_SCALE` in `src/artwork.ts` | `tests/card/model.test.ts` waterLevel, visual check |
| FR-CARD-008 | `formatHeatingTime()` in `src/model.ts` | `tests/card/model.test.ts` formatHeatingTime |
| FR-CARD-009 | Command gates and request locks in `model()`, `AppKettleCard` and `sendAction()` | `tests/card/model.test.ts` model, `tests/card/appkettle-card.test.ts` settings and commands, sendAction |
| FR-CARD-010 | `resolveEntities()` in `src/entities.ts`, lookup lifecycle in `AppKettleCard` | `tests/card/entities.test.ts`, `tests/card/appkettle-card.test.ts` entity resolution |
| FR-CARD-011 | Confirmation in `AppKettleCard` | `tests/card/appkettle-card.test.ts` settings and commands |
| FR-CARD-012 | `fullscreen` attribute, `STYLE` in `src/styles.ts` | `tests/card/appkettle-card.test.ts` configuration; browser layout check at phone and desktop widths |
| FR-CARD-013 | `texts()` and `formatError()` in `src/i18n.ts` | `tests/card/model.test.ts` texts, `tests/card/appkettle-card.test.ts` localization |
