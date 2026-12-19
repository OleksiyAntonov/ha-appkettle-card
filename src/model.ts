// SPDX-FileCopyrightText: 2026 Oleksiy Antonov
// SPDX-License-Identifier: Apache-2.0
// Pure view model: entity states in, displayed values and enabled controls out.

import { WATER_SCALE, WINDOW } from "./artwork";

export type Role =
  | "connected"
  | "temperature"
  | "volume"
  | "state"
  | "target"
  | "reportedTarget"
  | "duration"
  | "remaining"
  | "heatingTime"
  | "boil"
  | "warm"
  | "stop"
  | "waterLimit";

export type Entities = Partial<Record<Role, string>>;

export interface HassEntity {
  state: string;
  attributes: Record<string, unknown>;
}

export type States = Record<string, HassEntity | undefined>;

export type SettingKey = "target" | "duration";
export type CommandKey = "boil" | "warm" | "stop";

export const SETTINGS: Readonly<Record<SettingKey, { min: number; max: number; unit: string }>> = {
  target: { min: 40, max: 100, unit: "°C" },
  duration: { min: 0, max: 30, unit: "min" },
};

export const SANITY_MAX_ML = 2500;
// Off the base the last measured temperature is shown, marked as old, for this long.
export const LAST_TEMPERATURE_MAX_AGE_MS = 10 * 60 * 1000;
const SEATED_STATES = ["standby", "ready", "heating", "keep_warm"];
const OFF_BASE_STATES = ["off_base", "needs_reseat"];
const ACTIVE_STATES = ["heating", "keep_warm"];
const KEEP_WARM_MIN_TEMPERATURE = 60;

export interface LastTemperature {
  value: number;
  minutes: number;
}

export interface Model {
  connected: boolean;
  state: string | undefined;
  temperature: number | null;
  volume: number | null;
  target: number | null;
  duration: number | null;
  heating: boolean;
  heatingTime: string | null;
  offBase: boolean;
  previousTemperature: LastTemperature | null;
  keepingWarm: boolean;
  durationLocked: boolean;
  remaining: number | null;
  remainingTime: string | null;
  reportedTarget: number | null;
  boil: boolean;
  warm: boolean;
  stop: boolean;
  waterAboveLimit: boolean;
  waterLimit: number | null;
}

// FR-CARD-007: SVG y coordinate of the water surface, interpolated between
// the scale marks of the photographed window; null hides the water.
export function waterLevel(volume: number | null): number | null {
  if (volume === null) {
    return null;
  }
  // Below 0.5 l and above 1.7 l the nearest segment is extrapolated.
  const [low, high] = volume <= WATER_SCALE.middle.ml
    ? [WATER_SCALE.low, WATER_SCALE.middle]
    : [WATER_SCALE.middle, WATER_SCALE.high];
  const y = low.y + ((volume - low.ml) * (high.y - low.y)) / (high.ml - low.ml);
  return Math.min(WINDOW.bottom, Math.max(WINDOW.top, y));
}

// FR-CARD-005: unknown, invalid or wrongly scaled readings are never shown as numbers.
export function numberState(
  entity: HassEntity | undefined,
  min: number,
  max: number,
  unit: string,
): number | null {
  if (
    entity?.attributes.unit_of_measurement !== unit ||
    typeof entity.state !== "string" ||
    entity.state.trim() === ""
  ) {
    return null;
  }
  const value = Number(entity.state);
  return Number.isFinite(value) && value >= min && value <= max ? value : null;
}

