---
applyTo: "**/*.py"
---
<!--
SPDX-FileCopyrightText: 2026 Oleksiy Antonov
SPDX-License-Identifier: Apache-2.0
-->

# Python rules

- Python is used for the documentation build only (`docs/conf.py`,
  `docs/_ext/`); traceability and versioning come from the pinned
  `belaypin` package.
- Start every file with the two SPDX comment lines, then a module docstring.
- Use `from __future__ import annotations` and full type hints (mypy strict).
- Keep lines within 100 characters; let `ruff format` decide formatting.
- Catch specific exceptions.
