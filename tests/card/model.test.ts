// SPDX-FileCopyrightText: 2026 Oleksiy Antonov
// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";

import { WATER_SCALE, WINDOW } from "../../src/artwork";
import {
  formatHeatingTime,
  formatKeepWarmTime,
  LAST_TEMPERATURE_MAX_AGE_MS,
  lastTemperature,
  model,
  numberState,
  waterLevel,
} from "../../src/model";
import { ENTITIES, states } from "./fixtures";

describe("waterLevel (FR-CARD-007)", () => {
  it("meets the photographed scale marks", () => {
    for (const mark of Object.values(WATER_SCALE)) {
      expect(waterLevel(mark.ml)).toBeCloseTo(mark.y);
    }
  });

  it("clamps to the window and hides unknown volumes", () => {
    expect(waterLevel(0)).toBe(WINDOW.bottom);
    expect(waterLevel(2500)).toBe(WINDOW.top);
    expect(waterLevel(1900)).toBeLessThan(WATER_SCALE.high.y);
    expect(waterLevel(null)).toBeNull();
  });
});

describe("numberState (FR-CARD-005)", () => {
  const entity = (state: string, unit = "°C") => ({ state, attributes: { unit_of_measurement: unit } });

  it.each([
    [undefined, null],
    [entity("50", "°F"), null],
    [entity(" "), null],
    [entity("abc"), null],
    [entity("101"), null],
    [entity("50"), 50],
  ])("reads %j as %j", (value, expected) => {
    expect(numberState(value, 0, 100, "°C")).toBe(expected);
  });
});

describe("formatHeatingTime (FR-CARD-008)", () => {
  it.each([
    [undefined, null],
    [{ state: "unknown", attributes: { estimated_seconds: 65 } }, null],
    [{ state: "unavailable", attributes: { estimated_seconds: 65 } }, null],
    [{ state: "x", attributes: { estimated_seconds: "65" } }, null],
    [{ state: "x", attributes: { estimated_seconds: 1.5 } }, null],
    [{ state: "x", attributes: { estimated_seconds: 0 } }, null],
    [{ state: "x", attributes: { estimated_seconds: 605 } }, "10:05"],
  ])("formats %j as %j", (entity, expected) => {
    expect(formatHeatingTime(entity)).toBe(expected);
  });
});

describe("formatKeepWarmTime (FR-CARD-008)", () => {
  it.each([
    [{ state: "3", attributes: {} }, null],
    [{ state: "3", attributes: { remaining_seconds: null } }, null],
    [{ state: "3", attributes: { remaining_seconds: -1 } }, null],
    [{ state: "unavailable", attributes: { remaining_seconds: 179 } }, null],
    [{ state: "0", attributes: { remaining_seconds: 0 } }, "00:00"],
    [{ state: "3", attributes: { remaining_seconds: 179 } }, "02:59"],
  ])("formats %j as %j", (entity, expected) => {
    expect(formatKeepWarmTime(entity)).toBe(expected);
  });
});

describe("lastTemperature (FR-CARD-006)", () => {
  const now = Date.parse("2026-01-01T00:10:00Z");
  const entity = (value: unknown, reading: unknown) => ({
    state: "unknown",
    attributes: { last_temperature_c: value, last_reading: reading },
  });

  it("returns recent readings with their age", () => {
    expect(lastTemperature(entity(72, "2026-01-01T00:07:30Z"), now)).toEqual({ value: 72, minutes: 2 });
    expect(lastTemperature(entity(72, "2026-01-01T00:11:00Z"), now)).toEqual({ value: 72, minutes: 0 });
  });

  it("rejects old, invalid or missing readings", () => {
    const old = new Date(now - LAST_TEMPERATURE_MAX_AGE_MS).toISOString();
    expect(lastTemperature(entity(72, old), now)).toBeNull();
    expect(lastTemperature(entity(101, "2026-01-01T00:09:00Z"), now)).toBeNull();
    expect(lastTemperature(entity(-1, "2026-01-01T00:09:00Z"), now)).toBeNull();
    expect(lastTemperature(entity("72", "2026-01-01T00:09:00Z"), now)).toBeNull();
    expect(lastTemperature(entity(72, 5), now)).toBeNull();
    expect(lastTemperature(entity(72, "never"), now)).toBeNull();
    expect(lastTemperature(undefined, now)).toBeNull();
  });
});

