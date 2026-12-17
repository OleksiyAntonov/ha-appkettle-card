<!--
SPDX-FileCopyrightText: 2026 Oleksiy Antonov
SPDX-License-Identifier: Apache-2.0
-->

# AppKettle Card changelog

All notable changes to the `appkettle-card` Lovelace card are documented
here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the card uses
[Semantic Versioning](https://semver.org/); see the
[versioning strategy](docs/versioning.md).

## [Unreleased]

### Added

- Kettle control panel migrated from the dashboard UI: water volume with a
  schematic water level on a vector drawing of the kettle, status, current and last
  temperature, heating estimate, keep-warm countdown, boil target and
  keep-warm duration with presets, and confirmed boil, keep-warm and stop
  commands with availability gates.
- Entity discovery through the entity registry from one configured entity.
- `fullscreen` option and CSS variables for height and insets.
- English and German texts.
