import React, { useState, useEffect, useRef } from 'react';

// ─── Google Fonts + CSS — injected once on first render (safe for SSR & strict mode) ──
let __stylesInjected = false;
const injectGlobalStyles = () => {
  if (__stylesInjected || typeof document === 'undefined') return;
  __stylesInjected = true;

  const fontLink = document.createElement('link');
  fontLink.href = 'https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap';
  fontLink.rel = 'stylesheet';
  document.head.appendChild(fontLink);

  const css = document.createElement('style');
  css.setAttribute('data-mindspace', 'global');
  css.innerHTML = `
  *, *::before, *::after { box-sizing: border-box; }

  :root {
    /* ── Light theme (default) ── */
    --bg: #f2efe8;
    --surface: #ffffff;
    --surface-2: #faf8f4;
    --surface-3: #f5f2ec;
    --border: #e4dfd5;
    --border-2: #d4cec3;
    --primary: #4a7c6f;
    --primary-2: #3a6359;
    --primary-light: rgba(74,124,111,0.12);
    --primary-glow: rgba(74,124,111,0.25);
    --accent: #c08b6e;
    --accent-light: rgba(192,139,110,0.12);
    --text-1: #1c1917;
    --text-2: #57534e;
    --text-3: #a8a29e;
    --text-4: #d4cec3;
    --danger: #a83232;
    --danger-light: rgba(168,50,50,0.08);
    --danger-btn-bg: #fff0f0;
    --warning: #8a6a1f;
    --warning-light: rgba(138,106,31,0.08);
    --success: #2d6a4f;
    --success-light: rgba(45,106,79,0.08);
    --user-bubble: #3d6b5f;
    --user-bubble-2: #335a4f;
    --sidebar-bg: #1a1a1a;
    --sidebar-border: rgba(255,255,255,0.07);
    --sidebar-hover: rgba(255,255,255,0.06);
    --sidebar-active: rgba(74,124,111,0.2);
    --sidebar-text: rgba(255,255,255,0.75);
    --sidebar-text-dim: rgba(255,255,255,0.35);
    --sidebar-width: 280px;
    --shadow-sm: 0 1px 3px rgba(28,25,23,0.06), 0 1px 2px rgba(28,25,23,0.04);
    --shadow-md: 0 4px 16px rgba(28,25,23,0.08), 0 2px 6px rgba(28,25,23,0.05);
    --shadow-lg: 0 12px 40px rgba(28,25,23,0.12), 0 4px 12px rgba(28,25,23,0.07);
    --shadow-xl: 0 24px 60px rgba(28,25,23,0.16), 0 8px 20px rgba(28,25,23,0.08);
    --radius-sm: 8px;
    --radius-md: 14px;
    --radius-lg: 20px;
    --radius-xl: 28px;
    --font-display: 'Lora', Georgia, serif;
    --font-body: 'Plus Jakarta Sans', system-ui, sans-serif;
    /* ── Theme transition speed ── */
    --theme-transition: 0.28s ease;
  }

  /* ── Dark theme overrides ── */
  [data-theme="dark"] {
    --bg: #141210;
    --surface: #1d1b18;
    --surface-2: #222017;
    --surface-3: #272420;
    --border: #302d28;
    --border-2: #3d3a34;
    --primary: #5c9080;
    --primary-2: #4a7a6c;
    --primary-light: rgba(92,144,128,0.16);
    --primary-glow: rgba(92,144,128,0.32);
    --accent: #c8956e;
    --accent-light: rgba(200,149,110,0.14);
    --text-1: #ece9e2;
    --text-2: #9e9790;
    --text-3: #6a6460;
    --text-4: #3e3b36;
    --danger: #c04040;
    --danger-light: rgba(192,64,64,0.1);
    --danger-btn-bg: rgba(192,64,64,0.12);
    --warning: #a07820;
    --warning-light: rgba(160,120,32,0.1);
    --success: #3d8060;
    --success-light: rgba(61,128,96,0.1);
    --user-bubble: #2d5a50;
    --user-bubble-2: #244a42;
    --shadow-sm: 0 1px 3px rgba(0,0,0,0.24), 0 1px 2px rgba(0,0,0,0.18);
    --shadow-md: 0 4px 16px rgba(0,0,0,0.32), 0 2px 6px rgba(0,0,0,0.22);
    --shadow-lg: 0 12px 40px rgba(0,0,0,0.44), 0 4px 12px rgba(0,0,0,0.3);
    --shadow-xl: 0 24px 60px rgba(0,0,0,0.56), 0 8px 20px rgba(0,0,0,0.36);
  }

  /* ── High Contrast theme overrides ── */
  [data-theme="contrast"] {
    --bg: #000000;
    --surface: #0a0a0a;
    --surface-2: #111111;
    --surface-3: #1a1a1a;
    --border: #ffffff;
    --border-2: #cccccc;
    --primary: #00ff88;
    --primary-2: #00cc6a;
    --primary-light: rgba(0,255,136,0.18);
    --primary-glow: rgba(0,255,136,0.35);
    --accent: #ffcc00;
    --accent-light: rgba(255,204,0,0.18);
    --text-1: #ffffff;
    --text-2: #eeeeee;
    --text-3: #aaaaaa;
    --text-4: #555555;
    --danger: #ff4444;
    --danger-light: rgba(255,68,68,0.15);
    --danger-btn-bg: rgba(255,68,68,0.15);
    --warning: #ffcc00;
    --warning-light: rgba(255,204,0,0.12);
    --success: #00ff88;
    --success-light: rgba(0,255,136,0.12);
    --user-bubble: #003322;
    --user-bubble-2: #002218;
    --shadow-sm: 0 1px 3px rgba(0,0,0,0.8);
    --shadow-md: 0 4px 16px rgba(0,0,0,0.9);
    --shadow-lg: 0 12px 40px rgba(0,0,0,0.95);
    --shadow-xl: 0 24px 60px rgba(0,0,0,1);
  }
  [data-theme="contrast"] .chat-input-bar { border-width: 2px; }
  [data-theme="contrast"] .msg-bubble-ai  { border: 1.5px solid var(--border); }
  [data-theme="contrast"] .msg-bubble-user { border: 1.5px solid var(--primary); }
  [data-theme="contrast"] .section-card   { border-width: 2px; }
  [data-theme="contrast"] .btn-primary    { box-shadow: 0 0 0 2px var(--primary); }

  /* ── Smooth theme transitions on key structural elements ── */
  .app-shell, .main-content, .top-navbar, .sidebar-inner,
  .section-card, .chat-input-wrapper, .chat-input-bar,
  .top-navbar-title, .btn-ghost, .btn-ghost-sm, .btn-primary,
  .input-field, .session-detail-wrapper {
    transition:
      background-color var(--theme-transition),
      border-color var(--theme-transition),
      color var(--theme-transition),
      box-shadow var(--theme-transition);
  }

  body { font-family: var(--font-body); margin:0; background: var(--bg); transition: background-color var(--theme-transition); }

  /* ── Scrollbar ── */
  ::-webkit-scrollbar { width: 5px; height: 5px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: var(--border-2); border-radius: 99px; }
  ::-webkit-scrollbar-thumb:hover { background: var(--text-3); }
  .sidebar-scroll::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.15); }
  .sidebar-scroll::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.25); }

  /* ── Animations ── */
  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(12px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes fadeIn {
    from { opacity: 0; }
    to   { opacity: 1; }
  }
  @keyframes slideIn {
    from { opacity: 0; transform: translateX(-16px); }
    to   { opacity: 1; transform: translateX(0); }
  }
  @keyframes pulse-ring {
    0%   { transform: scale(0.95); box-shadow: 0 0 0 0 var(--primary-glow); }
    70%  { transform: scale(1);    box-shadow: 0 0 0 10px transparent; }
    100% { transform: scale(0.95); box-shadow: 0 0 0 0 transparent; }
  }
  @keyframes bounce-dot {
    0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
    40%           { transform: translateY(-6px); opacity: 1; }
  }
  @keyframes orb-float {
    0%, 100% { transform: translate(0, 0) scale(1); }
    33%       { transform: translate(20px, -15px) scale(1.04); }
    66%       { transform: translate(-15px, 10px) scale(0.97); }
  }
  @keyframes slide-msg {
    from { opacity: 0; transform: translateY(8px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
  @keyframes sidebar-slide {
    from { transform: translateX(-100%); opacity: 0; }
    to   { transform: translateX(0); opacity: 1; }
  }
  @keyframes pop-in {
    0%   { transform: scale(0.85); opacity: 0; }
    70%  { transform: scale(1.04); }
    100% { transform: scale(1); opacity: 1; }
  }
  @keyframes toast-slide {
    0%   { transform: translateY(16px); opacity: 0; }
    15%  { transform: translateY(0); opacity: 1; }
    80%  { transform: translateY(0); opacity: 1; }
    100% { transform: translateY(-8px); opacity: 0; }
  }

  /* ── Date Filter Panel ── */
  .date-filter-panel {
    margin: 0 12px 8px;
    background: rgba(255,255,255,0.05);
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: var(--radius-sm);
    overflow: hidden;
    transition: all 0.2s;
  }
  .date-filter-header {
    padding: 7px 10px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    cursor: pointer;
    font-size: 11px;
    font-weight: 600;
    color: rgba(255,255,255,0.4);
    font-family: var(--font-body);
    letter-spacing: 0.8px;
    text-transform: uppercase;
    user-select: none;
  }
  .date-filter-header:hover { color: rgba(255,255,255,0.6); }
  .date-filter-body {
    padding: 0 10px 10px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .date-input {
    background: rgba(255,255,255,0.07);
    border: 1px solid rgba(255,255,255,0.1);
    border-radius: 6px;
    padding: 6px 8px;
    color: rgba(255,255,255,0.7);
    font-size: 11px;
    font-family: var(--font-body);
    outline: none;
    width: 100%;
    cursor: pointer;
    transition: border-color 0.15s;
  }
  .date-input:focus { border-color: rgba(74,124,111,0.5); }
  .date-input::-webkit-calendar-picker-indicator { filter: invert(0.6); cursor: pointer; }
  .date-filter-label {
    font-size: 10px;
    color: rgba(255,255,255,0.25);
    font-family: var(--font-body);
    margin-bottom: 1px;
  }
  .date-clear-btn {
    background: rgba(168,50,50,0.15);
    border: 1px solid rgba(168,50,50,0.25);
    border-radius: 5px;
    color: rgba(255,120,120,0.8);
    font-size: 11px;
    font-family: var(--font-body);
    padding: 5px 8px;
    cursor: pointer;
    width: 100%;
    margin-top: 2px;
    transition: all 0.15s;
  }
  .date-clear-btn:hover { background: rgba(168,50,50,0.25); }

  /* ── Mood Filter Chips ── */
  .mood-chips {
    display: flex;
    gap: 4px;
    flex-wrap: wrap;
    padding: 0 12px 8px;
  }
  .mood-chip {
    padding: 3px 8px;
    border-radius: 99px;
    font-size: 10px;
    font-weight: 600;
    font-family: var(--font-body);
    cursor: pointer;
    border: 1px solid transparent;
    transition: all 0.15s;
    white-space: nowrap;
    user-select: none;
    background: rgba(255,255,255,0.07);
    color: rgba(255,255,255,0.4);
  }
  .mood-chip:hover { background: rgba(255,255,255,0.12); color: rgba(255,255,255,0.65); }
  .mood-chip.active { background: rgba(74,124,111,0.25); border-color: rgba(74,124,111,0.4); color: rgba(255,255,255,0.85); }

  /* ── Sort Dropdown ── */
  .sort-select {
    background: rgba(255,255,255,0.06);
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 6px;
    color: rgba(255,255,255,0.45);
    font-size: 10.5px;
    font-family: var(--font-body);
    padding: 4px 6px;
    outline: none;
    cursor: pointer;
    appearance: none;
    -webkit-appearance: none;
  }
  .sort-select:focus { border-color: rgba(74,124,111,0.4); }
  .sort-select option { background: #2a2a2a; color: #ccc; }

  /* ── Session Duration Badge ── */
  .duration-badge {
    font-size: 9.5px;
    color: rgba(255,255,255,0.2);
    font-family: var(--font-body);
    background: rgba(255,255,255,0.05);
    border-radius: 4px;
    padding: 1px 5px;
    white-space: nowrap;
    flex-shrink: 0;
    margin-top: 2px;
    align-self: flex-start;
  }

  /* ── Journal Auto-Suggest Banner (inside mood check-in) ── */
  .journal-suggest-banner {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 14px 16px;
    background: var(--primary-light);
    border: 1.5px solid var(--primary);
    border-radius: var(--radius-md);
    margin-bottom: 18px;
    animation: fadeUp 0.35s ease-out;
  }
  .journal-suggest-icon {
    font-size: 22px;
    flex-shrink: 0;
    margin-top: 1px;
  }
  .journal-suggest-body {
    flex: 1;
    min-width: 0;
  }
  .journal-suggest-text {
    font-family: var(--font-body);
    font-size: 13.5px;
    font-weight: 600;
    color: var(--primary);
    line-height: 1.5;
    margin-bottom: 10px;
  }
  .journal-suggest-text span {
    font-weight: 700;
  }
  .journal-suggest-sub {
    font-family: var(--font-body);
    font-size: 12px;
    color: var(--text-2);
    margin-bottom: 12px;
    line-height: 1.5;
  }
  .journal-suggest-actions {
    display: flex;
    gap: 8px;
  }
  .journal-suggest-yes {
    font-family: var(--font-body);
    font-size: 12.5px;
    font-weight: 700;
    padding: 7px 16px;
    border-radius: var(--radius-sm);
    border: none;
    background: var(--primary);
    color: white;
    cursor: pointer;
    transition: all 0.18s;
    display: flex;
    align-items: center;
    gap: 5px;
  }
  .journal-suggest-yes:hover { background: var(--primary-2); transform: translateY(-1px); }
  .journal-suggest-no {
    font-family: var(--font-body);
    font-size: 12.5px;
    font-weight: 500;
    padding: 7px 12px;
    border-radius: var(--radius-sm);
    border: 1.5px solid var(--border-2);
    background: transparent;
    color: var(--text-3);
    cursor: pointer;
    transition: all 0.18s;
  }
  .journal-suggest-no:hover { background: var(--surface-3); color: var(--text-2); }
  .journal-suggest-dismiss {
    background: none;
    border: none;
    color: var(--text-3);
    cursor: pointer;
    font-size: 16px;
    padding: 0;
    flex-shrink: 0;
    transition: color 0.15s;
    align-self: flex-start;
    margin-top: -2px;
  }
  .journal-suggest-dismiss:hover { color: var(--text-1); }

  /* ── Journal ↔ Chat Correlation Card ── */
  .correlation-card {
    background: linear-gradient(135deg, var(--surface), var(--surface-2));
    border: 1.5px solid var(--border);
    border-radius: var(--radius-xl);
    overflow: hidden;
    box-shadow: var(--shadow-sm);
  }
  .correlation-header {
    padding: 20px 24px 16px;
    border-bottom: 1px solid var(--border);
    background: var(--surface-2);
    display: flex;
    align-items: flex-start;
    gap: 14px;
  }
  .correlation-icon-wrap {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: var(--primary-light);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
    flex-shrink: 0;
  }
  .correlation-title {
    font-family: var(--font-display);
    font-size: 17px;
    font-weight: 600;
    color: var(--text-1);
    margin: 0 0 4px;
  }
  .correlation-sub {
    font-family: var(--font-body);
    font-size: 12px;
    color: var(--text-3);
    margin: 0;
  }
  .correlation-body {
    padding: 20px 24px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .correlation-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }
  .correlation-metric {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    padding: 14px 16px;
  }
  .correlation-metric-label {
    font-family: var(--font-body);
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.8px;
    text-transform: uppercase;
    color: var(--text-3);
    margin-bottom: 6px;
  }
  .correlation-metric-value {
    font-family: var(--font-body);
    font-size: 13.5px;
    font-weight: 600;
    color: var(--text-1);
    line-height: 1.45;
  }
  .correlation-alignment-bar {
    height: 6px;
    background: var(--border);
    border-radius: 99px;
    overflow: hidden;
    margin-top: 8px;
  }
  .correlation-alignment-fill {
    height: 100%;
    border-radius: 99px;
    transition: width 1.2s ease;
  }
  .correlation-insight {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    padding: 14px 16px;
    border-left: 3px solid var(--primary);
  }
  .correlation-insight-label {
    font-family: var(--font-body);
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.8px;
    text-transform: uppercase;
    color: var(--primary);
    margin-bottom: 7px;
  }
  .correlation-insight-text {
    font-family: var(--font-body);
    font-size: 13.5px;
    color: var(--text-1);
    line-height: 1.65;
    margin: 0;
  }
  .correlation-themes {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .correlation-theme-tag {
    padding: 4px 12px;
    border-radius: 99px;
    font-size: 12px;
    font-weight: 600;
    font-family: var(--font-body);
    border: 1px solid transparent;
  }
  .correlation-loading {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 20px 24px;
    color: var(--text-3);
    font-family: var(--font-body);
    font-size: 13px;
    font-style: italic;
  }

  /* ── Journal Context Button & Indicator ── */
  .journal-ctx-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 12px;
    border-radius: 99px;
    font-size: 12px;
    font-weight: 600;
    font-family: var(--font-body);
    cursor: pointer;
    border: 1.5px solid var(--border-2);
    background: var(--surface-3);
    color: var(--text-2);
    transition: all 0.2s ease;
    white-space: nowrap;
    letter-spacing: 0.01em;
  }
  .journal-ctx-btn:hover:not(:disabled) {
    border-color: var(--primary);
    background: var(--primary-light);
    color: var(--primary);
    transform: translateY(-1px);
  }
  .journal-ctx-btn:disabled { opacity: 0.45; cursor: default; }
  .journal-ctx-btn.loaded {
    border-color: var(--primary);
    background: var(--primary-light);
    color: var(--primary);
  }
  .journal-ctx-btn.loaded:hover {
    background: var(--danger-light);
    border-color: var(--danger);
    color: var(--danger);
  }
  .journal-ctx-spinner {
    width: 10px;
    height: 10px;
    border: 1.5px solid currentColor;
    border-top-color: transparent;
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
    flex-shrink: 0;
  }
  .journal-ctx-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 7px 16px 0;
    flex-wrap: wrap;
  }
  .journal-ctx-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 12px;
    border-radius: 99px;
    background: var(--primary-light);
    border: 1px solid var(--primary);
    color: var(--primary);
    font-size: 11.5px;
    font-weight: 600;
    font-family: var(--font-body);
    animation: pop-in 0.25s ease-out;
  }
  .journal-ctx-pill-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--primary);
    flex-shrink: 0;
  }
  .journal-ctx-pill-close {
    background: none;
    border: none;
    cursor: pointer;
    color: var(--primary);
    font-size: 13px;
    padding: 0 0 0 4px;
    line-height: 1;
    opacity: 0.7;
    transition: opacity 0.15s;
  }
  .journal-ctx-pill-close:hover { opacity: 1; }

  /* ── Char Counter ── */
  .char-counter {
    position: absolute;
    right: 100px;
    bottom: 50%;
    transform: translateY(50%);
    font-size: 10px;
    color: var(--text-4);
    font-family: var(--font-body);
    pointer-events: none;
    transition: color 0.2s;
  }
  .char-counter.warn { color: var(--warning); }
  .char-counter.limit { color: var(--danger); }

  /* ── Incognito Banner ── */
  .incognito-banner {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 7px 14px;
    background: rgba(138,90,200,0.13);
    border-bottom: 1px solid rgba(138,90,200,0.22);
    font-size: 11.5px;
    font-family: var(--font-body);
    color: rgba(200,160,255,0.85);
    font-weight: 600;
    flex-shrink: 0;
    animation: fadeIn 0.25s ease-out;
  }
  .incognito-banner-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: rgba(170,100,255,0.8);
    box-shadow: 0 0 6px rgba(170,100,255,0.5);
    flex-shrink: 0;
    animation: pulse-ring 2s ease-in-out infinite;
  }

  /* ── Incognito Session Button in sidebar ── */
  .incognito-session-btn {
    display: flex;
    align-items: center;
    gap: 8px;
    width: calc(100% - 24px);
    margin: 0 12px 8px;
    padding: 9px 12px;
    background: rgba(138,90,200,0.1);
    border: 1px solid rgba(138,90,200,0.22);
    border-radius: var(--radius-sm);
    cursor: pointer;
    font-family: var(--font-body);
    font-size: 12.5px;
    font-weight: 600;
    color: rgba(200,160,255,0.75);
    transition: background 0.15s, border-color 0.15s, color 0.15s;
    text-align: left;
  }
  .incognito-session-btn:hover {
    background: rgba(138,90,200,0.18);
    border-color: rgba(138,90,200,0.38);
    color: rgba(210,175,255,0.95);
  }

  /* ── Export button in sidebar ── */
  .export-data-btn {
    display: flex;
    align-items: center;
    gap: 8px;
    width: calc(100% - 20px);
    margin: 0 10px 4px;
    padding: 8px 10px;
    background: transparent;
    border: none;
    border-radius: var(--radius-sm);
    cursor: pointer;
    font-family: var(--font-body);
    font-size: 12px;
    font-weight: 500;
    color: rgba(255,255,255,0.45);
    transition: background 0.15s, color 0.15s;
    text-align: left;
  }
  .export-data-btn:hover {
    background: rgba(255,255,255,0.06);
    color: rgba(255,255,255,0.7);
  }
  .export-data-btn:disabled {
    opacity: 0.5;
    cursor: default;
  }

  /* ── Incognito end session modal ── */
  .incognito-end-modal {
    text-align: center;
    padding: 8px 0 4px;
  }
  .incognito-end-icon {
    font-size: 44px;
    margin-bottom: 14px;
    display: block;
  }
  .incognito-end-title {
    font-family: var(--font-display);
    font-size: 20px;
    font-weight: 600;
    color: var(--text-1);
    margin-bottom: 10px;
  }
  .incognito-end-sub {
    font-size: 13.5px;
    color: var(--text-2);
    line-height: 1.65;
    margin-bottom: 22px;
    max-width: 320px;
    margin-left: auto;
    margin-right: auto;
  }

  /* ── Toast ── */
  .toast {
    position: fixed;
    bottom: 28px;
    left: 50%;
    transform: translateX(-50%);
    background: var(--text-1);
    color: rgba(255,255,255,0.88);
    padding: 10px 20px;
    border-radius: 99px;
    font-size: 13px;
    font-family: var(--font-body);
    font-weight: 500;
    z-index: 999;
    animation: toast-slide 3s ease-out forwards;
    box-shadow: var(--shadow-lg);
    pointer-events: none;
    white-space: nowrap;
  }

  /* ── Keyboard Hint ── */
  .kbd {
    display: inline-flex;
    align-items: center;
    background: rgba(255,255,255,0.08);
    border: 1px solid rgba(255,255,255,0.12);
    border-radius: 4px;
    padding: 1px 5px;
    font-size: 9.5px;
    font-family: var(--font-body);
    color: rgba(255,255,255,0.3);
    font-weight: 600;
    letter-spacing: 0.3px;
  }

  /* ── Filter active indicator ── */
  .filter-active-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--accent);
    flex-shrink: 0;
    animation: pop-in 0.25s ease-out;
  }

  /* ── Results count ── */
  .results-count {
    font-size: 10px;
    color: rgba(255,255,255,0.22);
    font-family: var(--font-body);
    padding: 4px 16px 2px;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  /* ══════════════════════════════════════════
     SIDEBAR TWO-SCREEN PANEL SYSTEM
  ══════════════════════════════════════════ */

  /* ── Sidebar panels container — slides horizontally ── */
  .sidebar-screens {
    display: flex;
    width: 200%;          /* holds two 50%-wide screens */
    height: 100%;
    transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .sidebar-screens.show-chats {
    transform: translateX(-50%);
  }
  .sidebar-screen {
    width: 50%;           /* each screen = full sidebar width */
    height: 100%;
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    overflow: hidden;
  }

  /* ── Home nav items in the main screen ── */
  .sidebar-home-nav {
    flex: 1;
    overflow-y: auto;
    padding: 4px 8px;
  }

  /* ── Chats nav button — the big clickable entry point ── */
  .chats-nav-btn {
    display: flex;
    align-items: center;
    gap: 11px;
    padding: 11px 12px;
    margin: 0 0 2px;
    border-radius: var(--radius-sm);
    cursor: pointer;
    border: none;
    background: transparent;
    width: 100%;
    text-align: left;
    transition: background 0.15s;
    font-family: var(--font-body);
    color: rgba(255,255,255,0.65);
    font-size: 13px;
    font-weight: 500;
    position: relative;
  }
  .chats-nav-btn:hover {
    background: var(--sidebar-hover);
    color: rgba(255,255,255,0.85);
  }
  .chats-nav-btn-icon {
    width: 30px;
    height: 30px;
    border-radius: 8px;
    background: rgba(255,255,255,0.07);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
    flex-shrink: 0;
  }
  .chats-nav-btn-text {
    flex: 1;
    min-width: 0;
  }
  .chats-nav-btn-title {
    font-size: 13px;
    font-weight: 600;
    color: rgba(255,255,255,0.75);
    line-height: 1.3;
  }
  .chats-nav-btn-sub {
    font-size: 10.5px;
    color: rgba(255,255,255,0.3);
    margin-top: 1px;
  }
  .chats-nav-btn-count {
    background: rgba(74,124,111,0.35);
    border: 1px solid rgba(74,124,111,0.4);
    border-radius: 99px;
    padding: 2px 7px;
    font-size: 10px;
    font-weight: 700;
    color: rgba(255,255,255,0.7);
    flex-shrink: 0;
  }
  .chats-nav-btn-arrow {
    font-size: 11px;
    color: rgba(255,255,255,0.22);
    flex-shrink: 0;
    transition: transform 0.15s;
  }
  .chats-nav-btn:hover .chats-nav-btn-arrow {
    transform: translateX(2px);
    color: rgba(255,255,255,0.4);
  }

  /* ── Chats panel back header ── */
  .chats-panel-header {
    padding: 12px 12px 8px;
    display: flex;
    align-items: center;
    gap: 8px;
    border-bottom: 1px solid var(--sidebar-border);
    flex-shrink: 0;
  }
  .chats-panel-back {
    width: 28px;
    height: 28px;
    border-radius: 7px;
    background: rgba(255,255,255,0.06);
    border: none;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    color: rgba(255,255,255,0.5);
    font-size: 12px;
    flex-shrink: 0;
    transition: all 0.15s;
  }
  .chats-panel-back:hover {
    background: rgba(255,255,255,0.1);
    color: rgba(255,255,255,0.8);
  }
  .chats-panel-title {
    font-family: var(--font-display);
    font-size: 14px;
    font-weight: 600;
    color: rgba(255,255,255,0.8);
    flex: 1;
  }
  .chats-panel-count-pill {
    font-size: 10px;
    font-weight: 600;
    color: rgba(255,255,255,0.3);
    background: rgba(255,255,255,0.06);
    border-radius: 99px;
    padding: 2px 8px;
    font-family: var(--font-body);
    flex-shrink: 0;
  }

  /* ── Chats panel search area ── */
  .chats-panel-search-area {
    padding: 8px 10px 4px;
    flex-shrink: 0;
    border-bottom: 1px solid var(--sidebar-border);
  }
  .chats-panel-search-wrap {
    position: relative;
    margin-bottom: 6px;
  }
  .chats-panel-search-wrap input {
    width: 100%;
    padding: 7px 28px 7px 30px;
    background: rgba(255,255,255,0.07);
    border: 1px solid rgba(255,255,255,0.09);
    border-radius: var(--radius-sm);
    color: rgba(255,255,255,0.75);
    font-size: 12px;
    font-family: var(--font-body);
    outline: none;
    transition: all 0.18s;
  }
  .chats-panel-search-wrap input:focus {
    border-color: rgba(74,124,111,0.5);
    background: rgba(255,255,255,0.1);
  }
  .chats-panel-search-wrap input::placeholder { color: rgba(255,255,255,0.28); }
  .chats-search-icon {
    position: absolute;
    left: 9px;
    top: 50%;
    transform: translateY(-50%);
    color: rgba(255,255,255,0.28);
    font-size: 12px;
    pointer-events: none;
  }
  .chats-search-clear {
    position: absolute;
    right: 7px;
    top: 50%;
    transform: translateY(-50%);
    background: none;
    border: none;
    color: rgba(255,255,255,0.3);
    cursor: pointer;
    font-size: 12px;
    line-height: 1;
    padding: 0;
    transition: color 0.15s;
  }
  .chats-search-clear:hover { color: rgba(255,255,255,0.6); }

  /* ── Date filter inside chats panel ── */
  .chats-date-row {
    display: flex;
    gap: 5px;
    align-items: center;
    margin-bottom: 4px;
  }
  .chats-date-toggle {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 4px 8px;
    background: rgba(255,255,255,0.06);
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 6px;
    cursor: pointer;
    font-size: 10.5px;
    font-weight: 600;
    color: rgba(255,255,255,0.38);
    font-family: var(--font-body);
    letter-spacing: 0.3px;
    transition: all 0.15s;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .chats-date-toggle:hover { color: rgba(255,255,255,0.6); background: rgba(255,255,255,0.09); }
  .chats-date-toggle.active { background: rgba(74,124,111,0.18); border-color: rgba(74,124,111,0.35); color: rgba(255,255,255,0.7); }

  .chats-sort-select {
    flex: 1;
    background: rgba(255,255,255,0.06);
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 6px;
    color: rgba(255,255,255,0.4);
    font-size: 10.5px;
    font-family: var(--font-body);
    padding: 4px 6px;
    outline: none;
    cursor: pointer;
    appearance: none;
    -webkit-appearance: none;
  }
  .chats-sort-select:focus { border-color: rgba(74,124,111,0.4); }
  .chats-sort-select option { background: #2a2a2a; color: #ccc; }

  .chats-date-expanded {
    display: flex;
    gap: 5px;
    margin-top: 5px;
    margin-bottom: 2px;
    animation: fadeIn 0.18s ease-out;
  }
  .chats-date-field {
    flex: 1;
  }
  .chats-date-field-label {
    font-size: 9.5px;
    color: rgba(255,255,255,0.22);
    font-family: var(--font-body);
    margin-bottom: 3px;
    display: block;
  }
  .chats-date-field input[type="date"] {
    width: 100%;
    background: rgba(255,255,255,0.07);
    border: 1px solid rgba(255,255,255,0.1);
    border-radius: 6px;
    padding: 5px 6px;
    color: rgba(255,255,255,0.65);
    font-size: 10px;
    font-family: var(--font-body);
    outline: none;
    cursor: pointer;
    transition: border-color 0.15s;
  }
  .chats-date-field input[type="date"]:focus { border-color: rgba(74,124,111,0.5); }
  .chats-date-field input[type="date"]::-webkit-calendar-picker-indicator {
    filter: invert(0.5);
    cursor: pointer;
    width: 10px;
    height: 10px;
  }

  .chats-filter-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 3px 0 0;
  }
  .chats-filter-active-text {
    font-size: 10px;
    color: rgba(255,140,100,0.75);
    font-family: var(--font-body);
    font-weight: 600;
    cursor: pointer;
    background: none;
    border: none;
    padding: 0;
    display: flex;
    align-items: center;
    gap: 4px;
    transition: color 0.15s;
  }
  .chats-filter-active-text:hover { color: rgba(255,140,100,1); }
  .chats-results-label {
    font-size: 10px;
    color: rgba(255,255,255,0.2);
    font-family: var(--font-body);
  }


  /* ═══════════════════════════════════════════════
     DELETE & AUTO-DELETE STYLING
  ═══════════════════════════════════════════════ */

  /* ── Per-session delete button ── */
  .session-item {
    position: relative;
  }
  .session-delete-btn {
    position: absolute;
    right: 8px;
    top: 50%;
    transform: translateY(-50%);
    width: 24px;
    height: 24px;
    border-radius: 6px;
    background: rgba(168,50,50,0.0);
    border: none;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    color: rgba(255,100,100,0.0);
    font-size: 12px;
    transition: background 0.15s, color 0.15s, opacity 0.15s;
    flex-shrink: 0;
    padding: 0;
    z-index: 2;
  }
  .session-item:hover .session-delete-btn {
    background: rgba(168,50,50,0.15);
    color: rgba(255,110,110,0.75);
  }
  .session-delete-btn:hover {
    background: rgba(168,50,50,0.3) !important;
    color: rgba(255,100,100,1) !important;
  }

  /* ── Inline confirm delete row ── */
  .session-confirm-row {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 8px 10px;
    background: rgba(168,50,50,0.12);
    border: 1px solid rgba(168,50,50,0.2);
    border-radius: var(--radius-sm);
    margin: 2px 4px 4px;
    animation: fadeIn 0.15s ease-out;
  }
  .session-confirm-text {
    flex: 1;
    font-size: 11.5px;
    color: rgba(255,180,180,0.85);
    font-family: var(--font-body);
    line-height: 1.4;
  }
  .session-confirm-cancel {
    padding: 4px 9px;
    border-radius: 5px;
    background: rgba(255,255,255,0.07);
    border: 1px solid rgba(255,255,255,0.1);
    color: rgba(255,255,255,0.5);
    font-size: 11px;
    font-family: var(--font-body);
    cursor: pointer;
    font-weight: 500;
    transition: all 0.15s;
    flex-shrink: 0;
    white-space: nowrap;
  }
  .session-confirm-cancel:hover {
    background: rgba(255,255,255,0.12);
    color: rgba(255,255,255,0.75);
  }
  .session-confirm-delete {
    padding: 4px 9px;
    border-radius: 5px;
    background: rgba(168,50,50,0.35);
    border: 1px solid rgba(168,50,50,0.45);
    color: rgba(255,160,160,0.95);
    font-size: 11px;
    font-family: var(--font-body);
    cursor: pointer;
    font-weight: 600;
    transition: all 0.15s;
    flex-shrink: 0;
    white-space: nowrap;
  }
  .session-confirm-delete:hover {
    background: rgba(168,50,50,0.55);
    color: #fff;
  }
  .session-deleting-spinner {
    width: 14px;
    height: 14px;
    border: 2px solid rgba(168,50,50,0.2);
    border-top-color: rgba(255,100,100,0.7);
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
    flex-shrink: 0;
  }

  /* ═══════════════════════════════════════════════
     MODAL OVERLAY & BOX
  ═══════════════════════════════════════════════ */
  .modal-overlay {
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.55);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    z-index: 500;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    animation: fadeIn 0.18s ease-out;
  }
  .modal-box {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-xl);
    box-shadow: var(--shadow-xl);
    width: 100%;
    max-width: 440px;
    max-height: 90vh;
    overflow-y: auto;
    animation: fadeUp 0.22s ease-out;
  }
  .modal-header {
    padding: 24px 24px 0;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
  }
  .modal-header-text {}
  .modal-title {
    font-family: var(--font-display);
    font-size: 20px;
    font-weight: 600;
    color: var(--text-1);
    margin: 0 0 4px;
    line-height: 1.25;
  }
  .modal-subtitle {
    font-size: 13px;
    color: var(--text-3);
    font-family: var(--font-body);
    margin: 0;
    line-height: 1.55;
  }
  .modal-close-btn {
    width: 32px;
    height: 32px;
    border-radius: var(--radius-sm);
    border: 1.5px solid var(--border-2);
    background: transparent;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--text-3);
    font-size: 16px;
    flex-shrink: 0;
    transition: all 0.15s;
  }
  .modal-close-btn:hover {
    background: var(--surface-3);
    color: var(--text-1);
    border-color: var(--text-3);
  }
  .modal-body {
    padding: 20px 24px 24px;
  }
  .modal-footer {
    padding: 0 24px 24px;
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }

  /* ═══════════════════════════════════════════════
     AUTO-DELETE POLICY CARDS
  ═══════════════════════════════════════════════ */
  .policy-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-bottom: 16px;
  }
  .policy-card {
    padding: 14px 16px;
    border-radius: var(--radius-md);
    border: 1.5px solid var(--border);
    background: var(--surface-2);
    cursor: pointer;
    transition: all 0.18s;
    text-align: left;
    font-family: var(--font-body);
    position: relative;
    overflow: hidden;
  }
  .policy-card:hover {
    border-color: var(--primary);
    background: var(--primary-light);
  }
  .policy-card.selected {
    border-color: var(--primary);
    background: var(--primary-light);
    box-shadow: 0 0 0 3px var(--primary-glow);
  }
  .policy-card-icon {
    font-size: 20px;
    margin-bottom: 8px;
    display: block;
  }
  .policy-card-title {
    font-size: 14px;
    font-weight: 700;
    color: var(--text-1);
    display: block;
    margin-bottom: 3px;
  }
  .policy-card-desc {
    font-size: 11.5px;
    color: var(--text-3);
    line-height: 1.45;
    display: block;
  }
  .policy-card.selected .policy-card-title { color: var(--primary); }
  .policy-card.selected .policy-card-desc  { color: var(--primary); opacity: 0.7; }
  .policy-check {
    position: absolute;
    top: 10px;
    right: 10px;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: var(--primary);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 10px;
    color: white;
    opacity: 0;
    transform: scale(0.6);
    transition: all 0.2s;
  }
  .policy-card.selected .policy-check {
    opacity: 1;
    transform: scale(1);
  }

  /* ── Custom days input ── */
  .custom-days-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px 14px;
    background: var(--surface-2);
    border: 1.5px solid var(--border);
    border-radius: var(--radius-md);
    margin-bottom: 16px;
    animation: fadeUp 0.18s ease-out;
  }
  .custom-days-row label {
    font-size: 13px;
    color: var(--text-2);
    font-family: var(--font-body);
    font-weight: 500;
    flex: 1;
  }
  .custom-days-input {
    width: 72px;
    padding: 7px 10px;
    border-radius: var(--radius-sm);
    border: 1.5px solid var(--border-2);
    background: var(--surface);
    color: var(--text-1);
    font-size: 14px;
    font-family: var(--font-body);
    font-weight: 600;
    outline: none;
    text-align: center;
    transition: border-color 0.18s;
  }
  .custom-days-input:focus { border-color: var(--primary); }
  .custom-days-unit {
    font-size: 12px;
    color: var(--text-3);
    font-family: var(--font-body);
    white-space: nowrap;
  }

  /* ── Policy warning box ── */
  .policy-warning {
    padding: 12px 14px;
    background: var(--warning-light);
    border: 1px solid rgba(138,106,31,0.25);
    border-radius: var(--radius-md);
    margin-bottom: 16px;
    display: flex;
    gap: 10px;
    align-items: flex-start;
  }
  .policy-warning-icon { font-size: 16px; flex-shrink: 0; margin-top: 1px; }
  .policy-warning-text {
    font-size: 12px;
    color: var(--text-2);
    font-family: var(--font-body);
    line-height: 1.6;
  }
  .policy-warning strong { color: var(--warning); }

  /* ── Active policy banner in chats panel ── */
  .auto-delete-banner {
    margin: 6px 10px 0;
    padding: 7px 10px;
    background: rgba(74,124,111,0.1);
    border: 1px solid rgba(74,124,111,0.18);
    border-radius: 7px;
    display: flex;
    align-items: center;
    gap: 7px;
    cursor: pointer;
    transition: all 0.15s;
  }
  .auto-delete-banner:hover {
    background: rgba(74,124,111,0.16);
    border-color: rgba(74,124,111,0.3);
  }
  .auto-delete-banner-icon { font-size: 12px; }
  .auto-delete-banner-text {
    flex: 1;
    font-size: 10.5px;
    color: rgba(255,255,255,0.4);
    font-family: var(--font-body);
    line-height: 1.3;
  }
  .auto-delete-banner-text strong {
    color: rgba(255,255,255,0.6);
    font-weight: 600;
  }
  .auto-delete-banner-edit {
    font-size: 10px;
    color: rgba(74,124,111,0.9);
    font-family: var(--font-body);
    font-weight: 600;
    flex-shrink: 0;
  }

  /* ── Settings nav button in home ── */
  .settings-nav-btn {
    display: flex;
    align-items: center;
    gap: 11px;
    padding: 9px 10px;
    margin: 0 0 2px;
    border-radius: var(--radius-sm);
    cursor: pointer;
    border: none;
    background: transparent;
    width: 100%;
    text-align: left;
    transition: background 0.15s;
    font-family: var(--font-body);
    color: rgba(255,255,255,0.45);
    font-size: 12.5px;
    font-weight: 500;
  }
  .settings-nav-btn:hover {
    background: var(--sidebar-hover);
    color: rgba(255,255,255,0.7);
  }
  .settings-nav-icon {
    width: 28px;
    height: 28px;
    border-radius: 7px;
    background: rgba(255,255,255,0.06);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    flex-shrink: 0;
  }

  /* ── Delete sessions count badge in modal ── */
  .affected-count-badge {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 4px 10px;
    background: var(--danger-light);
    border: 1px solid rgba(168,50,50,0.2);
    border-radius: 99px;
    font-size: 12px;
    font-weight: 600;
    color: var(--danger);
    font-family: var(--font-body);
  }

  .msg-animate { animation: slide-msg 0.28s ease-out forwards; }
  .fade-up { animation: fadeUp 0.4s ease-out forwards; }
  .fade-in { animation: fadeIn 0.35s ease-out forwards; }
  .slide-in { animation: slideIn 0.3s ease-out forwards; }

  /* ── Hover lifts ── */
  .card-hover { transition: transform 0.2s ease, box-shadow 0.2s ease; }
  .card-hover:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }

  /* ── App Layout ── */
  .app-shell {
    display: flex;
    height: 100vh;
    overflow: hidden;
    background: var(--bg);
  }

  /* ── Sidebar ── */
  .sidebar {
    width: var(--sidebar-width);
    min-width: var(--sidebar-width);
    height: 100vh;
    background: var(--sidebar-bg);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    transition: width 0.28s cubic-bezier(0.4,0,0.2,1), min-width 0.28s cubic-bezier(0.4,0,0.2,1);
    position: relative;
    z-index: 20;
    flex-shrink: 0;
  }
  .sidebar.collapsed {
    width: 0;
    min-width: 0;
  }
  .sidebar-inner {
    width: var(--sidebar-width);
    height: 100%;
    display: flex;
    flex-direction: column;
    overflow: hidden;   /* clips the sliding second screen */
  }
  /* The sidebar-home-nav scrolls, screens container does not */
  .sidebar-home-nav {
    flex: 1;
    overflow-y: auto;
    padding: 4px 8px;
  }

  .sidebar-header {
    padding: 16px 14px 12px;
    display: flex;
    align-items: center;
    gap: 10px;
    border-bottom: 1px solid var(--sidebar-border);
    flex-shrink: 0;
  }

  .sidebar-logo {
    width: 32px;
    height: 32px;
    border-radius: 9px;
    background: linear-gradient(135deg, #4a7c6f, #3a6359);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 15px;
    flex-shrink: 0;
  }

  .sidebar-brand {
    font-family: var(--font-display);
    font-size: 15px;
    font-weight: 600;
    color: rgba(255,255,255,0.9);
    white-space: nowrap;
    overflow: hidden;
  }

  .new-session-btn {
    margin: 12px 12px 8px;
    padding: 10px 14px;
    background: rgba(74,124,111,0.18);
    border: 1px solid rgba(74,124,111,0.3);
    border-radius: var(--radius-md);
    color: rgba(255,255,255,0.85);
    font-size: 13px;
    font-weight: 600;
    font-family: var(--font-body);
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 8px;
    transition: all 0.18s;
    white-space: nowrap;
  }
  .new-session-btn:hover {
    background: rgba(74,124,111,0.28);
    border-color: rgba(74,124,111,0.5);
  }

  .sidebar-search {
    margin: 0 12px 8px;
    padding: 8px 12px;
    background: rgba(255,255,255,0.06);
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: var(--radius-sm);
    color: rgba(255,255,255,0.75);
    font-size: 12px;
    font-family: var(--font-body);
    outline: none;
    width: calc(100% - 24px);
    transition: all 0.18s;
  }
  .sidebar-search::placeholder { color: rgba(255,255,255,0.3); }
  .sidebar-search:focus { border-color: rgba(74,124,111,0.5); background: rgba(255,255,255,0.09); }

  .sidebar-section-label {
    padding: 10px 16px 5px;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 1.2px;
    text-transform: uppercase;
    color: rgba(255,255,255,0.25);
    font-family: var(--font-body);
  }

  .sidebar-sessions {
    flex: 1;
    overflow-y: auto;
    padding: 0 8px;
  }

  .session-item {
    padding: 9px 10px;
    border-radius: var(--radius-sm);
    cursor: pointer;
    display: flex;
    align-items: flex-start;
    gap: 10px;
    transition: background 0.15s;
    margin-bottom: 2px;
    position: relative;
  }
  .session-item:hover { background: var(--sidebar-hover); }
  .session-item.active { background: var(--sidebar-active); }

  .session-item-icon {
    width: 28px;
    height: 28px;
    border-radius: 7px;
    background: rgba(255,255,255,0.07);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    flex-shrink: 0;
    margin-top: 1px;
  }
  .session-item.active .session-item-icon {
    background: rgba(74,124,111,0.3);
  }

  .session-item-text {
    flex: 1;
    min-width: 0;
  }
  .session-item-title {
    font-size: 12.5px;
    font-weight: 500;
    color: rgba(255,255,255,0.7);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    font-family: var(--font-body);
    line-height: 1.4;
  }
  .session-item.active .session-item-title {
    color: rgba(255,255,255,0.92);
    font-weight: 600;
  }
  .session-item-date {
    font-size: 10.5px;
    color: rgba(255,255,255,0.28);
    font-family: var(--font-body);
    margin-top: 2px;
  }

  .session-report-badge {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--primary);
    flex-shrink: 0;
    margin-top: 6px;
    box-shadow: 0 0 6px rgba(74,124,111,0.6);
  }

  .sidebar-divider {
    height: 1px;
    background: var(--sidebar-border);
    margin: 8px 12px;
  }

  .sidebar-nav-item {
    padding: 9px 10px;
    border-radius: var(--radius-sm);
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 10px;
    transition: background 0.15s;
    color: rgba(255,255,255,0.5);
    font-size: 12.5px;
    font-weight: 500;
    font-family: var(--font-body);
    margin: 0 0 2px;
  }
  .sidebar-nav-item:hover { background: var(--sidebar-hover); color: rgba(255,255,255,0.75); }
  .sidebar-nav-item-icon { font-size: 14px; width: 22px; text-align: center; flex-shrink: 0; }

  .sidebar-footer {
    padding: 8px;
    border-top: 1px solid var(--sidebar-border);
    flex-shrink: 0;
  }

  .sidebar-user {
    padding: 10px 10px;
    border-radius: var(--radius-sm);
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .sidebar-user-avatar {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: linear-gradient(135deg, #4a7c6f, #3a6359);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    font-weight: 700;
    color: white;
    flex-shrink: 0;
    font-family: var(--font-body);
  }
  .sidebar-username {
    font-size: 12.5px;
    font-weight: 600;
    color: rgba(255,255,255,0.65);
    font-family: var(--font-body);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* ── Sidebar Mobile Overlay ── */
  .sidebar-overlay {
    display: none;
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.5);
    z-index: 19;
    backdrop-filter: blur(2px);
  }

  /* ── Main Content ── */
  .main-content {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    position: relative;
  }

  /* ── Top Nav Bar ── */
  .top-navbar {
    height: 52px;
    padding: 0 16px;
    display: flex;
    align-items: center;
    gap: 12px;
    background: var(--surface);
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
    z-index: 10;
  }

  .toggle-btn {
    width: 34px;
    height: 34px;
    border-radius: var(--radius-sm);
    border: none;
    background: transparent;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--text-2);
    transition: all 0.15s;
    flex-shrink: 0;
  }
  .toggle-btn:hover { background: var(--surface-3); color: var(--text-1); }

  .top-navbar-title {
    font-size: 14px;
    font-weight: 600;
    color: var(--text-1);
    font-family: var(--font-body);
    flex: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .top-navbar-actions {
    display: flex;
    gap: 8px;
    align-items: center;
  }

  /* ── Buttons ── */
  .btn-primary {
    font-family: var(--font-body);
    background: var(--primary);
    color: white;
    border: none;
    border-radius: var(--radius-md);
    padding: 13px 28px;
    font-size: 15px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.2s, transform 0.15s, box-shadow 0.2s;
    letter-spacing: 0.01em;
  }
  .btn-primary:hover { background: var(--primary-2); transform: translateY(-1px); box-shadow: 0 4px 16px var(--primary-glow); }
  .btn-primary:active { transform: translateY(0); }

  .btn-ghost {
    font-family: var(--font-body);
    background: transparent;
    color: var(--text-2);
    border: 1.5px solid var(--border-2);
    border-radius: var(--radius-md);
    padding: 11px 22px;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s;
  }
  .btn-ghost:hover { background: var(--surface-3); border-color: var(--text-3); color: var(--text-1); }

  .btn-ghost-sm {
    font-family: var(--font-body);
    background: transparent;
    color: var(--text-2);
    border: 1.5px solid var(--border-2);
    border-radius: var(--radius-sm);
    padding: 7px 14px;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s;
  }
  .btn-ghost-sm:hover { background: var(--surface-3); border-color: var(--text-3); color: var(--text-1); }

  .btn-danger {
    font-family: var(--font-body);
    background: var(--danger-btn-bg);
    color: var(--danger);
    border: 1.5px solid rgba(168,50,50,0.2);
    border-radius: var(--radius-md);
    padding: 11px 22px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: background var(--theme-transition), border-color 0.2s, transform 0.15s;
  }
  .btn-danger:hover { background: var(--danger-light); border-color: rgba(168,50,50,0.4); }

  /* ── Theme Toggle ── */
  .theme-toggle {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border-radius: var(--radius-sm);
    cursor: pointer;
    border: none;
    background: transparent;
    width: 100%;
    transition: background 0.15s;
  }
  .theme-toggle:hover { background: var(--sidebar-hover); }
  .theme-toggle-track {
    width: 36px;
    height: 20px;
    border-radius: 99px;
    background: rgba(255,255,255,0.1);
    border: 1px solid rgba(255,255,255,0.12);
    position: relative;
    flex-shrink: 0;
    transition: background 0.25s;
  }
  .theme-toggle-track.dark {
    background: rgba(92,144,128,0.35);
    border-color: rgba(92,144,128,0.4);
  }
  .theme-toggle-thumb {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: rgba(255,255,255,0.4);
    transition: transform 0.22s cubic-bezier(0.4,0,0.2,1), background 0.22s;
  }
  .theme-toggle-track.dark .theme-toggle-thumb {
    transform: translateX(16px);
    background: rgba(92,144,128,0.9);
  }
  .theme-toggle-label {
    font-size: 12px;
    font-weight: 500;
    color: rgba(255,255,255,0.45);
    font-family: var(--font-body);
    flex: 1;
    text-align: left;
  }
  .theme-toggle-icon {
    font-size: 13px;
    flex-shrink: 0;
    opacity: 0.55;
    transition: opacity 0.2s;
  }
  .theme-toggle:hover .theme-toggle-icon { opacity: 0.8; }

  /* ── Last session context card (welcome screen) ── */
  .last-session-card {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 14px 18px;
    background: var(--primary-light);
    border: 1px solid rgba(74,124,111,0.18);
    border-radius: var(--radius-md);
    margin-bottom: 24px;
    text-align: left;
    cursor: pointer;
    transition: background 0.18s, border-color 0.18s;
    animation: fadeUp 0.5s ease-out 0.2s both;
  }
  .last-session-card:hover {
    background: rgba(74,124,111,0.16);
    border-color: rgba(74,124,111,0.3);
  }
  .last-session-card-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--primary);
    flex-shrink: 0;
    margin-top: 5px;
    box-shadow: 0 0 8px var(--primary-glow);
  }
  .last-session-card-text {
    flex: 1;
    min-width: 0;
  }
  .last-session-card-label {
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: var(--primary);
    font-family: var(--font-body);
    margin-bottom: 4px;
  }
  .last-session-card-preview {
    font-size: 13px;
    color: var(--text-2);
    font-family: var(--font-body);
    line-height: 1.55;
    overflow: hidden;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }
  .last-session-card-when {
    font-size: 11px;
    color: var(--text-3);
    font-family: var(--font-body);
    margin-top: 5px;
  }

  /* ── Smart welcome typing animation ── */
  @keyframes cursor-blink {
    0%, 100% { opacity: 1; }
    50%       { opacity: 0; }
  }
  .typing-cursor {
    display: inline-block;
    width: 2px;
    height: 1em;
    background: var(--primary);
    margin-left: 2px;
    vertical-align: text-bottom;
    animation: cursor-blink 1s step-end infinite;
    border-radius: 1px;
  }

  .tag {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 4px 10px; border-radius: 99px;
    font-size: 12px; font-weight: 500; font-family: var(--font-body);
  }

  .input-field {
    font-family: var(--font-body);
    width: 100%;
    padding: 14px 18px;
    font-size: 15px;
    color: var(--text-1);
    background: var(--surface-2);
    border: 1.5px solid var(--border);
    border-radius: var(--radius-md);
    outline: none;
    transition: border-color 0.2s, box-shadow 0.2s;
    resize: none;
  }
  .input-field::placeholder { color: var(--text-3); }
  .input-field:focus { border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-light); }

  .section-card {
    background: var(--surface);
    border: 1.5px solid var(--border);
    border-radius: var(--radius-lg);
    padding: 24px;
    margin-bottom: 16px;
  }

  .section-title {
    font-family: var(--font-display);
    font-size: 18px;
    font-weight: 600;
    color: var(--text-1);
    margin: 0 0 4px 0;
  }

  .section-sub {
    font-size: 13px;
    color: var(--text-3);
    margin: 0 0 18px 0;
    font-weight: 400;
  }

  .progress-bar-bg {
    background: var(--border);
    border-radius: 99px;
    overflow: hidden;
  }

  .severity-pill {
    font-family: var(--font-body);
    font-size: 10px; font-weight: 700;
    text-transform: uppercase; letter-spacing: 0.8px;
    padding: 3px 9px; border-radius: 99px;
    color: white;
  }

  /* ── Empty State ── */
  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 40px 20px;
    text-align: center;
  }

  /* ── Chat Input Area ── */
  .chat-input-wrapper {
    padding: 14px 20px 16px;
    border-top: 1px solid var(--border);
    background: var(--surface);
    flex-shrink: 0;
  }

  .chat-input-bar {
    display: flex;
    gap: 10px;
    align-items: center;
    background: var(--surface-2);
    border: 1.5px solid var(--border);
    border-radius: 24px;
    padding: 6px 6px 6px 18px;
    transition: border-color 0.2s, box-shadow 0.2s;
  }
  .chat-input-bar:focus-within {
    border-color: var(--primary);
    box-shadow: 0 0 0 3px var(--primary-light);
  }
  .chat-input-bar input {
    flex: 1;
    font-family: var(--font-body);
    font-size: 14px;
    color: var(--text-1);
    background: transparent;
    border: none;
    outline: none;
    padding: 6px 0;
  }
  .chat-input-bar input::placeholder { color: var(--text-3); }

  /* ── Welcome Grid ── */
  .welcome-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
    margin-bottom: 32px;
  }
  @media (max-width: 480px) {
    .welcome-grid { grid-template-columns: 1fr; }
  }

  /* ── Responsive ── */
  @media (max-width: 768px) {
    .sidebar {
      position: fixed;
      top: 0;
      left: 0;
      z-index: 25;
      animation: sidebar-slide 0.25s ease-out;
    }
    .sidebar.collapsed {
      transform: translateX(-100%);
      animation: none;
    }
    .sidebar-overlay { display: block; }
    .sidebar-overlay.hidden { display: none; }
  }

  @media print {
    .no-print { display: none !important; }
    .sidebar { display: none !important; }
    body { background: white !important; }
  }

  /* ── Typing Comfort Prompt ── */
  @keyframes nudge-in {
    from { opacity: 0; transform: translateY(6px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  .typing-nudge {
    text-align: center;
    font-family: var(--font-display);
    font-style: italic;
    font-size: 13px;
    color: var(--text-3);
    padding: 8px 16px 2px;
    animation: nudge-in 0.5s ease;
    letter-spacing: 0.01em;
  }

  /* ── Mood Check-in Screen ── */
  .mood-checkin-overlay {
    position: fixed;
    inset: 0;
    z-index: 180;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
  }
  .mood-checkin-backdrop {
    position: absolute;
    inset: 0;
    background: rgba(10,8,6,0.75);
    backdrop-filter: blur(14px) saturate(0.7);
    -webkit-backdrop-filter: blur(14px) saturate(0.7);
  }
  .mood-checkin-box {
    position: relative;
    z-index: 1;
    width: 100%;
    max-width: 480px;
    background: var(--surface);
    border: 1.5px solid var(--border);
    border-radius: var(--radius-xl);
    box-shadow: var(--shadow-xl);
    padding: 36px 32px 28px;
    text-align: center;
    animation: zen-in 0.35s cubic-bezier(0.34, 1.28, 0.64, 1);
  }
  .mood-checkin-title {
    font-family: var(--font-display);
    font-size: 22px;
    font-weight: 600;
    color: var(--text-1);
    margin: 0 0 6px;
  }
  .mood-checkin-sub {
    font-size: 13px;
    color: var(--text-3);
    margin: 0 0 28px;
    font-family: var(--font-body);
    line-height: 1.6;
  }
  .mood-emojis {
    display: flex;
    justify-content: center;
    gap: 12px;
    margin-bottom: 20px;
    flex-wrap: wrap;
  }
  .mood-emoji-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 14px 12px;
    border-radius: var(--radius-md);
    border: 2px solid transparent;
    background: var(--surface-2);
    cursor: pointer;
    transition: all 0.18s;
    min-width: 64px;
  }
  .mood-emoji-btn:hover {
    background: var(--primary-light);
    border-color: var(--primary);
    transform: translateY(-2px);
  }
  .mood-emoji-btn.selected {
    background: var(--primary-light);
    border-color: var(--primary);
    box-shadow: 0 0 0 3px var(--primary-glow);
    transform: translateY(-2px) scale(1.04);
  }
  .mood-emoji-icon { font-size: 30px; line-height: 1; }
  .mood-emoji-label {
    font-size: 10px;
    font-weight: 600;
    color: var(--text-3);
    font-family: var(--font-body);
    letter-spacing: 0.02em;
    text-transform: uppercase;
  }
  .mood-emoji-btn.selected .mood-emoji-label { color: var(--primary); }
  .mood-checkin-note {
    width: 100%;
    font-family: var(--font-body);
    font-size: 13.5px;
    color: var(--text-1);
    background: var(--surface-2);
    border: 1.5px solid var(--border);
    border-radius: var(--radius-md);
    padding: 12px 14px;
    outline: none;
    resize: none;
    margin-bottom: 20px;
    transition: border-color 0.2s;
    line-height: 1.6;
  }
  .mood-checkin-note:focus { border-color: var(--primary); }
  .mood-checkin-note::placeholder { color: var(--text-4); font-style: italic; }

  /* ── Affirmation of the Day ── */
  .affirmation-card {
    background: linear-gradient(135deg, var(--primary-light) 0%, var(--accent-light) 100%);
    border: 1.5px solid var(--border);
    border-radius: var(--radius-lg);
    padding: 20px 22px;
    margin-bottom: 20px;
    position: relative;
    overflow: hidden;
  }
  .affirmation-quote-mark {
    position: absolute;
    top: -4px;
    left: 14px;
    font-size: 60px;
    color: var(--primary);
    opacity: 0.12;
    font-family: var(--font-display);
    line-height: 1;
    pointer-events: none;
    user-select: none;
  }
  .affirmation-label {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: var(--primary);
    margin-bottom: 8px;
    font-family: var(--font-body);
    display: flex;
    align-items: center;
    gap: 5px;
  }
  .affirmation-text {
    font-family: var(--font-display);
    font-size: 15px;
    font-style: italic;
    color: var(--text-1);
    line-height: 1.65;
    margin: 0;
  }
  .affirmation-theme-tag {
    display: inline-block;
    margin-top: 10px;
    font-size: 10px;
    color: var(--text-3);
    font-family: var(--font-body);
    background: var(--surface-3);
    border: 1px solid var(--border);
    border-radius: 99px;
    padding: 2px 8px;
  }
`;
  document.head.appendChild(css);
};

