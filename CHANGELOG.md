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

## [0.4.0] - 2027-01-01

### Added

- The visual editor selects the kettle as an AppKettle device instead of
  listing every entity, and shows German or English labels, helpers and
  layout options. Adding the card from the card picker preselects the first
  kettle. Existing YAML configurations are unchanged.

### Removed

- Separate HACS distribution (`hacs.json` and the HACS validation workflow).
  The card now ships inside the `ha-appkettle` integration (0.4.0 or newer),
  which registers it automatically; remove the separate HACS card after
  updating the integration.

### Changed

- Build and release with belaypin 0.5.0; its template answer `hacs: false`
  keeps the HACS validation out of this repository.

## [0.3.4] - 2026-12-27

### Changed

- Build and release with belaypin 0.4.0; `make audit` checks the Makefile
  targets and the GitHub repository settings read-only.
- Cite the stakeholder needs from the `ha-appkettle` v0.3.1 requirements
  snapshot; the needs are unchanged. The card itself is unchanged.

## [0.3.3] - 2026-12-25

### Changed

- The card is built and published through the belaypin 0.2.1 reusable
  release workflows; the card itself is unchanged.

## [0.3.2] - 2026-12-24

### Fixed

- In fullscreen mode the telemetry row keeps 48 px free at its end edge
  (`--appkettle-inset-end`), so the remaining time no longer sits under the
  iOS Companion app's kiosk-settings button in the top-right corner
  (FR-CARD-012).
- On browsers without container queries, such as Safari on iOS 15
  (iPhone 7), a fullscreen card now switches to the three-column layout at a
  viewport width of 560 px or more instead of collapsing the kettle in
  landscape (NFR-CARD-005).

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
