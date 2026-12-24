// SPDX-FileCopyrightText: 2026 Oleksiy Antonov
// SPDX-License-Identifier: Apache-2.0
// Static card styles; no entity data is ever interpolated here (NFR-CARD-001).
// FR-CARD-014: the layer lets unlayered card-mod rules override any card rule.

const horizontalLayout = (scope: string): string => `
  ${scope}.telemetry { max-width:none; }
  ${scope}.layout { max-width:none; grid-template-columns:minmax(0,1fr) minmax(0,1.2fr) 64px;
    grid-template-rows:minmax(96px,1fr) 2px minmax(96px,1fr) auto;
    gap:0 12px; overflow-y:auto; }
  ${scope}.layout::before { content:""; grid-area:2 / 2;
    background:var(--divider-color,#49515d);
    background:color-mix(in srgb,var(--primary-text-color,#e8eef5) 45%,transparent); }
  ${scope}.scene-panel, ${scope}.controls { display:contents; }
  ${scope}.scene { grid-area:1 / 1 / 5; }
  ${scope}.kettle img, ${scope}.kettle svg { transform:none; }
  ${scope}.scene-panel > .settings { grid-area:1 / 2; }
  ${scope}.controls > .settings { grid-area:3 / 2; }
  ${scope}.settings { align-self:center; gap:4px; }
  ${scope}.actions { grid-area:1 / 3 / 5; grid-template-columns:minmax(0,1fr);
    grid-template-rows:repeat(3,minmax(50px,1fr)); gap:8px; margin:0; padding:6px; }
  ${scope}.presets button { padding-inline:0; gap:2px; }
  ${scope}.presets ha-icon { --mdc-icon-size:16px; }
  ${scope}.errors { display:block; grid-area:4 / 2; overflow-wrap:anywhere; }
`;

