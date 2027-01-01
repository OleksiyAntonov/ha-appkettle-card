// SPDX-FileCopyrightText: 2026 Oleksiy Antonov
// SPDX-License-Identifier: Apache-2.0
// AppKettle Lovelace card: kettle artwork with water level and thermometer,
// boil settings and confirmed commands for one AppKettle device.

import { KETTLE_IMAGE, VIEW_BOX, WATER_SCALE, WINDOW, WINDOW_PATH } from "./artwork";
import { EntityResolutionError, PLATFORM, type RegistryEntry, type ResolvedKettle, resolveEntities } from "./entities";
import { formatError, type Language, language, LocalizedError, type Texts, texts } from "./i18n";
import {
  type CommandKey,
  type Entities,
  model,
  type Model,
  SETTINGS,
  type SettingKey,
  type States,
  waterLevel,
} from "./model";
import { STYLE } from "./styles";

export const CARD_TYPE = "appkettle-card";
export const REFRESH_MS = 30000;
export const RESOLVE_RETRY_MS = 5000;
// FR-CARD-003: a short Home Assistant reconnect keeps dimmed values instead of flashing "Disconnected".
export const RECONNECT_GRACE_MS = 5000;

export type CardLayout = "auto" | "vertical" | "horizontal";

export interface AppKettleCardConfig {
  type: string;
  entity: string;
  fullscreen: boolean;
  layout: CardLayout;
}

type ConnectionEvent = "ready" | "disconnected";
type Unsubscribe = () => Promise<void>;

// Entity registry display entries that Home Assistant keeps in `hass.entities`.
export interface DisplayEntity {
  entity_id: string;
  device_id?: string | null;
  platform?: string;
  translation_key?: string | null;
}

export interface HomeAssistant {
  states: States;
  entities?: Readonly<Record<string, DisplayEntity>>;
  language?: string;
  locale?: { language?: string };
  connection: {
    connected: boolean;
    addEventListener: (event: ConnectionEvent, listener: () => void) => void;
    removeEventListener: (event: ConnectionEvent, listener: () => void) => void;
    subscribeEvents: (listener: () => void, event: string) => Promise<Unsubscribe>;
  };
  callService: (domain: string, service: string, data: Record<string, unknown>) => Promise<unknown>;
  callWS: (message: { type: string }) => Promise<unknown>;
}

interface CustomCardEntry {
  type: string;
  name: string;
  description: string;
}

interface HomeAssistantFormSchemaEntry {
  name: string;
  selector: Record<string, unknown>;
}

interface HomeAssistantFormElement extends HTMLElement {
  hass: HomeAssistant;
  data: Record<string, unknown>;
  schema: HomeAssistantFormSchemaEntry[];
  computeLabel: (schema: HomeAssistantFormSchemaEntry) => string;
  computeHelper: (schema: HomeAssistantFormSchemaEntry) => string;
}

type EditorField = "device" | "fullscreen" | "layout";

declare global {
  interface Window {
    customCards?: CustomCardEntry[];
  }
}

const PRESETS: Readonly<Record<SettingKey, readonly (readonly [number, string?, string?])[]>> = {
  target: [
    [70, "leaf", "greenTea"],
    [80, "tea-outline", "whiteTea"],
    [90, "coffee", "coffee"],
    [100, "tea", "blackTea"],
  ],
  duration: [[0], [5], [15], [30]],
};

const COMMANDS: readonly (readonly [CommandKey, string])[] = [
  ["boil", "fire"],
  ["stop", "stop"],
  ["warm", "heat-wave"],
];

