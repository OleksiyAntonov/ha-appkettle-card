// SPDX-FileCopyrightText: 2026 Oleksiy Antonov
// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";

import { EntityResolutionError, resolveEntities } from "../../src/entities";
import { ENTITIES, IMEI, registry } from "./fixtures";

describe("resolveEntities (FR-CARD-010)", () => {
  it.each(Object.values(ENTITIES))("resolves all roles from %s", (entityId) => {
    expect(resolveEntities(registry(), entityId)).toEqual(ENTITIES);
  });

  it("distinguishes boil target from reported target keys", () => {
    const entities = resolveEntities(registry(), ENTITIES.target);
    expect(entities.reportedTarget).toBe(ENTITIES.reportedTarget);
  });

  it("ignores other devices, platforms, domains and duplicates", () => {
    const volume = { entity_id: ENTITIES.volume, platform: "appkettle", unique_id: `${IMEI}_volume`, device_id: "device-1", config_entry_id: "entry-1" };
    const entries = [
      ...registry().filter((entry) => entry.entity_id !== ENTITIES.stop && entry.entity_id !== ENTITIES.boil),
      { ...volume, entity_id: "sensor.test_kettle_volume_copy" },
      { ...volume, entity_id: "button.test_kettle_stop", unique_id: `${IMEI}_stop`, device_id: "device-2" },
      { ...volume, entity_id: "button.test_kettle_boil", unique_id: `${IMEI}_boil`, platform: "other" },
      { ...volume, entity_id: "sensor.test_kettle_boil", unique_id: `${IMEI}_boil` },
    ];
    const entities = resolveEntities(entries, ENTITIES.state);
    expect(entities.connected).toBe(ENTITIES.connected);
    expect(entities.volume).toBeUndefined();
    expect(entities.stop).toBeUndefined();
    expect(entities.boil).toBeUndefined();
  });

  it.each([
    ["sensor.unknown", registry()],
    [ENTITIES.state, registry().map((entry) => ({ ...entry, platform: "other" }))],
    [ENTITIES.state, registry().map((entry) => ({ ...entry, unique_id: null }))],
    [ENTITIES.state, registry().map((entry) => ({ ...entry, unique_id: "no-key" }))],
    [ENTITIES.state, registry().map((entry) => ({ ...entry, device_id: null }))],
    [ENTITIES.state, registry().map((entry) => ({ ...entry, config_entry_id: null }))],
    [ENTITIES.state, registry().filter((entry) => entry.entity_id !== ENTITIES.connected)],
  ])("rejects %s", (entityId, entries) => {
    expect(() => resolveEntities(entries, entityId)).toThrow(EntityResolutionError);
  });
});
