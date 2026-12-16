<!--
SPDX-FileCopyrightText: 2026 Oleksiy Antonov
SPDX-License-Identifier: Apache-2.0
-->

# Usage

Add the card to a dashboard in YAML mode or with the manual card editor:

```yaml
type: custom:appkettle-card
entity: sensor.kettle_status
```

| Option | Required | Description |
| --- | --- | --- |
| `entity` | Yes | Entity of the AppKettle integration whose state the card shows. |

If the entity is missing, the card shows it as unavailable. An invalid
configuration is shown as an error in place of the card.