const SVG_NS = "http://www.w3.org/2000/svg";
const RANGE_KEYS = new Set(["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isRegistryEntry(value: unknown): value is RegistryEntry {
  return isRecord(value) && typeof value.entity_id === "string" && typeof value.platform === "string";
}

async function readRegistry(hass: HomeAssistant): Promise<RegistryEntry[]> {
  const entries = await hass.callWS({ type: "config/entity_registry/list" });
  if (!Array.isArray(entries)) {
    throw new EntityResolutionError("invalidRegistry");
  }
  return entries.filter(isRegistryEntry);
}

function isSetting(key: string | undefined): key is SettingKey {
  return key === "target" || key === "duration";
}

function isCommand(key: string | undefined): key is CommandKey {
  return key === "boil" || key === "warm" || key === "stop";
}

// FR-CARD-016: the kettle's status sensor stands for the kettle; another
// entity of the same AppKettle device is the fallback.
function hassLanguage(hass: HomeAssistant): Language {
  return language(hass.locale?.language ?? hass.language);
}

export function kettleEntity(hass: HomeAssistant | undefined, deviceId?: string): string | undefined {
  const candidates = Object.values(hass?.entities ?? {})
    .filter((entry) =>
      entry.platform === PLATFORM &&
      typeof entry.device_id === "string" &&
      (deviceId === undefined || entry.device_id === deviceId))
    .sort((a, b) => a.entity_id.localeCompare(b.entity_id));
  const status = candidates.find((entry) => entry.translation_key === "state" && entry.entity_id.startsWith("sensor."));
  return (status ?? candidates[0])?.entity_id;
}

// FR-CARD-002: reject configurations Home Assistant cannot render.
export function validateConfig(config: unknown): AppKettleCardConfig {
  if (!isRecord(config)) {
    throw new Error("Invalid configuration");
  }
  const { type, entity, fullscreen } = config;
  const layout = config.layout ?? "auto";
  if (typeof entity !== "string" || !/^[a-z_]+\.[a-z0-9_]+$/.test(entity)) {
    throw new Error("Set 'entity' to an AppKettle entity ID");
  }
  if (fullscreen !== undefined && typeof fullscreen !== "boolean") {
    throw new Error("'fullscreen' must be true or false");
  }
  if (layout !== "auto" && layout !== "vertical" && layout !== "horizontal") {
    throw new Error("'layout' must be 'auto', 'vertical' or 'horizontal'");
  }
  return {
    type: typeof type === "string" ? type : `custom:${CARD_TYPE}`,
    entity,
    fullscreen: fullscreen === true,
    layout,
  };
}

// FR-CARD-004, FR-CARD-009: one service call per user action, checked against the current
// model first; the integration enforces its own gates again.
export async function sendAction(
  hass: HomeAssistant,
  entities: Entities,
  key: SettingKey | CommandKey,
  value?: number,
): Promise<void> {
  const current = model(hass.states, entities);
  const entityId = entities[key];
  if (isSetting(key)) {
    const { min, max } = SETTINGS[key];
    if (
      entityId === undefined ||
      value === undefined ||
      !Number.isInteger(value) ||
      value < min ||
      value > max ||
      current[key] === null
    ) {
      throw new LocalizedError("invalidSetting", { setting: key });
    }
    if (key === "duration" && current.durationLocked) {
      throw new LocalizedError("durationLocked");
    }
    await hass.callService("number", "set_value", { entity_id: entityId, value });
    return;
  }
  if (entityId === undefined || !current[key]) {
    throw new LocalizedError("commandUnavailable", { command: key });
  }
  await hass.callService("button", "press", { entity_id: entityId });
}

interface ElementProperties {
  className?: string;
  text?: string;
  attributes?: Record<string, string>;
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  properties?: ElementProperties,
  children?: readonly Node[],
): HTMLElementTagNameMap[K];
// Home Assistant elements such as ha-card and ha-icon are not in the DOM typings.
function element(tag: string, properties?: ElementProperties, children?: readonly Node[]): HTMLElement;
function element(tag: string, properties: ElementProperties = {}, children: readonly Node[] = []): HTMLElement {
  const node = document.createElement(tag);
  if (properties.className !== undefined) {
    node.className = properties.className;
  }
  if (properties.text !== undefined) {
    node.textContent = properties.text;
  }
  for (const [name, value] of Object.entries(properties.attributes ?? {})) {
    node.setAttribute(name, value);
  }
  node.append(...children);
  return node;
}

function icon(name: string): HTMLElement {
  return element("ha-icon", { attributes: { icon: `mdi:${name}`, "aria-hidden": "true" } });
}

function svg(tag: string, attributes: Record<string, string>, children: readonly Node[] = []): SVGElement {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attributes)) {
    node.setAttribute(name, value);
  }
  node.append(...children);
  return node;
}

// Printed window scale of the real kettle, drawn over the water (FR-CARD-007).
function scaleMarks(): SVGElement[] {
  const centre = (WINDOW.left + WINDOW.right) / 2;
  const marks: [number, string, string?][] = [
    [WATER_SCALE.low.y, "0.5L"],
    [WATER_SCALE.middle.y, "1.0L"],
    [WATER_SCALE.high.y, "1.7L", "MAX"],
  ];
  return marks.flatMap(([y, label, above]) => {
    const text = (dy: number, value: string): SVGElement => {
      const node = svg("text", { x: String(centre), y: String(y + dy) });
      node.textContent = value;
      return node;
    };
    const line = svg("line", { x1: String(centre - 22), x2: String(centre + 22), y1: String(y), y2: String(y) });
    return above === undefined ? [line, text(22, label)] : [text(-8, above), line, text(22, label)];
  });
}

interface View {
  card: HTMLElement;
  volume: HTMLElement;
  volumeMetric: HTMLElement;
  status: HTMLElement;
  statusText: HTMLElement;
  time: HTMLElement;
  timeIcon: HTMLElement;
  timeValue: HTMLElement;
  temperature: HTMLElement;
  water: SVGElement;
  mercury: HTMLElement;
  mark: HTMLElement;
  markText: HTMLElement;
  inputs: HTMLInputElement[];
  outputs: Partial<Record<SettingKey, HTMLOutputElement>>;
  presets: HTMLButtonElement[];
  actions: HTMLButtonElement[];
  error: HTMLElement;
}

