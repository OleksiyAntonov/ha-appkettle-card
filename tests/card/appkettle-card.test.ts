// SPDX-FileCopyrightText: 2026 Oleksiy Antonov
// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";

import { AppKettleCard, CARD_TYPE, register, validateConfig } from "../../src/appkettle-card";

const ENTITY = "sensor.kettle_status";

function card(): AppKettleCard {
  const element = document.createElement(CARD_TYPE);
  if (!(element instanceof AppKettleCard)) {
    throw new TypeError(`${CARD_TYPE} is not registered`);
  }
  return element;
}

describe("registration", () => {
  it("registers the element and card picker entry once", () => {
    register();
    expect(customElements.get(CARD_TYPE)).toBe(AppKettleCard);
    expect(window.customCards?.filter((entry) => entry.type === CARD_TYPE)).toHaveLength(1);
  });
});

describe("configuration", () => {
  it.each([null, "text", {}, { entity: "" }, { entity: "Not An Entity" }])(
    "rejects %j",
    (config) => {
      expect(() => validateConfig(config)).toThrow(Error);
    },
  );

  it("defaults the type and keeps the entity", () => {
    expect(validateConfig({ entity: ENTITY })).toEqual({
      type: `custom:${CARD_TYPE}`,
      entity: ENTITY,
    });
  });
});

describe("rendering", () => {
  it("renders nothing before configuration", () => {
    const element = card();
    element.hass = { states: {} };
    expect(element.childElementCount).toBe(0);
  });

  it("shows a missing entity as unavailable", () => {
    const element = card();
    element.setConfig({ type: `custom:${CARD_TYPE}`, entity: ENTITY });
    expect(element.textContent).toBe(`${ENTITY}: unavailable`);
    expect(element.getCardSize()).toBe(1);
  });

  it("shows state as text, not markup", () => {
    const element = card();
    element.setConfig({ entity: ENTITY });
    element.hass = {
      states: { [ENTITY]: { state: "<b>ready</b>", attributes: { friendly_name: "Kettle" } } },
    };
    expect(element.textContent).toBe("Kettle: <b>ready</b>");
    expect(element.querySelector("b")).toBeNull();
    element.hass = { states: { [ENTITY]: { state: "boiling", attributes: {} } } };
    expect(element.textContent).toBe(`${ENTITY}: boiling`);
  });
});
