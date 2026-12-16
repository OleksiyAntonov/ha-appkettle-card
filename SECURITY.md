<!--
SPDX-FileCopyrightText: 2026 Oleksiy Antonov
SPDX-License-Identifier: Apache-2.0
-->

# Security policy

## Supported versions

Only the latest release receives fixes, including security fixes, for as
long as the project is maintained. There is no fixed end date.

## Reporting a vulnerability

Private vulnerability reporting is enabled for this repository. To report a
vulnerability, use GitHub's
[Report a vulnerability](https://github.com/OleksiyAntonov/ha-appkettle-card/security/advisories/new)
flow; do not open a public issue. Include the affected version, a description
and steps to reproduce. Do not include your kettle's IMEI, network addresses
or access tokens.

This is a volunteer project with a single maintainer; no response or fix
times are promised. Reports are handled as time allows and fixes are
published in a new release with a CHANGELOG entry.

## Scope notes

The card runs in the Home Assistant frontend with the rights of the
logged-in user. It renders entity data as text only and calls only Home
Assistant actions of the AppKettle integration; it never contacts the kettle
or other network services. Kettle protocol security and network isolation
are covered by
[ha-appkettle](https://github.com/OleksiyAntonov/ha-appkettle/blob/main/SECURITY.md).
