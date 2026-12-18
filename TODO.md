<!--
SPDX-FileCopyrightText: 2026 Oleksiy Antonov
SPDX-License-Identifier: Apache-2.0
-->

# TODO

Maintainer tasks; release blockers are identified explicitly.

## Release blockers

- [ ] **TODO-005: Resolve the canonical AppKettle card resource before release.**
  The live development resource `/local/appkettle-card-dev.js?v=9` passed the
  390×844 and 979×1290 layout checks on 2026-12-18. It is not the tracked
  production resource: ws.555 registers
  `/local/dashboards/mobile/appkettle/appkettle-card.js?v=2`, whose tracked
  bundle still contains the old wide two-column rule and differs from the
  current card build. The installation manual separately documents
  `/local/appkettle-card.js`. Reconcile these production paths and instructions;
  after owner approval, copy the rebuilt bundle and source map to ws.555 and
  increment the registered cache version. Keep this open until the production
  resource and documentation agree.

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
