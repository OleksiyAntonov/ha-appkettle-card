// SPDX-FileCopyrightText: 2026 Oleksiy Antonov
// SPDX-License-Identifier: Apache-2.0
// Fictitious kettle: entity IDs and IMEI are test data only.
import { ROLE_NAMES, ROLES, type RegistryEntry } from "../../src/entities";
import type { Entities, HassEntity, States } from "../../src/model";

export const IMEI = "000000000000001";

export const ENTITIES: Required<Entities> = {
  connected: "binary_sensor.test_kettle_connected",
  temperature: "sensor.test_kettle_temperature",
  volume: "sensor.test_kettle_water_volume",
  state: "sensor.test_kettle_state",
  target: "number.test_kettle_boil_target_temperature",
  reportedTarget: "sensor.test_kettle_target_temperature",
  duration: "number.test_kettle_keep_warm_after_boiling",
  remaining: "sensor.test_kettle_keep_warm_time_remaining",
  heatingTime: "sensor.test_kettle_estimated_heating_time",
  boil: "button.test_kettle_boil",
  warm: "button.test_kettle_start_keeping_warm",
  stop: "button.test_kettle_stop",
  waterLimit: "binary_sensor.test_kettle_water_above_boil_limit",
};

export function registry(): RegistryEntry[] {
  return ROLE_NAMES.map((role, index) => {
    return {
      id: String(index + 1).padStart(32, "0"),
      entity_id: ENTITIES[role],
      platform: "appkettle",
      unique_id: `${IMEI}_${ROLES[role][1]}`,
      device_id: "device-1",
      config_entry_id: "entry-1",
    };
  });
}

function entity(state: string, attributes: Record<string, unknown> = {}): HassEntity {
  return { state, attributes };
}

export interface KettleState {
  connected?: string;
  state?: string;
  temperature?: string;
  volume?: string;
  target?: string;
  duration?: string;
  reportedTarget?: string;
  remaining?: string;
  remainingSeconds?: number;
  heatingSeconds?: number;
  waterLimit?: string;
  temperatureAttributes?: Record<string, unknown>;
}

export function states(kettle: KettleState = {}): States {
  return {
    [ENTITIES.connected]: entity(kettle.connected ?? "on"),
    [ENTITIES.state]: entity(kettle.state ?? "ready"),
    [ENTITIES.temperature]: entity(kettle.temperature ?? "65", {
      unit_of_measurement: "°C",
      ...kettle.temperatureAttributes,
    }),
    [ENTITIES.volume]: entity(kettle.volume ?? "1000", { unit_of_measurement: "mL" }),
    [ENTITIES.target]: entity(kettle.target ?? "80", { unit_of_measurement: "°C" }),
    [ENTITIES.duration]: entity(kettle.duration ?? "5", { unit_of_measurement: "min" }),
    [ENTITIES.reportedTarget]: entity(kettle.reportedTarget ?? "80", { unit_of_measurement: "°C" }),
    [ENTITIES.remaining]: entity(kettle.remaining ?? "4", {
      unit_of_measurement: "min",
      ...(kettle.remainingSeconds === undefined ? {} : { remaining_seconds: kettle.remainingSeconds }),
    }),
    [ENTITIES.heatingTime]: entity("2026-01-01T00:01:05+00:00", {
      estimated_seconds: kettle.heatingSeconds ?? 65,
    }),
    [ENTITIES.boil]: entity("unknown"),
    [ENTITIES.warm]: entity("unknown"),
    [ENTITIES.stop]: entity("unknown"),
    [ENTITIES.waterLimit]: entity(kettle.waterLimit ?? "off", { limit_ml: 1600 }),
  };
}
