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
`hass` object, reads the states of the integration's entities and calls the
Home Assistant actions `number.set_value` and `button.press` of the same
kettle. Command validation, identity
checks and the safety requirements (`SR-*`) stay in the integration and the
library; the card adds no second path to the kettle.

## Elements

| Element | Responsibility | Requirements |
| --- | --- | --- |
| `register()` in `src/appkettle-card.ts` | Defines `appkettle-card` once and adds one `window.customCards` entry. | FR-CARD-001 |
| `validateConfig()` | Checks the configuration (`entity`, optional boolean `fullscreen`); errors are shown by Home Assistant. | FR-CARD-002 |
| `resolveEntities()` in `src/entities.ts` | Uses the state sensor on the configured entity's device and configuration entry to find the shared prefix, then matches roles by exact unique ID `<imei>_<key>`; connection and status are required. | FR-CARD-010 |
| `model()` in `src/model.ts` | Pure view model from the states: plausible numbers (`numberState()`), last temperature, heating time, water level and the command gates. | FR-CARD-003, FR-CARD-005 to FR-CARD-009 |
| `AppKettleCard` | Builds the shadow DOM with `createElement`, populates it immediately after reconfiguration and updates it in place on each `hass` change and every 30 seconds. Uses `sendAction()` to recheck gates and send one action per user action. | FR-CARD-003, FR-CARD-004, FR-CARD-009, FR-CARD-011, NFR-CARD-001 |
| `src/artwork.ts`, `assets/kettle.svg` | Embedded vector kettle drawing, its window outline and the volume-to-height scale of the marks. | FR-CARD-007, NFR-CARD-002 |
| `src/styles.ts` | Static styles; `:host([fullscreen])` fills the view. The card switches from one to two columns at 600 px of available width, independent of the viewport. | FR-CARD-012 |
| `src/i18n.ts` | English and German texts. | FR-CARD-013 |
| esbuild bundle | Produces the single ES module `dist/appkettle-card.js` (ES2022, minified); the SVG drawing is inlined as a data URL. A separate local source map is not referenced by the bundle. | NFR-CARD-002 |
| `hacs.json`, `validate.yml` | HACS dashboard-plugin metadata and validation. | NFR-CARD-004 |
| `scripts/versioning.py` | Version in `package.json` and `package-lock.json`, changelog release, tag checks. | NFR-CARD-003 |
| `scripts/traceability.py` | Generates the [traceability matrix](requirements/traceability.md). | — |

## Entity lookup

The mounted card requests `config/entity_registry/list` once and caches
the resolved entities. A failed lookup shows the error and schedules
another lookup after 5 seconds, independently of Home Assistant state
updates and the 30-second display refresh. Changing the configured entity
or removing the card invalidates the old request and cancels its retry.
Only entity discovery is retried, never a device command.

The configured entity can be a diagnostic sensor or another AppKettle
entity the card does not display. The required state sensor's exact suffix
identifies the kettle prefix without splitting or guessing the configured
entity's suffix. Missing or ambiguous identities fail before binding controls.

## Water level

The water surface is a rectangle clipped to the drawing's window outline
(`window-clip`) and placed with a piecewise-linear scale between the marks:
0.5 L at y 831, 1.0 L at y 692 and 1.7 L at y 484 of the 960 × 1160 view
box. These heights keep the relative positions of the marks printed on the
real kettle's window; the card draws the marks and their labels over the
water. Volumes outside the marks are extrapolated and clamped to the
window. The drawing is schematic; the measured volume in the header is
authoritative.

## Artwork

`assets/kettle.svg` is a vector drawing of the AppKettle without its base by
Oleksiy Antonov, licensed CC-BY-4.0. It is the reference artwork: the build
embeds it unchanged as a data URL, so the card stays sharp at any size, and
raster images in any resolution can be exported from it, for example
`rsvg-convert -w 1200 assets/kettle.svg -o kettle.png`. It contains only
paths and gradients (no text, scripts or external references); keep its
`window-clip` path and `WINDOW_PATH` in `src/artwork.ts` identical.

## Dependencies

The card has no runtime dependencies. Development tools (TypeScript,
ESLint, esbuild, Vitest, happy-dom) are pinned exactly in `package.json`
and locked in `package-lock.json`; Python is used only for documentation and
repository tooling, locked in `uv.lock`.

## Origin

The card replaces a kettle UI that was maintained in a private Home
Assistant configuration. Installation-specific entity IDs and names were
removed; the entities are found through the registry instead.
