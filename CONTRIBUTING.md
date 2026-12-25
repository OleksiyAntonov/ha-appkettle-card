<!--
SPDX-FileCopyrightText: 2026 Oleksiy Antonov
SPDX-License-Identifier: Apache-2.0
-->

# Contributing

Participation in this project is governed by the
[Code of Conduct](CODE_OF_CONDUCT.md). Accessibility barriers are bugs; see
[ACCESSIBILITY.md](ACCESSIBILITY.md) for how to report them.

## Setup

Requires [Node.js](https://nodejs.org/) 24 or newer with npm,
[uv](https://docs.astral.sh/uv/) and Python 3.14.2 or newer (for the
documentation and tooling).

```bash
make setup       # npm ci and uv sync --python 3.14
make check       # lint, markdownlint, spelling, types, reuse, tests, traceability, versions, build, docs
make docs-serve  # documentation preview at http://127.0.0.1:8000
```

Run `make help` for all targets.

## Rules

- **License:** contributions are accepted under Apache-2.0 (inbound =
  outbound). Every new file needs the SPDX header (see existing files);
  JSON files are covered by `REUSE.toml`. `make reuse` must pass.
- **Clean room:** never copy code from projects without a license or with an
  incompatible license (for example GPL).
- **Boundary:** the card uses Home Assistant entities and actions only and
  never contacts the kettle. It has no runtime dependencies; a new one needs
  an approved, recorded reason in [docs/design.md](docs/design.md).
- **Safety:** never call a heating action without an explicit user action
  and never retry commands. Tests use a mocked `hass` object only.
- **Traceability:** reference requirement IDs from
  [docs/requirements/](docs/requirements/index.md) in code comments and
  tests. Run `make traceability` after changing a requirement; never edit
  the generated [traceability matrix](docs/requirements/traceability.md).
- **Changelog:** keep *Unreleased* in `CHANGELOG.md` empty until the first
  release is published; afterwards add an entry there for each change.
- **Versions:** bump only with the `make version-*` targets; see
  [docs/versioning.md](docs/versioning.md).
- **Screenshots:** attach before/after screenshots for visible changes,
  without private entity names or addresses.

## Commit messages

Use short imperative subjects, for example `Add boil button`.
