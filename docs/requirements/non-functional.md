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
| NFR-CARD-001 | The card shall insert entity states, attributes and error messages as text only, never as HTML markup. | Entity data must not inject markup or scripts into the dashboard. | High | T | Verified | STK-001 |
| NFR-CARD-002 | The card shall be released as one ES module `appkettle-card.js` without runtime dependencies or network requests of its own; its artwork is embedded. | HACS installs a single file; the card works without cloud services. | High | T, I | Verified | STK-003, STK-005 |
| NFR-CARD-003 | The card shall have a Semantic Version `MAJOR.MINOR.PATCH` in `package.json`, equal to its release tag and newest changelog section. | Users and HACS can identify each release. | High | T | Verified | STK-005 |
| NFR-CARD-004 | The repository shall pass HACS validation as a dashboard plugin with the minimum Home Assistant version stated in `hacs.json`. | The card is installable from HACS. | High | T | Verified | STK-005 |
| NFR-CARD-005 | In browsers without CSS container queries (iOS 15 Safari, for example on an iPhone 7) a fullscreen card in `auto` layout shall use the three-column layout at a viewport width of at least 560 CSS pixels, and colors mixed with `color-mix()` shall fall back to theme colors. | Older phones keep the Companion app on iOS 15, where the kettle otherwise collapses in landscape. | Medium | T, D | Verified | STK-001 |

## Traceability

| Requirement | Design element | Verification |
| --- | --- | --- |
| NFR-CARD-001 | `element()` helper (`textContent`, no `innerHTML`) in `src/appkettle-card.ts` | `tests/card/appkettle-card.test.ts` display; source inspection confirms entity and error values are assigned via `textContent` |
| NFR-CARD-002 | `npm run build` (esbuild bundle), `release.yml` asset | CI `build`; `package.json` has dev dependencies only; source has no independent fetch/XHR/WebSocket requests; live HACS install loads the card as one module resource |
| NFR-CARD-003 | `belaypin version` (`pyproject.toml`), `release.yml` tag check | `make version-check` in CI; `release.yml` checks on the tag, before any publishing step, that it is the latest `v<version>` tag matching `package.json` and the changelog, and fails the release otherwise |
| NFR-CARD-004 | `hacs.json`, `validate.yml` | CI `hacs`; installed from HACS custom repository and rendered in the owner's HA |
| NFR-CARD-005 | `@supports not (container-type:inline-size)` viewport rule and divider fallback in `src/styles.ts` | `tests/card/appkettle-card.test.ts`; demonstration on the iPhone 7 in landscape: with the 0.3.2 build temporarily registered instead of the HACS resource, the user confirmed the three-column landscape layout, single-column portrait and no horizontal overflow on the iPhone 7 (iOS 15) |
