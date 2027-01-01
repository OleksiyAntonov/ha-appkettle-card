<!--
SPDX-FileCopyrightText: 2026 Oleksiy Antonov
SPDX-License-Identifier: Apache-2.0
-->

# AppKettle Card

[![CI](https://github.com/OleksiyAntonov/ha-appkettle-card/actions/workflows/ci.yml/badge.svg)](https://github.com/OleksiyAntonov/ha-appkettle-card/actions/workflows/ci.yml)

Lovelace dashboard card for the AppKettle Wi-Fi kettle. It requires the
[`ha-appkettle` integration](https://github.com/OleksiyAntonov/ha-appkettle)
and Home Assistant 2026.3.0 or newer. The card uses the integration's entities
and never talks to the kettle directly. The integration ships this card and
registers it automatically; this repository is its source and release
origin, not a separate install.

The card shows the water level, status and temperature of the kettle and
starts boil or keep warm only after confirmation.

## Screenshots

Fictitious values shown in a local preview; the screenshots are not connected
to a kettle. Select a thumbnail to open the full-size image.

### Portrait

| Ready | Heating | Off base |
| --- | --- | --- |
| [<img src="docs/_static/appkettle-ready-thumb.png" width="188" alt="Ready state">](docs/_static/appkettle-ready.png) | [<img src="docs/_static/appkettle-heating-thumb.png" width="188" alt="Heating state">](docs/_static/appkettle-heating.png) | [<img src="docs/_static/appkettle-off_base-thumb.png" width="188" alt="Off-base state">](docs/_static/appkettle-off_base.png) |

### Landscape

| Ready | Heating | Off base |
| --- | --- | --- |
| [<img src="docs/_static/appkettle-ready-landscape-thumb.png" width="188" alt="Ready state in landscape">](docs/_static/appkettle-ready-landscape.png) | [<img src="docs/_static/appkettle-heating-landscape-thumb.png" width="188" alt="Heating state in landscape">](docs/_static/appkettle-heating-landscape.png) | [<img src="docs/_static/appkettle-off_base-landscape-thumb.png" width="188" alt="Off-base state in landscape">](docs/_static/appkettle-off_base-landscape.png) |

<img src="assets/kettle.svg" width="160"
  alt="AppKettle vector artwork used in the card">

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
