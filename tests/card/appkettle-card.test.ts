// SPDX-FileCopyrightText: 2026 Oleksiy Antonov
// SPDX-License-Identifier: Apache-2.0
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  AppKettleCard,
  CARD_TYPE,
  type HomeAssistant,
  REFRESH_MS,
  register,
  RESOLVE_RETRY_MS,
  sendAction,
  validateConfig,
} from "../../src/appkettle-card";
import type { States } from "../../src/model";
import { ENTITIES, registry, states } from "./fixtures";

function card(): AppKettleCard {
  const element = document.createElement(CARD_TYPE);
  if (!(element instanceof AppKettleCard)) {
    throw new TypeError(`${CARD_TYPE} is not registered`);
  }
  return element;
}

function hass(current: States = states(), language = "en"): HomeAssistant {
  return {
    states: current,
    locale: { language },
    callService: vi.fn(() => Promise.resolve()),
    callWS: vi.fn(() => Promise.resolve(registry())),
  };
}

async function flush(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

async function mounted(
  current: HomeAssistant = hass(),
  config: Record<string, unknown> = { entity: ENTITIES.state },
): Promise<{ element: AppKettleCard; root: ShadowRoot; hass: HomeAssistant }> {
  const element = card();
  element.setConfig(config);
  element.hass = current;
  document.body.append(element);
  await flush();
  const root = element.shadowRoot;
  if (root === null) {
    throw new TypeError("no shadow root");
  }
  return { element, root, hass: current };
}

function query<T extends Element>(root: ParentNode, selector: string, type: new () => T): T {
  const node = root.querySelector(selector);
  if (!(node instanceof type)) {
    throw new TypeError(`${selector} missing`);
  }
  return node;
}

function button(root: ParentNode, selector: string): HTMLButtonElement {
  return query(root, selector, HTMLButtonElement);
}

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("registration (FR-CARD-001)", () => {
  it("registers the element and card picker entry once", () => {
    register();
    expect(customElements.get(CARD_TYPE)).toBe(AppKettleCard);
    expect(window.customCards?.filter((entry) => entry.type === CARD_TYPE)).toHaveLength(1);
  });
});

describe("configuration (FR-CARD-002)", () => {
  it.each([null, "text", {}, { entity: "" }, { entity: "Not An Entity" }, { entity: ENTITIES.state, fullscreen: "yes" }])(
    "rejects %j",
    (config) => {
      expect(() => validateConfig(config)).toThrow(Error);
    },
  );

  it("defaults the type and fullscreen", () => {
    expect(validateConfig({ entity: ENTITIES.state })).toEqual({
      type: `custom:${CARD_TYPE}`,
      entity: ENTITIES.state,
      fullscreen: false,
    });
  });

  it("marks fullscreen cards (FR-CARD-012)", async () => {
    const { element } = await mounted(hass(), { type: "custom:appkettle-card", entity: ENTITIES.state, fullscreen: true });
    expect(element.hasAttribute("fullscreen")).toBe(true);
    expect(element.getCardSize()).toBe(10);
  });
});

describe("entity resolution (FR-CARD-010)", () => {
  it("renders nothing before configuration", () => {
    const element = card();
    element.hass = hass();
    expect(element.shadowRoot?.childElementCount).toBe(0);
  });

  it("shows a loading notice until the registry answers", () => {
    const element = card();
    element.setConfig({ entity: ENTITIES.state });
    const current = hass();
    current.callWS = vi.fn(() => new Promise<unknown>(() => undefined));
    element.hass = current;
    document.body.append(element);
    expect(element.shadowRoot?.textContent).toContain("Finding the kettle entities");
    element.hass = current;
    expect(current.callWS).toHaveBeenCalledOnce();
  });

  it("reports registry failures and retries every five seconds without a state update", async () => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const current = hass();
    current.callWS = vi.fn<HomeAssistant["callWS"]>().mockResolvedValue(registry())
      .mockRejectedValueOnce(new Error("Registry unavailable"))
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce([{ entity_id: "sensor.other", platform: "appkettle" }, 1]);
    const element = card();
    element.setConfig({ entity: ENTITIES.state });
    element.hass = current;
    document.body.append(element);
    await vi.advanceTimersByTimeAsync(0);
    expect(element.shadowRoot?.querySelector("[role=alert]")?.textContent).toBe("Registry unavailable");

    element.hass = current;
    await vi.advanceTimersByTimeAsync(4999);
    expect(current.callWS).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(1);
    expect(element.shadowRoot?.querySelector("[role=alert]")?.textContent).toBe("Invalid entity registry response");
    await vi.advanceTimersByTimeAsync(RESOLVE_RETRY_MS);
    expect(element.shadowRoot?.querySelector("[role=alert]")?.textContent).toContain("is not an AppKettle entity");
    await vi.advanceTimersByTimeAsync(RESOLVE_RETRY_MS);
    expect(current.callWS).toHaveBeenCalledTimes(4);
    expect(element.shadowRoot?.querySelector("[role=alert]:not([hidden])")).toBeNull();
    expect(element.shadowRoot?.querySelector("[data-action=boil]")).not.toBeNull();
    expect(current.callService).not.toHaveBeenCalled();
  });

  it("keeps telemetry and command gates current when only the options change", async () => {
    const { element, root, hass: current } = await mounted(hass(states({ state: "heating" })));
    element.setConfig({ entity: ENTITIES.state, fullscreen: true });
    expect(root.querySelector(".volume")?.textContent).toBe("1000 ml");
    expect(root.querySelector(".remaining-time span")?.textContent).toBe("01:05");
    expect(button(root, "[data-action=boil]").disabled).toBe(true);
    expect(current.callWS).toHaveBeenCalledOnce();
  });

  it.each(["success", "failure"])("ignores a stale %s after the entity changes", async (outcome) => {
    let settleOld: () => void = () => undefined;
    let resolveNew: (value: unknown) => void = () => undefined;
    const current = hass();
    current.callWS = vi.fn<HomeAssistant["callWS"]>()
      .mockImplementationOnce(() => new Promise<unknown>((resolve, reject) => {
        settleOld = () => {
          if (outcome === "success") {
            resolve(registry());
          } else {
            reject(new Error("Old registry error"));
          }
        };
      }))
      .mockImplementationOnce(() => new Promise<unknown>((resolve) => { resolveNew = resolve; }));
    const element = card();
    element.setConfig({ entity: ENTITIES.state });
    element.hass = current;
    document.body.append(element);
    element.setConfig({ entity: ENTITIES.volume });
    settleOld();
    await flush();
    expect(element.shadowRoot?.querySelector("[role=alert]")).toBeNull();
    expect(element.shadowRoot?.querySelector("[data-action=boil]")).toBeNull();
    element.hass = current;
    expect(current.callWS).toHaveBeenCalledTimes(2);
    resolveNew(registry());
    await flush();
    expect(element.shadowRoot?.querySelector("[data-action=boil]")).not.toBeNull();
  });

  it.each(["disconnect", "reconfigure"])("cancels the scheduled retry on %s", async (event) => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const current = hass();
    current.callWS = vi.fn<HomeAssistant["callWS"]>().mockResolvedValue(registry())
      .mockRejectedValueOnce(new Error("Registry unavailable"));
    const element = card();
    element.setConfig({ entity: ENTITIES.state });
    document.body.append(element);
    element.hass = current;
    await vi.advanceTimersByTimeAsync(0);
    expect(element.shadowRoot?.querySelector("[role=alert]")).not.toBeNull();

    if (event === "disconnect") {
      element.remove();
      await vi.advanceTimersByTimeAsync(RESOLVE_RETRY_MS);
      expect(current.callWS).toHaveBeenCalledOnce();
      document.body.append(element);
    } else {
      element.setConfig({ entity: ENTITIES.volume });
    }
    await vi.advanceTimersByTimeAsync(0);
    expect(element.shadowRoot?.querySelector("[data-action=boil]")).not.toBeNull();
    await vi.advanceTimersByTimeAsync(RESOLVE_RETRY_MS);
    expect(current.callWS).toHaveBeenCalledTimes(2);
  });
});

