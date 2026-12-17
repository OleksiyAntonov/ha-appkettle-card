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
  states: Record<string, string>;
  confirm: string;
  failed: string;
  bindingChanged: string;
  settingsChanged: string;
  unavailable: string;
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
  bindingChanged: "The kettle's entity mapping changed. Check the card and try again.",
  settingsChanged: "The kettle settings changed. Check them and confirm again.",
  unavailable: "Unavailable",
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
  bindingChanged: "Die Entitätszuordnung hat sich geändert. Karte prüfen und erneut versuchen.",
  settingsChanged: "Die Einstellungen haben sich geändert. Bitte prüfen und erneut bestätigen.",
  unavailable: "Nicht verfügbar",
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
};
// cspell:enable

export type Language = "en" | "de";

export function language(code: string | undefined): Language {
  return code?.toLowerCase().startsWith("de") === true ? "de" : "en";
}

export function texts(code: Language): Texts {
  return code === "de" ? DE : EN;
}
