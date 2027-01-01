<!--
SPDX-FileCopyrightText: 2026 Oleksiy Antonov
SPDX-License-Identifier: Apache-2.0
-->

# Copilot instructions for ha-appkettle-card

Lovelace card for the AppKettle integration. The `ha-appkettle` integration
ships each release pinned by SHA-256; HACS does not list this repository.

## Repository layout

| Path | Content |
| --- | --- |
| `aioappkettle`, `ha-appkettle` (separate repositories) | Device library and Home Assistant integration (all kettle I/O and command safety). |
| `src/` | TypeScript source of the card; bundled to `dist/appkettle-card.js`. |
| `tests/card/` | Card tests (Vitest, happy-dom). Traceability and versioning use `belaypin` (pinned in `pyproject.toml`). |
| `docs/requirements/` | Requirements, one document per type (overview in `index.md`). |
| `docs/design.md` | Architecture and detailed design. |
| `docs/conf.py`, `docs/index.md` | Sphinx documentation site (MyST Markdown). |
| `.github/workflows/` | Callers of the belaypin reusable workflows: CI (including docs), CodeQL and release. |

## Commands

Use Node.js 24+ with npm and `uv` with Python 3.14.2+. `make check` must
pass before you finish:

- `make setup` — `npm install` and `uv sync`; `make ci-deps` installs
  exactly from `package-lock.json` and `uv.lock` (CI and releases)
- `make lint` / `make format` — ESLint, `tsc` and ruff
- `make spell` — cspell on every tracked text file
- `make typecheck` — `tsc --noEmit` and strict mypy (documentation extensions)
- `make reuse` — SPDX/REUSE compliance
- `make test` — Vitest with at least 95 % coverage
- `make build` — esbuild bundle `dist/appkettle-card.js`
- `make docs` — Sphinx site with warnings as errors; `make docs-serve`
  previews it
- `make version-show` / `make version-check`,
  `make version-major|minor|patch` (or `make version-bump PART=…`)

## Mandatory rules

1. **Integration boundary.** The card never contacts the kettle or any other
   network service. It reads Home Assistant entity states and calls only
   Home Assistant actions of the AppKettle integration's entities. Protocol,
   identity and command-safety logic stays in the integration and library.
2. **Safety (see SR-* in ha-appkettle).**
   - Never call an action that heats or boils without an explicit user
     action on the card; never on load, state change or timer.
   - Never retry a command automatically; one user action calls at most one
     action.
   - Never test against a real kettle or Home Assistant instance without
     explicit user approval. Tests use mocked `hass` objects only.
3. **Rendering.** Insert entity data with `textContent` or attributes, never
   as HTML (`innerHTML` with dynamic data is forbidden, NFR-CARD-001).
4. **Dependencies.** No runtime dependencies; the release is one ES module
   (NFR-CARD-002). Development dependencies are pinned exactly in
   `package.json` and locked in `package-lock.json`. A new runtime
   dependency needs an OSI license compatible with Apache-2.0 and a recorded
   reason in `docs/design.md`.
5. **Requirements traceability.** Reference requirement IDs (`FR-CARD-*`,
   `NFR-CARD-*`) in code comments and tests. When behaviour changes, update
   the matching document in `docs/requirements/` (including its
   Traceability section) and `docs/design.md` in the same change. Sources
   cite system stakeholder needs (`STK-*`) from ha-appkettle; never redefine
   system requirements here. `docs/requirements/traceability.md` is
   generated: run `make traceability` and commit the result (`make check`
   fails on drift). Release MUST run `--require-verified`. New and changed
   requirements follow `docs/requirements/writing.md`.
6. **Licensing.** Every file carries the SPDX header naming Oleksiy Antonov
   and `Apache-2.0` (Markdown: HTML comment; JSON: via `REUSE.toml`).
   Never copy code from unlicensed or GPL projects.
7. **Privacy.** Never commit real IMEIs, IP addresses, host names, entity
   IDs of a private installation, screenshots with private data or captures.
8. **Git.** Never commit, tag or push autonomously. Branch flow is
   `main` ← `dev` ← feature branches. Protect the persistent `dev` branch
   with an active deletion ruleset targeting `refs/heads/dev`, without
   bypass actors. Dependabot version-update PRs MUST target `dev` by setting
   `target-branch: dev` for every ecosystem in `.github/dependabot.yml`.
9. **Lint rules.** When adding or changing a lint/CI rule, update this file
   in the same change with the resulting permanent requirement.
   Requirement and generated matrix tables omit Owner.
   The CI build requires the tracked bundle `dist/appkettle-card.js`
   to match `npm run build` byte for byte. Regenerate it with card changes;
   never edit it manually or track its source map.
10. **Changelog.** Until the first release is published, keep *Unreleased*
    in `CHANGELOG.md` empty and add no entries. Afterwards, add
    user-visible changes under *Unreleased*.
11. **Documentation site.** Write documentation in MyST Markdown. `make docs`
    must build without warnings. Keep `README.md` compact with links to the
    site. New pages must be added to a toctree in `docs/index.md`. PRs and
    `main` builds never deploy the site.
12. **Versioning (NFR-CARD-003).** The card version lives in `package.json`
    (and `package-lock.json`), `MAJOR.MINOR.PATCH` without suffixes. Never
    edit versions or release sections by hand: use `make version-*`, which
    refuses an empty Unreleased section and never commits or tags. Dispatch
    `release.yml` manually from the latest `v<version>` tag on `main`; it
    builds `appkettle-card.js` and the versioned site from the same commit,
    publishes the asset to a GitHub release, then deploys Pages.
13. **Accessibility.** Controls are native buttons or have equivalent roles,
    keyboard support and accessible names; never convey state by colour
    alone. Use Home Assistant theme variables for colours.