// FR-CARD-008: the integration's seconds as mm:ss; the card never calculates them.
function formatSeconds(entity: HassEntity | undefined, attribute: string, min: number): string | null {
  if (entity === undefined || entity.state === "unknown" || entity.state === "unavailable") {
    return null;
  }
  const seconds = entity.attributes[attribute];
  if (typeof seconds !== "number" || !Number.isSafeInteger(seconds) || seconds < min) {
    return null;
  }
  const pad = (value: number): string => String(value).padStart(2, "0");
  return `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
}

export function formatHeatingTime(entity: HassEntity | undefined): string | null {
  // A zero heating estimate means no estimate.
  return formatSeconds(entity, "estimated_seconds", 1);
}

export function formatKeepWarmTime(entity: HassEntity | undefined): string | null {
  return formatSeconds(entity, "remaining_seconds", 0);
}

// FR-CARD-006: the integration's labelled last reading, never a live value.
export function lastTemperature(entity: HassEntity | undefined, now: number): LastTemperature | null {
  const value = entity?.attributes.last_temperature_c;
  const reading = entity?.attributes.last_reading;
  const received = typeof reading === "string" ? Date.parse(reading) : Number.NaN;
  if (typeof value !== "number" || value < 0 || value > 100 || !Number.isFinite(received)) {
    return null;
  }
  const age = Math.max(0, now - received);
  return age < LAST_TEMPERATURE_MAX_AGE_MS ? { value, minutes: Math.floor(age / 60000) } : null;
}

export function model(states: States, entities: Entities, now: number = Date.now()): Model {
  const entity = (role: Role): HassEntity | undefined => {
    const id = entities[role];
    return id === undefined ? undefined : states[id];
  };
  const connected = entity("connected")?.state === "on";
  const state = entity("state")?.state;
  const seated = connected && state !== undefined && SEATED_STATES.includes(state);
  const active = connected && state !== undefined && ACTIVE_STATES.includes(state);
  const offBase = connected && state !== undefined && OFF_BASE_STATES.includes(state);
  const temperature = seated ? numberState(entity("temperature"), 0, 100, "°C") : null;
  const volume = seated ? numberState(entity("volume"), 0, SANITY_MAX_ML, "mL") : null;
  const target = numberState(entity("target"), SETTINGS.target.min, SETTINGS.target.max, "°C");
  const duration = numberState(
    entity("duration"),
    SETTINGS.duration.min,
    SETTINGS.duration.max,
    "min",
  );
  const heating = connected && state === "heating";
  const keepingWarm = connected && state === "keep_warm";
  // Button states are last-pressed timestamps: "unknown" is a valid unused button.
  const available = (role: CommandKey): boolean => {
    const button = entity(role);
    return connected && button !== undefined && button.state !== "unavailable";
  };
  const hasWater = volume !== null && volume > 0;
  // An unknown level (position not yet reported after a reconnect) does not
  // block boil; the kettle refuses heating without water itself (FR-CARD-009).
  const notEmpty = volume === null || volume > 0;
  // FR-CARD-015: the integration decides; the card only mirrors its sensor.
  const limitSensor = entity("waterLimit");
  const waterAboveLimit = connected && limitSensor?.state === "on";
  const limitMl = limitSensor?.attributes.limit_ml;
  const waterLimit = typeof limitMl === "number" && Number.isFinite(limitMl) ? limitMl : null;
  return {
    connected,
    state,
    temperature,
    volume,
    target,
    duration,
    heating,
    heatingTime: heating ? formatHeatingTime(entity("heatingTime")) : null,
    offBase,
    previousTemperature: offBase ? lastTemperature(entity("temperature"), now) : null,
    keepingWarm,
    // The duration setting does not change a running keep-warm countdown.
    durationLocked: keepingWarm,
    remaining: keepingWarm ? numberState(entity("remaining"), 0, SETTINGS.duration.max, "min") : null,
    remainingTime: keepingWarm ? formatKeepWarmTime(entity("remaining")) : null,
    // Target mark from the kettle's own report, never the setting (FR-CARD-006).
    reportedTarget: active ? numberState(entity("reportedTarget"), 0, 100, "°C") : null,
    // FR-CARD-009: command gates; the integration enforces them again.
    boil:
      available("boil") &&
      seated &&
      state !== "heating" &&
      notEmpty &&
      target !== null &&
      duration !== null &&
      !(waterAboveLimit && target >= SETTINGS.target.max),
    warm:
      available("warm") &&
      seated &&
      state !== "standby" &&
      temperature !== null &&
      temperature >= KEEP_WARM_MIN_TEMPERATURE &&
      hasWater &&
      duration !== null &&
      duration > 0,
    stop: available("stop"),
    waterAboveLimit,
    waterLimit,
  };
}
