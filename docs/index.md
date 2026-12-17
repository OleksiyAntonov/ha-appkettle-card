<!--
SPDX-FileCopyrightText: 2026 Oleksiy Antonov
SPDX-License-Identifier: Apache-2.0
-->

# AppKettle Card

Lovelace card for the AppKettle Wi-Fi kettle in Home Assistant. It shows and
controls the entities of the
[AppKettle integration](https://github.com/OleksiyAntonov/ha-appkettle) and
never talks to the kettle itself.

The card shows the water level, status and temperature of the kettle and
starts boil or keep warm only after confirmation; see [usage](usage.md).

```{important}
This project is not made by, endorsed by or connected to iFavine, the former
maker of AppKettle. You use it at your own risk; it is provided "AS IS" under
the Apache License 2.0. The embedded kettle drawing is by Oleksiy Antonov and
licensed CC-BY-4.0.
```

```{toctree}
:caption: Getting started
:maxdepth: 2

installation
usage
```

```{toctree}
:caption: Development
:maxdepth: 2

requirements/index
design
development
versioning
```