export class AppKettleCard extends HTMLElement {
  #config?: AppKettleCardConfig;
  #hass?: HomeAssistant;
  #kettle: ResolvedKettle | undefined;
  #identity: ResolvedKettle["identity"] | undefined;
  #resolveError: { error: unknown } | undefined;
  #registryRequest: symbol | undefined;
  #registryVersion = 0;
  #resolvedVersion = -1;
  #retryTimer: ReturnType<typeof setTimeout> | undefined;
  #subscriptionRetryTimer: ReturnType<typeof setTimeout> | undefined;
  #unwatchRegistry: (() => void) | undefined;
  #language?: Language;
  #view: View | undefined;
  #operations = { control: false, stop: false, stopCount: 0 };
  #actionError: { error: unknown } | undefined;
  #editingSettings = new Map<SettingKey, symbol>();
  #timer: ReturnType<typeof setInterval> | undefined;
  #graceTimer: ReturnType<typeof setTimeout> | undefined;
  #graceExpired = false;
  #viewObserver: ResizeObserver | undefined;
  readonly #onViewResize = (): void => {
    this.#applyViewBounds();
  };
  readonly #root: ShadowRoot;

  constructor() {
    super();
    this.#root = this.attachShadow({ mode: "open" });
  }

  static getConfigElement(): HTMLElement {
    return document.createElement(`${CARD_TYPE}-editor`);
  }

  static getStubConfig(hass?: HomeAssistant): Record<string, unknown> {
    return { type: `custom:${CARD_TYPE}`, entity: kettleEntity(hass) ?? "", layout: "auto" };
  }

  setConfig(config: unknown): void {
    const next = validateConfig(config);
    const entityChanged = next.entity !== this.#config?.entity;
    if (entityChanged) {
      this.#cancelResolution();
      this.#kettle = undefined;
      this.#identity = undefined;
      this.#resolveError = undefined;
      this.#resetActions();
    }
    this.#config = next;
    this.toggleAttribute("fullscreen", next.fullscreen);
    this.#trackViewBounds();
    if (next.layout === "auto") {
      this.removeAttribute("layout");
    } else {
      this.setAttribute("layout", next.layout);
    }
    if (entityChanged) {
      this.#render();
    }
    this.#update();
    void this.#resolve();
  }

  set hass(hass: HomeAssistant) {
    const connectionChanged = this.#hass?.connection !== hass.connection;
    if (connectionChanged) {
      this.#stopWatchingRegistry();
      this.#cancelResolution();
      this.#resetGrace();
      this.#kettle = undefined;
      this.#resolveError = undefined;
      this.#resetActions();
    }
    this.#hass = hass;
    const next = hassLanguage(hass);
    if (next !== this.#language || connectionChanged) {
      this.#language = next;
      this.#render();
    }
    this.#watchRegistry();
    void this.#resolve();
    this.#update();
  }

  getCardSize(): number {
    return 10;
  }

  connectedCallback(): void {
    this.#timer ??= setInterval(() => {
      this.#update();
    }, REFRESH_MS);
    this.#watchRegistry();
    this.#trackViewBounds();
    this.#update();
    void this.#resolve();
  }

  disconnectedCallback(): void {
    clearInterval(this.#timer);
    this.#timer = undefined;
    this.#untrackViewBounds();
    this.#resetGrace();
    this.#stopWatchingRegistry();
    this.#cancelResolution();
    this.#resetActions();
  }

  // FR-CARD-012: a fixed fullscreen card spans the dashboard view, not the
  // viewport, so a docked Home Assistant sidebar does not cover it.
  #viewContainer(): Element | undefined {
    const root = this.getRootNode();
    return this.parentElement ?? (root instanceof ShadowRoot ? root.host : undefined);
  }

  #trackViewBounds(): void {
    const container = this.#config?.fullscreen && this.isConnected ? this.#viewContainer() : undefined;
    if (!container) {
      this.#untrackViewBounds();
      return;
    }
    if (!this.#viewObserver && typeof ResizeObserver === "function") {
      this.#viewObserver = new ResizeObserver(this.#onViewResize);
      this.#viewObserver.observe(container);
      window.addEventListener("resize", this.#onViewResize);
    }
    this.#applyViewBounds();
  }

  #untrackViewBounds(): void {
    if (this.#viewObserver) {
      this.#viewObserver.disconnect();
      this.#viewObserver = undefined;
      window.removeEventListener("resize", this.#onViewResize);
    }
    this.style.removeProperty("--appkettle-view-left");
    this.style.removeProperty("--appkettle-view-right");
  }

  #applyViewBounds(): void {
    const bounds = this.#viewContainer()?.getBoundingClientRect();
    if (!bounds || bounds.width <= 0) {
      this.style.removeProperty("--appkettle-view-left");
      this.style.removeProperty("--appkettle-view-right");
      return;
    }
    const viewport = document.documentElement.clientWidth;
    this.style.setProperty("--appkettle-view-left", `${String(Math.max(0, Math.round(bounds.left)))}px`);
    this.style.setProperty("--appkettle-view-right", `${String(Math.max(0, Math.round(viewport - bounds.right)))}px`);
  }

  #resetActions(): void {
    this.#operations = { control: false, stop: false, stopCount: 0 };
    this.#actionError = undefined;
    this.#editingSettings.clear();
  }

  #resetGrace(): void {
    clearTimeout(this.#graceTimer);
    this.#graceTimer = undefined;
    this.#graceExpired = false;
  }

  // True while a Home Assistant disconnection is still within the grace period.
  #reconnecting(online: boolean): boolean {
    if (online) {
      this.#resetGrace();
      return false;
    }
    if (this.#graceTimer === undefined && !this.#graceExpired) {
      this.#graceTimer = setTimeout(() => {
        this.#graceTimer = undefined;
        this.#graceExpired = true;
        this.#update();
      }, RECONNECT_GRACE_MS);
    }
    return !this.#graceExpired;
  }

  #cancelResolution(): void {
    ++this.#registryVersion;
    this.#registryRequest = undefined;
    clearTimeout(this.#retryTimer);
    this.#retryTimer = undefined;
  }

  #stopWatchingRegistry(): void {
    clearTimeout(this.#subscriptionRetryTimer);
    this.#subscriptionRetryTimer = undefined;
    this.#unwatchRegistry?.();
    this.#unwatchRegistry = undefined;
  }

  #watchRegistry(): void {
    const connection = this.#hass?.connection;
    if (!this.isConnected || connection === undefined || this.#unwatchRegistry !== undefined) {
      return;
    }
    let active = true;
    let unsubscribe: Unsubscribe | undefined;
    let subscriptionRequest: symbol | undefined;
    let subscriptionFailed = false;
    const release = (stop: Unsubscribe): void => {
      void stop().catch((error: unknown) => { console.error("AppKettle registry unsubscribe failed", error); });
    };
    const subscribe = (): void => {
      if (!active || !connection.connected || unsubscribe !== undefined || subscriptionRequest !== undefined) {
        return;
      }
      const request = Symbol();
      subscriptionRequest = request;
      void connection.subscribeEvents(refresh, "entity_registry_updated").then((stop) => {
        if (active && subscriptionRequest === request) {
          subscriptionRequest = undefined;
          unsubscribe = stop;
          if (subscriptionFailed) {
            subscriptionFailed = false;
            refresh();
          }
        } else {
          release(stop);
        }
      }).catch((error: unknown) => {
        if (!active || subscriptionRequest !== request) {
          return;
        }
        subscriptionRequest = undefined;
        subscriptionFailed = true;
        console.error("AppKettle registry subscription failed", error);
        if (connection.connected) {
          clearTimeout(this.#subscriptionRetryTimer);
          this.#subscriptionRetryTimer = setTimeout(() => {
            this.#subscriptionRetryTimer = undefined;
            subscribe();
          }, RESOLVE_RETRY_MS);
        }
      });
    };
    const refresh = (): void => {
      if (active) {
        ++this.#registryVersion;
        void this.#resolve();
        this.#update();
      }
    };
    const ready = (): void => {
      refresh();
      clearTimeout(this.#subscriptionRetryTimer);
      this.#subscriptionRetryTimer = undefined;
      subscribe();
    };
    const disconnected = (): void => {
      this.#cancelResolution();
      clearTimeout(this.#subscriptionRetryTimer);
      this.#subscriptionRetryTimer = undefined;
      this.#update();
    };
    connection.addEventListener("ready", ready);
    connection.addEventListener("disconnected", disconnected);
    this.#unwatchRegistry = () => {
      active = false;
      connection.removeEventListener("ready", ready);
      connection.removeEventListener("disconnected", disconnected);
      clearTimeout(this.#subscriptionRetryTimer);
      this.#subscriptionRetryTimer = undefined;
      if (unsubscribe !== undefined) {
        release(unsubscribe);
      }
    };
    subscribe();
  }

  get #texts(): Texts {
    return texts(this.#language ?? "en");
  }

  // FR-CARD-010: only the current request can update the card or schedule a retry.
  async #resolve(): Promise<void> {
    const hass = this.#hass;
    const config = this.#config;
    if (
      !this.isConnected ||
      hass === undefined ||
      !hass.connection.connected ||
      config === undefined ||
      this.#resolvedVersion === this.#registryVersion ||
      this.#registryRequest !== undefined ||
      this.#retryTimer !== undefined
    ) {
      return;
    }
    const request = Symbol();
    const version = this.#registryVersion;
    this.#registryRequest = request;
    let result: { kettle: ResolvedKettle } | { error: unknown };
    try {
      result = { kettle: resolveEntities(await readRegistry(hass), config.entity, this.#identity) };
    } catch (error) {
      result = { error };
    }

    if (this.#registryRequest !== request) {
      return;
    }
    this.#registryRequest = undefined;
    if (version !== this.#registryVersion) {
      void this.#resolve();
      return;
    }
    if ("error" in result) {
      console.error("AppKettle entity resolution failed", result.error);
      this.#kettle = undefined;
      this.#resolveError = { error: result.error };
      this.#retryTimer = setTimeout(() => {
        this.#retryTimer = undefined;
        void this.#resolve();
      }, RESOLVE_RETRY_MS);
    } else {
      this.#kettle = result.kettle;
      this.#identity = result.kettle.identity;
      this.#resolvedVersion = version;
      this.#resolveError = undefined;
    }
    if (this.#view === undefined || this.#kettle === undefined) {
      this.#render();
    }
    this.#update();
  }

  // card-mod inserts a <card-mod> element into the shadow root; keep it in place across renders.
  #replaceContent(...nodes: Node[]): void {
    for (const child of [...this.#root.childNodes]) {
      if (!(child instanceof Element && child.localName === "card-mod")) {
        child.remove();
      }
    }
    this.#root.prepend(...nodes);
  }

  #render(): void {
    if (this.#config === undefined || this.#language === undefined) {
      return;
    }
    this.#editingSettings.clear();
    const t = this.#texts;
    if (this.#kettle === undefined) {
      this.#view = undefined;
      const role = this.#resolveError === undefined ? "status" : "alert";
      const text = this.#resolveError === undefined
        ? t.loading
        : formatError(this.#resolveError.error, this.#language ?? "en");
      const existingNotice = this.#root.querySelector(".notice");
      if (existingNotice?.getAttribute("role") === role && existingNotice.textContent === text) {
        return;
      }
      const notice = element("div", {
        className: role === "alert" ? "notice error" : "notice",
        text,
        attributes: { role },
      });
      this.#replaceContent(element("style", { text: STYLE }), element("ha-card", {}, [notice]));
      return;
    }
    const style = element("style", { text: STYLE });
    const volume = element("span");
    const statusText = element("span");
    const status = element("div", { className: "metric center", attributes: { role: "status" } }, [statusText]);
    const timeValue = element("span");
    timeValue.hidden = true;
    const timeIcon = icon("clock-outline");
    const time = element("div", { className: "metric remaining-time" }, [timeIcon, timeValue]);
    const volumeMetric = element(
      "div",
      { className: "metric volume", attributes: { title: t.volume, "aria-label": t.volume } },
      [icon("water"), volume],
    );
    const header = element("header", { className: "telemetry" }, [
      volumeMetric,
      status,
      time,
    ]);

    const water = svg("rect", {
      x: String(WINDOW.left),
      y: String(WINDOW.bottom),
      width: String(WINDOW.right - WINDOW.left),
      height: "0",
      fill: "#239cd3",
      opacity: ".7",
    });
    const overlay = svg(
      "svg",
      { viewBox: `0 0 ${String(VIEW_BOX.width)} ${String(VIEW_BOX.height)}`, "aria-hidden": "true" },
      [
        svg("defs", {}, [svg("clipPath", { id: "window" }, [svg("path", { d: WINDOW_PATH })])]),
        svg("g", { "clip-path": "url(#window)" }, [water]),
        svg("g", { class: "scale" }, scaleMarks()),
      ],
    );
    const imageError = element("p", { className: "error", text: t.image, attributes: { role: "alert" } });
    imageError.hidden = true;
    const image = element("img", { attributes: { src: KETTLE_IMAGE, alt: "AppKettle" } });
    image.addEventListener("error", () => {
      imageError.hidden = false;
    });
    const mercury = element("div", { className: "mercury" });
    const markText = element("span");
    const mark = element("div", { className: "target-mark", attributes: { title: t.reportedTarget } }, [markText]);
    mark.hidden = true;
    const temperature = element("span");
    const scene = element("div", { className: "scene" }, [
      element("div", { className: "kettle", attributes: { title: t.approximate } }, [image, overlay]),
      element("div", { className: "thermometer" }, [
        element("div", { className: "gauge" }, [
          element("div", { className: "track" }, [mercury]),
          mark,
          element("div", { className: "metric current-temperature", attributes: { title: t.temperature } }, [
            temperature,
          ]),
        ]),
      ]),
    ]);

    const inputs: HTMLInputElement[] = [];
    const outputs: Partial<Record<SettingKey, HTMLOutputElement>> = {};
    const presets: HTMLButtonElement[] = [];
    const setting = (key: SettingKey): HTMLElement => {
      const { min, max, unit } = SETTINGS[key];
      const input = element("input", {
        attributes: {
          type: "range",
          min: String(min),
          max: String(max),
          step: "1",
          "aria-label": t[key],
          "data-setting": key,
        },
      });
      const output = element("output");
      input.addEventListener("input", () => {
        this.#editingSettings.set(key, Symbol());
        output.textContent = `${input.value} ${unit}`;
      });
      input.addEventListener("change", () => {
        const edit = this.#editingSettings.get(key);
        void this.#act(key, Number(input.value)).finally(() => {
          if (this.#editingSettings.get(key) === edit) {
            this.#editingSettings.delete(key);
          }
          this.#update();
        });
      });
      input.addEventListener("keydown", (event) => {
        if (input.getAttribute("aria-disabled") === "true" && RANGE_KEYS.has(event.key)) {
          event.preventDefault();
        }
      });
      input.addEventListener("blur", () => {
        this.#editingSettings.delete(key);
        this.#update();
      });
      inputs.push(input);
      outputs[key] = output;
      const buttons = PRESETS[key].map(([value, iconName, beverage]) => {
        const description =
          beverage === undefined
            ? `${String(value)} ${unit}`
            : `${t.presets[beverage] ?? beverage} · ${String(value)} ${unit}`;
        const maxTarget = key === "target" && value === max;
        const label = maxTarget ? `Max · ${description}` : description;
        const button = element(
          "button",
          {
            text: maxTarget ? "Max" : `${String(value)} ${unit}`,
            attributes: {
              type: "button",
              title: label,
              "aria-label": label,
              "aria-pressed": "false",
              "data-preset": key,
              "data-value": String(value),
            },
          },
        );
        if (iconName !== undefined) {
          button.prepend(icon(iconName));
        }
        button.addEventListener("click", () => {
          void this.#act(key, value);
        });
        presets.push(button);
        return button;
      });
      return element("div", { className: "settings" }, [
        element("label", { className: `setting ${key}`, attributes: { title: t[key] } }, [
          icon(key === "target" ? "thermometer-chevron-up" : "timer-outline"),
          input,
          output,
        ]),
        element("div", { className: `presets ${key}`, attributes: { role: "group", "aria-label": t[key] } }, buttons),
      ]);
    };

    const actions = COMMANDS.map(([key, iconName]) => {
      const button = element("button", {
        attributes: { type: "button", title: t[key], "aria-label": t[key], "data-action": key },
      }, [icon(iconName)]);
      button.addEventListener("click", () => {
        void this.#act(key);
      });
      return button;
    });
    const error = element("p", { className: "error", attributes: { role: "alert" } });
    error.hidden = true;

    const card = element("ha-card", {}, [
      header,
      element("div", { className: "layout" }, [
        element("div", { className: "scene-panel" }, [setting("target"), scene]),
        element("div", { className: "controls" }, [
          setting("duration"),
          element("div", { className: "actions" }, actions),
          element("div", { className: "errors" }, [error, imageError]),
        ]),
      ]),
    ]);
    this.#replaceContent(style, card);
    this.#view = {
      card,
      volume,
      volumeMetric,
      status,
      statusText,
      time,
      timeIcon,
      timeValue,
      temperature,
      water,
      mercury,
      mark,
      markText,
      inputs,
      outputs,
      presets,
      actions,
      error,
    };
  }

  // FR-CARD-003..009: refresh the displayed values in place.
  #update(): void {
    const view = this.#view;
    if (this.#hass === undefined || this.#kettle === undefined || view === undefined) {
      return;
    }
    const online = this.#hass.connection.connected;
    const reconnecting = this.#reconnecting(online);
    // Within the grace period the last values stay visible but dimmed and marked.
    const m: Model = model(online || reconnecting ? this.#hass.states : {}, this.#kettle.entities);
    const t = this.#texts;
    view.card.classList.toggle("reconnecting", reconnecting);
    if (reconnecting) {
      view.card.title = t.reconnecting;
      view.card.setAttribute("aria-busy", "true");
    } else {
      view.card.removeAttribute("title");
      view.card.removeAttribute("aria-busy");
    }
    const display = (value: number | null, unit: string): string =>
      value === null ? t.unknown : `${String(value)} ${unit}`;
    // Off the base nothing is measured: "—" instead of "no data".
    view.volume.textContent = m.volume === null && m.offBase ? "—" : display(m.volume, "ml");
    // FR-CARD-015: slow red blink while the integration reports water above the boil limit.
    view.volumeMetric.classList.toggle("over-limit", m.waterAboveLimit);
    const volumeLabel = m.waterAboveLimit ? t.overLimit(m.waterLimit) : t.volume;
    if (view.volumeMetric.title !== volumeLabel) {
      view.volumeMetric.title = volumeLabel;
      view.volumeMetric.setAttribute("aria-label", volumeLabel);
    }
    const previous = m.temperature === null ? m.previousTemperature : null;
    view.temperature.textContent =
      previous !== null
        ? `${t.last} ${String(previous.value)} °C\n${previous.minutes === 0 ? t.justNow : t.ago(previous.minutes)}`
        : m.temperature === null && m.offBase
          ? "—"
          : display(m.temperature, "°C");
    view.temperature.classList.toggle("stale", previous !== null);
    if (previous === null) {
      view.temperature.removeAttribute("title");
    } else {
      view.temperature.title = t.lastTemperature;
    }

    const label = !m.connected ? t.offline : (m.state === undefined ? undefined : t.states[m.state]) ?? t.unknown;
    if (view.statusText.textContent !== label) {
      view.statusText.textContent = label;
    }
    view.status.classList.toggle("offline", !m.connected);
    view.status.classList.toggle("heating", m.heating);
    view.status.classList.toggle("warming", m.keepingWarm);

    const active = m.heating || m.keepingWarm;
    const timeText = m.keepingWarm ? (m.remainingTime ?? display(m.remaining, "min")) : m.heating ? (m.heatingTime ?? "—") : "";
    view.timeValue.hidden = !active;
    view.timeValue.textContent = timeText;
    const timeIcon = active ? "mdi:timer-sand" : "mdi:clock-outline";
    if (view.timeIcon.getAttribute("icon") !== timeIcon) {
      view.timeIcon.setAttribute("icon", timeIcon);
    }
    if (active) {
      view.time.title = m.keepingWarm ? t.remaining : t.estimate;
      view.time.setAttribute("aria-label", `${view.time.title}: ${timeText === "—" ? t.unknown : timeText}`);
    } else {
      view.time.removeAttribute("title");
      view.time.removeAttribute("aria-label");
    }

    const level = waterLevel(m.volume) ?? WINDOW.bottom;
    view.water.setAttribute("y", String(level));
    view.water.setAttribute("height", String(WINDOW.bottom - level));
    view.water.toggleAttribute("hidden", m.volume === null);
    view.mercury.style.height = `${String(m.temperature ?? 0)}%`;
    view.mercury.hidden = m.temperature === null;
    view.mark.hidden = m.reportedTarget === null;
    view.mark.style.bottom = `${String(m.reportedTarget ?? 0)}%`;
    view.markText.textContent = m.reportedTarget === null ? "" : `${String(m.reportedTarget)} °C`;

    const busy = this.#operations.control || this.#operations.stop;
    const unavailable = (key: SettingKey): boolean =>
      !online || m[key] === null || (key === "duration" && m.durationLocked);
    for (const input of view.inputs) {
      const key = input.dataset.setting;
      if (!isSetting(key)) {
        continue;
      }
      const value = m[key];
      input.disabled = unavailable(key);
      if (busy && !input.disabled) {
        input.setAttribute("aria-disabled", "true");
      } else {
        input.removeAttribute("aria-disabled");
      }
      if (!this.#editingSettings.has(key)) {
        if (value !== null) {
          input.value = String(value);
        }
        const output = view.outputs[key];
        if (output !== undefined) {
          const text = display(value, SETTINGS[key].unit);
          if (output.textContent !== text) {
            output.textContent = text;
          }
        }
      }
    }
    for (const button of view.presets) {
      const key = button.dataset.preset;
      if (isSetting(key)) {
        button.disabled =
          busy ||
          unavailable(key) ||
          (key === "target" && m.waterAboveLimit && Number(button.dataset.value) >= SETTINGS.target.max);
        button.setAttribute("aria-pressed", String(m[key] === Number(button.dataset.value)));
      }
    }
    for (const button of view.actions) {
      const key = button.dataset.action;
      button.disabled = !online || !isCommand(key) || !m[key] || (key === "stop" ? this.#operations.stop : busy);
    }
    view.error.hidden = this.#actionError === undefined;
    const errorText = this.#actionError === undefined
      ? ""
      : `${t.failed}: ${formatError(this.#actionError.error, this.#language ?? "en")}`;
    if (view.error.textContent !== errorText) {
      view.error.textContent = errorText;
    }
  }

  // FR-CARD-011: boil and keep-warm need confirmation; stop never does.
  async #act(key: SettingKey | CommandKey, value?: number): Promise<void> {
    const hass = this.#hass;
    const kettle = this.#kettle;
    const config = this.#config;
    const operations = this.#operations;
    const slot = key === "stop" ? "stop" : "control";
    if (operations.stop || (slot === "control" && operations.control) ||
        !this.isConnected || hass === undefined || !hass.connection.connected ||
        kettle === undefined || config === undefined) {
      return;
    }
    const t = this.#texts;
    let confirmed: Model | undefined;
    if (key === "boil" || key === "warm") {
      confirmed = model(hass.states, kettle.entities);
      if (!confirmed[key]) {
        this.#actionError = { error: new LocalizedError("actionUnavailable", { action: key }) };
        this.#update();
        return;
      }
      const duration = `${String(confirmed.duration)} min`;
      const settings = key === "boil" ? `${String(confirmed.target)} °C / ${duration}` : duration;
      if (!globalThis.confirm(`${t[key]} (${settings})?\n${t.confirm}`)) {
        return;
      }
    }
    this.#actionError = undefined;
    operations[slot] = true;
    if (slot === "stop") {
      ++operations.stopCount;
    }
    const stopCount = operations.stopCount;
    const version = this.#registryVersion;
    this.#update();
    try {
      const entries = await readRegistry(hass);
      const latest = this.#hass;
      if (this.#operations !== operations || latest === undefined) {
        return;
      }
      if (confirmed !== undefined && stopCount !== operations.stopCount) {
        return;
      }
      const current = resolveEntities(entries, config.entity, kettle.identity);
      if (!latest.connection.connected || version !== this.#registryVersion ||
          kettle.entities[key] !== current.entities[key] || kettle.registryIds[key] !== current.registryIds[key]) {
        throw new LocalizedError("bindingChanged");
      }
      if (confirmed !== undefined) {
        const settings = model(latest.states, current.entities);
        if (confirmed.duration !== settings.duration || (key === "boil" && confirmed.target !== settings.target)) {
          throw new LocalizedError("settingsChanged");
        }
      }
      await sendAction(latest, current.entities, key, value);
    } catch (error) {
      console.error("AppKettle card action failed", error);
      if (this.#operations === operations) {
        this.#actionError = { error };
      }
    } finally {
      operations[slot] = false;
      if (this.#operations === operations) {
        this.#update();
      }
    }
  }
}

