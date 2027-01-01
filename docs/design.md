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
| `validateConfig()` | Checks the configuration (`entity`, optional boolean `fullscreen`, and `layout` set to `auto`, `vertical` or `horizontal`); errors are shown by Home Assistant. | FR-CARD-002, FR-CARD-012 |
| `resolveEntities()` in `src/entities.ts` | Uses the state sensor on the configured entity's device and configuration entry to find the shared prefix, then matches roles by exact unique ID `<imei>_<key>`; connection and status are required. | FR-CARD-010 |
| `model()` in `src/model.ts` | Pure view model from the states: plausible numbers (`numberState()`), last temperature, heating time, water level and the command gates. | FR-CARD-003, FR-CARD-005 to FR-CARD-009 |
| `AppKettleCard` | Builds the shadow DOM with `createElement`; a changed entity rebuilds the view, while fullscreen-only reconfiguration preserves it. Updates in place on each `hass` change and every 30 seconds. Uses `sendAction()` to recheck gates and send one action per user action. Preset accessible names retain visible labels alongside beverage and temperature descriptions. | FR-CARD-003, FR-CARD-004, FR-CARD-009, FR-CARD-011, FR-CARD-013, NFR-CARD-001 |
| `AppKettleCardEditor` | Uses Home Assistant `ha-form` selectors for the kettle entity, fullscreen setting and layout mode; preserves unedited card options such as `card_mod`. | FR-CARD-012, FR-CARD-014 |
| `src/artwork.ts`, `assets/kettle.svg` | Embedded vector kettle drawing, its window outline and the volume-to-height scale of the marks. | FR-CARD-007, NFR-CARD-002 |
| `src/styles.ts` | Static styles; `:host([fullscreen])` fills the view between `--appkettle-view-left`/`--appkettle-view-right`, which `AppKettleCard` measures from its parent with a `ResizeObserver` so a docked sidebar never covers the card. The default is one centered column up to 480 px wide, with the kettle image and its scale overlay shifted down 8 px. A 560 px inline-size container query selects the three-column layout in `auto`; `layout="vertical"` suppresses it and `layout="horizontal"` forces it at any width. CSS Grid places the kettle scene on the left, two equal-height settings rows around a midpoint divider in the center, and stacked actions on the right. Settings are vertically centered in their rows; alerts appear below the settings. The same controls and telemetry are reused. Heating/warming badges use Home Assistant theme variables. | FR-CARD-012 |
| `src/i18n.ts` | English and German texts. | FR-CARD-013 |
| esbuild bundle | Produces the single ES module `dist/appkettle-card.js` (ES2022, minified); the SVG drawing is inlined as a data URL. A separate local source map is not referenced by the bundle. | NFR-CARD-002 |
| `release.yml` asset | `appkettle-card.js` on each GitHub release, which `ha-appkettle` pins by SHA-256 and ships. | NFR-CARD-004 |
| `belaypin version` (`pyproject.toml`) | Version in `package.json` and `package-lock.json`, changelog release, tag checks. | NFR-CARD-003 |
| `belaypin trace` (`pyproject.toml`) | Generates the [traceability matrix](requirements/traceability.md). | — |

## Entity lookup

The mounted card requests `config/entity_registry/list` for its display
bindings and refreshes them on `entity_registry_updated` and reconnect.
A failed lookup shows the error and schedules another lookup after 5
seconds, independently of state updates and the 30-second display refresh.
Changing the configured entity or removing the card invalidates the old
request and cancels its retry. Only discovery is retried, never a command.
The registry event subscription is retried after a failed subscription and
immediately after reconnect; removing the card cancels pending subscription
retries and releases an established subscription. A successful recovery from
a failed subscription triggers a fresh discovery to reconcile registry updates
missed while the card was unsubscribed.

The configured entity can be a diagnostic sensor or another AppKettle
entity the card does not display. The required state sensor's exact suffix
identifies the kettle prefix without splitting or guessing the configured
entity's suffix. Subsequent lookups follow that state sensor's registry ID
and recheck the original device, config entry and unique ID. Recycling a
configured entity ID does not switch the card to another kettle.
Missing or ambiguous identities fail before binding controls.

Each user action reads the registry again, verifies that the selected control
has the same entity and registry IDs, and checks its gates in the latest
states. Heating settings must still match the user's confirmation. The
direct Home Assistant services take a string entity ID, so the final registry
check and service dispatch are not atomic.

Stop has its own in-flight slot and suppresses a previously confirmed start
that has not yet been dispatched. An already dispatched service cannot be
cancelled by the card. Temporary action locks leave range inputs focused;
real unavailability still disables them. Action errors are kept with the
current configuration across language or fullscreen changes.
Locally generated registry and action-validation errors use translated message
keys with parameters. Backend-provided error details remain unchanged. A
backend code is shown when its error has no usable message. A
focused range input reconciles with Home Assistant settings unless the user
has an active, uncommitted slider edit; ending or cancelling that edit
reconciles the displayed value without moving focus.
Alert and setting live-region text is written only when its displayed text
changes, and an unchanged registry notice is preserved in the DOM, avoiding
repeated screen-reader announcements during refreshes and retries.

On WebSocket disconnection, settings and commands are disabled at once.
Brief reconnects (for example when a mobile browser resumes) are common, so
for `RECONNECT_GRACE_MS` (5 seconds) the card keeps the last measurements
and status, dims them, marks the card `aria-busy` and explains in its title
that values may be out of date. If the connection is still down afterwards,
the card evaluates an empty state map, so cached measurements and status are
not presented as current. It refreshes the display bindings again on
reconnect. The kettle's own Connected sensor is shown without delay: the
integration decides when the kettle is disconnected.

The optional `waterLimit` role binds the integration's Water above boil
limit binary sensor. Its absence (older integrations or a disabled entity)
does not fail resolution and blocks nothing (FR-CARD-015).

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
the `belaypin` process tooling, locked in `uv.lock`.

## Origin

The card replaces a kettle UI that was maintained in a private Home
Assistant configuration. Installation-specific entity IDs and names were
removed; the entities are found through the registry instead.
