<!--
SPDX-FileCopyrightText: 2026 Oleksiy Antonov
SPDX-License-Identifier: Apache-2.0
-->

# Accessibility

## Commitment

`appkettle-card` aims to be usable by everyone, including people who use
assistive technologies such as screen readers, keyboard-only navigation,
magnification or high-contrast settings. Accessibility barriers in the card
and its documentation are treated as bugs. The project makes no formal
conformance claim (for example to WCAG 2.2) because no accessibility audit
has been performed.

## Supported environments

- **Card:** the card runs in the Home Assistant frontend in current desktop
  and mobile browsers and the Home Assistant companion apps. It uses the
  Home Assistant theme, so light, dark and custom themes apply.
- **Documentation:** the
  [documentation site](https://oleksiyantonov.github.io/ha-appkettle-card/)
  uses the Sphinx Furo theme with light and dark modes.

## Known limitations

- The card is a placeholder that shows text only; controls are not yet
  available.
- The card and documentation have not been tested with screen readers or
  other assistive technologies.
- The card and documentation are available in English only.

## Reporting barriers

Please report any barrier you encounter with the
[accessibility issue form](https://github.com/OleksiyAntonov/ha-appkettle-card/issues/new?template=accessibility.yml).
Describe what you tried to do, what happened, and which assistive technology
or browser you used. Reports are answered on a best-effort basis.
