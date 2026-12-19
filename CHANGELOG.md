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

## [0.3.1] - 2026-12-19

### Fixed

- Fullscreen cards no longer add the iPhone landscape safe area a second time
  when Home Assistant has already inset the dashboard view, which left empty
  space beside the action buttons.

## [0.3.0] - 2026-12-19

### Added

- Show the integration's boil water limit (integration 0.2.0 or newer): while
  water is above the limit, the volume blinks slowly in red and the Max
  (100 °C) preset and Boil at 100 °C are disabled.

### Changed

- Action buttons now appear in the order Boil, Stop, Keep Warm in every
  layout.

### Fixed

- A `fullscreen` card now stays within the dashboard view, so a docked Home
  Assistant sidebar no longer covers the kettle.

## [0.2.0] - 2026-12-19

### Added

- Add `layout: auto|vertical|horizontal` and a visual-editor selector. Automatic
  layout now follows the card's width rather than the device orientation.

### Fixed

- Short landscape screens now show the kettle on the left, temperature and
  duration controls in the center, and full-height stacked actions on the right.

## [0.1.1] - 2026-12-18

### Changed

- Screenshots in the README and documentation are captured at double pixel
  density, so they stay sharp on high-resolution screens.
- The README shows the kettle drawing at a smaller size.