describe("display (FR-CARD-003..008, NFR-CARD-001)", () => {
  it("shows measurements, status and settings as text", async () => {
    const current = states();
    current[ENTITIES.state] = { state: "<b>ready</b>", attributes: {} };
    const { root, element, hass: h } = await mounted(hass(current));
    expect(root.querySelector("b")).toBeNull();
    expect(root.querySelector(".center")?.textContent).toBe("No data");
    h.states = states();
    element.hass = h;
    expect(root.querySelector(".volume")?.textContent).toBe("1000 ml");
    expect(root.querySelector(".current-temperature")?.textContent).toBe("65 °C");
    expect(root.querySelector(".center")?.textContent).toBe("Ready");
    expect(root.querySelector("output")?.textContent).toBe("80 °C");
    expect(query(root, "img", HTMLImageElement).src).toMatch(/^data:image\/svg\+xml|kettle\.svg/);
    const water = root.querySelector("svg rect[fill='#239cd3']");
    expect(water?.getAttribute("y")).toBe("692");
    expect([...root.querySelectorAll(".scale text")].map((node) => node.textContent)).toEqual([
      "0.5L",
      "1.0L",
      "MAX",
      "1.7L",
    ]);
    expect(button(root, "[data-preset=target][data-value='80']").getAttribute("aria-pressed")).toBe("true");
    expect(button(root, "[data-preset=target][data-value='100']").textContent).toBe("Max");
    expect(root.querySelector(".remaining-time span")?.hasAttribute("hidden")).toBe(true);
  });

  it("shows the heating estimate and reported target", async () => {
    const { root } = await mounted(hass(states({ state: "heating" })));
    expect(root.querySelector(".center")?.className).toContain("heating");
    expect(root.querySelector(".remaining-time span")?.textContent).toBe("01:05");
    expect(root.querySelector(".remaining-time")?.getAttribute("aria-label")).toContain("01:05");
    expect(root.querySelector(".target-mark span")?.textContent).toBe("80 °C");
  });

  it("shows an unknown heating estimate as a dash", async () => {
    const { root } = await mounted(hass(states({ state: "heating", heatingSeconds: 0 })));
    expect(root.querySelector(".remaining-time span")?.textContent).toBe("—");
    expect(root.querySelector(".remaining-time")?.getAttribute("aria-label")).toContain("No data");
  });

  it("shows the keep-warm countdown and locks duration", async () => {
    const { root } = await mounted(hass(states({ state: "keep_warm" }), "de-DE"));
    expect(root.querySelector(".center")?.textContent).toBe("Warmhalten");
    expect(root.querySelector(".remaining-time span")?.textContent).toBe("4 min");
    expect(query(root, "input[data-setting=duration]", HTMLInputElement).disabled).toBe(true);
    expect(button(root, "[data-preset=duration][data-value='5']").disabled).toBe(true);
  });

  it("shows the last temperature off the base and ages it", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
    vi.setSystemTime(Date.parse("2026-01-01T00:10:00Z"));
    const current = hass(
      states({
        state: "off_base",
        temperatureAttributes: { last_temperature_c: 90, last_reading: "2026-01-01T00:10:00Z" },
      }),
    );
    const { element, root } = await mounted(current);
    const temperature = root.querySelector(".current-temperature span");
    expect(temperature?.textContent).toBe("last 90 °C\njust now");
    expect(temperature?.getAttribute("title")).toContain("Last measured");
    expect(root.querySelector(".volume")?.textContent).toBe("—");
    vi.setSystemTime(Date.parse("2026-01-01T00:12:00Z"));
    vi.advanceTimersByTime(REFRESH_MS);
    expect(temperature?.textContent).toBe("last 90 °C\n2 min ago");
    vi.setSystemTime(Date.parse("2026-01-01T00:30:00Z"));
    vi.advanceTimersByTime(REFRESH_MS);
    expect(temperature?.textContent).toBe("—");
    element.remove();
  });

  it("shows disconnected kettles and unknown values", async () => {
    const { root } = await mounted(hass(states({ connected: "off" })));
    expect(root.querySelector(".center")?.textContent).toBe("Disconnected");
    expect(root.querySelector(".volume")?.textContent).toBe("No data");
    expect(button(root, "[data-action=stop]").disabled).toBe(true);
  });

  it("reports a missing artwork", async () => {
    const { root } = await mounted();
    query(root, "img", HTMLImageElement).dispatchEvent(new Event("error"));
    expect(root.querySelectorAll(".error")[1]?.hasAttribute("hidden")).toBe(false);
  });
});

