---
applyTo: "tests/**"
---
<!--
SPDX-FileCopyrightText: 2026 Oleksiy Antonov
SPDX-License-Identifier: Apache-2.0
-->

# Test rules

- Card tests use Vitest with happy-dom and a mocked `hass` object; never
  contact Home Assistant, a kettle or the network.
- Name the verified requirement IDs in the test file header or describe
  block.
- Use fictitious entity IDs (for example `sensor.kettle_status`), fake
  IMEIs and documentation addresses (`192.0.2.0/24`).
- Tooling tests (pytest) use temporary directories, not the repository files.