// ─── Password Hashing (SHA-256 via Web Crypto API) ──────────────────────────
const hashPassword = async (plaintext) => {
  if (!plaintext) return '';
  const encoder = new TextEncoder();
  const data = encoder.encode(plaintext);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};

// ─── Helpers ────────────────────────────────────────────────────────────────
const THEME_ICONS = {
  'Academic Stress':'🎓','Work Stress':'💼','Relationships':'💕',
  'Family':'🏡','Anxiety':'🌊','Depression':'🌧️','Sleep':'🌙',
  'Health':'🌿','Loneliness':'🕊️','Self Esteem':'🪞',
  'Sibling Conflict':'👥','Career-Family Tension':'🎯',
  'Family Financial Pressure':'🏦','Loss of Autonomy':'🔒',
  'Family Obligation & Guilt':'⚖️',
};
const getThemeIcon = n => THEME_ICONS[n] || '💭';

// ─── Mood Check-in Options ───────────────────────────────────────────────────
const MOODS = [
  { emoji:'😔', label:'Low',      value:'low',      context:"I'm feeling quite low and heavy today." },
  { emoji:'😟', label:'Anxious',  value:'anxious',  context:"I'm feeling anxious and unsettled today." },
  { emoji:'😐', label:'Okay',     value:'okay',     context:"I'm feeling okay — not great, not bad." },
  { emoji:'🙂', label:'Good',     value:'good',     context:"I'm feeling reasonably good today." },
  { emoji:'😊', label:'Calm',     value:'calm',     context:"I'm feeling calm and at ease today." },
];