describe("model (FR-CARD-009)", () => {
  it("allows boil and warm for a seated kettle with water", () => {
    const m = model(states(), ENTITIES);
    expect(m).toMatchObject({ connected: true, temperature: 65, volume: 1000, boil: true, warm: true, stop: true });
    expect(m.reportedTarget).toBeNull();
    expect(m.heatingTime).toBeNull();
  });

  it("shows the heating estimate and reported target while heating", () => {
    const m = model(states({ state: "heating" }), ENTITIES);
    expect(m).toMatchObject({ heating: true, heatingTime: "01:05", reportedTarget: 80, boil: false });
  });

  it("locks duration and shows the countdown while keeping warm", () => {
    const m = model(states({ state: "keep_warm" }), ENTITIES);
    expect(m).toMatchObject({ keepingWarm: true, durationLocked: true, remaining: 4 });
  });

  it.each([
    [{ volume: "0" }, false, false],
    [{ state: "standby", volume: "unknown", temperature: "unknown" }, true, false],
    [{ state: "standby" }, true, false],
    [{ temperature: "59" }, true, false],
    [{ duration: "0" }, true, false],
    [{ target: "unknown" }, false, true],
  ])("gates commands for %j", (kettle, boil, warm) => {
    const m = model(states(kettle), ENTITIES);
    expect([m.boil, m.warm]).toEqual([boil, warm]);
  });

  it("hides measurements off the base and shows the last reading", () => {
    const now = Date.parse("2026-01-01T00:10:00Z");
    const m = model(
      states({
        state: "off_base",
        temperatureAttributes: { last_temperature_c: 90, last_reading: "2026-01-01T00:09:00Z" },
      }),
      ENTITIES,
      now,
    );
    expect(m).toMatchObject({ offBase: true, temperature: null, volume: null, boil: false, warm: false });
    expect(m.previousTemperature).toEqual({ value: 90, minutes: 1 });
  });

  it("disables everything while disconnected or unresolved", () => {
    expect(model(states({ connected: "off" }), ENTITIES)).toMatchObject({ boil: false, warm: false, stop: false });
    const unavailable = states();
    unavailable[ENTITIES.stop] = { state: "unavailable", attributes: {} };
    expect(model(unavailable, ENTITIES).stop).toBe(false);
    expect(model(states(), {}).stop).toBe(false);
  });
});

describe("model water limit (FR-CARD-015)", () => {
  it("blocks only a full boil while the integration reports water above the limit", () => {
    const full = model(states({ target: "100", waterLimit: "on" }), ENTITIES);
    expect(full).toMatchObject({ waterAboveLimit: true, waterLimit: 1600, boil: false, warm: true, stop: true });
    expect(model(states({ target: "90", waterLimit: "on" }), ENTITIES).boil).toBe(true);
  });

  it.each(["off", "unknown", "unavailable"])("does not block for %s", (value) => {
    const m = model(states({ target: "100", waterLimit: value }), ENTITIES);
    expect(m).toMatchObject({ waterAboveLimit: false, boil: true });
  });

  it("ignores the sensor while disconnected or missing", () => {
    expect(model(states({ connected: "off", waterLimit: "on" }), ENTITIES).waterAboveLimit).toBe(false);
    const older: Partial<typeof ENTITIES> = { ...ENTITIES };
    delete older.waterLimit;
    expect(model(states({ target: "100" }), older)).toMatchObject({ waterAboveLimit: false, boil: true });
  });
});

describe("texts (FR-CARD-013)", () => {
  it("formats ages in both languages", async () => {
    const { language, texts } = await import("../../src/i18n");
    expect(texts(language("de")).ago(3)).toBe("vor 3 min");
    expect(texts(language(undefined)).ago(3)).toBe("3 min ago");
  });
});
