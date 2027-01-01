<!--
SPDX-FileCopyrightText: 2026 Oleksiy Antonov
SPDX-License-Identifier: Apache-2.0
-->

# Constraints and assumptions

| Item | Value |
| --- | --- |
| Document | Constraints and assumptions |
| Product | `appkettle-card` Lovelace card |
| Author | Oleksiy Antonov |
| Related | [Requirements overview](index.md) |

| Topic | Constraint or assumption |
| --- | --- |
| Frontend | Home Assistant loads custom cards as JavaScript modules and creates them by element name (`custom:<name>`). It calls `setConfig()` with the YAML configuration and sets `hass` on every state change. |
| Card picker | Cards appear in the card picker when they add an entry to `window.customCards`. |
| Distribution | The `ha-appkettle` integration ships the released `appkettle-card.js`, pinned by version and SHA-256, serves it from its own static path and registers it as a dashboard resource (`ha-appkettle` FR-INT-032). HACS does not list the card separately. |
| Data source | The card reads only Home Assistant entity states and calls only Home Assistant actions. It never contacts the kettle; all protocol, identity and command-safety rules belong to the integration and library. |
| Entities | Entity IDs and features come from the AppKettle integration; the card must not assume entity IDs from one installation. |