describe("settings and commands (FR-CARD-004, FR-CARD-009, FR-CARD-011)", () => {
  it("never calls an action without a user action", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    const { element, hass: h } = await mounted();
    for (const state of ["ready", "heating", "keep_warm", "off_base"]) {
      h.states = states({ state });
      element.hass = h;
      vi.advanceTimersByTime(REFRESH_MS);
    }
    element.remove();
    expect(h.callService).not.toHaveBeenCalled();
  });

  it("sets the target from the slider and presets", async () => {
    const { root, hass: h } = await mounted();
    const input = query(root, "input[data-setting=target]", HTMLInputElement);
    input.value = "95";
    input.dispatchEvent(new Event("input"));
    expect(root.querySelector("output")?.textContent).toBe("95 °C");
    input.dispatchEvent(new Event("change"));
    await flush();
    input.dispatchEvent(new Event("blur"));
    button(root, "[data-preset=duration][data-value='15']").click();
    await flush();
    expect(h.callService).toHaveBeenNthCalledWith(1, "number", "set_value", { entity_id: ENTITIES.target, value: 95 });
    expect(h.callService).toHaveBeenNthCalledWith(2, "number", "set_value", { entity_id: ENTITIES.duration, value: 15 });
  });

  it("confirms boil and keep warm but not stop", async () => {
    const confirm = vi.fn<(message: string) => boolean>().mockReturnValueOnce(false).mockReturnValue(true);
    vi.stubGlobal("confirm", confirm);
    const { root, hass: h } = await mounted();
    button(root, "[data-action=boil]").click();
    await flush();
    expect(h.callService).not.toHaveBeenCalled();
    expect(confirm).toHaveBeenLastCalledWith("Start heating (80 °C / 5 min)?\nStart only with water in the kettle and under supervision.");
    button(root, "[data-action=boil]").click();
    await flush();
    button(root, "[data-action=warm]").click();
    expect(confirm).toHaveBeenLastCalledWith(expect.stringContaining("Start keeping warm (5 min)?"));
    await flush();
    button(root, "[data-action=stop]").click();
    await flush();
    expect(confirm).toHaveBeenCalledTimes(3);
    expect(h.callService).toHaveBeenCalledWith("button", "press", { entity_id: ENTITIES.boil });
    expect(h.callService).toHaveBeenCalledWith("button", "press", { entity_id: ENTITIES.warm });
    expect(h.callService).toHaveBeenCalledWith("button", "press", { entity_id: ENTITIES.stop });
  });

  it("ignores clicks while busy and shows failures", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { root, hass: h } = await mounted();
    let reject: (error: unknown) => void = () => undefined;
    h.callService = vi.fn(() => new Promise((_resolve, fail) => { reject = fail; }));
    const stop = button(root, "[data-action=stop]");
    stop.click();
    expect(stop.disabled).toBe(true);
    stop.click();
    reject(new Error("denied"));
    await flush();
    expect(h.callService).toHaveBeenCalledOnce();
    const error = root.querySelector(".error");
    expect(error?.textContent).toBe("Action failed: denied");
    h.callService = vi.fn(() => Promise.reject(new Error("again")));
    stop.click();
    await flush();
    // Home Assistant may reject with a non-Error value.
    // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
    h.callService = vi.fn(() => Promise.reject("text"));
    stop.click();
    await flush();
    expect(error?.textContent).toBe("Action failed: text");
  });

  it("refuses a command that became unavailable", async () => {
    const { element, root, hass: h } = await mounted();
    const boil = button(root, "[data-action=boil]");
    h.states = states({ volume: "0" });
    boil.disabled = false;
    boil.click();
    await flush();
    expect(root.querySelector(".error")?.textContent).toBe("Action failed: Start heating — Unavailable");
    expect(h.callService).not.toHaveBeenCalled();
    element.hass = h;
    expect(boil.disabled).toBe(true);
  });
});

describe("sendAction (FR-CARD-004, FR-CARD-009)", () => {
  it.each([
    ["target", 39],
    ["target", 80.5],
    ["target", undefined],
    ["duration", 31],
  ] as const)("rejects %s = %s", async (key, value) => {
    await expect(sendAction(hass(), ENTITIES, key, value)).rejects.toThrow("Invalid or unavailable setting");
  });

  it("rejects settings and commands that are unavailable", async () => {
    await expect(sendAction(hass(states({ target: "unknown" })), ENTITIES, "target", 80)).rejects.toThrow(
      "Invalid or unavailable setting",
    );
    await expect(sendAction(hass(states({ state: "keep_warm" })), ENTITIES, "duration", 5)).rejects.toThrow(
      "Duration is locked",
    );
    await expect(sendAction(hass(states({ state: "heating" })), ENTITIES, "boil")).rejects.toThrow("Command unavailable");
    await expect(sendAction(hass(), {}, "stop")).rejects.toThrow("Command unavailable");
    await expect(sendAction(hass(), {}, "target", 80)).rejects.toThrow("Invalid or unavailable setting");
  });
});
