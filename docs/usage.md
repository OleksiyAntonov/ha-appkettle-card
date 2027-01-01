<!--
SPDX-FileCopyrightText: 2026 Oleksiy Antonov
SPDX-License-Identifier: Apache-2.0
-->

# Usage

Add the card from the card picker: it preselects your kettle, and the visual
editor lets you choose another AppKettle kettle, fullscreen and the layout.
The editor stores the kettle's status sensor as `entity`. In YAML mode, or
with the manual card editor:

```yaml
type: custom:appkettle-card
entity: sensor.kettle_status
```

| Option | Required | Description |
| --- | --- | --- |
| `entity` | Yes | Any entity of the AppKettle kettle, for example its status sensor or a diagnostic sensor. The card finds the kettle's other entities through the entity registry. |
| `fullscreen` | No | `true` fills the whole dashboard view, for example on a phone panel. A docked sidebar stays visible beside the card. Default: `false`. |
| `layout` | No | `auto` selects a layout from the card's own width; `vertical` always uses one column; `horizontal` always uses three columns. Default: `auto`. |

The card shows the water volume, status, temperature, boil target and
keep-warm duration. Boil and keep warm ask for confirmation; stop does not.
Controls are disabled while the kettle cannot perform them. An invalid
configuration, or an entity that does not belong to an AppKettle kettle, is
shown as an error in place of the card.

With integration 0.2.0 or newer, the card follows the integration's boil
water limit: while **Water above boil limit** is on, the water volume blinks
slowly in red (static red with reduced motion), its tooltip names the limit,
and the Max (100 °C) preset and Boil at 100 °C are disabled. Lower targets,
keep warm and stop stay available. The integration decides and enforces the
limit; the card only shows it. Older integrations without the sensor are not
affected.

## Screenshots

These screenshots use fictitious values in a local preview. The preview is not
connected to a kettle, and its Home Assistant service calls are disabled.

### Portrait

| Ready | Heating | Off base |
| --- | --- | --- |
| ![Ready state with a full water level and enabled controls](./_static/appkettle-ready.png) | ![Heating state with the reported target and estimated time](./_static/appkettle-heating.png) | ![Off-base state with the last measured temperature](./_static/appkettle-off_base.png) |

[Above the boil water limit](./_static/appkettle-over-limit.png): the volume
is red, and Max and Boil at 100 °C are disabled.

### Landscape

| Ready | Heating | Off base |
| --- | --- | --- |
| ![Ready state in the three-column layout](./_static/appkettle-ready-landscape.png) | ![Heating state with the estimated time in the three-column layout](./_static/appkettle-heating-landscape.png) | ![Off-base state with the last measured temperature in the three-column layout](./_static/appkettle-off_base-landscape.png) |

[Fullscreen beside a docked sidebar](./_static/appkettle-fullscreen-sidebar.png):
the entire card fits within the dashboard view.

## Styling

In `auto` mode, the card uses one column below 560 px of card width and three
columns at 560 px or more. This uses the card's available width, not the
viewport width, device type or screen orientation. In `vertical` mode the
one-column layout is always used. In `horizontal` mode, the three-column
layout is always used; a card width of at least 560 px is recommended.

The vertical layout places the target temperature above the kettle and
thermometer, followed by the keep-warm settings and a row of action buttons.
The horizontal layout places the kettle and thermometer on the left, target
temperature and keep-warm duration controls in the center, and action buttons
stacked on the right. The order is Boil, Stop, Keep Warm in both layouts.
A horizontal line divides the center controls at their midpoint. The
temperature slider and presets are centered vertically in the upper half, and
the keep-warm slider and presets are centered vertically in the lower half.
The stacked action buttons share the available height equally.

Choose `layout` in the card's visual editor or set it in YAML:

```yaml
type: custom:appkettle-card
entity: sensor.kettle_status
layout: auto
```

| CSS variable | Default | Description |
| --- | --- | --- |
| `--appkettle-card-height` | `640px` | Height of the card when not fullscreen. |
| `--appkettle-inset-top` | `8px` | Top inset in fullscreen mode. |
| `--appkettle-inset-bottom` | `64px` | Bottom inset in fullscreen mode, for example for a navigation bar. |
| `--appkettle-inset-start` | `48px` | Start inset in fullscreen mode, for example for a menu button. |
| `--appkettle-inset-end` | `48px` | End inset of the top row in fullscreen mode, for example for the iOS Companion app's kiosk-settings button. |

Set them in a theme or with card-mod (see below).

The command buttons use the theme's primary text and secondary background
colours. Their accents use `--accent-color` for boil, `--warning-color` for
keep warm and `--error-color` for stop.

### card-mod

The card supports [card-mod](https://github.com/thomasloven/lovelace-card-mod)
without extra setup: add a `card_mod` option to the card
configuration. The styles apply inside the card's shadow root, so they can
target `ha-card` and the classes below. The card keeps its own styles in the
`appkettle` cascade layer, so a plain card-mod rule overrides them in every
mode, including `fullscreen`, without `!important`.

```yaml
type: custom:appkettle-card
entity: sensor.kettle_status
card_mod:
  style: |
    ha-card {
      --appkettle-card-height: 560px;
      --accent-color: #ff7043;
      border-radius: 24px;
    }
    .center {
      font-weight: 600;
    }
```

Prefer the CSS variables above. These selectors are stable within a major
version:

| Selector | Element |
| --- | --- |
| `ha-card` | Card container; has the class `reconnecting` while the connection to Home Assistant is being restored. |
| `.volume` | Water volume. |
| `.center` | Kettle status; has the class `offline` while the kettle is disconnected and `heating` while it heats. |
| `.current-temperature` | Current temperature; its value `span` has the class `stale` while it shows the last value off the base. |
| `.scene` | Kettle and thermometer artwork. |
| `.controls`, `.actions` | Keep-warm settings and the command buttons. |

Other classes and the internal markup can change in any release. card-mod
changes only the appearance; it cannot enable a control that the card
disables.
