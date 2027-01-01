<!--
SPDX-FileCopyrightText: 2026 Oleksiy Antonov
SPDX-License-Identifier: Apache-2.0
-->

# Installation

The card ships inside the
[AppKettle integration](https://github.com/OleksiyAntonov/ha-appkettle)
(version 0.4.0 or newer) and needs Home Assistant 2026.3.0 or newer. There
is no separate card download:

1. Install or update the AppKettle integration and set up a kettle.
2. The integration serves the card from `/appkettle/appkettle-card.js` and
   registers it as a dashboard resource (in YAML resource mode as an extra
   frontend module).
3. Reload the browser and add **AppKettle Card** from the card picker.

Each integration release contains the card version it was tested with; see
the integration's
[dashboard card section](https://oleksiyantonov.github.io/ha-appkettle/user-guide.html#dashboard-card).

## Migrating from the separate card

Earlier, the card was installed from this repository through HACS or
manually. After updating the integration, remove **AppKettle Card** in HACS
(or delete `config/www/appkettle-card.js`) and delete its old entry under
**Settings → Dashboards → ⋮ → Resources**, then reload the browser. The
integration shows a repair while the old HACS resource is still registered.
Existing `custom:appkettle-card` cards keep their configuration.
