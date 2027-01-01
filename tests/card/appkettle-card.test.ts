// SPDX-FileCopyrightText: 2026 Oleksiy Antonov
// SPDX-License-Identifier: Apache-2.0
/**
 * Verifies FR-CARD-010 registry recovery, FR-CARD-012 action order, FR-CARD-013 live-region updates and
 * the NFR-CARD-005 fallback for browsers without container queries.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  AppKettleCard,
  CARD_TYPE,
  type DisplayEntity,
  type HomeAssistant,
  RECONNECT_GRACE_MS,
  REFRESH_MS,
  register,
  RESOLVE_RETRY_MS,
  sendAction,
  validateConfig,
} from "../../src/appkettle-card";
import { formatError, language, LocalizedError } from "../../src/i18n";
import type { States } from "../../src/model";
import { STYLE } from "../../src/styles";
import { ENTITIES, registry, states } from "./fixtures";

function card(): AppKettleCard {
  const element = document.createElement(CARD_TYPE);
  if (!(element instanceof AppKettleCard)) {
    throw new TypeError(`${CARD_TYPE} is not registered`);
  }
  return element;
}

function socket(): HomeAssistant["connection"] & {
  emit: (event: string) => void; unsubscribe: ReturnType<typeof vi.fn<() => Promise<void>>>;
} {
  const events = new EventTarget();
  const unsubscribe = vi.fn(() => Promise.resolve());
  return {
    connected: true,
    addEventListener: (event, listener) => { events.addEventListener(event, listener); },
    removeEventListener: (event, listener) => { events.removeEventListener(event, listener); },
    subscribeEvents: vi.fn<HomeAssistant["connection"]["subscribeEvents"]>((listener, event) => {
      events.addEventListener(event, listener);
      return Promise.resolve(() => {
        events.removeEventListener(event, listener);
        return unsubscribe();
      });
    }),
    emit: (event) => { events.dispatchEvent(new Event(event)); },
    unsubscribe,
  };
}

function hass(current: States = states(), language = "en", connection = socket()): HomeAssistant {
  return {
    states: current,
    locale: { language },
    connection,
    callService: vi.fn(() => Promise.resolve()),
    callWS: vi.fn(() => Promise.resolve(registry())),
  };
}

function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void; reject: (reason: unknown) => void } {
  let resolve: (value: T) => void = () => undefined;
  let reject: (reason: unknown) => void = () => undefined;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

async function flush(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

async function mountedWithFakeTimers(
  current: HomeAssistant,
): Promise<{ element: AppKettleCard; root: ShadowRoot; hass: HomeAssistant }> {
  const element = card();
  element.setConfig({ entity: ENTITIES.state });
  element.hass = current;
  document.body.append(element);
  await vi.advanceTimersByTimeAsync(0);
  const root = element.shadowRoot;
  if (root === null) {
    throw new TypeError("no shadow root");
  }
  return { element, root, hass: current };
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

describe("localized errors (FR-CARD-013)", () => {
  it("translates local errors and preserves backend error details", () => {
    expect(formatError(new LocalizedError("invalidSetting", { setting: "target" }), language("de-DE")))
      .toBe("Einstellung ungültig oder nicht verfügbar: Zieltemperatur");
    expect(formatError(new LocalizedError("invalidSetting", { setting: "duration" }), language("de-DE")))
      .toBe("Einstellung ungültig oder nicht verfügbar: Warmhaltedauer");
    expect(formatError(new LocalizedError("commandUnavailable", { command: "boil" }), language("de-DE")))
      .toBe("Befehl nicht verfügbar: Aufheizen");
    expect(formatError(new LocalizedError("actionUnavailable", { action: "warm" }), language("de-DE")))
      .toBe("Warmhalten starten — nicht verfügbar");
    expect(formatError({ code: "denied", message: "Backend message" }, language("de-DE")))
      .toBe("Backend message");
    expect(formatError(new Error("Backend exception"), language("de-DE"))).toBe("Backend exception");
    expect(formatError({ code: "denied" }, language("de-DE"))).toBe("denied");
    expect(formatError({ code: "denied", message: " " }, language("de-DE"))).toBe("denied");
    expect(formatError({ message: " " }, language("de-DE"))).toBe("[object Object]");
    expect(formatError(null, language("de-DE"))).toBe("null");
  });
});

describe("configuration (FR-CARD-002)", () => {
  it.each([
    null,
    "text",
    {},
    { entity: "" },
    { entity: "Not An Entity" },
    { entity: ENTITIES.state, fullscreen: "yes" },
    { entity: ENTITIES.state, layout: "tablet" },
  ])(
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
      layout: "auto",
    });
  });

  it.each(["auto", "vertical", "horizontal"])("accepts layout %s", (layout) => {
    expect(validateConfig({ entity: ENTITIES.state, layout }).layout).toBe(layout);
  });

  it.each(["auto", "vertical", "horizontal"])(
    "orders action buttons Boil, Stop, Keep Warm for %s layout (FR-CARD-012)",
    async (layout) => {
      const { root } = await mounted(hass(), { entity: ENTITIES.state, layout });
      const actions = [...root.querySelectorAll(".actions [data-action]")]
        .map((button) => button.getAttribute("data-action"));
      expect(actions).toEqual(["boil", "stop", "warm"]);
    },
  );

  it("changes layout mode without rebuilding the card", async () => {
    const { element, root } = await mounted();
    const cardElement = root.querySelector("ha-card");
    expect(element.hasAttribute("layout")).toBe(false);

    element.setConfig({ entity: ENTITIES.state, layout: "horizontal" });
    expect(element.getAttribute("layout")).toBe("horizontal");
    expect(root.querySelector("ha-card")).toBe(cardElement);

    element.setConfig({ entity: ENTITIES.state, layout: "vertical" });
    expect(element.getAttribute("layout")).toBe("vertical");

    element.setConfig({ entity: ENTITIES.state, layout: "auto" });
    expect(element.hasAttribute("layout")).toBe(false);
  });

  describe("visual editor (FR-CARD-016)", () => {
    interface EditorElement extends HTMLElement {
      hass: HomeAssistant;
      setConfig: (config: unknown) => void;
    }
    interface FormElement extends HTMLElement {
      data: Record<string, unknown>;
      schema: { name: string; selector: Record<string, unknown> }[];
      computeLabel: (schema: { name: string }) => string;
      computeHelper: (schema: { name: string }) => string;
    }
    const OTHER_STATE = "sensor.other_kettle_state";

    function registered(language = "en"): HomeAssistant {
      const entries: Record<string, DisplayEntity> = Object.fromEntries(
        registry().map(({ entity_id, device_id }) => [
          entity_id,
          { entity_id, device_id: device_id ?? null, platform: "appkettle", translation_key: entity_id === ENTITIES.state ? "state" : null },
        ]),
      );
      entries[OTHER_STATE] = { entity_id: OTHER_STATE, device_id: "device-2", platform: "appkettle", translation_key: "state" };
      entries["light.kitchen"] = { entity_id: "light.kitchen", device_id: "device-3", platform: "hue" };
      return { ...hass(states(), language), entities: entries };
    }

    function open(config: unknown, current = registered()): { editor: EditorElement; form: FormElement; changes: unknown[] } {
      const editor = AppKettleCard.getConfigElement() as EditorElement;
      editor.setConfig(config);
      editor.hass = current;
      const form = editor.querySelector<FormElement>("ha-form");
      if (form === null) {
        throw new TypeError("visual editor did not render ha-form");
      }
      const changes: unknown[] = [];
      editor.addEventListener("config-changed", (event) => {
        changes.push((event as CustomEvent<{ config: unknown }>).detail.config);
      });
      return { editor, form, changes };
    }

    function change(form: FormElement, value: Record<string, unknown>): void {
      form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { ...form.data, ...value } } }));
    }

    it("selects the kettle as an AppKettle device and shows the configured one", () => {
      const { form } = open({ entity: ENTITIES.temperature });
      expect(form.schema.map(({ name }) => name)).toEqual(["device", "fullscreen", "layout"]);
      expect(form.schema[0]?.selector).toEqual({ device: { integration: "appkettle" } });
      expect(form.data).toEqual({ device: "device-1", fullscreen: false, layout: "auto" });
    });

    it("writes the chosen kettle's status sensor and preserves unrelated options", () => {
      const cardMod = { style: "ha-card { border-radius: 12px; }" };
      const { form, changes } = open({ entity: ENTITIES.temperature, card_mod: cardMod });

      change(form, { layout: "horizontal" });
      expect(changes.at(-1)).toEqual({ entity: ENTITIES.temperature, layout: "horizontal", card_mod: cardMod });

      change(form, { device: "device-2" });
      expect(changes.at(-1)).toEqual({ entity: OTHER_STATE, layout: "horizontal", card_mod: cardMod });

      change(form, { device: undefined });
      expect(changes.at(-1)).toMatchObject({ entity: "" });
    });

    it("keeps an entity that is not in the registry when other fields change", () => {
      const { form, changes } = open({ entity: "sensor.unknown_kettle" });
      expect(form.data.device).toBeUndefined();
      change(form, { fullscreen: true });
      expect(changes.at(-1)).toEqual({ entity: "sensor.unknown_kettle", fullscreen: true });
    });

    it("clears the entity for a device without AppKettle entities and accepts later configurations", () => {
      const { editor, form, changes } = open(null);
      expect(form.data).toEqual({ device: undefined, fullscreen: false, layout: "auto" });
      change(form, { device: "device-3" });
      expect(changes.at(-1)).toEqual({ entity: "" });

      editor.setConfig({ entity: ENTITIES.state, fullscreen: true, layout: "vertical" });
      expect(form.data).toEqual({ device: "device-1", fullscreen: true, layout: "vertical" });
      expect(form.computeLabel({ name: "unknown" })).toBe("unknown");
    });

    it("localizes labels, helpers and layout options", () => {
      const english = open({ entity: ENTITIES.state }).form;
      expect(english.computeLabel({ name: "device" })).toBe("Kettle");
      expect(english.computeHelper({ name: "layout" })).toContain("560 px");
      const { editor, form } = open({ entity: ENTITIES.state }, registered("de"));
      expect(form.computeLabel({ name: "device" })).toBe("Wasserkocher");
      const labels = (): unknown =>
        (form.schema[2]?.selector as { select: { options: { label: string }[] } }).select.options.map(({ label }) => label);
      expect(labels()).toEqual(["Automatisch", "Vertikal", "Horizontal"]);
      editor.hass = registered("en");
      expect(labels()).toEqual(["Automatic", "Vertical", "Horizontal"]);
      expect(form.computeLabel({ name: "fullscreen" })).toBe("Fullscreen");
    });

    it("suggests the first kettle's status sensor in the card picker", () => {
      expect(AppKettleCard.getStubConfig(registered())).toEqual({
        type: "custom:appkettle-card",
        entity: OTHER_STATE,
        layout: "auto",
      });
      expect(AppKettleCard.getStubConfig()).toMatchObject({ entity: "" });
    });
  });

  it("accepts card-mod options and keeps the card-mod element across re-renders (FR-CARD-014)", async () => {
    const config = { entity: ENTITIES.state, card_mod: { style: "ha-card { --appkettle-card-height: 560px; }" } };
    const { element, root, hass: current } = await mounted(hass(), config);
    const mod = document.createElement("card-mod");
    root.append(mod);

    element.hass = { ...current, locale: { language: "de" } };
    element.setConfig({ ...config, entity: ENTITIES.target });
    await flush();
    expect(root.querySelector("card-mod")).toBe(mod);
    expect(root.querySelectorAll("ha-card")).toHaveLength(1);
    expect(root.querySelectorAll("style")).toHaveLength(1);
  });

  it("marks fullscreen cards (FR-CARD-012)", async () => {
    const { element } = await mounted(hass(), { type: "custom:appkettle-card", entity: ENTITIES.state, fullscreen: true });
    expect(element.hasAttribute("fullscreen")).toBe(true);
    expect(element.getCardSize()).toBe(10);
  });

  it("keeps a fullscreen card within the dashboard view beside the sidebar (FR-CARD-012)", () => {
    const observers: { callback: () => void; disconnect: ReturnType<typeof vi.fn> }[] = [];
    vi.stubGlobal("ResizeObserver", class {
      readonly disconnect = vi.fn();
      constructor(readonly callback: () => void) {
        observers.push(this);
      }
      readonly observe = vi.fn();
    });
    const viewport = vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1247);
    let bounds = { left: 256, right: 1247, width: 991 };
    const view = document.createElement("div");
    view.getBoundingClientRect = () => DOMRect.fromRect({ x: bounds.left, y: 0, width: bounds.width, height: 0 });
    document.body.append(view);
    const element = card();
    element.setConfig({ entity: ENTITIES.state, fullscreen: true });
    view.append(element);
    try {
      expect(element.style.getPropertyValue("--appkettle-view-left")).toBe("256px");
      expect(element.style.getPropertyValue("--appkettle-view-right")).toBe("0px");

      bounds = { left: 56, right: 1247, width: 1191 };
      observers[0]?.callback();
      expect(element.style.getPropertyValue("--appkettle-view-left")).toBe("56px");

      bounds = { left: 0, right: 0, width: 0 };
      window.dispatchEvent(new Event("resize"));
      expect(element.style.getPropertyValue("--appkettle-view-left")).toBe("");

      element.setConfig({ entity: ENTITIES.state, fullscreen: false });
      expect(observers[0]?.disconnect).toHaveBeenCalledOnce();
      expect(element.style.getPropertyValue("--appkettle-view-right")).toBe("");

      element.setConfig({ entity: ENTITIES.state, fullscreen: true });
      element.remove();
      expect(observers).toHaveLength(2);
      expect(observers[1]?.disconnect).toHaveBeenCalledOnce();
    } finally {
      view.remove();
      viewport.mockRestore();
      vi.unstubAllGlobals();
    }
  });

});

describe("browsers without container queries (NFR-CARD-005)", () => {
  it("uses the viewport width for a fullscreen auto layout", () => {
    expect(STYLE).toMatch(
      /@supports not \(container-type:inline-size\) \{\s*@media \(min-width:560px\) \{\s*:host\(\[fullscreen\]:not\(\[layout="vertical"\]\)\) \.telemetry/,
    );
  });

  it("gives the divider a theme color before color-mix()", () => {
    expect(STYLE).toMatch(/background:var\(--divider-color,#49515d\);\s*background:color-mix/);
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
    const failed = deferred<unknown>();
    const current = hass();
    current.callWS = vi.fn<HomeAssistant["callWS"]>().mockResolvedValue(registry())
      .mockReturnValueOnce(failed.promise)
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce([{ entity_id: "sensor.other", platform: "appkettle" }, 1]);
    const element = card();
    element.setConfig({ entity: ENTITIES.state });
    element.hass = current;
    document.body.append(element);
    failed.reject({ code: "unknown_error", message: "Registry unavailable" });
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

  it("preserves an unchanged registry failure notice across retries", async () => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const current = hass();
    current.callWS = vi.fn().mockRejectedValue({
      code: "unknown_error",
      message: "Registry unavailable",
    });
    const element = card();
    element.setConfig({ entity: ENTITIES.state });
    element.hass = current;
    document.body.append(element);
    await vi.advanceTimersByTimeAsync(0);

    const root = element.shadowRoot;
    const notice = root?.querySelector("[role=alert]");
    if (root === null || notice === null || notice === undefined) {
      throw new TypeError("Registry failure notice missing");
    }
    const observer = new MutationObserver(() => undefined);
    observer.observe(root, { childList: true, subtree: true });

    await vi.advanceTimersByTimeAsync(RESOLVE_RETRY_MS);

    expect(root.querySelector("[role=alert]")).toBe(notice);
    expect(notice.textContent).toBe("Registry unavailable");
    expect(observer.takeRecords()).toHaveLength(0);
    observer.disconnect();
    element.remove();
  });

  it("localizes locally generated registry failures but preserves backend messages", async () => {
    const invalid = hass(states(), "de-DE");
    invalid.callWS = vi.fn().mockResolvedValue([{ entity_id: ENTITIES.state, platform: "other" }]);
    const first = await mounted(invalid);
    expect(first.root.querySelector("[role=alert]")?.textContent)
      .toBe(`${ENTITIES.state} ist keine AppKettle-Entität`);

    const backend = hass(states(), "de-DE");
    backend.callWS = vi.fn().mockRejectedValue({ code: "unknown_error", message: "Backend message" });
    const second = await mounted(backend);
    expect(second.root.querySelector("[role=alert]")?.textContent).toBe("Backend message");
  });

  it("refreshes renamed bindings and revalidates the action if the old ID is reused before notification", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const connection = socket();
    const h = hass(states(), "en", connection);
    const { element, root } = await mounted(h);
    const renamed = "button.test_kettle_new_stop";
    h.states = { ...h.states, [renamed]: { state: "unknown", attributes: {} } };
    h.callWS = vi.fn().mockResolvedValue(registry().flatMap((entry) => entry.entity_id === ENTITIES.stop ? [
      { ...entry, entity_id: renamed },
      { ...entry, id: "another-id", device_id: "another-device", config_entry_id: "entry-2" },
    ] : [entry]));
    const stop = button(root, "[data-action=stop]");
    stop.click();
    await flush();
    expect(h.callService).not.toHaveBeenCalled();
    expect(root.querySelector(".error")?.textContent).toContain("entity mapping changed");

    connection.emit("entity_registry_updated");
    await flush();
    expect(button(root, "[data-action=stop]")).toBe(stop);
    stop.click();
    await flush();
    expect(h.callService).toHaveBeenCalledExactlyOnceWith("button", "press", { entity_id: renamed });

    connection.connected = false;
    connection.emit("disconnected");
    expect(stop.disabled).toBe(true);
    connection.connected = true;
    connection.emit("ready");
    await flush();
    expect(stop.disabled).toBe(false);
    expect(h.callWS).toHaveBeenCalledTimes(4);
    element.remove();
    expect(connection.unsubscribe).toHaveBeenCalledOnce();
    connection.emit("entity_registry_updated");
    expect(h.callWS).toHaveBeenCalledTimes(4);
  });

  it("releases the registry subscription if the card is removed before it is established", async () => {
    const connection = socket();
    const subscription = deferred<() => Promise<void>>();
    connection.subscribeEvents = vi.fn(() => subscription.promise);
    const { element } = await mounted(hass(states(), "en", connection));
    element.remove();
    const unsubscribe = vi.fn(() => Promise.resolve());
    subscription.resolve(unsubscribe);
    await flush();
    expect(unsubscribe).toHaveBeenCalledOnce();
  });

  it("refreshes bindings after a failed registry subscription recovers", async () => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const connection = socket();
    const failure = deferred<() => Promise<void>>();
    let notify = (): void => undefined;
    connection.subscribeEvents = vi.fn<HomeAssistant["connection"]["subscribeEvents"]>()
      .mockReturnValueOnce(failure.promise)
      .mockImplementation((listener) => {
        notify = listener;
        return Promise.resolve(vi.fn(() => Promise.resolve()));
      });
    const current = hass(states(), "en", connection);
    const renamedStop = "button.test_kettle_new_stop";
    const updatedRegistry = registry().map((entry) => entry.entity_id === ENTITIES.stop
      ? { ...entry, entity_id: renamedStop }
      : entry);
    current.callWS = vi.fn<HomeAssistant["callWS"]>()
      .mockResolvedValueOnce(registry())
      .mockResolvedValue(updatedRegistry);
    const element = card();
    element.setConfig({ entity: ENTITIES.state });
    element.hass = current;
    document.body.append(element);
    await vi.advanceTimersByTimeAsync(0);
    expect(current.callWS).toHaveBeenCalledOnce();

    const { [ENTITIES.stop]: stopState, ...otherStates } = current.states;
    current.states = { ...otherStates, [renamedStop]: stopState };
    failure.reject(new Error("Subscription unavailable"));
    await vi.advanceTimersByTimeAsync(0);
    expect(connection.subscribeEvents).toHaveBeenCalledOnce();

    await vi.advanceTimersByTimeAsync(RESOLVE_RETRY_MS - 1);
    expect(connection.subscribeEvents).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(1);
    expect(connection.subscribeEvents).toHaveBeenCalledTimes(2);
    expect(current.callWS).toHaveBeenCalledTimes(2);
    const root = element.shadowRoot;
    if (root === null) {
      throw new TypeError("no shadow root");
    }
    button(root, "[data-action=stop]").click();
    await vi.advanceTimersByTimeAsync(0);
    expect(current.callService).toHaveBeenCalledExactlyOnceWith(
      "button",
      "press",
      { entity_id: renamedStop },
    );

    notify();
    await vi.advanceTimersByTimeAsync(0);
    expect(current.callWS).toHaveBeenCalledTimes(4);
    element.remove();
  });

  it("retries a failed registry subscription immediately after reconnect", async () => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const connection = socket();
    const failure = deferred<() => Promise<void>>();
    connection.subscribeEvents = vi.fn<HomeAssistant["connection"]["subscribeEvents"]>()
      .mockReturnValueOnce(failure.promise)
      .mockResolvedValue(vi.fn(() => Promise.resolve()));
    const current = hass(states(), "en", connection);
    const element = card();
    element.setConfig({ entity: ENTITIES.state });
    element.hass = current;
    document.body.append(element);
    await vi.advanceTimersByTimeAsync(0);
    connection.connected = false;
    connection.emit("disconnected");
    failure.reject(new Error("Connection lost"));
    await vi.advanceTimersByTimeAsync(0);
    expect(connection.subscribeEvents).toHaveBeenCalledOnce();

    connection.connected = true;
    connection.emit("ready");
    await vi.advanceTimersByTimeAsync(0);
    expect(connection.subscribeEvents).toHaveBeenCalledTimes(2);
    element.remove();
  });

  it("refreshes again if a registry update arrives during discovery", async () => {
    const connection = socket();
    const lookup = deferred<unknown>();
    const h = hass(states(), "en", connection);
    h.callWS = vi.fn().mockReturnValueOnce(lookup.promise).mockResolvedValue(registry());
    const element = card();
    element.setConfig({ entity: ENTITIES.state });
    element.hass = h;
    document.body.append(element);
    connection.emit("entity_registry_updated");
    lookup.resolve([]);
    await flush();
    expect(h.callWS).toHaveBeenCalledTimes(2);
    expect(element.shadowRoot?.querySelector(".center")?.textContent).toBe("Ready");
  });

  it("keeps telemetry and command gates current when only the options change", async () => {
    const { element, root, hass: current } = await mounted(hass(states({ state: "heating" })));
    element.setConfig({ entity: ENTITIES.state, fullscreen: true });
    expect(root.querySelector(".volume")?.textContent).toBe("1000 ml");
    expect(root.querySelector(".remaining-time span")?.textContent).toBe("01:05");
    expect(button(root, "[data-action=boil]").disabled).toBe(true);
    expect(current.callWS).toHaveBeenCalledOnce();
  });

  it("reconciles focused sliders with Home Assistant updates when the user is not editing", async () => {
    const { element, root, hass: current } = await mounted();
    const target = query(root, "input[data-setting=target]", HTMLInputElement);
    target.focus();
    current.states = states({ target: "95" });
    element.hass = current;
    expect(root.activeElement).toBe(target);
    expect(target.value).toBe("95");
    expect(target.closest(".setting")?.querySelector("output")?.textContent).toBe("95 °C");

    const duration = query(root, "input[data-setting=duration]", HTMLInputElement);
    duration.focus();
    current.states = states({ target: "95", duration: "15" });
    element.hass = current;
    expect(root.activeElement).toBe(duration);
    expect(duration.value).toBe("15");
    expect(duration.closest(".setting")?.querySelector("output")?.textContent).toBe("15 min");
  });

  it("preserves a slider draft during editing and reconciles it when editing ends", async () => {
    const { element, root, hass: current } = await mounted();
    const target = query(root, "input[data-setting=target]", HTMLInputElement);
    target.focus();
    target.value = "90";
    target.dispatchEvent(new Event("input"));

    current.states = states({ target: "95" });
    element.hass = current;
    expect(root.activeElement).toBe(target);
    expect(target.value).toBe("90");
    expect(target.closest(".setting")?.querySelector("output")?.textContent).toBe("90 °C");

    target.dispatchEvent(new Event("blur"));
    expect(target.value).toBe("95");
    expect(target.closest(".setting")?.querySelector("output")?.textContent).toBe("95 °C");
  });

  it("preserves the view and active slider draft when fullscreen changes", async () => {
    const { element, root, hass: current } = await mounted();
    const target = query(root, "input[data-setting=target]", HTMLInputElement);
    target.value = "90";
    target.dispatchEvent(new Event("input"));
    current.states = states({ target: "95" });

    element.setConfig({ entity: ENTITIES.state, fullscreen: true });

    const refreshed = query(root, "input[data-setting=target]", HTMLInputElement);
    expect(refreshed).toBe(target);
    expect(refreshed.value).toBe("90");
    expect(refreshed.closest(".setting")?.querySelector("output")?.textContent).toBe("90 °C");
    expect(element.hasAttribute("fullscreen")).toBe(true);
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
    expect(root.querySelector(".remaining-time ha-icon")?.getAttribute("icon")).toBe("mdi:clock-outline");
  });

  it.each([
    ["en", "Black and herbal tea · 100 °C"],
    ["de-DE", "Schwarztee und Kräutertee · 100 °C"],
  ])("includes the visible Max label in the accessible name (%s)", async (locale, description) => {
    const { root } = await mounted(hass(states(), locale));
    const max = button(root, "[data-preset=target][data-value='100']");
    expect(max.textContent).toBe("Max");
    expect(max.getAttribute("aria-label")).toBe(`Max · ${description}`);
    expect(max.title).toBe(`Max · ${description}`);
  });

  it("flashes the volume and disables the full boil above the water limit (FR-CARD-015)", async () => {
    const { root } = await mounted(hass(states({ target: "100", waterLimit: "on" }), "de-DE"));
    const metric = root.querySelector(".volume");
    expect(metric?.classList.contains("over-limit")).toBe(true);
    expect(metric?.getAttribute("aria-label")).toBe(
      "Wasser über der Kochgrenze von 1600 ml; Kochen auf 100 °C ist gesperrt",
    );
    expect(button(root, "[data-preset=target][data-value='100']").disabled).toBe(true);
    expect(button(root, "[data-preset=target][data-value='90']").disabled).toBe(false);
    expect(button(root, "[data-action=boil]").disabled).toBe(true);
    expect(button(root, "[data-action=warm]").disabled).toBe(false);
    expect(button(root, "[data-action=stop]").disabled).toBe(false);
  });

  it("restores the volume label when the water is within the limit", async () => {
    const { root, element, hass: h } = await mounted(hass(states({ waterLimit: "on" })));
    h.states = states();
    element.hass = h;
    const metric = root.querySelector(".volume");
    expect(metric?.classList.contains("over-limit")).toBe(false);
    expect(metric?.getAttribute("aria-label")).toBe("Water volume");
    expect(button(root, "[data-preset=target][data-value='100']").disabled).toBe(false);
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

  it("shows the keep-warm seconds as mm:ss", async () => {
    const { root } = await mounted(hass(states({ state: "keep_warm", remainingSeconds: 179 })));
    expect(root.querySelector(".remaining-time span")?.textContent).toBe("02:59");
    expect(root.querySelector(".remaining-time ha-icon")?.getAttribute("icon")).toBe("mdi:timer-sand");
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

  it("dims cached telemetry during a short Home Assistant reconnect", async () => {
    vi.useFakeTimers();
    const connection = socket();
    const { root } = await mountedWithFakeTimers(hass(states({ state: "heating" }), "en", connection));
    const haCard = query(root, "ha-card", HTMLElement);

    connection.connected = false;
    connection.emit("disconnected");
    expect(root.querySelector(".center")?.textContent).toBe("Heating");
    expect(root.querySelector(".volume")?.textContent).toBe("1000 ml");
    expect(haCard.classList.contains("reconnecting")).toBe(true);
    expect(haCard.getAttribute("aria-busy")).toBe("true");
    expect(haCard.title).toContain("Reconnecting");
    expect(button(root, "[data-action=stop]").disabled).toBe(true);
    expect(query(root, "input[data-setting=target]", HTMLInputElement).disabled).toBe(true);

    await vi.advanceTimersByTimeAsync(RECONNECT_GRACE_MS - 1);
    connection.connected = true;
    connection.emit("ready");
    await vi.advanceTimersByTimeAsync(RECONNECT_GRACE_MS);
    expect(root.querySelector(".center")?.textContent).toBe("Heating");
    expect(haCard.classList.contains("reconnecting")).toBe(false);
    expect(haCard.hasAttribute("aria-busy")).toBe(false);
    expect(button(root, "[data-action=stop]").disabled).toBe(false);
  });

  it("clears cached telemetry when the Home Assistant connection stays down", async () => {
    vi.useFakeTimers();
    const connection = socket();
    const { root, hass: current } = await mountedWithFakeTimers(hass(states({ state: "heating" }), "en", connection));

    connection.connected = false;
    connection.emit("disconnected");
    await vi.advanceTimersByTimeAsync(RECONNECT_GRACE_MS - 1);
    expect(root.querySelector(".center")?.textContent).toBe("Heating");
    await vi.advanceTimersByTimeAsync(1);
    expect(root.querySelector(".center")?.textContent).toBe("Disconnected");
    expect(root.querySelector(".volume")?.textContent).toBe("No data");
    expect(root.querySelector(".current-temperature")?.textContent).toBe("No data");
    expect(query(root, "ha-card", HTMLElement).classList.contains("reconnecting")).toBe(false);
    expect(button(root, "[data-action=stop]").disabled).toBe(true);

    connection.connected = true;
    connection.emit("ready");
    await vi.advanceTimersByTimeAsync(0);
    expect(root.querySelector(".center")?.textContent).toBe("Heating");
    expect(current.callWS).toHaveBeenCalledTimes(2);
  });

  it("marks cached telemetry immediately when reattached while Home Assistant is offline", async () => {
    vi.useFakeTimers();
    const connection = socket();
    const { element, root } = await mountedWithFakeTimers(hass(states({ state: "heating" }), "en", connection));

    element.remove();
    connection.connected = false;
    document.body.append(element);
    expect(query(root, "ha-card", HTMLElement).classList.contains("reconnecting")).toBe(true);
    expect(button(root, "[data-action=stop]").disabled).toBe(true);
    await vi.advanceTimersByTimeAsync(RECONNECT_GRACE_MS);
    expect(root.querySelector(".center")?.textContent).toBe("Disconnected");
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
    await flush();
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

  it("does not rewrite unchanged alert and setting live-region text on refresh", async () => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const mounting = mounted();
    await vi.advanceTimersByTimeAsync(0);
    const { element, root, hass: current } = await mounting;
    current.callService = vi.fn(() => Promise.reject(new Error("denied")));
    button(root, "[data-action=stop]").click();
    await vi.advanceTimersByTimeAsync(0);

    const alert = root.querySelector("[role=alert]");
    const output = root.querySelector("output");
    if (alert === null || output === null) {
      throw new TypeError("Live region missing");
    }
    const observer = new MutationObserver(() => undefined);
    observer.observe(alert, { childList: true, characterData: true, subtree: true });
    observer.observe(output, { childList: true, characterData: true, subtree: true });

    current.states = { ...current.states };
    element.hass = current;
    expect(observer.takeRecords()).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(REFRESH_MS);
    expect(observer.takeRecords()).toHaveLength(0);

    observer.disconnect();
    element.remove();
  });

  it("preserves an unchanged action alert on fullscreen-only configuration updates", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { element, root, hass: current } = await mounted();
    current.callService = vi.fn(() => Promise.reject(new Error("denied")));
    button(root, "[data-action=stop]").click();
    await flush();

    const alert = root.querySelector("[role=alert]");
    if (alert === null) {
      throw new TypeError("Action alert missing");
    }
    const observer = new MutationObserver(() => undefined);
    observer.observe(alert, { childList: true, characterData: true, subtree: true });

    element.setConfig({ entity: ENTITIES.state, fullscreen: true });

    expect(root.querySelector("[role=alert]")).toBe(alert);
    expect(alert.textContent).toBe("Action failed: denied");
    expect(observer.takeRecords()).toHaveLength(0);
    observer.disconnect();
    element.remove();
  });

  it("keeps Stop available while a settings call is pending without sending duplicate Stops", async () => {
    const settings = deferred<unknown>();
    const stopping = deferred<unknown>();
    const { root, hass: h } = await mounted(hass(states({ state: "heating" })));
    h.callService = vi.fn().mockReturnValueOnce(settings.promise).mockReturnValueOnce(stopping.promise);
    button(root, "[data-preset=target][data-value='90']").click();
    await flush();
    const stop = button(root, "[data-action=stop]");
    expect(stop.disabled).toBe(false);
    stop.click();
    expect(stop.disabled).toBe(true);
    stop.click();
    await flush();
    expect(h.callService).toHaveBeenNthCalledWith(2, "button", "press", { entity_id: ENTITIES.stop });
    expect(h.callService).toHaveBeenCalledTimes(2);
    settings.resolve(undefined);
    await flush();
    expect(stop.disabled).toBe(true);
    stopping.resolve(undefined);
    await flush();
    expect(stop.disabled).toBe(false);
  });

  it("does not send a confirmed Start after Stop if Start was still checking the registry", async () => {
    vi.stubGlobal("confirm", vi.fn(() => true));
    const starting = deferred<unknown>();
    const { root, hass: h } = await mounted();
    h.callWS = vi.fn().mockReturnValueOnce(starting.promise).mockResolvedValue(registry());
    button(root, "[data-action=boil]").click();
    button(root, "[data-action=stop]").click();
    await flush();
    starting.resolve(registry());
    await flush();
    expect(h.callService).toHaveBeenCalledExactlyOnceWith("button", "press", { entity_id: ENTITIES.stop });
  });

  it.each([
    ["en", "Check them and confirm again"],
    ["de-DE", "Bitte prüfen und erneut bestätigen"],
  ])("localizes the fresh-confirmation error (%s) if settings change during verification", async (locale, message) => {
    vi.stubGlobal("confirm", vi.fn(() => true));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const lookup = deferred<unknown>();
    const current = hass(states(), locale);
    const { element, root, hass: h } = await mounted(current);
    h.callWS = vi.fn(() => lookup.promise);
    button(root, "[data-action=boil]").click();
    h.states = states({ target: "95" });
    element.hass = h;
    lookup.resolve(registry());
    await flush();
    expect(h.callService).not.toHaveBeenCalled();
    expect(root.querySelector(".error")?.textContent).toContain(message);
  });

  it("localizes a sendAction validation error after the setting becomes unavailable", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const lookup = deferred<unknown>();
    const current = hass(states(), "de-DE");
    const { root, hass: h } = await mounted(current);
    h.callWS = vi.fn(() => lookup.promise);
    const input = query(root, "input[data-setting=target]", HTMLInputElement);
    input.value = "90";
    input.dispatchEvent(new Event("input"));
    input.dispatchEvent(new Event("change"));
    h.states = states({ target: "unknown" });
    lookup.resolve(registry());
    await flush();
    expect(h.callService).not.toHaveBeenCalled();
    expect(root.querySelector(".error")?.textContent)
      .toBe("Aktion fehlgeschlagen: Einstellung ungültig oder nicht verfügbar: Zieltemperatur");
  });

  it("does not dispatch an action whose registry lookup finished after reconfiguration", async () => {
    const lookup = deferred<unknown>();
    const { element, root, hass: h } = await mounted();
    h.callWS = vi.fn().mockReturnValueOnce(lookup.promise).mockResolvedValue(registry());
    button(root, "[data-action=stop]").click();
    element.setConfig({ entity: ENTITIES.temperature });
    lookup.resolve(registry());
    await flush();
    expect(h.callService).not.toHaveBeenCalled();
    expect(button(root, "[data-action=stop]").disabled).toBe(false);
  });

  it.each(["fullscreen", "language", "entity"])("handles an action error after changing %s", async (change) => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const pending = deferred<unknown>();
    const { element, root, hass: h } = await mounted();
    h.callService = vi.fn(() => pending.promise);
    button(root, "[data-action=stop]").click();
    await flush();
    if (change === "language") {
      element.hass = { ...h, locale: { language: "de" } };
    } else {
      element.setConfig({ entity: change === "entity" ? ENTITIES.temperature : ENTITIES.state, fullscreen: true });
    }
    pending.reject({ code: "denied", message: "Not authorized" });
    await flush();
    expect(root.querySelector(".error:not([hidden])")?.textContent).toBe(
      change === "entity" ? undefined : `${change === "language" ? "Aktion fehlgeschlagen" : "Action failed"}: Not authorized`,
    );
  });

  it("keeps the range focused during a request without taking back focus if the user moves it", async () => {
    const pending = deferred<unknown>();
    const { root, hass: h } = await mounted();
    h.callService = vi.fn(() => pending.promise);
    const input = query(root, "input[data-setting=target]", HTMLInputElement);
    input.focus();
    input.value = "81";
    input.dispatchEvent(new Event("change"));
    expect(input.disabled).toBe(false);
    expect(root.activeElement).toBe(input);
    const arrow = new KeyboardEvent("keydown", { key: "ArrowRight", cancelable: true });
    input.dispatchEvent(arrow);
    expect(arrow.defaultPrevented).toBe(true);
    const stop = button(root, "[data-action=stop]");
    stop.focus();
    pending.resolve(undefined);
    await flush();
    expect(root.activeElement).toBe(stop);
    expect(input.hasAttribute("aria-disabled")).toBe(false);
    expect(h.callService).toHaveBeenCalledExactlyOnceWith("number", "set_value", { entity_id: ENTITIES.target, value: 81 });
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
    await expect(sendAction(hass(), ENTITIES, key, value)).rejects.toMatchObject({ key: "invalidSetting" });
  });

  it("rejects settings and commands that are unavailable", async () => {
    await expect(sendAction(hass(states({ target: "unknown" })), ENTITIES, "target", 80))
      .rejects.toMatchObject({ key: "invalidSetting" });
    await expect(sendAction(hass(states({ state: "keep_warm" })), ENTITIES, "duration", 5))
      .rejects.toMatchObject({ key: "durationLocked" });
    await expect(sendAction(hass(states({ state: "heating" })), ENTITIES, "boil"))
      .rejects.toMatchObject({ key: "commandUnavailable" });
    await expect(sendAction(hass(), {}, "stop")).rejects.toMatchObject({ key: "commandUnavailable" });
    await expect(sendAction(hass(), {}, "target", 80)).rejects.toMatchObject({ key: "invalidSetting" });
  });
});
