<!--
SPDX-FileCopyrightText: 2026 Oleksiy Antonov
SPDX-License-Identifier: Apache-2.0
-->

# AppKettle Card

[![CI](https://github.com/OleksiyAntonov/ha-appkettle-card/actions/workflows/ci.yml/badge.svg)](https://github.com/OleksiyAntonov/ha-appkettle-card/actions/workflows/ci.yml)
[![HACS](https://img.shields.io/badge/HACS-Custom-orange.svg)](https://hacs.xyz/)

Lovelace dashboard card for the AppKettle Wi-Fi kettle. It shows and controls
the entities of the
[AppKettle integration](https://github.com/OleksiyAntonov/ha-appkettle) and
never talks to the kettle itself. Requires Home Assistant 2026.3.0 or newer.

The card shows the water level, status and temperature of the kettle and
starts boil or keep warm only after confirmation.

## Screenshots

Fictitious values shown in a local preview; the screenshots are not connected
to a kettle. Select a thumbnail to open the full-size image.

| Ready | Heating | Off base |
| --- | --- | --- |
| [![Ready state](docs/_static/appkettle-ready-thumb.png)](docs/_static/appkettle-ready.png) | [![Heating state](docs/_static/appkettle-heating-thumb.png)](docs/_static/appkettle-heating.png) | [![Off-base state](docs/_static/appkettle-off_base-thumb.png)](docs/_static/appkettle-off_base.png) |

![AppKettle vector artwork used in the card](assets/kettle.svg)

## Documentation

- [Installation](https://oleksiyantonov.github.io/ha-appkettle-card/installation.html)
- [Usage](https://oleksiyantonov.github.io/ha-appkettle-card/usage.html)
- [Documentation home](https://oleksiyantonov.github.io/ha-appkettle-card/)
- [Release procedure](https://oleksiyantonov.github.io/ha-appkettle-card/versioning.html)
  and [changelog](https://github.com/OleksiyAntonov/ha-appkettle-card/blob/main/CHANGELOG.md)

## Support and license

- [Issues](https://github.com/OleksiyAntonov/ha-appkettle-card/issues)
- [Contributing](https://github.com/OleksiyAntonov/ha-appkettle-card/blob/main/CONTRIBUTING.md)
- [Security](https://github.com/OleksiyAntonov/ha-appkettle-card/blob/main/SECURITY.md)
- [Accessibility](https://github.com/OleksiyAntonov/ha-appkettle-card/blob/main/ACCESSIBILITY.md)
- [Apache License 2.0](https://github.com/OleksiyAntonov/ha-appkettle-card/blob/main/LICENSE);
  kettle drawing by Oleksiy Antonov under
  [CC-BY-4.0](https://github.com/OleksiyAntonov/ha-appkettle-card/blob/main/LICENSES/CC-BY-4.0.txt)

Independent project; not affiliated with or endorsed by iFavine. See
[NOTICE](https://github.com/OleksiyAntonov/ha-appkettle-card/blob/main/NOTICE).
