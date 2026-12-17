// SPDX-FileCopyrightText: 2026 Oleksiy Antonov
// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";

import { EntityResolutionError, resolveEntities } from "../../src/entities";
import { ENTITIES, IMEI, registry } from "./fixtures";

describe("resolveEntities (FR-CARD-010)", () => {
  it.each(Object.values(ENTITIES))("resolves all roles from %s", (entityId) => {
    expect(resolveEntities(registry(), entityId).entities).toEqual(ENTITIES);
  });

  it("distinguishes boil target from reported target keys", () => {
    const { entities } = resolveEntities(registry(), ENTITIES.target);
    expect(entities.reportedTarget).toBe(ENTITIES.reportedTarget);
  });

  it("accepts a diagnostic sensor as the configured entity without treating it as volume", () => {
    const prefix = `${IMEI}_fixture`;
    const raw = {
      entity_id: "sensor.test_kettle_raw_level",
      platform: "appkettle",
      unique_id: `${prefix}_water_level_raw`,
      device_id: "device-1",
      config_entry_id: "entry-1",
    };
    const siblings = registry().map((entry) => ({
      ...entry,
      unique_id: entry.unique_id?.replace(IMEI, prefix) ?? null,
    }));

    expect(resolveEntities([...siblings, raw], raw.entity_id).entities).toEqual(ENTITIES);
    expect(() => resolveEntities([...siblings, { ...raw, config_entry_id: "entry-2" }], raw.entity_id))
      .toThrow(EntityResolutionError);
  });

  it("rejects an ambiguous identity within the same device and config entry", () => {
    const entries = [
      ...registry(),
      ...registry().map((entry) => ({
        ...entry,
        entity_id: `${entry.entity_id}_other`,
        unique_id: entry.unique_id?.replace(IMEI, `${IMEI}_other`) ?? null,
      })),
    ];
    expect(() => resolveEntities(entries, `${ENTITIES.volume}_other`)).toThrow(EntityResolutionError);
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
    const { entities } = resolveEntities(entries, ENTITIES.state);
    expect(entities.connected).toBe(ENTITIES.connected);
    expect(entities.volume).toBeUndefined();
    expect(entities.stop).toBeUndefined();
    expect(entities.boil).toBeUndefined();
  });

  it("keeps the original kettle when the configured entity ID is recycled", () => {
    const entries = registry();
    const { identity } = resolveEntities(entries, ENTITIES.state);
    const renamed = "sensor.test_kettle_renamed_state";
    const updated = entries.flatMap((entry) => entry.entity_id === ENTITIES.state ? [
      { ...entry, entity_id: renamed },
      { ...entry, id: "another-id", config_entry_id: "entry-2" },
    ] : [entry]);
    expect(resolveEntities(updated, ENTITIES.state, identity).entities.state).toBe(renamed);
    expect(() => resolveEntities(updated.filter((entry) => entry.id !== identity.stateId), ENTITIES.state, identity))
      .toThrow(EntityResolutionError);
    expect(() => resolveEntities(updated.map((entry) => ({ ...entry, device_id: "changed" })), ENTITIES.state, identity))
      .toThrow("no longer matches the original AppKettle");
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
