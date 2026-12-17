<!--
SPDX-FileCopyrightText: 2026 Oleksiy Antonov
SPDX-License-Identifier: Apache-2.0
-->

# Usage

Add the card to a dashboard in YAML mode or with the manual card editor:

```yaml
type: custom:appkettle-card
entity: sensor.kettle_status
```

| Option | Required | Description |
| --- | --- | --- |
| `entity` | Yes | Any entity of the AppKettle kettle, for example its status sensor or a diagnostic sensor. The card finds the kettle's other entities through the entity registry. |
| `fullscreen` | No | `true` fills the whole dashboard view, for example on a phone panel. Default: `false`. |

The card shows the water volume, status, temperature, boil target and
keep-warm duration. Boil and keep warm ask for confirmation; stop does not.
Controls are disabled while the kettle cannot perform them. An invalid
configuration, or an entity that does not belong to an AppKettle kettle, is
shown as an error in place of the card.

## Styling

The card always uses one column. The target temperature sits above the kettle
and thermometer, followed by the keep-warm settings and action buttons.
On wide dashboards the content stays centered and is at most 480 px wide.

| CSS variable | Default | Description |
| --- | --- | --- |
| `--appkettle-card-height` | `640px` | Height of the card when not fullscreen. |
| `--appkettle-inset-top` | `8px` | Top inset in fullscreen mode. |
| `--appkettle-inset-bottom` | `64px` | Bottom inset in fullscreen mode, for example for a navigation bar. |
| `--appkettle-inset-start` | `48px` | Start inset in fullscreen mode, for example for a menu button. |

Set them with [card-mod](https://github.com/thomasloven/lovelace-card-mod)
or a theme.

The command buttons use the theme's primary text and secondary background
colours. Their accents use `--accent-color` for boil, `--warning-color` for
keep warm and `--error-color` for stop.
