<!--
SPDX-FileCopyrightText: 2026 Oleksiy Antonov
SPDX-License-Identifier: Apache-2.0
-->

# Installation

The card needs Home Assistant 2026.3.0 or newer and the
[AppKettle integration](https://github.com/OleksiyAntonov/ha-appkettle).

## HACS

1. In HACS, open the menu, choose **Custom repositories** and add
   `https://github.com/OleksiyAntonov/ha-appkettle-card` with type
   **Dashboard**.
2. Install **AppKettle Card**. HACS downloads `appkettle-card.js` and adds it
   as a dashboard resource.
3. Reload the browser.

## Manual

1. Download `appkettle-card.js` from the latest
   [GitHub release](https://github.com/OleksiyAntonov/ha-appkettle-card/releases).
2. Copy it to `config/www/appkettle-card.js`.
3. In **Settings → Dashboards → ⋮ → Resources**, add
   `/local/appkettle-card.js` as a **JavaScript module**.
4. Reload the browser.