export const STYLE = `@layer appkettle {
  :host { display:block; color:var(--primary-text-color,#e8eef5); container-type:inline-size; }
  /* FR-CARD-012: fullscreen panel; the insets leave room for dashboard overlays, including the
     iOS Companion app's kiosk-settings button in the top-end corner. */
  :host([fullscreen]) { position:fixed; inset:0; z-index:1;
    left:var(--appkettle-view-left,0px); right:var(--appkettle-view-right,0px); }
  * { box-sizing:border-box; }
  ha-card { display:grid; grid-template-columns:minmax(0,1fr);
    grid-template-rows:44px minmax(0,1fr); gap:8px;
    height:var(--appkettle-card-height,640px); padding:12px; overflow:hidden; }
  /* Add only the part of a side safe area not already covered by the view offset. */
  :host([fullscreen]) ha-card { height:100%; border:0; border-radius:0;
    padding:calc(var(--appkettle-inset-top,8px) + env(safe-area-inset-top, 0px))
      calc(12px + max(0px, env(safe-area-inset-right, 0px) - var(--appkettle-view-right, 0px)))
      calc(var(--appkettle-inset-bottom,64px) + env(safe-area-inset-bottom, 0px))
      calc(12px + max(0px, env(safe-area-inset-left, 0px) - var(--appkettle-view-left, 0px)));
    background:var(--ha-card-background,var(--card-background-color,#17212d)); }
  .telemetry { display:grid; width:100%; max-width:480px; justify-self:center;
    grid-template-columns:minmax(0,1fr) auto minmax(0,1fr); gap:4px; align-items:center; }
  :host([fullscreen]) .telemetry { padding-left:var(--appkettle-inset-start,48px);
    padding-right:var(--appkettle-inset-end,48px); }
  .metric { display:flex; align-items:center; min-width:0; gap:4px;
    font-size:clamp(16px,4.5vw,25px); font-weight:650; white-space:nowrap; }
  .center { grid-column:2; grid-row:1; justify-self:center; padding:5px 12px; border-radius:20px;
    background:var(--secondary-background-color,#253344); font-size:14px; font-weight:600;
    font-variant-numeric:tabular-nums; }
  .center.offline { color:var(--error-color,#ff8a80); }
  ha-card.reconnecting .telemetry, ha-card.reconnecting .scene { opacity:.45; }
  @media (prefers-reduced-motion:no-preference) {
    .telemetry, .scene { transition:opacity .3s; }
  }
  .center.heating { color:var(--error-color,#ff7f87); }
  .center.warming { color:var(--warning-color,#ffb6bb); }
  @media (prefers-reduced-motion:no-preference) {
    .center.heating span { animation:heating-pulse 2s ease-in-out infinite; }
    @keyframes heating-pulse { 50% { opacity:.78; } }
  }
  .remaining-time { grid-column:3; grid-row:1; display:grid; grid-template-columns:18px 6ch;
    justify-content:end; font-size:clamp(12px,3.8vw,20px); font-variant-numeric:tabular-nums; }
  .remaining-time ha-icon { --mdc-icon-size:18px; }
  .metric span { min-width:0; white-space:normal; overflow-wrap:anywhere; }
  ha-icon { --mdc-icon-size:24px; flex:none; }
  .volume { color:var(--primary-color,#58b9f1); }
  .volume.over-limit { color:var(--error-color,#ff5252); }
  @media (prefers-reduced-motion:no-preference) {
    .volume.over-limit { animation:over-limit-blink 2.4s ease-in-out infinite; }
    @keyframes over-limit-blink { 50% { opacity:.3; } }
  }
  .layout { display:grid; width:100%; max-width:480px; justify-self:center;
    grid-template-columns:minmax(0,1fr);
    grid-template-rows:minmax(0,1fr) auto; min-height:0; gap:8px; }
  .scene-panel { display:grid; grid-template-rows:auto minmax(0,1fr); min-height:0; gap:8px; }
  .scene { display:grid; grid-template-columns:minmax(0,1fr) 40px; min-height:0; gap:8px; }
  .kettle { position:relative; width:100%; height:100%; min-height:0; }
  .kettle img,.kettle svg { position:absolute; inset:0; width:100%; height:100%; object-fit:contain;
    transform:translateY(8px); }
  .kettle svg { pointer-events:none; }
  .kettle .scale line { stroke:#e6e6e6; stroke-width:2; opacity:.85; }
  .kettle .scale text { fill:#e6e6e6; opacity:.85; font:600 18px sans-serif; text-anchor:middle; }
  .thermometer { height:75%; align-self:center; min-height:0; display:flex; flex-direction:column;
    align-items:center; justify-content:space-between; gap:6px; font-size:11px; }
  .gauge { position:relative; flex:1; width:12px; }
  .current-temperature { position:absolute; right:calc(100% + 10px); bottom:2%;
    width:max-content; padding:3px 6px; border-radius:8px;
    background:var(--ha-card-background,var(--card-background-color,#17212d));
    font-size:clamp(14px,4vw,22px); }
  .current-temperature span { white-space:nowrap; }
  .current-temperature span.stale { display:block; white-space:pre; text-align:right;
    line-height:1.2; font-size:.7em; opacity:.7; font-style:italic; }
  .track { position:absolute; inset:0; border-radius:8px; overflow:hidden;
    background:var(--divider-color,#49515d); }
  .target-mark { position:absolute; left:-6px; right:-6px; height:3px; transform:translateY(50%);
    border-radius:2px; background:var(--primary-text-color,#e8eef5); }
  .target-mark span { position:absolute; right:calc(100% + 4px); top:50%; transform:translateY(-50%);
    font-size:11px; font-weight:650; white-space:nowrap; }
  .mercury { position:absolute; bottom:0; width:100%; background:linear-gradient(#ff9361,#f3bd56);
    border-radius:8px; transition:height .3s; }
  .settings { display:grid; gap:8px; }
  .controls { min-height:0; max-height:100%; overflow-y:auto; padding:3px; }
  .setting { display:grid; grid-template-columns:28px minmax(0,1fr) 68px; gap:10px; align-items:center; }
  input { min-width:0; width:100%; height:44px; margin:0; accent-color:var(--primary-color,#58b9f1); }
  output { font-size:15px; text-align:right; font-variant-numeric:tabular-nums; }
  .presets { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:6px; }
  .presets button { min-height:44px; gap:4px; font-size:14px; border-radius:12px; }
  .presets ha-icon { --mdc-icon-size:20px; }
  .presets button[aria-pressed=true] { box-shadow:inset 0 0 0 2px var(--primary-color,#58b9f1); }
  .actions { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:12px; margin-top:8px; }
  button { display:flex; align-items:center; justify-content:center;
    min-width:44px; min-height:50px; border:0; border-radius:18px; cursor:pointer;
    color:var(--primary-text-color,#e8eef5); background:var(--secondary-background-color,#253344); }
  button[data-action] {
    background:color-mix(in srgb,var(--secondary-background-color,#253344) 85%,var(--action-accent));
    box-shadow:inset 0 0 0 2px var(--action-accent); }
  button[data-action=boil] { --action-accent:var(--accent-color,#a83e0d); }
  button[data-action=warm] { --action-accent:var(--warning-color,#735300); }
  button[data-action=stop] { --action-accent:var(--error-color,#a02b38); }
  button:disabled,input:disabled { opacity:.4; cursor:not-allowed; }
  input[aria-disabled=true] { opacity:.4; pointer-events:none; }
  button:focus-visible,input:focus-visible { outline:3px solid var(--primary-color,#58b9f1); outline-offset:3px; }
  .error { margin:8px 0; color:var(--error-color,#ff8a80); white-space:pre-wrap; }
  .errors { display:contents; }
  .notice { width:100%; max-width:480px; justify-self:center; padding:16px; }
  @container (min-width:560px) {
    ${horizontalLayout(':host(:not([layout="vertical"])) ')}
  }
  /* NFR-CARD-005: without container queries (iOS 15 Safari) a fullscreen card, which spans the
     viewport, takes its auto layout from the viewport width instead. */
  @supports not (container-type:inline-size) {
    @media (min-width:560px) {
      ${horizontalLayout(':host([fullscreen]:not([layout="vertical"])) ')}
    }
  }
  ${horizontalLayout(':host([layout="horizontal"]) ')}
  [hidden] { display:none !important; }
}
`;
