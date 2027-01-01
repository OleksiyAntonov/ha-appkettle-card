// SPDX-FileCopyrightText: 2026 Oleksiy Antonov
// SPDX-License-Identifier: Apache-2.0
// FR-CARD-013: English and German texts; other languages fall back to English.

export interface Texts {
  volume: string;
  temperature: string;
  target: string;
  duration: string;
  boil: string;
  warm: string;
  stop: string;
  unknown: string;
  offline: string;
  reconnecting: string;
  states: Record<string, string>;
  confirm: string;
  failed: string;
  errors: Record<ErrorKey, string>;
  image: string;
  remaining: string;
  reportedTarget: string;
  estimate: string;
  presets: Record<string, string>;
  approximate: string;
  last: string;
  justNow: string;
  ago: (minutes: number) => string;
  lastTemperature: string;
  loading: string;
  overLimit: (limit: number | null) => string;
  editor: EditorTexts;
}

// FR-CARD-016: visual editor labels and helpers.
export interface EditorTexts {
  kettle: string;
  kettleHelper: string;
  fullscreen: string;
  fullscreenHelper: string;
  layout: string;
  layoutHelper: string;
  layouts: Record<"auto" | "vertical" | "horizontal", string>;
}

export type ErrorKey =
  | "invalidRegistry"
  | "notAppKettleEntity"
  | "identityChanged"
  | "ambiguousIdentity"
  | "missingEntities"
  | "invalidSetting"
  | "durationLocked"
  | "commandUnavailable"
  | "actionUnavailable"
  | "bindingChanged"
  | "settingsChanged";

export class LocalizedError extends Error {
  constructor(
    readonly key: ErrorKey,
    readonly parameters: Readonly<Record<string, string>> = {},
  ) {
    super(key);
  }
}

export function formatError(error: unknown, code: Language): string {
  if (error instanceof LocalizedError) {
    const t = texts(code);
    const localizedValues: Record<string, string> = {
      target: t.target,
      duration: t.duration,
      boil: t.boil,
      warm: t.warm,
      stop: t.stop,
    };
    const parameters = Object.fromEntries(
      Object.entries(error.parameters).map(([key, value]) => [key, localizedValues[value] ?? value]),
    );
    return t.errors[error.key].replace(/\{(\w+)\}/g, (placeholder, key: string) => parameters[key] ?? placeholder);
  }
  if (typeof error === "object" && error !== null) {
    if ("message" in error && typeof error.message === "string" && error.message.trim()) {
      return error.message;
    }
    if ("code" in error && typeof error.code === "string" && error.code.trim()) {
      return error.code;
    }
  }
  return String(error);
}

const EN: Texts = {
  volume: "Water volume",
  temperature: "Current temperature",
  target: "Target temperature",
  duration: "Keep-warm duration",
  boil: "Start heating",
  warm: "Start keeping warm",
  stop: "Stop",
  unknown: "No data",
  offline: "Disconnected",
  reconnecting: "Reconnecting to Home Assistant; values may be out of date",
  states: {
    off_base: "Off base",
    needs_reseat: "Reseat kettle",
    standby: "Standby",
    ready: "Ready",
    heating: "Heating",
    keep_warm: "Keeping warm",
  },
  confirm: "Start only with water in the kettle and under supervision.",
  failed: "Action failed",
  errors: {
    invalidRegistry: "Invalid entity registry response",
    notAppKettleEntity: "{entity} is not an AppKettle entity",
    identityChanged: "{entity} no longer matches the original AppKettle",
    ambiguousIdentity: "{entity} does not match a single AppKettle state sensor identity",
    missingEntities: "Required AppKettle entities are missing",
    invalidSetting: "Invalid or unavailable setting: {setting}",
    durationLocked: "Duration is locked while keeping warm",
    commandUnavailable: "Command unavailable: {command}",
    actionUnavailable: "{action} — Unavailable",
    bindingChanged: "The kettle's entity mapping changed. Check the card and try again.",
    settingsChanged: "The kettle settings changed. Check them and confirm again.",
  },
  image: "Kettle image could not be loaded",
  remaining: "Keep-warm time remaining",
  reportedTarget: "Target reported by the kettle",
  estimate: "Estimated heating time remaining (heat loss not included)",
  presets: {
    greenTea: "Green tea",
    whiteTea: "White and oolong tea",
    coffee: "Coffee",
    blackTea: "Black and herbal tea",
  },
  approximate: "Illustrative water level; use the measured volume above.",
  last: "last",
  justNow: "just now",
  ago: (minutes) => `${String(minutes)} min ago`,
  lastTemperature: "Last measured temperature; the water may have cooled since",
  loading: "Finding the kettle entities…",
  overLimit: (limit) =>
    `Water above the boil limit${limit === null ? "" : ` of ${String(limit)} ml`}; boiling to 100 °C is blocked`,
  editor: {
    kettle: "Kettle",
    kettleHelper: "The AppKettle kettle this card controls.",
    fullscreen: "Fullscreen",
    fullscreenHelper: "Fill the whole dashboard view, for example on a phone panel.",
    layout: "Layout",
    layoutHelper: "Automatic uses one column below 560 px of card width and three columns above.",
    layouts: { auto: "Automatic", vertical: "Vertical", horizontal: "Horizontal" },
  },
};