// FR-CARD-016: visual editor. The kettle is chosen as a device; the
// configuration keeps `entity` so existing YAML stays valid.
type EditorTextKey = Exclude<keyof Texts["editor"], "layouts">;

class AppKettleCardEditor extends HTMLElement {
  #hass?: HomeAssistant;
  #config: Record<string, unknown> = {};
  #form?: HomeAssistantFormElement;
  #language: Language = "en";

  set hass(hass: HomeAssistant) {
    this.#hass = hass;
    if (this.#form === undefined) {
      this.#render();
      return;
    }
    this.#form.hass = hass;
    this.#form.data = this.#formData();
    const next = hassLanguage(hass);
    if (next !== this.#language) {
      this.#language = next;
      this.#form.schema = this.#schema();
    }
  }

  setConfig(config: unknown): void {
    this.#config = isRecord(config) ? { ...config } : {};
    if (this.#form === undefined) {
      this.#render();
    } else {
      this.#form.data = this.#formData();
    }
  }

  #texts(): Texts["editor"] {
    return texts(this.#language).editor;
  }

  #formData(): Record<EditorField, unknown> {
    const { entity } = this.#config;
    const device = typeof entity === "string" ? this.#hass?.entities?.[entity]?.device_id ?? undefined : undefined;
    return {
      device,
      fullscreen: this.#config.fullscreen ?? false,
      layout: this.#config.layout ?? "auto",
    };
  }

  #schema(): HomeAssistantFormSchemaEntry[] {
    const { layouts } = this.#texts();
    return [
      { name: "device", selector: { device: { integration: PLATFORM } } },
      { name: "fullscreen", selector: { boolean: {} } },
      {
        name: "layout",
        selector: {
          select: {
            mode: "dropdown",
            options: (["auto", "vertical", "horizontal"] as const).map((value) => ({ label: layouts[value], value })),
          },
        },
      },
    ];
  }

  #changed(form: HomeAssistantFormElement, value: Record<string, unknown>): void {
    const current = this.#formData();
    const next = { ...this.#config };
    if (value.device !== current.device) {
      next.entity = typeof value.device === "string" ? kettleEntity(this.#hass, value.device) ?? "" : "";
    }
    for (const key of ["fullscreen", "layout"] as const) {
      if (key in value && value[key] !== current[key]) {
        next[key] = value[key];
      }
    }
    this.#config = next;
    form.data = this.#formData();
    this.dispatchEvent(new CustomEvent("config-changed", {
      detail: { config: next },
      bubbles: true,
      composed: true,
    }));
  }

  #render(): void {
    if (this.#hass === undefined) {
      return;
    }
    this.#language = hassLanguage(this.#hass);
    const form = document.createElement("ha-form") as HomeAssistantFormElement;
    form.hass = this.#hass;
    form.data = this.#formData();
    form.schema = this.#schema();
    const labels: Record<EditorField, readonly [EditorTextKey, EditorTextKey]> = {
      device: ["kettle", "kettleHelper"],
      fullscreen: ["fullscreen", "fullscreenHelper"],
      layout: ["layout", "layoutHelper"],
    };
    const lookup = (name: string, index: 0 | 1): string => {
      const keys = labels[name as EditorField] as (typeof labels)[EditorField] | undefined;
      return keys === undefined ? name : this.#texts()[keys[index]];
    };
    form.computeLabel = ({ name }) => lookup(name, 0);
    form.computeHelper = ({ name }) => lookup(name, 1);
    form.addEventListener("value-changed", (event) => {
      this.#changed(form, (event as CustomEvent<{ value: Record<string, unknown> }>).detail.value);
    });
    this.#form = form;
    this.replaceChildren(form);
  }
}

// FR-CARD-001: register once, even if the resource is loaded twice.
export function register(): void {
  if (customElements.get(CARD_TYPE) === undefined) {
    customElements.define(CARD_TYPE, AppKettleCard);
  }
  if (customElements.get(`${CARD_TYPE}-editor`) === undefined) {
    customElements.define(`${CARD_TYPE}-editor`, AppKettleCardEditor);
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
