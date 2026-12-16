---
applyTo: "src/**,tests/card/**,*.ts,*.js"
---
<!--
SPDX-FileCopyrightText: 2026 Oleksiy Antonov
SPDX-License-Identifier: Apache-2.0
-->

# TypeScript rules

- Start every file with the SPDX comment lines.
- Keep `tsc` strict (`exactOptionalPropertyTypes`,
  `noUncheckedIndexedAccess`) and ESLint `strictTypeChecked` clean; do not
  disable rules inline without a recorded reason.
- Narrow DOM values with `instanceof` or type guards, not `as` casts.
- Render entity data with `textContent`; never use `innerHTML` for dynamic
  values.
- Register custom elements idempotently; never redefine an existing name.
- No runtime imports outside `src/`; bundle with esbuild only.