// cspell:disable -- German texts
const DE: Texts = {
  volume: "Wassermenge",
  temperature: "Aktuelle Temperatur",
  target: "Zieltemperatur",
  duration: "Warmhaltedauer",
  boil: "Aufheizen",
  warm: "Warmhalten starten",
  stop: "Stopp",
  unknown: "Keine Daten",
  offline: "Nicht verbunden",
  reconnecting: "Verbindung zu Home Assistant wird wiederhergestellt; Werte sind evtl. veraltet",
  states: {
    off_base: "Nicht auf der Basis",
    needs_reseat: "Kocher neu aufsetzen",
    standby: "Standby",
    ready: "Bereit",
    heating: "Heizt",
    keep_warm: "Warmhalten",
  },
  confirm: "Nur mit Wasser im Kocher und unter Aufsicht starten.",
  failed: "Aktion fehlgeschlagen",
  errors: {
    invalidRegistry: "Ungültige Antwort aus dem Entitätsregister",
    notAppKettleEntity: "{entity} ist keine AppKettle-Entität",
    identityChanged: "{entity} gehört nicht mehr zum ursprünglich ausgewählten AppKettle",
    ambiguousIdentity: "{entity} lässt sich keinem eindeutigen AppKettle-Statussensor zuordnen",
    missingEntities: "Erforderliche AppKettle-Entitäten fehlen",
    invalidSetting: "Einstellung ungültig oder nicht verfügbar: {setting}",
    durationLocked: "Die Warmhaltedauer ist während des Warmhaltens gesperrt",
    commandUnavailable: "Befehl nicht verfügbar: {command}",
    actionUnavailable: "{action} — nicht verfügbar",
    bindingChanged: "Die Entitätszuordnung hat sich geändert. Karte prüfen und erneut versuchen.",
    settingsChanged: "Die Einstellungen haben sich geändert. Bitte prüfen und erneut bestätigen.",
  },
  image: "Wasserkocher-Bild konnte nicht geladen werden",
  remaining: "Verbleibende Warmhaltezeit",
  reportedTarget: "Vom Kocher gemeldete Zieltemperatur",
  estimate: "Geschätzte verbleibende Heizzeit (ohne Wärmeverlust)",
  presets: {
    greenTea: "Grüntee",
    whiteTea: "Weißer Tee und Oolong",
    coffee: "Kaffee",
    blackTea: "Schwarztee und Kräutertee",
  },
  approximate: "Schematischer Wasserstand; maßgeblich ist die gemessene Menge oben.",
  last: "zuletzt",
  justNow: "gerade eben",
  ago: (minutes) => `vor ${String(minutes)} min`,
  lastTemperature: "Zuletzt gemessene Temperatur; das Wasser kann inzwischen abgekühlt sein",
  loading: "Wasserkocher-Entitäten werden gesucht…",
  overLimit: (limit) =>
    `Wasser über der Kochgrenze${limit === null ? "" : ` von ${String(limit)} ml`}; Kochen auf 100 °C ist gesperrt`,
  editor: {
    kettle: "Wasserkocher",
    kettleHelper: "Der AppKettle-Wasserkocher, den diese Karte steuert.",
    fullscreen: "Vollbild",
    fullscreenHelper: "Füllt die ganze Dashboard-Ansicht, zum Beispiel auf einem Handy-Panel.",
    layout: "Layout",
    layoutHelper: "Automatisch nutzt unter 560 px Kartenbreite eine Spalte, darüber drei Spalten.",
    layouts: { auto: "Automatisch", vertical: "Vertikal", horizontal: "Horizontal" },
  },
};
// cspell:enable

export type Language = "en" | "de";

export function language(code: string | undefined): Language {
  return code?.toLowerCase().startsWith("de") === true ? "de" : "en";
}

export function texts(code: Language): Texts {
  return code === "de" ? DE : EN;
}
