<!--
SPDX-FileCopyrightText: 2026 Oleksiy Antonov
SPDX-License-Identifier: Apache-2.0
-->

# TODO

Deferred maintainer tasks that are not release criteria.

## Open

- [ ] **TODO-002: Finish GitHub settings after the initial push.** Apply the
  `protect_main` ruleset (required checks `lint`, `test`, `build`,
  `Build documentation`, `hacs`; code scanning and Code Quality), create
  `dev` and its `protect_dev` ruleset, and set Pages to **GitHub Actions**.
  See [development workflow](docs/development.md).
- [ ] **TODO-003: Add the repository to HACS.** After the first release,
  submit the repository to the HACS default list (needs a release, a
  description and topics).
- [ ] **TODO-004: Add card screenshots.** Add screenshots of the card
  (ready, heating, off base) to the README and usage page, taken with
  fictitious entity data.

## Completed

- [x] **TODO-001: Migrate the AppKettle dashboard UI.** Move the kettle UI
  that currently lives in the private Home Assistant configuration
  (`www/dashboards/mobile/appkettle/appkettle.mjs` and its
  `docs/mobile/` documentation) into this card. Specify each control as an
  `FR-CARD` requirement first (FR-CARD-004 covers command safety), remove
  installation-specific entity IDs and private names, add tests and
  screenshots, then replace the placeholder rendering.
  Done: FR-CARD-003 to FR-CARD-013.
