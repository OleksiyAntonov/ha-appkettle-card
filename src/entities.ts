// SPDX-FileCopyrightText: 2026 Oleksiy Antonov
// SPDX-License-Identifier: Apache-2.0
// FR-CARD-010: find the kettle's entities from one configured entity through
// the entity registry (same device and config entry, exact unique ID), never
// by guessing entity IDs.

import type { Entities, Role } from "./model";

export interface RegistryEntry {
  entity_id: string;
  platform: string;
  unique_id?: string | null;
  device_id?: string | null;
  config_entry_id?: string | null;
}

export const PLATFORM = "appkettle";

// Role -> [domain, entity key]; unique IDs are "<IMEI>_<key>" in the integration.
export const ROLES: Readonly<Record<Role, readonly [string, string]>> = {
  connected: ["binary_sensor", "connected"],
  temperature: ["sensor", "temperature"],
  volume: ["sensor", "volume"],
  state: ["sensor", "state"],
  target: ["number", "boil_target_temperature"],
  reportedTarget: ["sensor", "target_temperature"],
  duration: ["number", "boil_keep_warm"],
  remaining: ["sensor", "keep_warm_remaining"],
  heatingTime: ["sensor", "estimated_heating_time"],
  boil: ["button", "boil"],
  warm: ["button", "keep_warm_start"],
  stop: ["button", "stop"],
};

const REQUIRED: readonly Role[] = ["connected", "state"];

export const ROLE_NAMES: readonly Role[] = [
  "connected",
  "temperature",
  "volume",
  "state",
  "target",
  "reportedTarget",
  "duration",
  "remaining",
  "heatingTime",
  "boil",
  "warm",
  "stop",
];

export class EntityResolutionError extends Error {}

export function resolveEntities(entries: readonly RegistryEntry[], entityId: string): Entities {
  const configured = entries.find(
    (entry) => entry.entity_id === entityId && entry.platform === PLATFORM,
  );
  const uniqueId = configured?.unique_id;
  if (
    configured === undefined ||
    typeof uniqueId !== "string" ||
    !configured.device_id ||
    !configured.config_entry_id
  ) {
    throw new EntityResolutionError(`${entityId} is not an AppKettle entity`);
  }

  const siblings = entries.filter((entry) =>
    entry.platform === PLATFORM &&
    entry.device_id === configured.device_id &&
    entry.config_entry_id === configured.config_entry_id,
  );
  // The required state sensor supplies the prefix even for diagnostic anchors.
  const [stateDomain, stateKey] = ROLES.state;
  const stateSuffix = `_${stateKey}`;
  const prefixes = new Set<string>();
  for (const entry of siblings) {
    const id = entry.unique_id;
    if (typeof id !== "string" || !id.endsWith(stateSuffix) || !entry.entity_id.startsWith(`${stateDomain}.`)) {
      continue;
    }
    const prefix = id.slice(0, -stateSuffix.length);
    if (prefix && uniqueId.startsWith(`${prefix}_`) && uniqueId.length > prefix.length + 1) {
      prefixes.add(prefix);
    }
  }
  const [prefix, otherPrefix] = prefixes;
  if (prefix === undefined || otherPrefix !== undefined) {
    throw new EntityResolutionError(`${entityId} does not match a single AppKettle state sensor identity`);
  }

  const entities: Entities = {};
  for (const role of ROLE_NAMES) {
    const [domain, roleKey] = ROLES[role];
    const matches = siblings.filter(
      (entry) => entry.unique_id === `${prefix}_${roleKey}` && entry.entity_id.startsWith(`${domain}.`),
    );
    const [match] = matches;
    if (match !== undefined && matches.length === 1) {
      entities[role] = match.entity_id;
    }
  }
  const missing = REQUIRED.filter((role) => entities[role] === undefined);
  if (missing.length > 0) {
    throw new EntityResolutionError(`AppKettle entities not found: ${missing.join(", ")}`);
  }
  return entities;
}