// ─── Affirmation Data ────────────────────────────────────────────────────────
const AFFIRMATIONS = [
  // General
  { text: "You don't have to have it all figured out. Showing up is enough.", theme: null },
  { text: "Every moment you choose to care for yourself is an act of quiet courage.", theme: null },
  { text: "Rest is not a reward — it's a right. You deserve to breathe.", theme: null },
  { text: "Your feelings are valid, even the ones that are hard to name.", theme: null },
  { text: "Small steps still move you forward. You are making progress.", theme: null },
  { text: "You are more than your hardest days.", theme: null },
  { text: "It's okay to not be okay. Healing isn't linear.", theme: null },
  // Anxiety
  { text: "This feeling will pass. You have weathered storms before.", theme: 'Anxiety' },
  { text: "You are safe right now, in this moment. One breath at a time.", theme: 'Anxiety' },
  { text: "Your mind is trying to protect you. You can gently remind it you are okay.", theme: 'Anxiety' },
  // Stress (Work/Academic)
  { text: "You are doing the best you can with what you have today — that is enough.", theme: 'Work Stress' },
  { text: "Your worth is not measured by your productivity.", theme: 'Academic Stress' },
  { text: "Pause. Breathe. The world can wait a moment for you.", theme: 'Work Stress' },
  // Loneliness
  { text: "You are not alone in feeling alone. Connection begins with yourself.", theme: 'Loneliness' },
  { text: "Reaching out — even here — takes real strength. You did that.", theme: 'Loneliness' },
  // Self Esteem
  { text: "You are allowed to take up space. Your presence matters.", theme: 'Self Esteem' },
  { text: "You are enough, exactly as you are, in this very moment.", theme: 'Self Esteem' },
  // Relationships
  { text: "Setting a boundary is an act of self-respect, not selfishness.", theme: 'Relationships' },
  { text: "Healthy relationships begin with how you relate to yourself.", theme: 'Relationships' },
  // Sleep
  { text: "Letting go of the day is a skill. Be patient with yourself tonight.", theme: 'Sleep' },
  // Depression
  { text: "Even on the darkest days, you came back. That matters enormously.", theme: 'Depression' },
  { text: "You don't have to feel hopeful right now. Just stay. That's enough.", theme: 'Depression' },
  // Family
  { text: "You can love your family and still protect your peace.", theme: 'Family' },
];

/**
 * Picks an affirmation for today — stable per calendar day.
 * If the user has session themes, prefers a matching affirmation.
 */
const getTodaysAffirmation = (previousSessions = []) => {
  const dayIndex = Math.floor(Date.now() / 86400000); // changes once per day
  // Collect all themes from past sessions
  const allThemes = previousSessions.flatMap(s => s.themes || []).filter(Boolean);
  // Try to find a themed affirmation matching their history
  if (allThemes.length > 0) {
    const themed = AFFIRMATIONS.filter(a => a.theme && allThemes.includes(a.theme));
    if (themed.length > 0) return themed[dayIndex % themed.length];
  }
  // Fall back to general + all
  return AFFIRMATIONS[dayIndex % AFFIRMATIONS.length];
};

const EMOTION_COLORS = {
  Stress:'#c0392b',Anxiety:'#b45309',Sadness:'#5b6ca8',Anger:'#a83232',
  Hopelessness:'#7c3aed',Guilt:'#9d174d',Fear:'#b45309',Loneliness:'#0e7490',
  Frustration:'#b91c1c',Powerlessness:'#6d28d9',Conflict:'#9f1239',Pressure:'#c2410c',
};
const emotionColor = n => EMOTION_COLORS[n] || '#a8a29e';

const SEVERITY_COLORS = {
  primary:'#c0392b',secondary:'#b45309',contributing:'#1d6fa4',
  high:'#c0392b',moderate:'#b45309',mild:'#1d6fa4',
};
const severityColor = s => SEVERITY_COLORS[s] || '#a8a29e';

const moodMeta = m => {
  if (m === 'positive')   return { emoji:'☀️', color:'#2d6a4f' };
  if (['struggling','distressed'].includes(m)) return { emoji:'🌧️', color:'#a83232' };
  if (m === 'stressed')   return { emoji:'🌊', color:'#b45309' };
  if (m === 'concerned')  return { emoji:'🌤️', color:'#a86d2f' };
  return { emoji:'⛅', color:'#57534e' };
};
const trendMeta = t => {
  if (t === 'improving') return { icon:'↗', color:'#2d6a4f' };
  if (t === 'declining') return { icon:'↘', color:'#a83232' };
  if (t === 'volatile')  return { icon:'⇅', color:'#b45309' };
  return { icon:'→', color:'#a8a29e' };
};

// Group sessions by date label ────────────────────────────────────────────────
const groupSessionsByDate = sessions => {
  const now   = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yest  = new Date(today); yest.setDate(yest.getDate() - 1);
  const week  = new Date(today); week.setDate(week.getDate() - 7);
  const month = new Date(today); month.setDate(month.getDate() - 30);

  const groups = { Today:[], Yesterday:[], 'Past 7 days':[], 'Past 30 days':[], Older:[] };
  sessions.forEach(s => {
    const d = s.startTime ? new Date(s.startTime) : null;
    if (!d) { groups.Older.push(s); return; }
    const day = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    if (day >= today)      groups.Today.push(s);
    else if (day >= yest)  groups.Yesterday.push(s);
    else if (d >= week)    groups['Past 7 days'].push(s);
    else if (d >= month)   groups['Past 30 days'].push(s);
    else                   groups.Older.push(s);
  });
  return Object.entries(groups).filter(([,v]) => v.length > 0);
};

