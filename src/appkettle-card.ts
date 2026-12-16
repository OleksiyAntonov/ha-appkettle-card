// SPDX-FileCopyrightText: 2026 Oleksiy Antonov
// SPDX-License-Identifier: Apache-2.0
// Placeholder AppKettle card. The kettle UI will be migrated here later
// (see TODO.md); this element only proves the build, test and release path.

export const CARD_TYPE = "appkettle-card";

export interface AppKettleCardConfig {
  type: string;
  entity: string;
}

interface HassEntity {
  state: string;
  attributes: { friendly_name?: string };
}

export interface HomeAssistant {
  states: Record<string, HassEntity | undefined>;
}

interface CustomCardEntry {
  type: string;
  name: string;
  description: string;
}

declare global {
  interface Window {
    customCards?: CustomCardEntry[];
  }
}

// FR-CARD-002: reject configurations Home Assistant cannot render.
export function validateConfig(config: unknown): AppKettleCardConfig {
  if (typeof config !== "object" || config === null) {
    throw new Error("Invalid configuration");
  }
  const { type, entity } = config as Partial<Record<keyof AppKettleCardConfig, unknown>>;
  if (typeof entity !== "string" || !/^[a-z_]+\.[a-z0-9_]+$/.test(entity)) {
    throw new Error("Set 'entity' to an AppKettle entity ID");
  }
  return { type: typeof type === "string" ? type : `custom:${CARD_TYPE}`, entity };
}

export class AppKettleCard extends HTMLElement {
  #config?: AppKettleCardConfig;
  #hass?: HomeAssistant;

  setConfig(config: unknown): void {
    this.#config = validateConfig(config);
    this.#render();
  }

  set hass(hass: HomeAssistant) {
    this.#hass = hass;
    this.#render();
  }

  getCardSize(): number {
    return 1;
  }

  // FR-CARD-003, NFR-CARD-001: show entity data as text, never as markup.
  #render(): void {
    if (this.#config === undefined) {
      return;
    }
    const entity = this.#hass?.states[this.#config.entity];
    const card = document.createElement("ha-card");
    const content = document.createElement("div");
    content.className = "card-content";
    content.textContent =
      entity === undefined
        ? `${this.#config.entity}: unavailable`
        : `${entity.attributes.friendly_name ?? this.#config.entity}: ${entity.state}`;
    card.append(content);
    this.replaceChildren(card);
  }
}

// FR-CARD-001: register once, even if the resource is loaded twice.
export function register(): void {
  if (customElements.get(CARD_TYPE) === undefined) {
    customElements.define(CARD_TYPE, AppKettleCard);
  }
  window.customCards ??= [];
  if (!window.customCards.some((card) => card.type === CARD_TYPE)) {
    window.customCards.push({
      type: CARD_TYPE,
      name: "AppKettle Card",
      description: "Controls an AppKettle Wi-Fi kettle.",
    });
  }
}

register();
