<!--
SPDX-FileCopyrightText: 2026 Oleksiy Antonov
SPDX-License-Identifier: Apache-2.0
-->

# Non-functional requirements

| Item | Value |
| --- | --- |
| Document | Quality requirements |
| Product | `appkettle-card` Lovelace card |
| Version | 0.1 (draft) |
| Author | Oleksiy Antonov |
| ID prefixes | `NFR-CARD` |
| Related | [Requirements overview](index.md), [Design](../design.md) |

Repository quality rules (lint, coverage, licensing, documentation) are
enforced by `make check` and CI; they implement the system requirements
NFR-MNT, NFR-LEG and NFR-DOC of the integration and are not repeated here.

## Security, packaging and compatibility

| ID | Requirement | Rationale | Prio | Verif. | Status | Source |
| --- | --- | --- | --- | --- | --- | --- |
| NFR-CARD-001 | The card shall insert entity states, attributes and error messages as text only, never as HTML markup. | Entity data must not inject markup or scripts into the dashboard. | High | T | Implemented | STK-001 |
| NFR-CARD-002 | The card shall be released as one ES module `appkettle-card.js` without runtime dependencies or network requests of its own; its artwork is embedded. | HACS installs a single file; the card works without cloud services. | High | T, I | Implemented | STK-003, STK-005 |
| NFR-CARD-003 | The card shall have a Semantic Version `MAJOR.MINOR.PATCH` in `package.json`, equal to its release tag and newest changelog section. | Users and HACS can identify each release. | High | T | Implemented | STK-005 |
| NFR-CARD-004 | The repository shall pass HACS validation as a dashboard plugin with the minimum Home Assistant version stated in `hacs.json`. | The card is installable from HACS. | High | T | Implemented | STK-005 |

## Traceability

| Requirement | Design element | Verification |
| --- | --- | --- |
| NFR-CARD-001 | `element()` helper (`textContent`, no `innerHTML`) in `src/appkettle-card.ts` | `tests/card/appkettle-card.test.ts` display |
| NFR-CARD-002 | `npm run build` (esbuild bundle), `release.yml` asset | CI `build`, inspection of `package.json` (dev dependencies only) |
| NFR-CARD-003 | `scripts/versioning.py`, `release.yml` tag check | `tests/scripts/test_versioning.py` |
| NFR-CARD-004 | `hacs.json`, `validate.yml` | CI `hacs` |