// ─── Shared Report Renderer ──────────────────────────────────────────────────
const SessionReport = ({ summary }) => {
  const ds   = summary.distress_score || { score: 0, level: 'Unknown', color: '#a8a29e' };
  const traj = summary.sentiment_trajectory || {};
  const meta = summary.session_metadata || {};
  const sentimentVal = meta.sentiment || 0;

  const estimatedDs = ds.score > 0 ? ds : (() => {
    const raw = Math.min(100, Math.round(Math.abs(Math.min(sentimentVal, 0)) * 80 + (summary.emotions || []).length * 6));
    const lvl = raw >= 75 ? ['Severe','#a83232'] : raw >= 55 ? ['Moderate-High','#b45309'] :
                raw >= 30 ? ['Mild-Moderate','#1d6fa4'] : ['Low','#2d6a4f'];
    return { score: raw, level: lvl[0], color: lvl[1] };
  })();

  const trajPattern  = (traj.pattern && traj.pattern !== 'stable') ? traj.pattern : (meta.mood_trend || 'stable');
  const trajOpening  = traj.opening_mood || meta.overall_mood || 'neutral';
  const trajClosing  = traj.closing_mood || meta.overall_mood || 'neutral';
  const mm = moodMeta(meta.overall_mood);
  const tm = trendMeta(trajPattern);

  const displayPoints = (() => {
    if (traj.points && traj.points.length > 0) return traj.points;
    const mp = meta.mood_data_sentiments;
    if (mp && mp.length > 0) return mp.map((s,i) => ({ message_index:i+1, score:s, excerpt:`Message ${i+1}` }));
    return null;
  })();

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'16px' }}>

      {/* Clinical Banner */}
      <div style={{ background:'var(--text-1)', borderRadius:'var(--radius-lg)', padding:'28px', color:'white', position:'relative', overflow:'hidden' }}>
        <div style={{ position:'absolute', top:'-30px', right:'-30px', width:'150px', height:'150px', borderRadius:'50%', background:'rgba(255,255,255,0.03)' }} />
        <div style={{ position:'absolute', bottom:'-20px', left:'40%', width:'120px', height:'120px', borderRadius:'50%', background:'rgba(255,255,255,0.02)' }} />
        <div style={{ position:'relative', display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:'20px' }}>
          <div>
            <div style={{ fontSize:'11px', letterSpacing:'2px', textTransform:'uppercase', color:'rgba(255,255,255,0.4)', marginBottom:'10px', fontFamily:'var(--font-body)' }}>Distress Assessment</div>
            <div style={{ fontFamily:'var(--font-display)', fontSize:'52px', fontWeight:'700', color: estimatedDs.color, lineHeight:1 }}>
              {estimatedDs.score}
              <span style={{ fontSize:'20px', color:'rgba(255,255,255,0.35)', fontWeight:'400' }}> /100</span>
            </div>
            <div style={{ marginTop:'8px', fontSize:'14px', color:'rgba(255,255,255,0.6)', fontFamily:'var(--font-body)' }}>
              Level: <span style={{ color: estimatedDs.color, fontWeight:'600' }}>{estimatedDs.level}</span>
            </div>
            <div style={{ marginTop:'10px', background:'rgba(255,255,255,0.08)', borderRadius:'99px', height:'6px', width:'160px', overflow:'hidden' }}>
              <div style={{ height:'100%', width:`${Math.max(estimatedDs.score,3)}%`, background: estimatedDs.color, borderRadius:'99px', transition:'width 1.2s ease' }} />
            </div>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'10px', flex:1, maxWidth:'380px' }}>
            {[
              { label:'Exchanges',          val: meta.message_count || 0, sub: 'messages' },
              { label:'Mood',               val: `${mm.emoji} ${(meta.overall_mood||'neutral')}`, col: mm.color },
              { label:'Trajectory',         val: `${tm.icon} ${trajPattern}`, col: tm.color },
              { label:'Opening → Closing',  val: `${trajOpening} → ${trajClosing}` },
            ].map((item,i) => (
              <div key={i} style={{ background:'rgba(255,255,255,0.06)', borderRadius:'var(--radius-sm)', padding:'14px', backdropFilter:'blur(4px)' }}>
                <div style={{ fontSize:'10px', color:'rgba(255,255,255,0.35)', textTransform:'uppercase', letterSpacing:'1px', marginBottom:'6px', fontFamily:'var(--font-body)' }}>{item.label}</div>
                <div style={{ fontSize:'14px', fontWeight:'600', textTransform:'capitalize', color: item.col || 'rgba(255,255,255,0.9)', fontFamily:'var(--font-body)' }}>{item.val}</div>
              </div>
            ))}
          </div>
        </div>
        {summary.clinical_summary && (
          <div style={{ marginTop:'20px', padding:'16px', background:'rgba(255,255,255,0.05)', borderRadius:'var(--radius-sm)', fontSize:'13px', color:'rgba(255,255,255,0.6)', lineHeight:'1.75', borderLeft:'3px solid rgba(255,255,255,0.15)', fontFamily:'var(--font-body)' }}>
            <span style={{ color:'rgba(255,255,255,0.4)', fontSize:'11px', textTransform:'uppercase', letterSpacing:'1px', display:'block', marginBottom:'6px' }}>Clinical Note</span>
            {summary.clinical_summary}
          </div>
        )}
      </div>

      {/* Crisis Alert */}
      {summary.crisis_resources && (
        <div style={{ background:'var(--danger-light)', border:'2px solid rgba(168,50,50,0.25)', borderRadius:'var(--radius-lg)', padding:'24px' }}>
          <div style={{ display:'flex', alignItems:'center', gap:'10px', marginBottom:'12px' }}>
            <span style={{ fontSize:'20px' }}>🆘</span>
            <h3 style={{ margin:0, fontFamily:'var(--font-display)', fontSize:'18px', color:'var(--danger)' }}>Immediate Support Resources</h3>
          </div>
          <p style={{ color:'#7f1d1d', fontSize:'14px', marginBottom:'16px', fontFamily:'var(--font-body)' }}>{summary.crisis_resources.message}</p>
          <div style={{ display:'flex', flexDirection:'column', gap:'10px' }}>
            {(summary.crisis_resources.resources||[]).map((r,i) => (
              <div key={i} style={{ background:'var(--surface)', padding:'14px 18px', borderRadius:'var(--radius-md)', border:'1px solid rgba(168,50,50,0.15)', display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:'8px' }}>
                <div>
                  <div style={{ fontWeight:'600', color:'var(--danger)', fontSize:'14px', fontFamily:'var(--font-body)' }}>{r.name}</div>
                  <div style={{ fontSize:'12px', color:'#9b1c1c', fontFamily:'var(--font-body)' }}>{r.description}</div>
                </div>
                <div style={{ fontFamily:'var(--font-display)', fontSize:'22px', fontWeight:'700', color:'var(--danger)' }}>{r.contact}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Emotional Profile */}
      {summary.emotions && summary.emotions.length > 0 && (
        <div className="section-card">
          <h3 className="section-title">Emotional Profile</h3>
          <p className="section-sub">Emotions identified and their intensity throughout the session</p>
          <div style={{ display:'flex', flexDirection:'column', gap:'14px' }}>
            {summary.emotions.map((em,i) => {
              const pct = Math.min(Math.round((em.count/summary.emotions[0].count)*100),100);
              return (
                <div key={i}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'6px' }}>
                    <span style={{ fontSize:'14px', fontWeight:'600', color:'var(--text-1)', fontFamily:'var(--font-body)' }}>{em.name}</span>
                    <span style={{ fontSize:'12px', color:'var(--text-3)', fontFamily:'var(--font-body)' }}>
                      {em.count} signal{em.count!==1?'s':''} · <span style={{ color: emotionColor(em.name), fontWeight:'600' }}>{pct>=75?'High':pct>=40?'Moderate':'Mild'}</span>
                    </span>
                  </div>
                  <div className="progress-bar-bg" style={{ height:'8px' }}>
                    <div style={{ height:'100%', width:`${pct}%`, background: emotionColor(em.name), borderRadius:'99px', transition:'width 0.9s ease', opacity:0.75 }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Sentiment Journey */}
      {displayPoints && (
        <div className="section-card">
          <h3 className="section-title">Sentiment Journey</h3>
          <p className="section-sub">How emotional tone shifted across the conversation</p>
          <div style={{ display:'flex', alignItems:'flex-end', gap:'3px', height:'70px', marginBottom:'14px' }}>
            {displayPoints.map((pt,i) => {
              const h = Math.round(((pt.score+1)/2)*60)+8;
              const col = pt.score>0.1 ? '#2d6a4f' : pt.score<-0.1 ? '#a83232' : '#a8a29e';
              return <div key={i} title={`Message ${pt.message_index}: Score ${pt.score}`}
                style={{ flex:1, height:`${h}px`, background:col, borderRadius:'4px 4px 0 0', opacity:0.6, cursor:'help', transition:'height 0.8s ease', minWidth:'8px' }} />;
            })}
          </div>
          <div style={{ display:'flex', justifyContent:'space-between', fontSize:'12px', color:'var(--text-3)', fontFamily:'var(--font-body)' }}>
            <span>Opening: <strong style={{ color:'var(--text-2)', textTransform:'capitalize' }}>{trajOpening}</strong></span>
            <span style={{ color: tm.color, fontWeight:'600', textTransform:'capitalize' }}>{tm.icon} {trajPattern}</span>
            <span>Closing: <strong style={{ color:'var(--text-2)', textTransform:'capitalize' }}>{trajClosing}</strong></span>
          </div>
          <div style={{ display:'flex', gap:'16px', marginTop:'12px' }}>
            {[['#2d6a4f','Positive'],['#a8a29e','Neutral'],['#a83232','Negative']].map(([c,l])=>(
              <span key={l} style={{ display:'flex', alignItems:'center', gap:'5px', fontSize:'11px', color:'var(--text-3)', fontFamily:'var(--font-body)' }}>
                <span style={{ width:'10px',height:'10px',background:c,borderRadius:'2px',opacity:0.6,display:'inline-block' }}/>
                {l}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Root Causes */}
      {summary.root_causes && summary.root_causes.length > 0 && (
        <div className="section-card">
          <h3 className="section-title">Root Cause Analysis</h3>
          <p className="section-sub">Underlying drivers identified behind reported distress</p>
          <div style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
            {summary.root_causes.map((rc,i) => (
              <div key={i} style={{ background:'var(--surface-2)', borderRadius:'var(--radius-md)', padding:'16px', borderLeft:`3px solid ${severityColor(rc.severity)}` }}>
                <div style={{ display:'flex', alignItems:'center', gap:'10px', marginBottom:'8px', flexWrap:'wrap' }}>
                  <span className="severity-pill" style={{ background: severityColor(rc.severity) }}>{rc.severity}</span>
                  <span style={{ fontSize:'15px', fontWeight:'600', color:'var(--text-1)', fontFamily:'var(--font-body)' }}>{rc.cause}</span>
                </div>
                <p style={{ margin:0, fontSize:'13px', color:'var(--text-2)', lineHeight:'1.7', fontFamily:'var(--font-body)' }}>{rc.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Themes */}
      {summary.themes && summary.themes.length > 0 && (
        <div className="section-card">
          <h3 className="section-title">Conversation Themes</h3>
          <p className="section-sub">Topics and concerns that surfaced during the session</p>
          <div style={{ display:'flex', flexDirection:'column', gap:'10px' }}>
            {summary.themes.map((t,i) => (
              <div key={i} style={{ display:'flex', alignItems:'center', gap:'14px', padding:'12px 14px', background:'var(--surface-2)', borderRadius:'var(--radius-md)' }}>
                <span style={{ fontSize:'20px', flexShrink:0 }}>{getThemeIcon(t.name)}</span>
                <span style={{ flex:1, fontSize:'14px', fontWeight:'500', color:'var(--text-1)', fontFamily:'var(--font-body)' }}>{t.name}</span>
                <div className="progress-bar-bg" style={{ width:'100px', height:'6px', flexShrink:0 }}>
                  <div style={{ height:'100%', width:`${Math.min((t.relevance||1)*15,100)}%`, background:'var(--primary)', borderRadius:'99px', opacity:0.7 }} />
                </div>
                <span style={{ fontSize:'11px', color:'var(--text-3)', minWidth:'60px', textAlign:'right', fontFamily:'var(--font-body)' }}>{t.relevance} signal{t.relevance!==1?'s':''}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Cognitive Patterns */}
      {summary.cognitive_patterns && summary.cognitive_patterns.length > 0 && (
        <div className="section-card">
          <h3 className="section-title">Cognitive Patterns</h3>
          <p className="section-sub">Thinking patterns that may be amplifying distress</p>
          <div style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
            {summary.cognitive_patterns.map((cp,i) => (
              <div key={i} style={{ background:'var(--warning-light)', border:'1px solid rgba(180,83,9,0.12)', borderRadius:'var(--radius-md)', padding:'16px', borderLeft:`3px solid ${severityColor(cp.severity)}` }}>
                <div style={{ display:'flex', alignItems:'center', gap:'10px', marginBottom:'8px', flexWrap:'wrap' }}>
                  <span className="severity-pill" style={{ background: severityColor(cp.severity) }}>{cp.severity}</span>
                  <span style={{ fontSize:'15px', fontWeight:'600', color:'var(--text-1)', fontFamily:'var(--font-body)' }}>{cp.pattern}</span>
                </div>
                <p style={{ margin:'0 0 8px', fontSize:'13px', color:'var(--text-2)', lineHeight:'1.6', fontFamily:'var(--font-body)' }}>{cp.description}</p>
                {cp.clinical_note && <p style={{ margin:0, fontSize:'12px', color:'var(--warning)', fontStyle:'italic', fontFamily:'var(--font-body)' }}>Note: {cp.clinical_note}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Insights */}
      {summary.insights && summary.insights.length > 0 && (
        <div className="section-card">
          <h3 className="section-title">Key Insights</h3>
          <p className="section-sub">Observations drawn from the session</p>
          <div style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
            {summary.insights.map((ins,i) => {
              const col = ins.type==='positive'?'#2d6a4f':ins.type==='critical_alert'?'#a83232':ins.type==='concern'?'#b45309':ins.type==='emotion_detection'?'#5b6ca8':'var(--primary)';
              const icon = ins.type==='positive'?'✓':ins.type==='critical_alert'?'!':ins.type==='concern'?'△':ins.type==='emotion_detection'?'◎':'◆';
              return (
                <div key={i} style={{ display:'flex', gap:'14px', padding:'16px', background:'var(--surface-2)', borderRadius:'var(--radius-md)', borderLeft:`3px solid ${col}` }}>
                  <div style={{ width:'24px', height:'24px', borderRadius:'50%', background: col, display:'flex', alignItems:'center', justifyContent:'center', fontSize:'12px', color:'white', fontWeight:'700', flexShrink:0, marginTop:'1px', fontFamily:'var(--font-body)' }}>{icon}</div>
                  <div>
                    <div style={{ fontWeight:'600', fontSize:'14px', color:'var(--text-1)', marginBottom:'5px', fontFamily:'var(--font-body)' }}>{ins.title}</div>
                    <div style={{ fontSize:'13px', color:'var(--text-2)', lineHeight:'1.65', fontFamily:'var(--font-body)' }}>{ins.message}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Action Plan */}
      {summary.recommendations && summary.recommendations.length > 0 && (
        <div className="section-card">
          <h3 className="section-title">Your Action Plan</h3>
          <p className="section-sub">Personalised steps based on session analysis</p>
          <div style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
            {summary.recommendations.map((rec,i) => {
              const pc = rec.priority?.includes('ONGOING')?'var(--primary)':rec.priority?.includes('HIGH')?'var(--danger)':rec.priority?.includes('MEDIUM')?'var(--success)':'var(--text-3)';
              return (
                <div key={i} style={{ padding:'18px 20px', background:'var(--surface-2)', borderRadius:'var(--radius-md)', borderLeft:`3px solid ${pc}` }}>
                  <div style={{ display:'flex', alignItems:'center', gap:'10px', marginBottom:'10px', flexWrap:'wrap' }}>
                    <span className="tag" style={{ background: pc, color:'white', fontSize:'10px', letterSpacing:'0.5px' }}>{rec.priority}</span>
                    <span style={{ fontSize:'11px', color:'var(--text-3)', textTransform:'uppercase', letterSpacing:'0.5px', fontFamily:'var(--font-body)' }}>{rec.category}</span>
                  </div>
                  <div style={{ fontSize:'14px', fontWeight:'600', color:'var(--text-1)', marginBottom:'6px', fontFamily:'var(--font-body)' }}>{i+1}. {rec.action}</div>
                  {rec.details && <div style={{ fontSize:'13px', color:'var(--text-2)', lineHeight:'1.6', marginBottom:'6px', fontFamily:'var(--font-body)' }}>{rec.details}</div>}
                  {rec.duration && <div style={{ fontSize:'12px', color:'var(--text-3)', fontFamily:'var(--font-body)' }}>⏱ {rec.duration}</div>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Professional Guidance */}
      <div style={{ background: summary.crisis_resources?'var(--danger-light)':'var(--success-light)', border:`1.5px solid ${summary.crisis_resources?'rgba(168,50,50,0.2)':'rgba(45,106,79,0.15)'}`, borderRadius:'var(--radius-lg)', padding:'22px' }}>
        <div style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'10px' }}>
          <span style={{ fontSize:'16px' }}>{summary.crisis_resources?'🆘':'🌿'}</span>
          <h3 style={{ margin:0, fontFamily:'var(--font-display)', fontSize:'16px', color: summary.crisis_resources?'var(--danger)':'var(--success)' }}>Professional Guidance</h3>
        </div>
        <p style={{ margin:0, fontSize:'14px', color: summary.crisis_resources?'#7f1d1d':'#1a4731', lineHeight:'1.7', fontFamily:'var(--font-body)' }}>{summary.professional_guidance}</p>
      </div>

    </div>
  );
};

// ─── HamburgerIcon ────────────────────────────────────────────────────────────
const HamburgerIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <rect x="2" y="4" width="12" height="1.5" rx="0.75" fill="currentColor"/>
    <rect x="2" y="7.25" width="12" height="1.5" rx="0.75" fill="currentColor"/>
    <rect x="2" y="10.5" width="12" height="1.5" rx="0.75" fill="currentColor"/>
  </svg>
);

// ─── Smart Welcome Builder ───────────────────────────────────────────────────
const TOPIC_HINTS = [
  { keywords:['work','job','boss','office','career','coworker','colleague','deadline','meeting','workplace'], label:'work stress' },
  { keywords:['family','mom','dad','parent','sibling','brother','sister','home','household'],               label:'family' },
  { keywords:['anxious','anxiety','worry','worried','nervous','panic','scared','fear','dread'],             label:'anxiety' },
  { keywords:['sad','depressed','depression','down','low','hopeless','empty','numb','crying'],              label:'your mood' },
  { keywords:['sleep','tired','exhausted','fatigue','insomnia','rest','awake','nightmare'],                 label:'sleep' },
  { keywords:['relationship','partner','boyfriend','girlfriend','husband','wife','breakup','dating'],       label:'your relationship' },
  { keywords:['friend','friendship','social','lonely','alone','isolated','connection'],                     label:'loneliness' },
  { keywords:['study','school','exam','university','college','grades','assignment','academic'],             label:'studies' },
  { keywords:['stress','overwhelm','pressure','burnout','burned out','too much'],                          label:'stress' },
  { keywords:['money','financial','debt','bills','afford','finances','salary'],                            label:'financial stress' },
  { keywords:['health','sick','pain','illness','doctor','hospital','diagnosis'],                           label:'health' },
  { keywords:['grief','loss','death','died','passed away','mourning','miss'],                              label:'grief' },
];

const extractTopic = text => {
  if (!text) return null;
  const lower = text.toLowerCase();
  const match = TOPIC_HINTS.find(t => t.keywords.some(k => lower.includes(k)));
  return match?.label || null;
};

const daysSinceDate = iso => {
  if (!iso) return null;
  return Math.floor((Date.now() - new Date(iso)) / (1000 * 60 * 60 * 24));
};

const timeGreeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

const buildSmartWelcome = (username, sessions, mood) => {
  const first = username.split(' ')[0];
  const greet = timeGreeting();

  // Build an optional mood-aware intro fragment
  const moodIntro = mood
    ? ` I see you're feeling ${mood.label.toLowerCase()} ${mood.emoji} today — thank you for sharing that.`
    : '';

  if (!sessions || sessions.length === 0) {
    return `Hello ${first}, I'm Alex — your compassionate mental health companion.${moodIntro} This is a private, safe space to share whatever's on your mind. I'm here to listen, understand, and walk with you.${!mood ? ' How are you feeling today?' : ' What would you like to talk about?'}`;
  }

  const last  = sessions[0];
  const days  = daysSinceDate(last.startTime);
  const topic = extractTopic(last.preview);

  // Same day — user is back quickly
  if (days === 0) {
    return `${greet}, ${first}. You're back — sounds like today has a lot going on.${moodIntro} I'm here, no rush. What would you like to explore right now?`;
  }

  // Yesterday with a clear topic
  if (days === 1 && topic) {
    return `${greet}, ${first}. Good to see you again.${moodIntro} Yesterday we were talking about ${topic} — I've been thinking about that. How have things been since then?`;
  }

  // 2–3 days with topic
  if (days !== null && days <= 3 && topic) {
    return `${greet}, ${first}. Welcome back.${moodIntro} The last time we spoke you were dealing with ${topic}. Has anything shifted for you over the past couple of days?`;
  }

  // Within a week with topic
  if (days !== null && days <= 7 && topic) {
    return `${greet}, ${first}. It's been about a week — I'm glad you're here.${moodIntro} Last time you mentioned ${topic}. I'd love to hear how things have been, and what's on your mind today.`;
  }

  // Within a month with topic
  if (days !== null && days <= 30 && topic) {
    return `${greet}, ${first}. It's been a little while — welcome back.${moodIntro} The last time we talked you were working through ${topic}. How has that been going? And what's brought you in today?`;
  }

  // Long gap (over a month)
  if (days !== null && days > 30) {
    return `${greet}, ${first}. It's been a while since we last spoke — and I'm glad you're here.${moodIntro} There's no pressure, no catching up required. Just take a breath and share whatever feels most present for you right now.`;
  }

  // Generic fallback (no topic extracted)
  if (days !== null && days <= 3) {
    return `${greet}, ${first}. Good to have you back.${moodIntro} I'm here and ready to listen — how are you feeling as you step into this space today?`;
  }

  return `${greet}, ${first}. Welcome back.${moodIntro} I'm here with no judgment, no agenda — just a safe space to think things through together. What's on your mind?`;
};

// ─── Main Component ──────────────────────────────────────────────────────────
const MentalHealthChatbot = ({ username, onNavigate, onLogout }) => {

  // ── All original state (untouched) ──
  const [messages,            setMessages]            = useState([]);
  const [input,               setInput]               = useState('');
  const [loading,             setLoading]             = useState(false);
  const [sessionActive,       setSessionActive]       = useState(false);
  const [sessionId,           setSessionId]           = useState(null);
  const [showSummary,         setShowSummary]         = useState(false);
  const [summary,             setSummary]             = useState(null);
  const [showPreviousSessions,setShowPreviousSessions]= useState(false);
  const [previousSessions,    setPreviousSessions]    = useState([]);
  const [loadingHistory,      setLoadingHistory]      = useState(false);
  const [viewingSession,      setViewingSession]      = useState(null);
  const [showReportForSession,setShowReportForSession]= useState(false);
  const [isVoiceEnabled,      setIsVoiceEnabled]      = useState(true);
  const [isRecording,         setIsRecording]         = useState(false);
  const [isSpeaking,          setIsSpeaking]          = useState(false);

  // ── New sidebar state ──
  const [sidebarOpen,      setSidebarOpen]      = useState(true);
  const [sidebarSearch,    setSidebarSearch]    = useState('');
  const [isMobile,         setIsMobile]         = useState(window.innerWidth <= 768);
  const [dateFrom,         setDateFrom]         = useState('');
  const [dateTo,           setDateTo]           = useState('');
  const [dateFilterOpen,   setDateFilterOpen]   = useState(false);
  const [sortOrder,        setSortOrder]        = useState('newest');
  const [toast,            setToast]            = useState('');
  const [inputLen,         setInputLen]         = useState(0);
  const MAX_INPUT = 500;
  const [showChatsPanel,   setShowChatsPanel]   = useState(false);

  // ── Auto-delete & delete state ──
  const [autoDeletePolicy,     setAutoDeletePolicy]     = useState(() => localStorage.getItem('mindspace-autodelete-policy') || 'never');
  const [autoDeleteCustomDays, setAutoDeleteCustomDays] = useState(() => parseInt(localStorage.getItem('mindspace-autodelete-days') || '60', 10));
  const [showAutoDeleteModal,  setShowAutoDeleteModal]  = useState(false);
  const [draftPolicy,          setDraftPolicy]          = useState('never');
  const [draftCustomDays,      setDraftCustomDays]      = useState(60);
  const [confirmDeleteId,      setConfirmDeleteId]      = useState(null);   // session id pending confirm
  const [deletingId,           setDeletingId]           = useState(null);   // session id being deleted

  // ── Theme state — 3-way: 'light' | 'dark' | 'contrast' ──
  const [theme, setTheme] = useState(() => localStorage.getItem('mindspace-theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  // keep legacy isDark for any existing JSX that reads it
  const isDark = theme === 'dark' || theme === 'contrast';

  // ── Mood check-in state ──
  const [showMoodCheckin,   setShowMoodCheckin]   = useState(false);  // show before session starts
  const [selectedMood,      setSelectedMood]      = useState(null);   // MOODS value object
  const [moodNote,          setMoodNote]          = useState('');     // optional note

  // ── Typing comfort nudge ──
  const [typingNudge,       setTypingNudge]       = useState('');     // nudge message string
  const nudgeTimerRef = useRef(null);
  const autoDeleteRanRef = useRef('');  // tracks "policy:days" string to prevent re-run loops

  // NEW CODE — Chat Lock & Settings state ──────────────────────────────────────
  const [isChatsUnlocked,     setIsChatsUnlocked]     = useState(false);
  const [showUnlockModal,     setShowUnlockModal]      = useState(false);
  const [showSettingsModal,   setShowSettingsModal]    = useState(false);
  const [showChangePassword,  setShowChangePassword]   = useState(false);
  const [chatPasswordError,   setChatPasswordError]    = useState('');
  const [unlockLoading,       setUnlockLoading]        = useState(false);
  const [unlockInput,         setUnlockInput]          = useState('');
  const [cpCurrent,           setCpCurrent]            = useState('');
  const [cpNew,               setCpNew]                = useState('');
  const [cpConfirm,           setCpConfirm]            = useState('');
  const [cpError,             setCpError]              = useState('');
  const [cpSuccess,           setCpSuccess]            = useState('');
  // ─────────────────────────────────────────────────────────────────────────────

  // ── Incognito & Export state ──────────────────────────────────────────────────
  const [isIncognito,         setIsIncognito]         = useState(false);
  const [showIncognitoModal,  setShowIncognitoModal]  = useState(false);
  const [incognitoEnded,      setIncognitoEnded]      = useState(false);
  const [isExporting,         setIsExporting]         = useState(false);
  // ─────────────────────────────────────────────────────────────────────────────

  // ── Journal Context state ─────────────────────────────────────────────────────
  const [journalContext,       setJournalContext]       = useState(null);
  const [journalContextLoaded, setJournalContextLoaded] = useState(false);
  const [isLoadingJournal,     setIsLoadingJournal]     = useState(false);
  // Auto-suggest banner state
  const [todayEntryCount,      setTodayEntryCount]      = useState(0);    // entries written today
  const [showJournalBanner,    setShowJournalBanner]    = useState(false); // banner in mood check-in
  const [bannerDismissed,      setBannerDismissed]      = useState(false); // don't re-show if dismissed
  // Journal ↔ Chat correlation state
  const [journalCorrelation,        setJournalCorrelation]        = useState(null);
  const [isGeneratingCorrelation,   setIsGeneratingCorrelation]   = useState(false);
  // ─────────────────────────────────────────────────────────────────────────────

  const messagesEndRef  = useRef(null);
  const recognitionRef  = useRef(null);
  const synthRef        = useRef(window.speechSynthesis);
  const summaryRef      = useRef(null);
  const API_BASE        = 'http://localhost:5000';

  // ── Inject global styles on mount (SSR-safe) ──
  useEffect(() => { injectGlobalStyles(); }, []);

  // ── Responsive listener ──
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth <= 768;
      setIsMobile(mobile);
      if (mobile) setSidebarOpen(false);
      else setSidebarOpen(true);
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior:'smooth' }); }, [messages, loading]);

  // ── Theme: apply data-theme attr + persist ──
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('mindspace-theme', theme);
  }, [theme]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleOsChange = e => {
      // Only auto-follow OS if the user hasn't manually overridden
      const stored = localStorage.getItem('mindspace-theme');
      if (!stored) setTheme(e.matches ? 'dark' : 'light');
    };
    mq.addEventListener('change', handleOsChange);
    return () => mq.removeEventListener('change', handleOsChange);
  }, []);

  // Cycle: light → dark → contrast → light
  const toggleTheme = () => setTheme(t => t === 'light' ? 'dark' : t === 'dark' ? 'contrast' : 'light');

  // NEW CODE — Chat lock helpers ─────────────────────────────────────────────
  const getChatPassword = () => localStorage.getItem('chat_lock_password') || '';

  // ── Verify password against the backend /api/login endpoint ──
  const verifyAccountPassword = async (password) => {
    try {
      const res = await fetch(`${API_BASE}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      return res.ok; // 200 = correct, 401 = wrong
    } catch {
      return false;  // Network error — fail closed (don't unlock)
    }
  };

  const handleUnlockChats = async () => {
    const dedicatedPassword = getChatPassword();
    const hasDedicatedPassword = !!dedicatedPassword;
    const isHashed = localStorage.getItem('chat_lock_hashed') === 'true';

    if (!unlockInput) {
      setChatPasswordError('Please enter your password.');
      return;
    }

    setUnlockLoading(true);
    let match = false;

    try {
      if (hasDedicatedPassword) {
        // ── User has set a custom chat lock password → verify locally ──
        const inputHash = await hashPassword(unlockInput);
        match = isHashed
          ? (inputHash === dedicatedPassword)
          : (unlockInput === dedicatedPassword);

        // Migrate legacy plaintext to hashed on success
        if (match && !isHashed) {
          localStorage.setItem('chat_lock_password', inputHash);
          localStorage.setItem('chat_lock_hashed', 'true');
        }
      } else {
        // ── No custom password → verify against account password via backend ──
        match = await verifyAccountPassword(unlockInput);
      }
    } catch {
      match = false;
    }

    setUnlockLoading(false);

    if (match) {
      setIsChatsUnlocked(true);
      setShowUnlockModal(false);
      setUnlockInput('');
      setChatPasswordError('');
      resetFilters();
      setShowChatsPanel(true);
      loadPreviousSessionsSilent();
    } else {
      setChatPasswordError('Incorrect password. Please try again.');
    }
  };

  const handleLockChats = () => {
    setIsChatsUnlocked(false);
    setShowChatsPanel(false);
    clearAllFilters();
  };

  // Reset all filters — called every time the chats panel is opened
  const resetFilters = () => {
    setSidebarSearch('');
    setDateFrom('');
    setDateTo('');
    setSortOrder('newest');
    setDateFilterOpen(false);
  };

  // Open chats: always require unlock if not already unlocked
  const openChatsPanel = () => {
    if (isChatsUnlocked) {
      resetFilters();
      setShowChatsPanel(true);
      loadPreviousSessionsSilent();
    } else {
      // Always show the unlock modal — never bypass
      setUnlockInput('');
      setChatPasswordError('');
      setShowUnlockModal(true);
    }
  };

  const handleSaveChatPassword = async () => {
    setCpError(''); setCpSuccess('');
    const existing = getChatPassword();
    const hasDedicatedPassword = !!existing;
    const isHashed = localStorage.getItem('chat_lock_hashed') === 'true';

    // Always require current password verification before setting a new one
    if (!cpCurrent) { setCpError('Please enter your current password.'); return; }

    let currentMatch = false;
    if (hasDedicatedPassword) {
      // ── Dedicated chat lock password exists → verify locally ──
      const currentHash = await hashPassword(cpCurrent);
      currentMatch = isHashed
        ? (currentHash === existing)
        : (cpCurrent === existing);
    } else {
      // ── No custom password → verify against account password via backend ──
      currentMatch = await verifyAccountPassword(cpCurrent);
    }

    if (!currentMatch) { setCpError('Current password is incorrect.'); return; }
    if (!cpNew) { setCpError('New password cannot be empty.'); return; }
    if (cpNew !== cpConfirm) { setCpError('New passwords do not match.'); return; }
    const newHash = await hashPassword(cpNew);
    localStorage.setItem('chat_lock_password', newHash);
    localStorage.setItem('chat_lock_hashed', 'true');
    localStorage.setItem('chat_lock_enabled', 'true');
    setCpSuccess('Password saved successfully!');
    setCpCurrent(''); setCpNew(''); setCpConfirm('');
    setTimeout(() => { setCpSuccess(''); setShowChangePassword(false); }, 1500);
  };
  // ─────────────────────────────────────────────────────────────────────────────

  // ── Incognito session ──────────────────────────────────────────────────────────
  const openIncognitoConfirm = () => setShowIncognitoModal(true);

  const startIncognitoSession = () => {
    setShowIncognitoModal(false);
    setIncognitoEnded(false);
    const incogId = 'INCOGNITO_' + Date.now().toString() + Math.random().toString(36).substr(2,9);
    setSessionId(incogId);
    setIsIncognito(true);
    setSessionActive(true);
    setShowSummary(false);
    setViewingSession(null);
    setShowPreviousSessions(false);
    const welcome = { role:'assistant', content:`This is a private, one-time session. Nothing you share here will be saved. Speak freely — I'm here to listen, and when this session ends, every message will be permanently erased. What's on your mind?`, timestamp: new Date().toISOString() };
    setMessages([welcome]);
    speakText(welcome.content);
    if (isMobile) setSidebarOpen(false);
  };

  const endIncognitoSession = async (incognitoSessionId) => {
    setSessionActive(false);
    setIncognitoEnded(true);
    // Erase all messages from backend immediately
    try {
      await fetch(`${API_BASE}/api/chat/session/${incognitoSessionId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username }),
      });
    } catch { /* silent — even if delete fails, session_id won't appear in history */ }
    stopSpeaking();
    setIsIncognito(false);
  };

  // ── Data export ────────────────────────────────────────────────────────────────
  const exportAllData = async () => {
    if (isExporting) return;
    setIsExporting(true);
    showToast('Preparing your data export…');
    try {
      // Fetch all messages
      const res  = await fetch(`${API_BASE}/api/chat/history/${username}?limit=100000`);
      const allMessages = res.ok ? await res.json() : [];

      // Group messages by session_id
      const sessionMap = {};
      allMessages.forEach(m => {
        const sid = m.session_id || 'unknown';
        if (!sessionMap[sid]) sessionMap[sid] = [];
        sessionMap[sid].push(m);
      });

      // Build session entries enriched with metadata from previousSessions
      const sessionsOut = Object.entries(sessionMap)
        .filter(([sid]) => sid !== 'unknown' && !sid.startsWith('INCOGNITO_'))
        .map(([sid, msgs]) => {
          const sorted    = [...msgs].sort((a,b)=>new Date(a.timestamp)-new Date(b.timestamp));
          const meta      = previousSessions.find(s => s.sessionId === sid) || {};
          const userMsgs  = sorted.filter(m => m.role === 'user');
          return {
            session_id:    sid,
            started_at:    sorted[0]?.timestamp || null,
            ended_at:      sorted[sorted.length-1]?.timestamp || null,
            message_count: userMsgs.length,
            preview:       meta.preview || userMsgs[0]?.message?.slice(0, 80) || '',
            transcript:    sorted.map(m => ({
              role:      m.role || 'user',
              message:   m.message,
              timestamp: m.timestamp,
            })),
          };
        })
        .sort((a,b) => new Date(b.started_at) - new Date(a.started_at));

      const exportPayload = {
        export_info: {
          exported_by:  username,
          exported_at:  new Date().toISOString(),
          total_sessions: sessionsOut.length,
          total_messages: allMessages.length,
          app: 'MindSpace / HealthSphere',
          note: 'This file contains your complete chat history. Keep it safe — it is private health data.',
        },
        sessions: sessionsOut,
      };

      // Trigger download
      const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type:'application/json' });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `mindspace-export-${username}-${new Date().toISOString().slice(0,10)}.json`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(url); document.body.removeChild(a); }, 1000);
      showToast(`Exported ${sessionsOut.length} session${sessionsOut.length!==1?'s':''} ✓`);
    } catch {
      showToast('Export failed — please try again');
    }
    setIsExporting(false);
  };
  // ─────────────────────────────────────────────────────────────────────────────

  // ── Load history + probe today's journal on mount ──
  useEffect(() => {
    loadPreviousSessionsSilent();
    probeTodayEntries();
  // eslint-disable-next-line
  }, []);

  // ── Typing comfort nudge — fires after 30s of inactivity during active session ──
  const NUDGE_MESSAGES = [
    "No rush — I'm here whenever you're ready. 🌿",
    "Take your time. There's no pressure here.",
    "Even a single word is a good place to start.",
    "I'm listening. Share as little or as much as you'd like.",
    "It's okay to sit with your thoughts for a moment.",
  ];
  useEffect(() => {
    if (!sessionActive || loading) return;
    clearTimeout(nudgeTimerRef.current);
    setTypingNudge('');
    nudgeTimerRef.current = setTimeout(() => {
      const day = Math.floor(Date.now() / 86400000);
      setTypingNudge(NUDGE_MESSAGES[day % NUDGE_MESSAGES.length]);
    }, 30000);
    return () => clearTimeout(nudgeTimerRef.current);
  // eslint-disable-next-line
  }, [input, sessionActive, loading]);

  // Clear nudge as soon as user starts typing
  const handleInputChange = e => {
    const v = e.target.value.slice(0, MAX_INPUT);
    setInput(v); setInputLen(v.length);
    if (typingNudge) setTypingNudge('');
  };

  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SR();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';
      recognitionRef.current.onresult = e => {
        const transcript = e.results[0][0].transcript.slice(0, MAX_INPUT);
        setInput(transcript);
        setInputLen(transcript.length);
        setIsRecording(false);
      };
      recognitionRef.current.onerror  = () => setIsRecording(false);
      recognitionRef.current.onend    = () => setIsRecording(false);
    }
    return () => synthRef.current?.cancel();
  }, []);

  // ── Keyboard shortcuts ──
  useEffect(() => {
    const handler = e => {
      // Esc closes sidebar on mobile
      if (e.key === 'Escape' && isMobile && sidebarOpen) setSidebarOpen(false);
      // Ctrl/Cmd+K — search chats (respects lock)
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setSidebarOpen(true);
        if (isChatsUnlocked) {
          // Already unlocked → go straight to search
          setSidebarSearch('');
          setDateFrom('');
          setDateTo('');
          setSortOrder('newest');
          setDateFilterOpen(false);
          setShowChatsPanel(true);
          setTimeout(() => {
            const el = document.querySelector('.chats-panel-search-input');
            if (el) el.focus();
          }, 320);
        } else {
          // Locked → show the unlock modal instead
          setUnlockInput('');
          setChatPasswordError('');
          setShowUnlockModal(true);
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isMobile, sidebarOpen, isChatsUnlocked]);

  // ── Voice ──
  const speakText = text => {
    if (!isVoiceEnabled || !synthRef.current) return;
    synthRef.current.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const voices = synthRef.current.getVoices();
    const v = voices.find(v => v.name.includes('Female') || v.name.includes('Samantha') || v.name.includes('Google US English') || v.name.includes('Microsoft Zira'));
    if (v) u.voice = v;
    u.rate = 0.95; u.pitch = 1.0; u.volume = 1.0;
    u.onstart = () => setIsSpeaking(true);
    u.onend   = () => setIsSpeaking(false);
    u.onerror = () => setIsSpeaking(false);
    synthRef.current.speak(u);
  };
  const stopSpeaking  = () => { synthRef.current?.cancel(); setIsSpeaking(false); };
  const toggleVoice   = () => { if (isVoiceEnabled) stopSpeaking(); setIsVoiceEnabled(p=>!p); };
  const startRecording= () => { try { stopSpeaking(); setIsRecording(true); recognitionRef.current?.start(); } catch { setIsRecording(false); } };
  const stopRecording = () => { recognitionRef.current?.stop(); setIsRecording(false); };

  // ── Session ──
  const openMoodCheckin = () => { setSelectedMood(null); setMoodNote(''); setShowMoodCheckin(true); };

  const startSession = async (moodOverride) => {
    const mood = moodOverride || selectedMood;
    setShowMoodCheckin(false);
    const newId = Date.now().toString() + Math.random().toString(36).substr(2,9);
    setSessionId(newId); setSessionActive(true);
    setShowSummary(false); setViewingSession(null); setShowPreviousSessions(false);
    // Build a context-aware opening using last session data + mood
    const welcomeText = buildSmartWelcome(username, previousSessions, mood);
    const welcome = { role:'assistant', content: welcomeText, timestamp: new Date().toISOString() };
    setMessages([welcome]); speakText(welcome.content);
    if (isMobile) setSidebarOpen(false);
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    clearTimeout(nudgeTimerRef.current); setTypingNudge('');
    // On the very first user message of a session, prepend mood context (invisible to UI, sent to AI)
    const isFirstUserMsg = messages.filter(m => m.role === 'user').length === 0;
    const moodPrefix = isFirstUserMsg && selectedMood
      ? `[User mood check-in: ${selectedMood.label} ${selectedMood.emoji}${moodNote ? ` — "${moodNote}"` : ''}]\n\n`
      : '';
    const cur = input;
    const userMsg = { role:'user', content: cur, timestamp: new Date().toISOString() };
    setMessages(p => [...p, userMsg]);
    setInput(''); setInputLen(0); setLoading(true); stopSpeaking();
    try {
      // Send full journal context only on the first user message.
      // On all subsequent messages send a minimal tag — Ollama should NOT
      // re-read the journal every turn or it will obsess over its contents.
      const isFirstMsg = messages.filter(m => m.role === 'user').length === 0;
      let journalCtxString = '';
      if (journalContextLoaded && journalContext) {
        if (isFirstMsg) {
          journalCtxString = buildJournalContextString(journalContext);
        } else {
          // Compact reminder only — no full entry text
          journalCtxString = `[Journal context active — emotional tone: ${journalContext.dominantSentiment}, moods: ${journalContext.allMoods.join(', ')||'unknown'}. Follow user's lead only.]`;
        }
      }
      const res  = await fetch(`${API_BASE}/api/chat`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ message: moodPrefix + cur, username, session_id:sessionId, journal_context: journalCtxString }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const data = await res.json();
      const responseText = data.response || "I'm here with you. Could you tell me a little more about what you're feeling?";
      const msg  = { role:'assistant', content: responseText, timestamp: new Date().toISOString() };
      setMessages(p => [...p, msg]); speakText(responseText);
    } catch {
      const fallback = { role:'assistant', content:"I'm here with you. Please take your time and share whatever feels right.", timestamp: new Date().toISOString() };
      setMessages(p => [...p, fallback]); speakText(fallback.content);
    }
    setLoading(false);
  };

  const endSession = async () => {
    // ── Incognito: wipe and show cleared screen, no summary ──
    if (isIncognito) {
      await endIncognitoSession(sessionId);
      setMessages([]);
      return;
    }
    if (messages.length < 3) { alert('Please continue the conversation a little before ending.'); return; }
    setLoading(true); stopSpeaking();
    setMessages(p => [...p, { role:'system', content:'Reflecting on our conversation and preparing your personal summary…', timestamp: new Date().toISOString() }]);
    try {
      const res = await fetch(`${API_BASE}/api/chat/session/end`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ username, session_id: sessionId }) });
      if (res.ok) {
        const data = await res.json();
        if (!data.insights || data.insights.length === 0) { generateFallbackSummary(); return; }
        const sd = {
          session_metadata: { username, message_count: data.message_count || messages.filter(m=>m.role==='user').length, timestamp: new Date().toISOString(), overall_mood: data.overall_mood||'neutral', mood_trend: data.mood_trend||'stable', sentiment: data.mood_data?.average_sentiment||0, mood_data_sentiments: data.mood_data?.sentiments||[] },
          insights:         data.insights.map(i=>({ type:i.type||'general', title:i.title||'', message:i.message||i })),
          themes:           data.themes||[],
          recommendations:  (data.recommendations&&data.recommendations.length>0) ? data.recommendations.map(r=>({ priority:r.priority||'MEDIUM PRIORITY', category:r.category||'General Wellness', action:r.action||r, details:r.details||'', duration:r.duration||'' })) : [{ priority:'ONGOING PRIORITY', category:'Self-Care', action:'Continue checking in with yourself daily', details:'Taking time for your mental health is important.', duration:'10–15 min' }],
          emotions:         data.emotions||[],
          distress_score:   data.distress_score||{ score:0, level:'Unknown', color:'#a8a29e' },
          sentiment_trajectory: data.sentiment_trajectory||{ points:[], pattern:'stable', opening_mood:'neutral', closing_mood:'neutral', shift:0 },
          cognitive_patterns: data.cognitive_patterns||[],
          root_causes:       data.root_causes||[],
          clinical_summary:  data.clinical_summary||'',
          crisis_resources:  data.crisis_resources||null,
          crisis_level:      data.crisis_level||'none',
          professional_guidance: data.crisis_resources ? "⚠️ Immediate support is needed — please reach out right now. You don't have to face this alone." : 'If these feelings persist or intensify, reaching out to a mental health professional can make a real difference.',
        };
        setSummary(sd); setShowSummary(true); setSessionActive(false);
        loadPreviousSessionsSilent();
        // If journal context was active this session, generate correlation report
        if (journalContextLoaded && journalContext) {
          generateJournalCorrelation(messages, journalContext);
        }
      } else { generateFallbackSummary(); }
    } catch { generateFallbackSummary(); }
    setLoading(false);
  };

  // ── Generate journal ↔ chat correlation via backend Ollama ─────────────────
  const generateJournalCorrelation = async (sessionMessages, ctx) => {
    if (!ctx || !sessionMessages || sessionMessages.length === 0) return;
    setIsGeneratingCorrelation(true);
    try {
      const userMessages = sessionMessages
        .filter(m => m.role === 'user')
        .map(m => m.content)
        .join('\n');

      const journalText = ctx.entries
        .map((e, i) => `Entry ${i+1}: "${(e.content || e.entry || '').slice(0, 300)}"`)
        .join('\n');

      const res = await fetch(`${API_BASE}/api/chat/journal-correlation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          journal_text: journalText,
          chat_text: userMessages,
          journal_themes: ctx.allTopics,
          journal_moods: ctx.allMoods,
          journal_sentiment: ctx.dominantSentiment,
          entry_count: ctx.entryCount,
          date: ctx.date,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setJournalCorrelation(data);
      }
    } catch { /* correlation is a bonus — fail silently */ }
    setIsGeneratingCorrelation(false);
  };

  const generateFallbackSummary = () => {
    const userMsgs = messages.filter(m=>m.role==='user');
    setSummary({ session_metadata:{ username, message_count:userMsgs.length, timestamp:new Date().toISOString(), overall_mood:'neutral', mood_trend:'stable' }, insights:[{ type:'general', title:'Self-Reflection', message:'You engaged in meaningful self-reflection today.' },{ type:'general', title:'Self-Care', message:'Taking time for your mental health is an important act of self-care.' }], themes:[], recommendations:[{ priority:'ONGOING', category:'Journaling', action:'Continue journaling your thoughts and feelings', details:'Regular reflection supports self-awareness', duration:'10–15 min daily' }], emotions:[], crisis_resources:null, crisis_level:'none', professional_guidance:'If these feelings persist or intensify, consider speaking with a mental health professional for additional support.' });
    setShowSummary(true); setSessionActive(false);
  };

  const startNewSession = () => {
    setShowSummary(false); setMessages([]); setSummary(null); setSessionId(null);
    setIsIncognito(false); setIncognitoEnded(false);
    setJournalContext(null); setJournalContextLoaded(false);
    openMoodCheckin();
  };
  const printSummary    = () => window.print();

  // ── Silently probe how many journal entries exist for today (runs on mount) ────
  const probeTodayEntries = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const res = await fetch(`${API_BASE}/api/journal/today-context/${username}?date=${today}`);
      if (!res.ok) return;
      const data = await res.json();
      const count = data.entry_count || 0;
      setTodayEntryCount(count);
      // If user has entries today and hasn't dismissed the banner, queue it to show
      if (count > 0) setShowJournalBanner(true);
    } catch { /* silent — banner simply won't show */ }
  };

  // ── Load today's journal entries and build context for AI ──────────────────────
  const loadTodaysJournalContext = async () => {
    if (isLoadingJournal) return;
    setIsLoadingJournal(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const res = await fetch(`${API_BASE}/api/journal/today-context/${username}?date=${today}`);
      if (!res.ok) throw new Error('Failed to fetch journal');
      const data = await res.json();

      if (!data.entries || data.entries.length === 0) {
        showToast('📔 No journal entries found for today');
        setIsLoadingJournal(false);
        return;
      }

      // Build a rich structured context object
      const ctx = {
        date:          today,
        entryCount:    data.entries.length,
        entries:       data.entries,
        allMoods:      [...new Set(data.entries.flatMap(e => e.moods || []))],
        allTags:       [...new Set(data.entries.flatMap(e => e.tags  || []))],
        allTopics:     [...new Set(data.entries.flatMap(e => e.topics || []))],
        sentiments:    data.entries.map(e => e.sentiment).filter(Boolean),
        dominantSentiment: (() => {
          const counts = {};
          data.entries.forEach(e => { if (e.sentiment) counts[e.sentiment] = (counts[e.sentiment]||0)+1; });
          return Object.entries(counts).sort((a,b)=>b[1]-a[1])[0]?.[0] || 'neutral';
        })(),
        overallMoodLabel: (() => {
          const moodMap = { happy:'😊', grateful:'🙏', calm:'😌', hopeful:'🌟', anxious:'😰', sad:'😢', stressed:'😫', tired:'😴' };
          const all = data.entries.flatMap(e => e.moods || []);
          if (all.length === 0) return null;
          const freq = {};
          all.forEach(m => freq[m] = (freq[m]||0)+1);
          const top = Object.entries(freq).sort((a,b)=>b[1]-a[1])[0]?.[0];
          return top ? `${top} ${moodMap[top]||''}`.trim() : null;
        })(),
      };

      setJournalContext(ctx);
      setJournalContextLoaded(true);
      showToast(`📔 Journal context loaded — ${ctx.entryCount} entr${ctx.entryCount===1?'y':'ies'} from today`);
    } catch (err) {
      showToast('📔 Could not load journal — check connection');
    }
    setIsLoadingJournal(false);
  };

  const clearJournalContext = () => {
    setJournalContext(null);
    setJournalContextLoaded(false);
    showToast('📔 Journal context cleared');
  };

  // Build the journal context string to inject into the AI prompt (invisible to user)
  const buildJournalContextString = (ctx) => {
    if (!ctx) return '';
    const lines = [
      `[PRIVATE JOURNAL CONTEXT — for Alex's understanding only, do NOT mention this directly to the user]:`,
      `Date: ${ctx.date}`,
      `The user wrote ${ctx.entryCount} journal entr${ctx.entryCount===1?'y':'ies'} today.`,
      ctx.dominantSentiment ? `Overall emotional tone from journal: ${ctx.dominantSentiment}` : '',
      ctx.overallMoodLabel  ? `Self-reported mood(s): ${ctx.allMoods.join(', ')}` : '',
      ctx.allTags.length    ? `Life areas mentioned: ${ctx.allTags.join(', ')}` : '',
      ctx.allTopics.length  ? `Themes detected: ${ctx.allTopics.join(', ')}` : '',
      '',
      'Journal entry content:',
      ...ctx.entries.map((e, i) => {
        const content = (e.content || e.entry || '').trim();
        const time = e.timestamp ? new Date(e.timestamp).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}) : '';
        return `Entry ${i+1}${time?` (${time})`:''}:\n"${content.slice(0, 400)}${content.length>400?'…':''}"`;
      }),
      'HOW TO USE THIS CONTEXT (read carefully):',
      '- BACKGROUND KNOWLEDGE ONLY. Do NOT bring up, reference, or allude to ANY of this content until the USER introduces those topics themselves.',
      '- DO NOT assume which stressor caused their current feeling. Always ask openly first.',
      '',
      'CONCRETE BAD EXAMPLE - NEVER DO THIS:',
      '  User: "i am stressed" → BAD: "It sounds like the argument with your brother about your grades is bothering you" — User never mentioned this. This is WRONG.',
      '',
      'CORRECT EXAMPLE - DO THIS INSTEAD:',
      '  User: "i am stressed" → GOOD: "I hear you — stress can feel really heavy. What is weighing on you most right now?" — Let the user decide what to share.',
      '',
      'RULE: Journal = what MIGHT be happening. User message = what IS happening. Follow the user. Never lead with journal details.',
      '[END JOURNAL CONTEXT]',
      '[END JOURNAL CONTEXT]',
    ].filter(Boolean);
    return lines.join('\n');
  };
  // ─────────────────────────────────────────────────────────────────────────────

  // Silent background loader (doesn't flip showPreviousSessions flag)
  const loadPreviousSessionsSilent = async () => {
    setLoadingHistory(true);
    try {
      const res = await fetch(`${API_BASE}/api/chat/history/${username}?limit=1000`);
      const all = await res.json();
      if (!Array.isArray(all) || all.length === 0) { setPreviousSessions([]); setLoadingHistory(false); return; }
      const map = {};
      all.forEach(m => { const s = m.session_id||'unknown'; if(!map[s]) map[s]=[]; map[s].push(m); });
      const list = Object.entries(map).map(([sid,msgs]) => {
        const sorted  = [...msgs].sort((a,b)=>new Date(a.timestamp)-new Date(b.timestamp));
        const userMs  = sorted.filter(m=>m.role==='user');
        return { sessionId:sid, messages:sorted, messageCount:userMs.length, startTime:sorted[0]?.timestamp, endTime:sorted[sorted.length-1]?.timestamp, preview: userMs[0]?.message?.slice(0,80)||'No messages' };
      }).filter(s=>s.sessionId!=='unknown'&&s.messageCount>0).sort((a,b)=>new Date(b.startTime)-new Date(a.startTime));
      setPreviousSessions(list);
    } catch { setPreviousSessions([]); }
    setLoadingHistory(false);
  };

  // Original - still used for explicit "view past sessions" triggering
  const loadPreviousSessions = async () => {
    setLoadingHistory(true); setShowPreviousSessions(true);
    await loadPreviousSessionsSilent();
  };

  const viewSession = async session => {
    setViewingSession({ ...session, summary:null, loadingSummary:true });
    setShowReportForSession(false);
    setSessionActive(false); setShowSummary(false); setShowPreviousSessions(false);
    if (isMobile) setSidebarOpen(false);
    try {
      const res = await fetch(`${API_BASE}/api/chat/session/${session.sessionId}/summary`);
      if (res.ok) {
        const data = await res.json();
        const shaped = {
          session_metadata:{ username: data.username||username, message_count: data.message_count||session.messageCount, timestamp: data.timestamp||session.startTime, overall_mood: data.overall_mood||'neutral', mood_trend: data.mood_trend||'stable', sentiment: data.avg_sentiment||0, mood_data_sentiments: data.sentiment_trajectory?.points?.map(p=>p.score)||[] },
          insights:         (data.insights||[]).map(i=>({ type:i.type||'general', title:i.title||'', message:i.message||'' })),
          themes:           data.themes||[],
          recommendations:  (data.recommendations||[]).map(r=>({ priority:r.priority||'MEDIUM PRIORITY', category:r.category||'General Wellness', action:r.action||'', details:r.details||'', duration:r.duration||'' })),
          emotions:         data.emotions||[],
          distress_score:   data.distress_score||{ score:0, level:'Unknown', color:'#a8a29e' },
          sentiment_trajectory: data.sentiment_trajectory||{ points:[], pattern:'stable', opening_mood:'neutral', closing_mood:'neutral', shift:0 },
          cognitive_patterns: data.cognitive_patterns||[],
          root_causes:       data.root_causes||[],
          clinical_summary:  data.clinical_summary||'',
          crisis_resources:  data.crisis_resources||null,
          crisis_level:      data.crisis_level||'none',
          professional_guidance: data.crisis_resources ? '⚠️ Immediate support needed.' : 'If feelings persist, consider speaking with a mental health professional.',
        };
        setViewingSession(p => ({ ...p, summary:shaped, loadingSummary:false }));
      } else { setViewingSession(p => ({ ...p, summary:null, loadingSummary:false })); }
    } catch { setViewingSession(p => ({ ...p, summary:null, loadingSummary:false })); }
  };

  // ── Toast helper ──
  const showToast = msg => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  // ── Auto-delete: runs on mount + whenever policy changes ──
  const getAutoDeleteCutoff = (policy, customDays) => {
    if (policy === 'never') return null;
    const days = policy === 'custom' ? customDays : parseInt(policy, 10);
    if (!days || isNaN(days)) return null;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    return cutoff;
  };

  const applyAutoDelete = async (sessions, policy, customDays) => {
    const cutoff = getAutoDeleteCutoff(policy, customDays);
    if (!cutoff) return;
    const toDelete = sessions.filter(s => s.startTime && new Date(s.startTime) < cutoff);
    if (toDelete.length === 0) return;
    let deleted = 0;
    for (const s of toDelete) {
      try {
        await fetch(`${API_BASE}/api/chat/session/${s.sessionId}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' } });
        deleted++;
      } catch { /* silent — try next */ }
    }
    if (deleted > 0) {
      await loadPreviousSessionsSilent();
      showToast(`🗑 Auto-deleted ${deleted} chat${deleted !== 1 ? 's' : ''} older than ${policy === 'custom' ? customDays : policy} days`);
    }
  };

  useEffect(() => {
    if (previousSessions.length === 0 || autoDeletePolicy === 'never') return;
    // Build a key for the current policy — only run once per unique policy setting
    const policyKey = `${autoDeletePolicy}:${autoDeleteCustomDays}`;
    if (autoDeleteRanRef.current === policyKey) return; // already applied for this policy
    autoDeleteRanRef.current = policyKey;
    applyAutoDelete(previousSessions, autoDeletePolicy, autoDeleteCustomDays);
  // eslint-disable-next-line
  }, [previousSessions, autoDeletePolicy, autoDeleteCustomDays]);

  // ── Per-session delete ──
  const deleteSession = async (sessionId) => {
    setDeletingId(sessionId);
    try {
      await fetch(`${API_BASE}/api/chat/session/${sessionId}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' } });
      setPreviousSessions(prev => prev.filter(s => s.sessionId !== sessionId));
      if (viewingSession?.sessionId === sessionId) setViewingSession(null);
      showToast('Chat deleted');
    } catch {
      showToast('Could not delete — try again');
    }
    setDeletingId(null);
    setConfirmDeleteId(null);
  };

  // ── Save auto-delete policy ──
  const saveAutoDeletePolicy = async (policy, customDays) => {
    localStorage.setItem('mindspace-autodelete-policy', policy);
    localStorage.setItem('mindspace-autodelete-days', String(customDays));
    setAutoDeletePolicy(policy);
    setAutoDeleteCustomDays(customDays);
    setShowAutoDeleteModal(false);
    // Mark this policy as already applied so the useEffect won't re-run
    autoDeleteRanRef.current = `${policy}:${customDays}`;
    if (policy !== 'never') {
      await applyAutoDelete(previousSessions, policy, customDays);
    } else {
      showToast('Auto-delete set to Never');
    }
  };

  const autoDeleteLabel = policy => {
    if (policy === 'never')  return 'Never';
    if (policy === 'custom') return `${autoDeleteCustomDays} days`;
    return `${policy} days`;
  };

  const sessionsAffectedByDraft = (() => {
    const cutoff = getAutoDeleteCutoff(draftPolicy, draftCustomDays);
    if (!cutoff) return 0;
    return previousSessions.filter(s => s.startTime && new Date(s.startTime) < cutoff).length;
  })();

  // ── Sidebar Helpers ──
  const toggleSidebar = () => setSidebarOpen(p => !p);

  const isFiltersActive = !!(sidebarSearch.trim() || dateFrom || dateTo);

  const clearAllFilters = () => {
    setSidebarSearch(''); setDateFrom(''); setDateTo('');
    setSortOrder('newest'); setDateFilterOpen(false);
    showToast('Filters cleared');
  };

  const filteredSessions = (() => {
    let list = [...previousSessions];

    // Text search
    if (sidebarSearch.trim()) {
      const q = sidebarSearch.toLowerCase();
      list = list.filter(s => s.preview?.toLowerCase().includes(q));
    }

    // Date from
    if (dateFrom) {
      const from = new Date(dateFrom);
      from.setHours(0,0,0,0);
      list = list.filter(s => s.startTime && new Date(s.startTime) >= from);
    }

    // Date to
    if (dateTo) {
      const to = new Date(dateTo);
      to.setHours(23,59,59,999);
      list = list.filter(s => s.startTime && new Date(s.startTime) <= to);
    }

    // Sort
    list.sort((a,b) => {
      if (sortOrder === 'oldest') return new Date(a.startTime) - new Date(b.startTime);
      if (sortOrder === 'longest') return b.messageCount - a.messageCount;
      return new Date(b.startTime) - new Date(a.startTime); // newest default
    });

    return list;
  })();

  const groupedSessions = sortOrder === 'oldest' || sortOrder === 'longest'
    ? [['All Sessions', filteredSessions]]
    : groupSessionsByDate(filteredSessions);

  const isSessionActive_for_sidebar = s =>
    (viewingSession && viewingSession.sessionId === s.sessionId);

  // ── Session duration helper ──
  const getSessionDuration = s => {
    if (!s.startTime || !s.endTime) return null;
    const mins = Math.round((new Date(s.endTime) - new Date(s.startTime)) / 60000);
    if (mins < 1) return '<1m';
    if (mins < 60) return `${mins}m`;
    return `${Math.floor(mins/60)}h ${mins%60}m`;
  };

  // ── Determine current view title ──
  const getNavTitle = () => {
    if (sessionActive) return 'Active Session with Alex';
    if (showSummary && summary) return 'Session Report';
    if (viewingSession) {
      const d = viewingSession.startTime
        ? new Date(viewingSession.startTime).toLocaleDateString('en-US',{month:'short',day:'numeric'})
        : '';
      return `Session Review${d ? ' · ' + d : ''}`;
    }
    return 'Alex · Mental Health Companion';
  };

  // ════════════════════════════════════════════════════════════════
  // RENDER
  // ════════════════════════════════════════════════════════════════
  return (
    <div className="app-shell">

      {/* ── Mobile Overlay ── */}
      {isMobile && sidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />
      )}

      {/* ══════════════════════════════════════════════════════════
          SIDEBAR — two-screen sliding panel (Claude-style)
      ══════════════════════════════════════════════════════════ */}
      <div className={`sidebar${sidebarOpen ? '' : ' collapsed'}`}>
        <div className="sidebar-inner">
          {/* ── Sliding panel container ── */}
          <div className={`sidebar-screens${showChatsPanel ? ' show-chats' : ''}`}>

            {/* ══════════════════════════
                SCREEN 1 — HOME
            ══════════════════════════ */}
            <div className="sidebar-screen">

              {/* Header */}
              <div className="sidebar-header">
                <div className="sidebar-logo">🌿</div>
                <div className="sidebar-brand">MindSpace</div>
              </div>

              {/* New session CTA */}
              <button className="new-session-btn" onClick={openMoodCheckin}>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
                New Session
              </button>

              {/* Incognito Session button */}
              <button
                className="incognito-session-btn"
                onClick={openIncognitoConfirm}
                title="Start a private session that leaves no trace"
              >
                <span style={{ fontSize:'14px', flexShrink:0 }}>🕵️</span>
                <span style={{ flex:1 }}>Incognito Session</span>
                <span style={{ fontSize:'9.5px', fontWeight:700, letterSpacing:'0.6px', color:'rgba(180,140,255,0.5)', textTransform:'uppercase' }}>No trace</span>
              </button>

              {/* ── Home nav items ── */}
              <div className="sidebar-home-nav">

                {/* CHATS button — locked by default, requires password */}
                <button
                  className="chats-nav-btn"
                  onClick={openChatsPanel}
                >
                  <div className="chats-nav-btn-icon">💬</div>
                  <div className="chats-nav-btn-text">
                    <div className="chats-nav-btn-title">Chats</div>
                    <div className="chats-nav-btn-sub">{isChatsUnlocked ? 'Browse past sessions' : '🔒 Password protected'}</div>
                  </div>
                  {previousSessions.length > 0 && isChatsUnlocked && (
                    <span className="chats-nav-btn-count">{previousSessions.length}</span>
                  )}
                  {!isChatsUnlocked && (
                    <span style={{ fontSize:'14px', flexShrink:0 }}>🔒</span>
                  )}
                  <span className="chats-nav-btn-arrow">›</span>
                </button>

                <div className="sidebar-divider" style={{ margin:'6px 4px' }} />

                {/* Other nav */}
                <div className="sidebar-nav-item" onClick={() => onNavigate('dashboard')}>
                  <span className="sidebar-nav-item-icon">🏠</span>
                  Dashboard
                </div>
                <div className="sidebar-nav-item" onClick={() => onNavigate('journal')}>
                  <span className="sidebar-nav-item-icon">📔</span>
                  Journal
                </div>

                <div className="sidebar-divider" style={{ margin:'6px 4px' }} />

                {/* Auto-delete settings shortcut */}
                <button
                  className="settings-nav-btn"
                  onClick={() => { setDraftPolicy(autoDeletePolicy); setDraftCustomDays(autoDeleteCustomDays); setShowAutoDeleteModal(true); }}
                >
                  <div className="settings-nav-icon">⚙️</div>
                  <span>Auto-delete chats</span>
                  <span style={{ marginLeft:'auto', fontSize:'10px', color: autoDeletePolicy !== 'never' ? 'rgba(74,124,111,0.8)' : 'rgba(255,255,255,0.22)', fontWeight:600 }}>
                    {autoDeletePolicy === 'never' ? 'Off' : autoDeleteLabel(autoDeletePolicy)}
                  </span>
                </button>
              </div>

              {/* Footer */}
              <div className="sidebar-footer">
                <button className="theme-toggle" onClick={toggleTheme} title={theme === 'light' ? 'Switch to dark mode' : theme === 'dark' ? 'Switch to high contrast' : 'Switch to light mode'}>
                  <span className="theme-toggle-icon">{theme === 'light' ? '☀️' : theme === 'dark' ? '🌙' : '◑'}</span>
                  <span className="theme-toggle-label">{isDark ? 'Dark mode' : 'Light mode'}</span>
                  <div className={`theme-toggle-track${isDark ? ' dark' : ''}`}>
                    <div className="theme-toggle-thumb" />
                  </div>
                </button>

                {/* NEW CODE — Settings button ── */}
                <button
                  className="settings-nav-btn"
                  onClick={() => { setShowChangePassword(false); setCpError(''); setCpSuccess(''); setCpCurrent(''); setCpNew(''); setCpConfirm(''); setShowSettingsModal(true); }}
                  style={{ margin:'4px 10px', padding:'9px 10px', borderRadius:'var(--radius-sm)', background:'transparent', border:'none', cursor:'pointer', display:'flex', alignItems:'center', gap:'9px', width:'calc(100% - 20px)', color:'rgba(255,255,255,0.55)', fontSize:'12.5px', fontFamily:'var(--font-body)', fontWeight:500, transition:'background 0.15s' }}
                  onMouseEnter={e => e.currentTarget.style.background='rgba(255,255,255,0.06)'}
                  onMouseLeave={e => e.currentTarget.style.background='transparent'}
                >
                  <span style={{ fontSize:'15px' }}>⚙️</span>
                  <span>Settings</span>
                </button>
                {/* ───────────────────────────────── */}

                {/* Export Data button */}
                <button
                  className="export-data-btn"
                  onClick={exportAllData}
                  disabled={isExporting}
                  title="Download all your sessions as a JSON file"
                >
                  <span style={{ fontSize:'14px' }}>{isExporting ? '⏳' : '📥'}</span>
                  <span style={{ flex:1 }}>{isExporting ? 'Exporting…' : 'Export My Data'}</span>
                  <span style={{ fontSize:'9.5px', fontWeight:700, letterSpacing:'0.5px', color:'rgba(255,255,255,0.2)', textTransform:'uppercase' }}>JSON</span>
                </button>

                <div className="sidebar-divider" style={{ margin:'6px 10px' }} />

                <div className="sidebar-user">
                  <div className="sidebar-user-avatar">
                    {(username||'U').split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase()}
                  </div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div className="sidebar-username">{username}</div>
                    <div style={{ fontSize:'10px', color:'rgba(255,255,255,0.22)', fontFamily:'var(--font-body)', marginTop:'1px' }}>
                      {previousSessions.length} session{previousSessions.length!==1?'s':''}
                    </div>
                  </div>
                </div>

                <div style={{ padding:'4px 10px 6px', display:'flex', gap:'6px', alignItems:'center', opacity:0.45 }}>
                  <span className="kbd">⌘K</span>
                  <span style={{ fontSize:'9.5px', color:'rgba(255,255,255,0.2)', fontFamily:'var(--font-body)' }}>Search chats</span>
                </div>
              </div>

            </div>{/* end SCREEN 1 */}


            {/* ══════════════════════════
                SCREEN 2 — CHATS PANEL
            ══════════════════════════ */}
            <div className="sidebar-screen">

              {/* Chats panel header */}
              <div className="chats-panel-header">
                <button
                  className="chats-panel-back"
                  onClick={() => { setShowChatsPanel(false); clearAllFilters(); }}
                  title="Back"
                >
                  ‹
                </button>
                <span className="chats-panel-title">Chats</span>
                {previousSessions.length > 0 && (
                  <span className="chats-panel-count-pill">
                    {isFiltersActive ? `${filteredSessions.length} of ${previousSessions.length}` : previousSessions.length}
                  </span>
                )}
                {/* NEW CODE — Manual lock button ── */}
                <button
                  onClick={handleLockChats}
                  title="Lock chats"
                  style={{ width:'26px', height:'26px', borderRadius:'6px', background:'none', border:'none', color:'rgba(255,200,100,0.55)', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'13px', transition:'all 0.15s', flexShrink:0 }}
                  onMouseEnter={e => { e.currentTarget.style.background='rgba(255,200,100,0.1)'; e.currentTarget.style.color='rgba(255,200,100,0.9)'; }}
                  onMouseLeave={e => { e.currentTarget.style.background='none'; e.currentTarget.style.color='rgba(255,200,100,0.55)'; }}
                >
                  🔒
                </button>
                {/* ───────────────────────────── */}
                <button
                  onClick={loadPreviousSessionsSilent}
                  title="Refresh"
                  style={{ width:'26px', height:'26px', borderRadius:'6px', background:'none', border:'none', color:'rgba(255,255,255,0.3)', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'13px', transition:'all 0.15s', flexShrink:0 }}
                >
                  ↺
                </button>
              </div>

              {/* Search + filters */}
              <div className="chats-panel-search-area">

                {/* Search input */}
                <div className="chats-panel-search-wrap">
                  <span className="chats-search-icon">🔍</span>
                  <input
                    className="chats-panel-search-input"
                    placeholder="Search conversations…"
                    value={sidebarSearch}
                    onChange={e => setSidebarSearch(e.target.value)}
                    autoComplete="off"
                  />
                  {sidebarSearch && (
                    <button className="chats-search-clear" onClick={() => setSidebarSearch('')}>✕</button>
                  )}
                </div>

                {/* Date toggle + sort on same row */}
                <div className="chats-date-row">
                  <button
                    className={`chats-date-toggle${dateFilterOpen ? ' active' : ''}`}
                    onClick={() => setDateFilterOpen(p => !p)}
                  >
                    📅 {dateFilterOpen ? 'Hide dates' : 'Date range'}
                    {(dateFrom || dateTo) && <span className="filter-active-dot" style={{ marginLeft:'3px' }} />}
                  </button>
                  <select
                    className="chats-sort-select"
                    value={sortOrder}
                    onChange={e => setSortOrder(e.target.value)}
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="longest">Longest first</option>
                  </select>
                </div>

                {/* Date pickers — expand/collapse */}
                {dateFilterOpen && (
                  <div className="chats-date-expanded">
                    <div className="chats-date-field">
                      <label className="chats-date-field-label">From</label>
                      <input
                        type="date"
                        value={dateFrom}
                        max={dateTo || undefined}
                        onChange={e => setDateFrom(e.target.value)}
                      />
                    </div>
                    <div className="chats-date-field">
                      <label className="chats-date-field-label">To</label>
                      <input
                        type="date"
                        value={dateTo}
                        min={dateFrom || undefined}
                        onChange={e => setDateTo(e.target.value)}
                      />
                    </div>
                    {(dateFrom || dateTo) && (
                      <button
                        onClick={() => { setDateFrom(''); setDateTo(''); }}
                        style={{ alignSelf:'flex-end', background:'none', border:'none', color:'rgba(255,120,120,0.7)', fontSize:'11px', fontFamily:'var(--font-body)', cursor:'pointer', padding:'0 0 4px', fontWeight:600, whiteSpace:'nowrap', flexShrink:0 }}
                      >
                        Clear ✕
                      </button>
                    )}
                  </div>
                )}

                {/* Active filter bar */}
                <div className="chats-filter-bar">
                  {isFiltersActive ? (
                    <button className="chats-filter-active-text" onClick={clearAllFilters}>
                      <span className="filter-active-dot" />
                      Clear all filters
                    </button>
                  ) : <span />}
                  <span className="chats-results-label">
                    {filteredSessions.length} result{filteredSessions.length !== 1 ? 's' : ''}
                  </span>
                </div>
              </div>

              {/* Auto-delete banner */}
              {autoDeletePolicy !== 'never' && (
                <button className="auto-delete-banner" onClick={() => { setDraftPolicy(autoDeletePolicy); setDraftCustomDays(autoDeleteCustomDays); setShowAutoDeleteModal(true); }}>
                  <span className="auto-delete-banner-icon">🗑</span>
                  <span className="auto-delete-banner-text">
                    Auto-delete: <strong>{autoDeleteLabel(autoDeletePolicy)}</strong>
                  </span>
                  <span className="auto-delete-banner-edit">Edit</span>
                </button>
              )}

              {/* Session list */}
              <div className="sidebar-sessions sidebar-scroll" style={{ flex:1 }}>
                {loadingHistory ? (
                  <div style={{ padding:'32px 0', textAlign:'center' }}>
                    <div style={{ width:'22px', height:'22px', border:'2px solid rgba(255,255,255,0.08)', borderTopColor:'rgba(74,124,111,0.7)', borderRadius:'50%', animation:'spin 0.8s linear infinite', margin:'0 auto 10px' }} />
                    <div style={{ fontSize:'11px', color:'rgba(255,255,255,0.2)', fontFamily:'var(--font-body)' }}>Loading chats…</div>
                  </div>
                ) : filteredSessions.length === 0 ? (
                  <div style={{ padding:'40px 20px', textAlign:'center' }}>
                    <div style={{ fontSize:'30px', marginBottom:'12px', opacity:0.35 }}>
                      {isFiltersActive ? '🔍' : '🌱'}
                    </div>
                    <div style={{ fontSize:'12px', color:'rgba(255,255,255,0.22)', fontFamily:'var(--font-body)', lineHeight:'1.7' }}>
                      {isFiltersActive
                        ? <><div>No chats match your search.</div><button onClick={clearAllFilters} style={{ marginTop:'10px', background:'none', border:'none', color:'rgba(74,124,111,0.8)', fontSize:'11.5px', fontFamily:'var(--font-body)', cursor:'pointer', padding:0, fontWeight:600 }}>Clear filters</button></>
                        : <><div style={{ fontWeight:600, marginBottom:'4px' }}>No past sessions yet</div><div>Start your first conversation!</div></>
                      }
                    </div>
                  </div>
                ) : (
                  groupedSessions.map(([label, sessions]) => (
                    <div key={label}>
                      <div className="sidebar-section-label" style={{ display:'flex', justifyContent:'space-between' }}>
                        <span>{label}</span>
                        <span style={{ color:'rgba(255,255,255,0.14)', fontWeight:400, letterSpacing:0 }}>{sessions.length}</span>
                      </div>
                      {sessions.map(s => {
                        const active    = isSessionActive_for_sidebar(s);
                        const isDeleting = deletingId === s.sessionId;
                        const isConfirm  = confirmDeleteId === s.sessionId;
                        const timeStr   = s.startTime ? new Date(s.startTime).toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'}) : '';
                        const dateStr   = s.startTime ? new Date(s.startTime).toLocaleDateString('en-US',{month:'short',day:'numeric'}) : '';
                        const dur       = getSessionDuration(s);
                        return (
                          <div key={s.sessionId}>
                            {/* Main session row */}
                            <div
                              className={`session-item${active ? ' active' : ''}${isConfirm ? ' confirming' : ''}`}
                              onClick={() => { if (!isConfirm && !isDeleting) { viewSession(s); if (isMobile) setSidebarOpen(false); } }}
                              title={isConfirm ? undefined : s.preview}
                              style={{ paddingRight: '36px', opacity: isDeleting ? 0.5 : 1 }}
                            >
                              {isDeleting
                                ? <div className="session-deleting-spinner" style={{ margin:'7px 6px 7px 8px' }} />
                                : <div className="session-item-icon">💬</div>
                              }
                              <div className="session-item-text">
                                <div className="session-item-title">
                                  {s.preview?.slice(0,42) || 'Session'}
                                </div>
                                <div className="session-item-date" style={{ display:'flex', gap:'4px', flexWrap:'wrap' }}>
                                  <span>{dateStr} · {timeStr}</span>
                                  <span>· {s.messageCount} msg{s.messageCount !== 1 ? 's' : ''}</span>
                                  {dur && <span>· {dur}</span>}
                                </div>
                              </div>
                              {!!s.hasSummary && !isConfirm && <div className="session-report-badge" title="Has session report" style={{ marginRight:'4px' }} />}
                              {/* Delete icon — hover-revealed */}
                              {!isDeleting && (
                                <button
                                  className="session-delete-btn"
                                  title="Delete this chat"
                                  onClick={e => { e.stopPropagation(); setConfirmDeleteId(s.sessionId); }}
                                >
                                  🗑
                                </button>
                              )}
                            </div>

                            {/* Inline confirm row */}
                            {isConfirm && (
                              <div className="session-confirm-row">
                                <span className="session-confirm-text">Delete this chat permanently?</span>
                                <button className="session-confirm-cancel" onClick={() => setConfirmDeleteId(null)}>Keep</button>
                                <button className="session-confirm-delete" onClick={() => deleteSession(s.sessionId)}>Delete</button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))
                )}
              </div>

              {/* Chats panel footer */}
              <div style={{ padding:'8px 10px 10px', borderTop:'1px solid var(--sidebar-border)', flexShrink:0, display:'flex', flexDirection:'column', gap:'6px' }}>
                <button
                  className="new-session-btn"
                  style={{ margin:0, width:'100%' }}
                  onClick={() => { openMoodCheckin(); setShowChatsPanel(false); }}
                >
                  <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                    <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                  New Session
                </button>
                {/* Auto-delete settings button */}
                <button
                  onClick={() => { setDraftPolicy(autoDeletePolicy); setDraftCustomDays(autoDeleteCustomDays); setShowAutoDeleteModal(true); }}
                  style={{
                    display:'flex', alignItems:'center', gap:'7px', padding:'7px 10px',
                    background:'transparent', border:'1px solid rgba(255,255,255,0.07)',
                    borderRadius:'var(--radius-sm)', cursor:'pointer', width:'100%',
                    fontFamily:'var(--font-body)', color:'rgba(255,255,255,0.35)',
                    fontSize:'11.5px', fontWeight:'500', transition:'all 0.15s',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background='rgba(255,255,255,0.05)'; e.currentTarget.style.color='rgba(255,255,255,0.55)'; }}
                  onMouseLeave={e => { e.currentTarget.style.background='transparent'; e.currentTarget.style.color='rgba(255,255,255,0.35)'; }}
                >
                  <span style={{ fontSize:'13px' }}>⚙️</span>
                  <span>Auto-delete chats</span>
                  <span style={{ marginLeft:'auto', opacity:0.6 }}>
                    {autoDeletePolicy === 'never' ? 'Off' : autoDeleteLabel(autoDeletePolicy)}
                  </span>
                </button>
              </div>

            </div>{/* end SCREEN 2 */}

          </div>{/* end sidebar-screens */}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════
          MAIN CONTENT
      ══════════════════════════════════════════════════════════ */}
      <div className="main-content">

        {/* Top Navbar */}
        <div className="top-navbar no-print">
          <button className="toggle-btn" onClick={toggleSidebar} title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}>
            <HamburgerIcon />
          </button>

          <div className="top-navbar-title">{getNavTitle()}</div>

          <div className="top-navbar-actions">
            {/* Compact theme button in navbar */}
            <button
              onClick={toggleTheme}
              title={theme === 'light' ? 'Switch to dark mode' : theme === 'dark' ? 'Switch to high contrast' : 'Switch to light mode'}
              style={{
                width:'32px', height:'32px', borderRadius:'var(--radius-sm)',
                border:'1.5px solid var(--border-2)', background:'transparent',
                cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center',
                fontSize:'15px', transition:'all 0.18s', flexShrink:0,
              }}
            >
              {theme === 'light' ? '🌙' : theme === 'dark' ? '◑' : '☀️'}
            </button>
            {sessionActive && (
              <>
                <button onClick={toggleVoice} className="btn-ghost-sm">
                  {isVoiceEnabled ? '🔊' : '🔇'}
                </button>
                <button
                  onClick={endSession}
                  disabled={loading || messages.length < 3}
                  style={{
                    fontFamily:'var(--font-body)', background:'var(--danger-btn-bg)', color:'var(--danger)',
                    border:'1.5px solid rgba(168,50,50,0.2)', borderRadius:'var(--radius-sm)',
                    padding:'7px 14px', fontSize:'13px', fontWeight:'600', cursor: loading||messages.length<3?'not-allowed':'pointer',
                    opacity: loading||messages.length<3?0.45:1, transition:'background var(--theme-transition), opacity 0.2s',
                  }}
                >
                  End Session
                </button>
              </>
            )}
            {(showSummary && summary) && (
              <>
                <button className="btn-ghost-sm" onClick={printSummary}>Print</button>
                <button className="btn-ghost-sm" onClick={startNewSession} style={{ background:'var(--primary)', color:'white', borderColor:'var(--primary)' }}>
                  New Session
                </button>
              </>
            )}
            {viewingSession && (
              <button className="btn-ghost-sm" onClick={() => setViewingSession(null)}>
                ← Back
              </button>
            )}
            {!sessionActive && !showSummary && !viewingSession && (
              <button className="btn-ghost-sm" onClick={() => onNavigate('dashboard')}>
                ← Dashboard
              </button>
            )}
          </div>
        </div>

        {/* ─────────────────────────────────────────────────────────
            VIEW: ACTIVE CHAT
        ───────────────────────────────────────────────────────── */}
        {sessionActive && (
          <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden', minHeight:0 }}>

            {/* Incognito Banner */}
            {isIncognito && (
              <div className="incognito-banner">
                <span className="incognito-banner-dot" />
                <span>Incognito Session — nothing is being saved</span>
                <span style={{ marginLeft:'auto', fontSize:'10px', opacity:0.6 }}>Messages deleted on end</span>
              </div>
            )}

            {/* Messages */}
            <div style={{ flex:1, overflowY:'auto', padding:'28px 32px', background:'var(--surface-2)', display:'flex', flexDirection:'column', gap:'16px', minHeight:0 }}>
              {messages.map((msg, idx) => {
                const isUser   = msg.role === 'user';
                const isSystem = msg.role === 'system';
                const t = msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'}) : '';

                if (isSystem) return (
                  <div key={idx} className="msg-animate" style={{ display:'flex', justifyContent:'center' }}>
                    <div style={{ background:'var(--border)', color:'var(--text-3)', fontSize:'12px', padding:'7px 16px', borderRadius:'99px', fontStyle:'italic', maxWidth:'80%', textAlign:'center' }}>
                      {msg.content}
                    </div>
                  </div>
                );

                return (
                  <div key={idx} className="msg-animate" style={{ display:'flex', flexDirection:'column', alignItems: isUser?'flex-end':'flex-start', maxWidth:'720px', width:'100%', alignSelf: isUser?'flex-end':'flex-start' }}>
                    <div style={{ fontSize:'11px', color:'var(--text-4)', marginBottom:'5px', paddingLeft: isUser?0:'2px', paddingRight: isUser?'2px':0 }}>
                      {isUser ? `You · ${t}` : `Alex · ${t}`}
                    </div>
                    <div style={{ maxWidth:'80%', position:'relative' }}>
                      <div style={{
                        padding:'13px 17px',
                        borderRadius: isUser?'18px 18px 4px 18px':'18px 18px 18px 4px',
                        background: isUser?'var(--user-bubble)':'var(--surface)',
                        color: isUser?'white':'var(--text-1)',
                        fontSize:'14px', lineHeight:'1.7',
                        boxShadow:'var(--shadow-sm)',
                        border: isUser?'none':'1px solid var(--border)',
                      }}>
                        {msg.content}
                      </div>
                      <div style={{ display:'flex', gap:'8px', marginTop:'5px', alignItems:'center' }}>
                        {!isUser && isVoiceEnabled && (
                          <button onClick={() => speakText(msg.content)}
                            style={{ fontSize:'11px', color:'var(--text-3)', background:'none', border:'none', cursor:'pointer', padding:'2px 4px', display:'flex', alignItems:'center', gap:'4px', fontFamily:'var(--font-body)' }}>
                            🔊 Replay
                          </button>
                        )}
                        <button
                          onClick={() => { navigator.clipboard?.writeText(msg.content); showToast('Copied to clipboard'); }}
                          style={{ fontSize:'11px', color:'var(--text-3)', background:'none', border:'none', cursor:'pointer', padding:'2px 4px', display:'flex', alignItems:'center', gap:'3px', fontFamily:'var(--font-body)', opacity:0.7 }}
                          title="Copy message">
                          📋 Copy
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Typing indicator */}
              {loading && (
                <div className="msg-animate" style={{ display:'flex', alignItems:'flex-start', gap:'8px' }}>
                  <div style={{ background:'var(--surface)', border:'1px solid var(--border)', borderRadius:'18px 18px 18px 4px', padding:'14px 18px', boxShadow:'var(--shadow-sm)', display:'flex', gap:'5px', alignItems:'center' }}>
                    {[0,0.2,0.4].map((d,i) => (
                      <div key={i} style={{ width:'7px', height:'7px', borderRadius:'50%', background:'var(--text-4)', animation:`bounce-dot 1.3s ease-in-out ${d}s infinite` }} />
                    ))}
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="chat-input-wrapper">

              {/* ── Journal Context Bar ── */}
              <div className="journal-ctx-bar">
                <button
                  className={`journal-ctx-btn${journalContextLoaded ? ' loaded' : ''}`}
                  onClick={journalContextLoaded ? clearJournalContext : loadTodaysJournalContext}
                  disabled={isLoadingJournal || loading}
                  title={journalContextLoaded
                    ? `Journal context active (${journalContext?.entryCount} entr${journalContext?.entryCount===1?'y':'ies'} from today) — click to clear`
                    : "Load today's journal entries to give Alex deeper context about how you're feeling"}
                >
                  {isLoadingJournal ? (
                    <><span className="journal-ctx-spinner" /> Loading journal…</>
                  ) : journalContextLoaded ? (
                    <>📔 Journal loaded · {journalContext?.entryCount} {journalContext?.entryCount===1?'entry':'entries'} · ✕ clear</>
                  ) : (
                    <>📔 Share today's journal</>
                  )}
                </button>

                {/* Active indicator pill showing mood/sentiment summary */}
                {journalContextLoaded && journalContext && (
                  <div className="journal-ctx-pill">
                    <div className="journal-ctx-pill-dot" />
                    <span>
                      {journalContext.dominantSentiment !== 'neutral'
                        ? `${journalContext.dominantSentiment} day`
                        : 'context active'}
                      {journalContext.overallMoodLabel ? ` · ${journalContext.overallMoodLabel}` : ''}
                    </span>
                  </div>
                )}
              </div>

              {/* Typing comfort nudge */}
              {typingNudge && !isRecording && (
                <div className="typing-nudge">{typingNudge}</div>
              )}
              {isRecording && (
                <div style={{ textAlign:'center', fontSize:'12px', color:'var(--primary)', marginBottom:'10px', display:'flex', alignItems:'center', justifyContent:'center', gap:'6px' }}>
                  <div style={{ width:'8px', height:'8px', borderRadius:'50%', background:'#a83232', animation:'pulse-ring 1s ease-in-out infinite' }} />
                  Listening…
                </div>
              )}
              <div className="chat-input-bar">
                <input
                  value={input}
                  onChange={handleInputChange}
                  onKeyDown={e => { if(e.key==='Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                  placeholder={isRecording ? '🎤 Listening…' : 'Share what\'s on your mind…'}
                  disabled={loading || isRecording}
                />
                {inputLen > 400 && (
                  <span className={`char-counter${inputLen >= MAX_INPUT ? ' limit' : inputLen > 450 ? ' warn' : ''}`}>
                    {MAX_INPUT - inputLen}
                  </span>
                )}
                <button
                  onClick={isRecording ? stopRecording : startRecording}
                  disabled={isSpeaking || loading}
                  style={{ width:'38px', height:'38px', borderRadius:'50%', border:'1.5px solid var(--border)', background: isRecording?'#fff0f0':'var(--surface-3)', color: isRecording?'#a83232':'var(--text-2)', fontSize:'16px', cursor:'pointer', flexShrink:0, transition:'all 0.2s', opacity: isSpeaking||loading?0.4:1, display:'flex', alignItems:'center', justifyContent:'center' }}>
                  {isRecording ? '⏹' : '🎤'}
                </button>
                <button
                  onClick={sendMessage}
                  disabled={!input.trim() || loading}
                  style={{ width:'38px', height:'38px', borderRadius:'50%', background: input.trim()&&!loading?'var(--primary)':'var(--border)', color:'white', border:'none', fontSize:'17px', cursor: input.trim()&&!loading?'pointer':'not-allowed', flexShrink:0, transition:'all 0.25s', display:'flex', alignItems:'center', justifyContent:'center', marginRight:'2px' }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
                  </svg>
                </button>
              </div>
              <p style={{ textAlign:'center', fontSize:'11px', color:'var(--text-4)', margin:'10px 0 0', fontStyle:'italic' }}>
                Your conversation is private and secure
              </p>
            </div>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────
            VIEW: SESSION REPORT (post current session)
        ───────────────────────────────────────────────────────── */}
        {!sessionActive && showSummary && summary && (
          <div style={{ flex:1, overflowY:'auto', padding:'32px', fontFamily:'var(--font-body)' }}>
            <div style={{ maxWidth:'820px', margin:'0 auto' }}>
              <div ref={summaryRef}>
                <SessionReport summary={summary} />

                {/* ── Journal ↔ Chat Correlation ── */}
                {(isGeneratingCorrelation || journalCorrelation) && (
                  <div style={{ marginTop:'20px' }}>
                    <div className="correlation-card">
                      <div className="correlation-header">
                        <div className="correlation-icon-wrap">🔗</div>
                        <div>
                          <h3 className="correlation-title">Journal × Session Alignment</h3>
                          <p className="correlation-sub">How your journal and this conversation connected</p>
                        </div>
                      </div>

                      {isGeneratingCorrelation && !journalCorrelation ? (
                        <div className="correlation-loading">
                          <span className="journal-ctx-spinner" style={{width:'14px',height:'14px',borderWidth:'2px'}} />
                          Analysing alignment between your journal and this session…
                        </div>
                      ) : journalCorrelation ? (
                        <div className="correlation-body">

                          {/* Alignment score row */}
                          <div className="correlation-row">
                            <div className="correlation-metric">
                              <div className="correlation-metric-label">Alignment Score</div>
                              <div className="correlation-metric-value">
                                {journalCorrelation.alignment_score ?? '—'} / 10
                              </div>
                              <div className="correlation-alignment-bar">
                                <div
                                  className="correlation-alignment-fill"
                                  style={{
                                    width: `${(journalCorrelation.alignment_score || 0) * 10}%`,
                                    background: journalCorrelation.alignment_score >= 7
                                      ? 'var(--success)' : journalCorrelation.alignment_score >= 4
                                      ? 'var(--warning)' : 'var(--danger)',
                                  }}
                                />
                              </div>
                            </div>
                            <div className="correlation-metric">
                              <div className="correlation-metric-label">Emotional Trajectory</div>
                              <div className="correlation-metric-value">
                                {journalCorrelation.trajectory || 'Consistent'}
                              </div>
                            </div>
                          </div>

                          {/* Key insight */}
                          {journalCorrelation.key_insight && (
                            <div className="correlation-insight">
                              <div className="correlation-insight-label">Key Insight</div>
                              <p className="correlation-insight-text">{journalCorrelation.key_insight}</p>
                            </div>
                          )}

                          {/* What was talked about vs what was written */}
                          {journalCorrelation.opened_up && (
                            <div className="correlation-insight" style={{ borderLeftColor:'var(--accent)' }}>
                              <div className="correlation-insight-label" style={{ color:'var(--accent)' }}>Deeper in Session</div>
                              <p className="correlation-insight-text">{journalCorrelation.opened_up}</p>
                            </div>
                          )}

                          {/* Divergent themes */}
                          {journalCorrelation.divergent_note && (
                            <div className="correlation-insight" style={{ borderLeftColor:'var(--text-4)' }}>
                              <div className="correlation-insight-label" style={{ color:'var(--text-3)' }}>Not Discussed</div>
                              <p className="correlation-insight-text">{journalCorrelation.divergent_note}</p>
                            </div>
                          )}

                          {/* Shared themes tags */}
                          {journalCorrelation.shared_themes && journalCorrelation.shared_themes.length > 0 && (
                            <div>
                              <div style={{ fontFamily:'var(--font-body)', fontSize:'10.5px', fontWeight:700, letterSpacing:'0.8px', textTransform:'uppercase', color:'var(--text-3)', marginBottom:'8px' }}>Themes in Both</div>
                              <div className="correlation-themes">
                                {journalCorrelation.shared_themes.map((t, i) => (
                                  <span key={i} className="correlation-theme-tag" style={{ background:'var(--primary-light)', color:'var(--primary)', borderColor:'rgba(74,124,111,0.2)' }}>
                                    {t}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Journal-only themes */}
                          {journalCorrelation.journal_only_themes && journalCorrelation.journal_only_themes.length > 0 && (
                            <div>
                              <div style={{ fontFamily:'var(--font-body)', fontSize:'10.5px', fontWeight:700, letterSpacing:'0.8px', textTransform:'uppercase', color:'var(--text-3)', marginBottom:'8px' }}>Only in Journal</div>
                              <div className="correlation-themes">
                                {journalCorrelation.journal_only_themes.map((t, i) => (
                                  <span key={i} className="correlation-theme-tag" style={{ background:'var(--surface-2)', color:'var(--text-2)', borderColor:'var(--border)' }}>
                                    {t}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Recommendation */}
                          {journalCorrelation.recommendation && (
                            <div style={{ background:'var(--surface-2)', border:'1px solid var(--border)', borderRadius:'var(--radius-md)', padding:'14px 16px', fontSize:'13px', color:'var(--text-2)', fontFamily:'var(--font-body)', lineHeight:'1.6', fontStyle:'italic' }}>
                              💡 {journalCorrelation.recommendation}
                            </div>
                          )}

                        </div>
                      ) : null}
                    </div>
                  </div>
                )}
              </div>
              <div className="no-print" style={{ display:'flex', gap:'12px', flexWrap:'wrap', marginTop:'28px', paddingBottom:'40px' }}>
                <button className="btn-primary" onClick={startNewSession} style={{ flex:1, minWidth:'160px' }}>💬 New Session</button>
                <button className="btn-ghost"   onClick={() => onNavigate('journal')} style={{ flex:1, minWidth:'160px' }}>📔 Journal</button>
                <button className="btn-ghost"   onClick={() => onNavigate('dashboard')} style={{ flex:1, minWidth:'160px' }}>← Dashboard</button>
              </div>
              <div style={{ textAlign:'center', padding:'20px', fontSize:'12px', color:'var(--text-4)', borderTop:'1px solid var(--border)' }}>
                Session saved · Generated {new Date(summary.session_metadata.timestamp).toLocaleString()}
              </div>
            </div>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────
            VIEW: SESSION DETAIL (from sidebar click)
        ───────────────────────────────────────────────────────── */}
        {!sessionActive && !showSummary && viewingSession && (
          <div style={{ flex:1, overflowY:'auto', padding:'32px', fontFamily:'var(--font-body)' }}>
            <div style={{ maxWidth:'820px', margin:'0 auto' }}>

              {/* Session meta */}
              <div style={{ marginBottom:'24px' }}>
                <h2 style={{ margin:'0 0 4px', fontFamily:'var(--font-display)', fontSize:'22px', color:'var(--text-1)', fontWeight:'600' }}>
                  Session Review
                </h2>
                <p style={{ margin:0, fontSize:'13px', color:'var(--text-3)' }}>
                  {viewingSession.startTime ? new Date(viewingSession.startTime).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'}) : 'Past Session'}
                  {viewingSession.startTime ? ` · ${new Date(viewingSession.startTime).toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'})}` : ''}
                  {' · '}{viewingSession.messageCount} messages
                </p>
              </div>

              {/* Transcript */}
              <div style={{ background:'var(--surface)', border:'1.5px solid var(--border)', borderRadius:'var(--radius-xl)', overflow:'hidden', marginBottom:'16px', boxShadow:'var(--shadow-sm)' }}>
                <div style={{ padding:'18px 24px', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', gap:'12px', background:'var(--surface-2)' }}>
                  <div style={{ width:'32px', height:'32px', borderRadius:'50%', background:'var(--primary-light)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'14px' }}>💬</div>
                  <div>
                    <div style={{ fontWeight:'600', color:'var(--text-1)', fontSize:'14px' }}>Conversation Transcript</div>
                    <div style={{ fontSize:'12px', color:'var(--text-3)', marginTop:'1px' }}>{viewingSession.messages.length} messages exchanged</div>
                  </div>
                </div>
                <div style={{ padding:'20px 24px', display:'flex', flexDirection:'column', gap:'14px' }}>
                  {viewingSession.messages.map((msg, idx) => {
                    const isUser   = msg.role === 'user';
                    const isSystem = msg.role === 'system';
                    const t = msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'}) : '';
                    return (
                      <div key={idx} style={{ display:'flex', flexDirection:'column', alignItems: isUser?'flex-end':isSystem?'center':'flex-start' }}>
                        {!isSystem && (
                          <div style={{ fontSize:'11px', color:'var(--text-3)', marginBottom:'5px', paddingLeft: isUser?0:'4px', paddingRight: isUser?'4px':0 }}>
                            {isUser ? `You · ${t}` : `Alex · ${t}`}
                          </div>
                        )}
                        <div style={{
                          maxWidth:'72%',
                          padding: isSystem?'10px 16px':'12px 16px',
                          borderRadius: isUser?'18px 18px 5px 18px':isSystem?'10px':'18px 18px 18px 5px',
                          background: isUser?'var(--user-bubble)':isSystem?'var(--surface-3)':'var(--surface)',
                          color: isUser?'white':isSystem?'var(--text-3)':'var(--text-1)',
                          fontSize: isSystem?'12px':'14px',
                          lineHeight:'1.65',
                          boxShadow: isSystem?'none':'var(--shadow-sm)',
                          border: isUser?'none':isSystem?'none':'1px solid var(--border)',
                          fontStyle: isSystem?'italic':'normal',
                        }}>
                          {msg.message || msg.content}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Report Section */}
              {viewingSession.loadingSummary ? (
                <div style={{ background:'var(--surface)', border:'1.5px solid var(--border)', borderRadius:'var(--radius-lg)', padding:'40px', textAlign:'center' }}>
                  <div style={{ width:'32px', height:'32px', border:'3px solid var(--border)', borderTopColor:'var(--primary)', borderRadius:'50%', animation:'spin 0.8s linear infinite', margin:'0 auto 14px' }} />
                  <p style={{ color:'var(--text-3)', fontSize:'14px', margin:0 }}>Loading session report…</p>
                </div>
              ) : !viewingSession.summary ? (
                <div style={{ background:'var(--surface)', border:'1.5px solid var(--border)', borderRadius:'var(--radius-lg)', padding:'40px', textAlign:'center' }}>
                  <div style={{ fontSize:'36px', marginBottom:'12px' }}>📋</div>
                  <h3 style={{ fontFamily:'var(--font-display)', color:'var(--text-1)', marginBottom:'8px', fontSize:'18px' }}>No report available</h3>
                  <p style={{ color:'var(--text-3)', fontSize:'13px' }}>A report is generated only when a session is ended using the "End Session" button.</p>
                </div>
              ) : !showReportForSession ? (
                <div style={{ textAlign:'center', padding:'32px 0 40px' }}>
                  <button className="btn-primary" onClick={() => setShowReportForSession(true)} style={{ padding:'14px 40px', fontSize:'15px' }}>
                    View Session Report
                  </button>
                  <p style={{ color:'var(--text-3)', fontSize:'13px', marginTop:'10px' }}>Clinical analysis generated at the end of this session</p>
                </div>
              ) : (
                <div style={{ paddingBottom:'40px' }}>
                  <div style={{ display:'flex', alignItems:'center', gap:'12px', margin:'8px 0 20px' }}>
                    <div style={{ flex:1, height:'1px', background:'var(--border)' }} />
                    <span style={{ fontSize:'11px', color:'var(--text-3)', textTransform:'uppercase', letterSpacing:'1.5px', whiteSpace:'nowrap', fontFamily:'var(--font-body)' }}>Session Report</span>
                    <div style={{ flex:1, height:'1px', background:'var(--border)' }} />
                  </div>
                  <SessionReport summary={viewingSession.summary} />
                </div>
              )}

            </div>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────
            VIEW: INCOGNITO ENDED
        ───────────────────────────────────────────────────────── */}
        {incognitoEnded && !sessionActive && !showSummary && (
          <div style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', padding:'32px 24px' }}>
            <div style={{ background:'var(--surface)', borderRadius:'var(--radius-xl)', padding:'48px 44px', boxShadow:'var(--shadow-xl)', border:'1px solid rgba(138,90,200,0.2)', textAlign:'center', maxWidth:'440px', width:'100%', animation:'fadeUp 0.4s ease-out' }}>
              <span className="incognito-end-icon">🕵️</span>
              <div className="incognito-end-title">Session erased</div>
              <p className="incognito-end-sub">
                Your incognito session has ended. All messages have been permanently deleted from our servers — nothing was saved, nothing was stored.
              </p>
              <div style={{ display:'flex', gap:'10px', justifyContent:'center', flexWrap:'wrap' }}>
                <button
                  className="btn-primary"
                  style={{ padding:'12px 24px', fontSize:'14px' }}
                  onClick={() => { setIncognitoEnded(false); openMoodCheckin(); }}
                >
                  Start Regular Session
                </button>
                <button
                  className="btn-ghost"
                  style={{ padding:'12px 18px', fontSize:'14px' }}
                  onClick={() => { setIncognitoEnded(false); openIncognitoConfirm(); }}
                >
                  🕵️ New Incognito
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────
            VIEW: WELCOME SCREEN
        ───────────────────────────────────────────────────────── */}
        {!sessionActive && !showSummary && !viewingSession && !incognitoEnded && (() => {
          // Build the smart preview for the last session context card
          const lastSess    = previousSessions[0] || null;
          const lastTopic   = lastSess ? extractTopic(lastSess.preview) : null;
          const lastDays    = lastSess ? daysSinceDate(lastSess.startTime) : null;
          const lastWhenStr = lastDays === 0 ? 'Earlier today'
            : lastDays === 1 ? 'Yesterday'
            : lastDays !== null && lastDays <= 7 ? `${lastDays} days ago`
            : lastSess?.startTime ? new Date(lastSess.startTime).toLocaleDateString('en-US',{month:'long',day:'numeric'})
            : null;
          const orbAlpha = isDark ? '0.05' : '0.07';
          const orbAlpha2 = isDark ? '0.04' : '0.06';

          return (
            <div style={{ flex:1, overflowY:'auto', display:'flex', alignItems:'center', justifyContent:'center', padding:'32px 24px', position:'relative' }}>

              {/* Ambient orbs — adapt opacity to theme */}
              <div style={{ position:'fixed', top:'5%', left:'8%', width:'320px', height:'320px', borderRadius:'50%', background:`radial-gradient(circle, rgba(74,124,111,${orbAlpha}) 0%, transparent 70%)`, animation:'orb-float 12s ease-in-out infinite', pointerEvents:'none', transition:'background 0.4s' }} />
              <div style={{ position:'fixed', bottom:'10%', right:'5%', width:'280px', height:'280px', borderRadius:'50%', background:`radial-gradient(circle, rgba(192,139,110,${orbAlpha2}) 0%, transparent 70%)`, animation:'orb-float 16s ease-in-out infinite reverse', pointerEvents:'none', transition:'background 0.4s' }} />
              <div style={{ position:'fixed', top:'40%', right:'12%', width:'180px', height:'180px', borderRadius:'50%', background:`radial-gradient(circle, rgba(74,124,111,${orbAlpha2}) 0%, transparent 70%)`, animation:'orb-float 20s ease-in-out infinite 4s', pointerEvents:'none', transition:'background 0.4s' }} />

              <div className="fade-up" style={{ width:'100%', maxWidth:'560px', position:'relative' }}>

                {/* Card */}
                <div style={{ background:'var(--surface)', borderRadius:'var(--radius-xl)', padding:'48px 44px', boxShadow:'var(--shadow-xl)', border:'1px solid var(--border)', textAlign:'center' }}>

                  {/* Logo */}
                  <div style={{ width:'64px', height:'64px', borderRadius:'18px', background:'linear-gradient(135deg, #4a7c6f, #3a6359)', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 22px', boxShadow:'0 8px 24px rgba(74,124,111,0.3)', fontSize:'26px' }}>
                    🌿
                  </div>

                  <h1 style={{ fontFamily:'var(--font-display)', fontSize:'28px', fontWeight:'600', color:'var(--text-1)', margin:'0 0 10px', lineHeight:'1.25' }}>
                    {timeGreeting()}, {username.split(' ')[0]}
                  </h1>
                  <p style={{ fontSize:'14px', color:'var(--text-3)', lineHeight:'1.6', margin:'0 0 24px', fontFamily:'var(--font-body)' }}>
                    Your safe space is ready. Alex is here whenever you are.
                  </p>

                  {/* ── Last Session Context Card ── */}
                  {lastSess && lastSess.preview && (
                    <div
                      className="last-session-card"
                      onClick={openMoodCheckin}
                      title="Click to start a new session continuing from here"
                    >
                      <div className="last-session-card-dot" />
                      <div className="last-session-card-text">
                        <div className="last-session-card-label">
                          Continue from last time
                          {lastWhenStr && <span style={{ fontWeight:400, textTransform:'none', letterSpacing:0, color:'var(--primary)', opacity:0.7 }}> · {lastWhenStr}</span>}
                        </div>
                        <div className="last-session-card-preview">
                          {lastTopic
                            ? `Last time you were dealing with ${lastTopic}. Alex will pick up naturally from there.`
                            : `"${lastSess.preview?.slice(0,90)}${lastSess.preview?.length > 90 ? '…' : ''}"`
                          }
                        </div>
                        {lastSess.messageCount > 0 && (
                          <div className="last-session-card-when">
                            {lastSess.messageCount} messages · Tap to begin a new session
                          </div>
                        )}
                      </div>
                      <span style={{ fontSize:'18px', color:'var(--primary)', opacity:0.6, flexShrink:0 }}>→</span>
                    </div>
                  )}

                  {/* Stats row */}
                  {previousSessions.length > 0 && (
                    <div style={{ display:'flex', gap:'1px', marginBottom:'24px', background:'var(--border)', borderRadius:'var(--radius-md)', overflow:'hidden' }}>
                      {[
                        { label:'Sessions', val: previousSessions.length },
                        { label:'Total exchanges', val: previousSessions.reduce((a,s)=>a+s.messageCount,0) },
                        { label:'Last session', val: previousSessions[0]?.startTime ? new Date(previousSessions[0].startTime).toLocaleDateString('en-US',{month:'short',day:'numeric'}) : '—' },
                      ].map((item,i) => (
                        <div key={i} style={{ flex:1, background:'var(--surface-2)', padding:'12px 8px', textAlign:'center' }}>
                          <div style={{ fontFamily:'var(--font-display)', fontSize:'18px', fontWeight:'700', color:'var(--text-1)' }}>{item.val}</div>
                          <div style={{ fontSize:'10px', color:'var(--text-3)', marginTop:'2px', fontFamily:'var(--font-body)' }}>{item.label}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Affirmation of the Day */}
                  {(() => {
                    const aff = getTodaysAffirmation(previousSessions);
                    return (
                      <div className="affirmation-card">
                        <div className="affirmation-quote-mark">"</div>
                        <div className="affirmation-label">✦ Affirmation for today</div>
                        <p className="affirmation-text">{aff.text}</p>
                        {aff.theme && <span className="affirmation-theme-tag">{getThemeIcon(aff.theme)} {aff.theme}</span>}
                      </div>
                    );
                  })()}

                  {/* Feature pills */}
                  <div className="welcome-grid" style={{ marginBottom:'28px' }}>
                    {[['🔒','Private & confidential'],['🌱','Fresh each session'],['💡','Personalised insights'],['🆘','Crisis support']].map(([icon,label])=>(
                      <div key={label} style={{ padding:'10px 14px', background:'var(--surface-2)', border:'1px solid var(--border)', borderRadius:'var(--radius-md)', display:'flex', alignItems:'center', gap:'8px', fontSize:'13px', color:'var(--text-2)', fontFamily:'var(--font-body)' }}>
                        <span style={{ fontSize:'16px' }}>{icon}</span>
                        {label}
                      </div>
                    ))}
                  </div>

                  {/* CTA — opens mood check-in first */}
                  <button className="btn-primary" onClick={openMoodCheckin} style={{ width:'100%', fontSize:'16px', padding:'16px', borderRadius:'var(--radius-md)', marginBottom:'10px', letterSpacing:'0.02em' }}>
                    {previousSessions.length > 0 ? 'Begin New Conversation' : 'Begin Conversation'}
                  </button>

                  {/* Incognito Session CTA */}
                  <button
                    onClick={openIncognitoConfirm}
                    style={{
                      width:'100%', padding:'12px 16px', marginBottom:'10px',
                      background:'rgba(138,90,200,0.08)',
                      border:'1.5px solid rgba(138,90,200,0.22)',
                      borderRadius:'var(--radius-md)',
                      cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center',
                      gap:'8px', fontFamily:'var(--font-body)', fontSize:'14px', fontWeight:'600',
                      color:'rgba(190,150,255,0.85)',
                      transition:'background 0.18s, border-color 0.18s, color 0.18s',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.background='rgba(138,90,200,0.16)'; e.currentTarget.style.borderColor='rgba(138,90,200,0.42)'; e.currentTarget.style.color='rgba(210,175,255,0.95)'; }}
                    onMouseLeave={e => { e.currentTarget.style.background='rgba(138,90,200,0.08)'; e.currentTarget.style.borderColor='rgba(138,90,200,0.22)'; e.currentTarget.style.color='rgba(190,150,255,0.85)'; }}
                    title="Start a private session that is never saved to your history"
                  >
                    <span style={{ fontSize:'16px' }}>🕵️</span>
                    <span>Incognito Session</span>
                    <span style={{ marginLeft:'auto', fontSize:'10px', fontWeight:'700', letterSpacing:'0.6px', textTransform:'uppercase', opacity:0.55 }}>No trace</span>
                  </button>

                  {previousSessions.length > 0 && (
                    <button
                      className="btn-ghost"
                      onClick={() => setSidebarOpen(true)}
                      style={{ width:'100%', fontSize:'14px', padding:'12px' }}
                    >
                      🗂 Browse {previousSessions.length} Past Session{previousSessions.length!==1?'s':''} →
                    </button>
                  )}

                </div>

                {/* Tagline */}
                <p style={{ textAlign:'center', marginTop:'20px', fontSize:'12px', color:'var(--text-4)', fontFamily:'var(--font-display)', fontStyle:'italic' }}>
                  "The curious paradox is that when I accept myself just as I am, then I can change." — Carl Rogers
                </p>
              </div>
            </div>
          );
        })()}

      </div>
      {/* ── Toast ── */}
      {toast && <div className="toast">{toast}</div>}

      {/* ════════════════════════════════════════════════════
          NEW CODE — CHAT UNLOCK MODAL
      ════════════════════════════════════════════════════ */}
      {showUnlockModal && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) { setShowUnlockModal(false); setUnlockInput(''); setChatPasswordError(''); } }}>
          <div className="modal-box" style={{ maxWidth:'380px' }}>
            <div className="modal-header">
              <div className="modal-header-text">
                <h2 className="modal-title">🔒 Unlock Chats</h2>
                <p className="modal-subtitle">Enter your {getChatPassword() ? 'chat lock' : 'account'} password to view previous sessions.</p>
              </div>
              <button className="modal-close-btn" onClick={() => { setShowUnlockModal(false); setUnlockInput(''); setChatPasswordError(''); }}>✕</button>
            </div>
            <div className="modal-body">
              {/* Hidden honeypot fields — prevent browser password manager from autofilling the unlock input */}
              <input type="text" style={{ display:'none' }} autoComplete="username" tabIndex={-1} aria-hidden="true" readOnly />
              <input type="password" style={{ display:'none' }} autoComplete="current-password" tabIndex={-1} aria-hidden="true" readOnly />
              <input
                type="password"
                className="input-field"
                placeholder="Default password is your account password"
                value={unlockInput}
                autoFocus
                autoComplete="new-password"
                name="chat-unlock-password"
                onChange={e => { setUnlockInput(e.target.value); setChatPasswordError(''); }}
                onKeyDown={e => { if (e.key === 'Enter' && !unlockLoading) handleUnlockChats(); }}
                disabled={unlockLoading}
                style={{ marginBottom:'10px', padding:'11px 14px', fontSize:'14px' }}
              />
              {chatPasswordError && (
                <div style={{ color:'var(--danger)', fontSize:'12.5px', fontFamily:'var(--font-body)', marginBottom:'10px' }}>
                  {chatPasswordError}
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button
                className="btn-primary"
                style={{ flex:1, padding:'12px', fontSize:'14px', opacity: unlockLoading ? 0.65 : 1 }}
                onClick={handleUnlockChats}
                disabled={unlockLoading}
              >
                {unlockLoading ? 'Verifying…' : 'Unlock'}
              </button>
              <button
                className="btn-ghost"
                style={{ padding:'12px 20px', fontSize:'14px' }}
                onClick={() => { setShowUnlockModal(false); setUnlockInput(''); setChatPasswordError(''); }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════
          NEW CODE — SETTINGS MODAL
      ════════════════════════════════════════════════════ */}
      {showSettingsModal && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) { setShowSettingsModal(false); setShowChangePassword(false); } }}>
          <div className="modal-box" style={{ maxWidth:'420px' }}>
            <div className="modal-header">
              <div className="modal-header-text">
                <h2 className="modal-title">⚙️ Settings</h2>
                <p className="modal-subtitle">Manage your chat security and data preferences.</p>
              </div>
              <button className="modal-close-btn" onClick={() => { setShowSettingsModal(false); setShowChangePassword(false); }}>✕</button>
            </div>

            <div className="modal-body">

              {/* ── Option 1: Change Chats Password ── */}
              {!showChangePassword ? (
                <>
                  <button
                    onClick={() => { setCpError(''); setCpSuccess(''); setCpCurrent(''); setCpNew(''); setCpConfirm(''); setShowChangePassword(true); }}
                    style={{ width:'100%', display:'flex', alignItems:'center', gap:'12px', padding:'14px', borderRadius:'var(--radius-md)', border:'1.5px solid var(--border)', background:'var(--surface-2)', cursor:'pointer', textAlign:'left', marginBottom:'10px', transition:'border-color 0.18s' }}
                    onMouseEnter={e => e.currentTarget.style.borderColor='var(--primary)'}
                    onMouseLeave={e => e.currentTarget.style.borderColor='var(--border)'}
                  >
                    <span style={{ fontSize:'22px' }}>🔑</span>
                    <div>
                      <div style={{ fontFamily:'var(--font-body)', fontWeight:600, fontSize:'14px', color:'var(--text-1)' }}>Change Chats Password</div>
                      <div style={{ fontFamily:'var(--font-body)', fontSize:'12px', color:'var(--text-3)', marginTop:'2px' }}>
                        {getChatPassword() ? 'Update your chat lock password' : 'Set a password to protect your chats'}
                      </div>
                    </div>
                    <span style={{ marginLeft:'auto', color:'var(--text-4)', fontSize:'16px' }}>›</span>
                  </button>

                  {/* ── Option 2: Auto-Delete Chats ── */}
                  <button
                    onClick={() => { setShowSettingsModal(false); setDraftPolicy(autoDeletePolicy); setDraftCustomDays(autoDeleteCustomDays); setShowAutoDeleteModal(true); }}
                    style={{ width:'100%', display:'flex', alignItems:'center', gap:'12px', padding:'14px', borderRadius:'var(--radius-md)', border:'1.5px solid var(--border)', background:'var(--surface-2)', cursor:'pointer', textAlign:'left', transition:'border-color 0.18s' }}
                    onMouseEnter={e => e.currentTarget.style.borderColor='var(--primary)'}
                    onMouseLeave={e => e.currentTarget.style.borderColor='var(--border)'}
                  >
                    <span style={{ fontSize:'22px' }}>🗑</span>
                    <div>
                      <div style={{ fontFamily:'var(--font-body)', fontWeight:600, fontSize:'14px', color:'var(--text-1)' }}>Auto-Delete Chats</div>
                      <div style={{ fontFamily:'var(--font-body)', fontSize:'12px', color:'var(--text-3)', marginTop:'2px' }}>
                        Currently: <strong>{autoDeleteLabel(autoDeletePolicy)}</strong>
                      </div>
                    </div>
                    <span style={{ marginLeft:'auto', color:'var(--text-4)', fontSize:'16px' }}>›</span>
                  </button>
                </>
              ) : (
                /* ── Change Password Sub-form ── */
                <div>
                  <button
                    onClick={() => setShowChangePassword(false)}
                    style={{ background:'none', border:'none', color:'var(--primary)', cursor:'pointer', fontFamily:'var(--font-body)', fontSize:'13px', fontWeight:600, padding:'0 0 12px', display:'flex', alignItems:'center', gap:'4px' }}
                  >
                    ‹ Back
                  </button>
                  <h3 style={{ fontFamily:'var(--font-body)', fontSize:'15px', fontWeight:700, color:'var(--text-1)', margin:'0 0 16px' }}>
                    {getChatPassword() ? 'Change Chats Password' : 'Set Chats Password'}
                  </h3>

                  {/* Always show current password field — required to verify identity before changing */}
                  <div style={{ marginBottom:'10px' }}>
                    <label style={{ display:'block', fontFamily:'var(--font-body)', fontSize:'12px', fontWeight:600, color:'var(--text-2)', marginBottom:'5px' }}>Current Password</label>
                    <input
                      type="password"
                      value={cpCurrent}
                      onChange={e => { setCpCurrent(e.target.value); setCpError(''); }}
                      placeholder="Enter your current password"
                      autoComplete="new-password"
                      name="cp-current"
                      autoFocus
                      style={{ width:'100%', padding:'10px 13px', borderRadius:'var(--radius-md)', border:'1.5px solid var(--border)', background:'var(--surface-2)', color:'var(--text-1)', fontSize:'13.5px', fontFamily:'var(--font-body)', outline:'none', boxSizing:'border-box' }}
                    />
                  </div>

                  <div style={{ marginBottom:'10px' }}>
                    <label style={{ display:'block', fontFamily:'var(--font-body)', fontSize:'12px', fontWeight:600, color:'var(--text-2)', marginBottom:'5px' }}>New Password</label>
                    <input
                      type="password"
                      value={cpNew}
                      onChange={e => { setCpNew(e.target.value); setCpError(''); }}
                      placeholder="Enter new password"
                      autoComplete="new-password"
                      style={{ width:'100%', padding:'10px 13px', borderRadius:'var(--radius-md)', border:'1.5px solid var(--border)', background:'var(--surface-2)', color:'var(--text-1)', fontSize:'13.5px', fontFamily:'var(--font-body)', outline:'none', boxSizing:'border-box' }}
                    />
                  </div>

                  <div style={{ marginBottom:'14px' }}>
                    <label style={{ display:'block', fontFamily:'var(--font-body)', fontSize:'12px', fontWeight:600, color:'var(--text-2)', marginBottom:'5px' }}>Confirm New Password</label>
                    <input
                      type="password"
                      value={cpConfirm}
                      onChange={e => { setCpConfirm(e.target.value); setCpError(''); }}
                      placeholder="Re-enter new password"
                      autoComplete="new-password"
                      onKeyDown={e => { if (e.key === 'Enter') handleSaveChatPassword(); }}
                      style={{ width:'100%', padding:'10px 13px', borderRadius:'var(--radius-md)', border:'1.5px solid var(--border)', background:'var(--surface-2)', color:'var(--text-1)', fontSize:'13.5px', fontFamily:'var(--font-body)', outline:'none', boxSizing:'border-box' }}
                    />
                  </div>

                  {cpError && <div style={{ color:'var(--danger)', fontSize:'12.5px', fontFamily:'var(--font-body)', marginBottom:'10px' }}>{cpError}</div>}
                  {cpSuccess && <div style={{ color:'var(--success)', fontSize:'12.5px', fontFamily:'var(--font-body)', marginBottom:'10px' }}>{cpSuccess}</div>}

                  <div style={{ display:'flex', gap:'10px' }}>
                    <button
                      className="btn-primary"
                      style={{ flex:1, padding:'12px', fontSize:'14px' }}
                      onClick={handleSaveChatPassword}
                    >
                      Save Password
                    </button>
                    <button
                      className="btn-ghost"
                      style={{ padding:'12px 20px', fontSize:'14px' }}
                      onClick={() => setShowChangePassword(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* END NEW CODE ════════════════════════════════════════ */}

      {/* ════════════════════════════════════════════════════
          MOOD CHECK-IN OVERLAY (shown before session starts)
      ════════════════════════════════════════════════════ */}
      {showMoodCheckin && (
        <div className="mood-checkin-overlay">
          <div className="mood-checkin-backdrop" onClick={() => startSession()} />
          <div className="mood-checkin-box">
            <p className="mood-checkin-title">How are you feeling?</p>
            <p className="mood-checkin-sub">This helps Alex understand where you're at today.<br/>There are no wrong answers.</p>

            {/* ── Journal auto-suggest banner ── */}
            {showJournalBanner && !bannerDismissed && !journalContextLoaded && todayEntryCount > 0 && (
              <div className="journal-suggest-banner">
                <span className="journal-suggest-icon">📔</span>
                <div className="journal-suggest-body">
                  <div className="journal-suggest-text">
                    You wrote <span>{todayEntryCount} {todayEntryCount === 1 ? 'entry' : 'entries'}</span> today
                  </div>
                  <div className="journal-suggest-sub">
                    Want Alex to be aware of how your day has been? Sharing your journal helps Alex understand your context before you say a word.
                  </div>
                  <div className="journal-suggest-actions">
                    <button
                      className="journal-suggest-yes"
                      disabled={isLoadingJournal}
                      onClick={async () => {
                        await loadTodaysJournalContext();
                        setShowJournalBanner(false);
                      }}
                    >
                      {isLoadingJournal
                        ? <><span className="journal-ctx-spinner" style={{width:'10px',height:'10px',borderColor:'white',borderTopColor:'transparent'}} /> Loading…</>
                        : <>✓ Yes, share my journal</>
                      }
                    </button>
                    <button
                      className="journal-suggest-no"
                      onClick={() => { setShowJournalBanner(false); setBannerDismissed(true); }}
                    >
                      Not now
                    </button>
                  </div>
                </div>
                <button
                  className="journal-suggest-dismiss"
                  onClick={() => { setShowJournalBanner(false); setBannerDismissed(true); }}
                  title="Dismiss"
                >✕</button>
              </div>
            )}

            {/* Show a success indicator if journal was just loaded via banner */}
            {journalContextLoaded && journalContext && (
              <div style={{ display:'flex', alignItems:'center', gap:'8px', padding:'10px 14px', background:'var(--success-light)', border:'1px solid rgba(45,106,79,0.18)', borderRadius:'var(--radius-md)', marginBottom:'18px', fontSize:'12.5px', color:'var(--success)', fontFamily:'var(--font-body)', fontWeight:600, animation:'fadeUp 0.3s ease-out' }}>
                <span>✓</span>
                <span>Journal context loaded — {journalContext.entryCount} {journalContext.entryCount===1?'entry':'entries'} · Alex will have full context of your day</span>
              </div>
            )}

            {/* Emoji mood selector */}
            <div className="mood-emojis">
              {MOODS.map(m => (
                <button
                  key={m.value}
                  className={`mood-emoji-btn${selectedMood?.value === m.value ? ' selected' : ''}`}
                  onClick={() => setSelectedMood(m)}
                >
                  <span className="mood-emoji-icon">{m.emoji}</span>
                  <span className="mood-emoji-label">{m.label}</span>
                </button>
              ))}
            </div>

            {/* Optional note */}
            {selectedMood && (
              <textarea
                className="mood-checkin-note"
                rows={2}
                placeholder="Anything you'd like Alex to know? (optional)"
                value={moodNote}
                onChange={e => setMoodNote(e.target.value.slice(0, 200))}
              />
            )}

            {/* Actions */}
            <div style={{ display:'flex', gap:'10px' }}>
              <button
                className="btn-primary"
                style={{ flex:1, padding:'13px', fontSize:'14px', borderRadius:'var(--radius-md)' }}
                onClick={() => startSession()}
                disabled={!selectedMood}
              >
                Begin Session {selectedMood ? selectedMood.emoji : ''}
              </button>
              <button
                className="btn-ghost"
                style={{ padding:'13px 16px', fontSize:'13px', borderRadius:'var(--radius-md)' }}
                onClick={() => startSession()}
                title="Skip mood check-in"
              >
                Skip
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════
          AUTO-DELETE SETTINGS MODAL
      ════════════════════════════════════════════════════ */}
      {showAutoDeleteModal && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setShowAutoDeleteModal(false); }}>
          <div className="modal-box">

            {/* Header */}
            <div className="modal-header">
              <div className="modal-header-text">
                <h2 className="modal-title">Auto-delete chats</h2>
                <p className="modal-subtitle">Automatically remove conversations older than your chosen period. This helps keep your history private.</p>
              </div>
              <button className="modal-close-btn" onClick={() => setShowAutoDeleteModal(false)}>✕</button>
            </div>

            <div className="modal-body">

              {/* Policy cards grid */}
              <div className="policy-grid">
                {[
                  { value:'never',  icon:'🔒', title:'Never',    desc:'Keep all chats forever. You control what stays.' },
                  { value:'30',     icon:'📅', title:'30 days',  desc:'Remove chats older than a month automatically.' },
                  { value:'90',     icon:'🗓', title:'90 days',  desc:'Keep recent history, clear older sessions.' },
                  { value:'custom', icon:'✏️', title:'Custom',   desc:'Set your own number of days.' },
                ].map(opt => (
                  <button
                    key={opt.value}
                    className={`policy-card${draftPolicy === opt.value ? ' selected' : ''}`}
                    onClick={() => setDraftPolicy(opt.value)}
                  >
                    <span className="policy-card-icon">{opt.icon}</span>
                    <span className="policy-card-title">{opt.title}</span>
                    <span className="policy-card-desc">{opt.desc}</span>
                    <span className="policy-check">✓</span>
                  </button>
                ))}
              </div>

              {/* Custom days input */}
              {draftPolicy === 'custom' && (
                <div className="custom-days-row">
                  <label>Delete chats older than</label>
                  <input
                    type="number"
                    className="custom-days-input"
                    value={draftCustomDays}
                    min={1}
                    max={3650}
                    onChange={e => setDraftCustomDays(Math.max(1, Math.min(3650, parseInt(e.target.value) || 1)))}
                  />
                  <span className="custom-days-unit">days</span>
                </div>
              )}

              {/* Warning if sessions will be deleted */}
              {draftPolicy !== 'never' && sessionsAffectedByDraft > 0 && (
                <div className="policy-warning">
                  <span className="policy-warning-icon">⚠️</span>
                  <span className="policy-warning-text">
                    Saving this will immediately delete <strong>{sessionsAffectedByDraft} chat{sessionsAffectedByDraft !== 1 ? 's' : ''}</strong> that are already older than the selected period. This cannot be undone.
                  </span>
                </div>
              )}

              {draftPolicy !== 'never' && sessionsAffectedByDraft === 0 && (
                <div style={{ padding:'10px 14px', background:'var(--success-light)', border:'1px solid rgba(45,106,79,0.18)', borderRadius:'var(--radius-md)', marginBottom:'16px', fontSize:'12.5px', color:'var(--text-2)', fontFamily:'var(--font-body)', lineHeight:'1.55' }}>
                  ✅ No existing chats fall outside this period — nothing will be deleted right now.
                </div>
              )}

              {/* Current policy info */}
              {autoDeletePolicy !== 'never' && (
                <div style={{ fontSize:'12px', color:'var(--text-3)', fontFamily:'var(--font-body)', marginBottom:'4px' }}>
                  Current setting: <strong style={{ color:'var(--text-2)' }}>{autoDeleteLabel(autoDeletePolicy)}</strong>
                </div>
              )}
            </div>

            {/* Footer buttons */}
            <div className="modal-footer">
              <button
                className="btn-primary"
                style={{ flex:1, padding:'12px', fontSize:'14px' }}
                onClick={() => saveAutoDeletePolicy(draftPolicy, draftCustomDays)}
              >
                {draftPolicy === 'never' ? 'Save (keep all chats)' : `Save & apply`}
              </button>
              <button
                className="btn-ghost"
                style={{ padding:'12px 20px', fontSize:'14px' }}
                onClick={() => setShowAutoDeleteModal(false)}
              >
                Cancel
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════
          INCOGNITO SESSION CONFIRM MODAL
      ════════════════════════════════════════════════════ */}
      {showIncognitoModal && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setShowIncognitoModal(false); }}>
          <div className="modal-box" style={{ maxWidth:'420px' }}>

            <div className="modal-header">
              <div className="modal-header-text">
                <h2 className="modal-title" style={{ display:'flex', alignItems:'center', gap:'8px' }}>
                  <span>🕵️</span> Incognito Session
                </h2>
                <p className="modal-subtitle">A one-time, traceless conversation.</p>
              </div>
              <button className="modal-close-btn" onClick={() => setShowIncognitoModal(false)}>✕</button>
            </div>

            <div className="modal-body">
              <div style={{ display:'flex', flexDirection:'column', gap:'10px', marginBottom:'16px' }}>
                {[
                  { icon:'🔇', title:'Nothing is saved', desc:'Your messages are never stored to your history.' },
                  { icon:'🗑', title:'Auto-erased on exit', desc:'All data is permanently deleted the moment you end the session.' },
                  { icon:'💬', title:'Full AI conversation', desc:'Alex responds just like a regular session — only the storage differs.' },
                  { icon:'🚫', title:'No session report', desc:'Since nothing is kept, no end-of-session summary is generated.' },
                ].map((item, i) => (
                  <div key={i} style={{ display:'flex', gap:'12px', padding:'12px 14px', background:'rgba(138,90,200,0.07)', border:'1px solid rgba(138,90,200,0.14)', borderRadius:'var(--radius-sm)' }}>
                    <span style={{ fontSize:'18px', flexShrink:0 }}>{item.icon}</span>
                    <div>
                      <div style={{ fontSize:'13px', fontWeight:'600', color:'var(--text-1)', fontFamily:'var(--font-body)', marginBottom:'2px' }}>{item.title}</div>
                      <div style={{ fontSize:'12px', color:'var(--text-3)', fontFamily:'var(--font-body)', lineHeight:'1.5' }}>{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
              <p style={{ fontSize:'12px', color:'var(--text-3)', fontFamily:'var(--font-body)', lineHeight:'1.55', padding:'10px 14px', background:'var(--surface-3)', borderRadius:'var(--radius-sm)', border:'1px solid var(--border)' }}>
                ⚠️ <strong>Note:</strong> Messages temporarily pass through our AI server during the conversation (needed to generate responses), but are permanently deleted when you end the session.
              </p>
            </div>

            <div className="modal-footer">
              <button
                className="btn-primary"
                style={{ flex:1, padding:'12px', fontSize:'14px', background:'rgba(138,90,200,0.75)', borderColor:'rgba(138,90,200,0.5)' }}
                onClick={startIncognitoSession}
              >
                🕵️ Start Incognito Session
              </button>
              <button
                className="btn-ghost"
                style={{ padding:'12px 20px', fontSize:'14px' }}
                onClick={() => setShowIncognitoModal(false)}
              >
                Cancel
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default MentalHealthChatbot;