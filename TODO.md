<!--
SPDX-FileCopyrightText: 2026 Oleksiy Antonov
SPDX-License-Identifier: Apache-2.0
-->

# TODO

Maintainer tasks; release blockers are identified explicitly.

## Open

- [ ] **Upgrade to TypeScript 7**
  - ID: `typescript-7-upgrade`
  - Blocked: `typescript-eslint` 8.77.0 requires `typescript >=4.8.4 <6.1.0`,
    so `npm ci` fails with a peer-dependency conflict on TypeScript 7.0.2
    (closed PR #3).
  - When a `typescript-eslint` release supports TypeScript 7, remove the
    `typescript` semver-major `ignore` rule from `.github/dependabot.yml`,
    let Dependabot propose the grouped `dev-tools` update and pass
    `make check` before merging to `dev`.
