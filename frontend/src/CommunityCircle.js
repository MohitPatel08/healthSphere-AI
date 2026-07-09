import React, { useState, useEffect, useCallback, useRef } from 'react';
import SupportGroups from './SupportGroups';

// ═══════════════════════════════════════════════════════════════════════════════
// CSS INJECTION
// ═══════════════════════════════════════════════════════════════════════════════

// Remove old version styles if present (prevents stale cache conflicts)
const _oldStyle = document.head.querySelector('[data-cc-v4]');
if (_oldStyle) _oldStyle.remove();

if (!document.head.querySelector('[data-cc-v5]')) {
  const _s = document.createElement('style');
  _s.dataset.ccV5 = '1';
  _s.textContent = `/* ═══════════════════════════════════════════════════════════════════════════════
   CommunityCircle v5.0 — Premium Design System
   
   Theme: "Midnight Sanctuary" — deep dark with luminous emerald accents
   Font: DM Sans (clean, geometric, modern)
   Layout: 3-column responsive (sidebar | feed | trends)
   ═══════════════════════════════════════════════════════════════════════════════ */

@import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,700;0,9..40,800;1,9..40,400&display=swap');

/* ─── ANIMATIONS ─────────────────────────────────────────────────────────────── */

@keyframes cc-up {
  from { opacity: 0; transform: translateY(14px) scale(.98); }
  to { opacity: 1; transform: none; }
}
@keyframes cc-in {
  from { opacity: 0; transform: translateX(-10px); }
  to { opacity: 1; transform: none; }
}
@keyframes cc-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes cc-spin { to { transform: rotate(360deg); } }
@keyframes cc-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: .55; transform: scale(1.18); }
}
@keyframes cc-slide-down {
  from { opacity: 0; transform: translateY(-8px) scale(.97); }
  to { opacity: 1; transform: none; }
}
@keyframes cc-glow {
  0%, 100% { box-shadow: 0 0 0 0 rgba(0,229,160,.12); }
  50% { box-shadow: 0 0 0 8px rgba(0,229,160,.03); }
}
@keyframes cc-shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

/* ─── ROOT ───────────────────────────────────────────────────────────────────── */

.cc-root {
  min-height: 100vh;
  background: #060e09;
  font-family: 'DM Sans', 'Segoe UI', system-ui, sans-serif;
  color: #dce8e0;
  position: relative;
}

/* Ambient light overlay */
.cc-root::before {
  content: '';
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  background:
    radial-gradient(ellipse 55% 45% at 10% 8%, rgba(0,229,160,.035) 0%, transparent 70%),
    radial-gradient(ellipse 45% 40% at 90% 85%, rgba(61,158,255,.025) 0%, transparent 70%),
    radial-gradient(ellipse 35% 30% at 50% 45%, rgba(177,111,255,.015) 0%, transparent 70%);
}

/* ─── TOP BAR ────────────────────────────────────────────────────────────────── */

.cc-topbar {
  position: sticky;
  top: 0;
  z-index: 100;
  background: rgba(6,14,9,.94);
  backdrop-filter: blur(28px) saturate(1.6);
  -webkit-backdrop-filter: blur(28px) saturate(1.6);
  border-bottom: 1px solid rgba(255,255,255,.05);
  padding: 0 28px;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.cc-topbar-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.cc-back-btn {
  background: none;
  border: none;
  cursor: pointer;
  color: rgba(220,232,224,.4);
  padding: 6px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  transition: all .2s;
}
.cc-back-btn:hover {
  color: rgba(220,232,224,.7);
  background: rgba(255,255,255,.04);
}

.cc-topbar-brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.cc-topbar-logo {
  width: 38px;
  height: 38px;
  border-radius: 12px;
  background: linear-gradient(145deg, rgba(0,229,160,.15), rgba(61,158,255,.1));
  border: 1px solid rgba(0,229,160,.2);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  box-shadow: 0 6px 20px rgba(0,229,160,.08), inset 0 1px 0 rgba(255,255,255,.05);
}

.cc-topbar-title {
  font-size: 15px;
  font-weight: 800;
  letter-spacing: -.3px;
}

.cc-topbar-sub {
  font-size: 10px;
  color: rgba(220,232,224,.3);
  text-transform: uppercase;
  letter-spacing: .6px;
  font-weight: 500;
}

.cc-topbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.cc-blocked-btn {
  background: rgba(255,255,255,.04);
  border: 1px solid rgba(255,255,255,.06);
  border-radius: 10px;
  padding: 6px 14px;
  color: rgba(220,232,224,.45);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  font-family: 'DM Sans', sans-serif;
  transition: all .2s;
}
.cc-blocked-btn:hover {
  background: rgba(255,255,255,.07);
  color: rgba(220,232,224,.65);
}

.cc-guardian {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 10px;
  font-weight: 700;
  color: rgba(220,232,224,.45);
  background: rgba(255,255,255,.04);
  padding: 7px 16px;
  border-radius: 50px;
  border: 1px solid rgba(255,255,255,.06);
  letter-spacing: .4px;
  text-transform: uppercase;
  transition: all .5s cubic-bezier(.22,1,.36,1);
}
.cc-guardian.active {
  color: #00e5a0;
  background: rgba(0,229,160,.07);
  border-color: rgba(0,229,160,.14);
  animation: cc-glow 3s ease-in-out 1;
}

.cc-guardian-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgba(220,232,224,.3);
  transition: all .5s;
}
.cc-guardian.active .cc-guardian-dot {
  background: #00e5a0;
  animation: cc-pulse 2s ease-in-out 3;
}

/* ─── 3-COLUMN LAYOUT ────────────────────────────────────────────────────────── */

.cc-layout {
  display: grid;
  grid-template-columns: 260px minmax(0, 1fr) 280px;
  gap: 0;
  max-width: 1240px;
  margin: 0 auto;
  position: relative;
  z-index: 1;
}

/* ─── SIDEBAR ────────────────────────────────────────────────────────────────── */

.cc-sidebar {
  position: sticky;
  top: 64px;
  height: calc(100vh - 64px);
  overflow-y: auto;
  padding: 24px 20px 40px 28px;
  border-right: 1px solid rgba(255,255,255,.04);
}

.cc-sidebar-user {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: rgba(255,255,255,.03);
  border: 1px solid rgba(255,255,255,.05);
  border-radius: 16px;
  margin-bottom: 24px;
}

.cc-sidebar-user-name {
  font-size: 14px;
  font-weight: 700;
  display: block;
}
.cc-sidebar-user-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-width: 0;
  overflow: hidden;
}
.cc-sidebar-user-sub {
  font-size: 11px;
  color: rgba(220,232,224,.35);
  display: block;
  margin-top: 2px;
}

.cc-sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 28px;
}

.cc-sidebar-nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 12px;
  border: none;
  background: transparent;
  color: rgba(220,232,224,.5);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  font-family: 'DM Sans', sans-serif;
  transition: all .2s;
  text-align: left;
  width: 100%;
}
.cc-sidebar-nav-item:hover {
  background: rgba(255,255,255,.04);
  color: rgba(220,232,224,.75);
}
.cc-sidebar-nav-item.active {
  background: rgba(0,229,160,.08);
  color: #00e5a0;
  font-weight: 700;
}

.cc-sidebar-count {
  margin-left: auto;
  font-size: 10px;
  background: rgba(255,255,255,.06);
  padding: 2px 8px;
  border-radius: 50px;
  font-weight: 700;
}

.cc-sidebar-section {
  margin-bottom: 28px;
}

.cc-sidebar-heading {
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: .1em;
  color: rgba(220,232,224,.25);
  margin: 0 0 12px 2px;
}

.cc-sidebar-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.cc-sidebar-stats {
  display: flex;
  gap: 12px;
}

.cc-stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 14px 20px;
  background: rgba(255,255,255,.03);
  border: 1px solid rgba(255,255,255,.05);
  border-radius: 14px;
  flex: 1;
}
.cc-stat-num {
  font-size: 22px;
  font-weight: 800;
  color: #00e5a0;
}
.cc-stat-label {
  font-size: 10px;
  color: rgba(220,232,224,.35);
  text-transform: uppercase;
  letter-spacing: .5px;
  margin-top: 4px;
}

/* ─── FEED (CENTER) ──────────────────────────────────────────────────────────── */

.cc-feed {
  padding: 24px 24px 80px;
  min-height: calc(100vh - 64px);
}

/* ─── COMPOSE BOX ────────────────────────────────────────────────────────────── */

.cc-compose {
  background: linear-gradient(160deg, rgba(255,255,255,.05) 0%, rgba(255,255,255,.02) 100%);
  border: 1px solid rgba(255,255,255,.06);
  border-radius: 20px;
  padding: 22px;
  margin-bottom: 24px;
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  box-shadow: 0 8px 32px rgba(0,0,0,.18), inset 0 1px 0 rgba(255,255,255,.03);
  animation: cc-up .4s cubic-bezier(.22,1,.36,1);
}

.cc-compose-header {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 16px;
}
.cc-compose-name {
  font-size: 14px;
  font-weight: 700;
}
.cc-compose-hint {
  font-size: 11px;
  color: rgba(220,232,224,.3);
  margin-top: 2px;
}

.cc-compose-textarea {
  width: 100%;
  min-height: 100px;
  padding: 14px 16px;
  background: rgba(255,255,255,.025);
  border: 1.5px solid rgba(255,255,255,.06);
  border-radius: 14px;
  color: #dce8e0;
  font-size: 14px;
  line-height: 1.7;
  resize: none;
  font-family: 'DM Sans', sans-serif;
  box-sizing: border-box;
  transition: border-color .2s, box-shadow .2s;
  outline: none;
}
.cc-compose-textarea:focus {
  border-color: rgba(0,229,160,.35);
  box-shadow: 0 0 0 3px rgba(0,229,160,.06);
}
.cc-compose-textarea::placeholder {
  color: rgba(220,232,224,.25);
}

.cc-compose-meta {
  display: flex;
  justify-content: flex-end;
  margin: 6px 0 12px;
}

.cc-compose-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 16px;
}

.cc-compose-image-wrap {
  position: relative;
  margin-bottom: 14px;
  border-radius: 14px;
  overflow: hidden;
}
.cc-compose-image {
  width: 100%;
  max-height: 260px;
  object-fit: cover;
  display: block;
  border-radius: 14px;
  border: 1px solid rgba(255,255,255,.06);
}
.cc-compose-image-overlay {
  position: absolute;
  inset: 0;
  background: rgba(6,14,9,.6);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: #00e5a0;
  font-size: 11px;
  font-weight: 700;
}
.cc-compose-image-remove {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: none;
  background: rgba(0,0,0,.6);
  backdrop-filter: blur(4px);
  color: #fff;
  font-size: 14px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all .2s;
}
.cc-compose-image-remove:hover { background: rgba(0,0,0,.8); transform: scale(1.1); }
.cc-compose-image-badge {
  position: absolute;
  bottom: 10px;
  left: 10px;
  background: rgba(0,229,160,.85);
  border-radius: 6px;
  padding: 4px 10px;
  font-size: 10px;
  font-weight: 700;
  color: #040a07;
}

.cc-compose-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.cc-compose-tools {
  display: flex;
  align-items: center;
  gap: 12px;
}

.cc-tool-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  background: rgba(255,255,255,.035);
  border: 1.5px solid rgba(255,255,255,.06);
  border-radius: 10px;
  color: rgba(220,232,224,.4);
  font-size: 13px;
  font-family: 'DM Sans', sans-serif;
  cursor: pointer;
  transition: all .2s;
}
.cc-tool-btn:hover {
  background: rgba(255,255,255,.06);
  color: rgba(220,232,224,.65);
}
.cc-tool-btn span:last-child { font-size: 11px; font-weight: 600; }
.cc-tool-btn:disabled { opacity: .4; cursor: not-allowed; }

.cc-compose-shortcut {
  font-size: 10px;
  color: rgba(220,232,224,.2);
  font-weight: 500;
}

.cc-post-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 11px 24px;
  border-radius: 12px;
  border: none;
  background: linear-gradient(135deg, #00e5a0, #00c98b, #00b37a);
  color: #040a07;
  font-size: 13px;
  font-weight: 800;
  cursor: pointer;
  font-family: 'DM Sans', sans-serif;
  box-shadow: 0 6px 24px rgba(0,229,160,.2), 0 0 0 1px rgba(0,229,160,.08);
  transition: all .25s cubic-bezier(.22,1,.36,1);
}
.cc-post-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 10px 36px rgba(0,229,160,.28);
}
.cc-post-btn:active:not(:disabled) { transform: scale(.97); }
.cc-post-btn:disabled { opacity: .35; cursor: not-allowed; }
.cc-post-btn-icon { font-size: 16px; font-weight: 800; }

.cc-compose-error {
  margin-top: 12px;
  padding: 10px 14px;
  border-radius: 10px;
  background: rgba(255,107,138,.07);
  border: 1px solid rgba(255,107,138,.2);
  color: #ff6b8a;
  font-size: 12px;
  line-height: 1.5;
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

/* ─── TAG PILLS ──────────────────────────────────────────────────────────────── */

.cc-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 14px;
  border-radius: 50px;
  border: 1px solid rgba(255,255,255,.05);
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  font-family: 'DM Sans', sans-serif;
  background: rgba(255,255,255,.035);
  color: rgba(220,232,224,.4);
  transition: all .2s;
  flex-shrink: 0;
}
.cc-tag:hover {
  background: rgba(255,255,255,.06);
  color: rgba(220,232,224,.65);
  border-color: rgba(255,255,255,.08);
}
.cc-tag.active {
  background: rgba(0,229,160,.1);
  color: #00e5a0;
  border-color: rgba(0,229,160,.22);
  font-weight: 700;
  box-shadow: 0 2px 10px rgba(0,229,160,.06);
}
.cc-tag-emoji { font-size: 12px; }

.cc-mobile-tags {
  display: none;
  gap: 6px;
  overflow-x: auto;
  padding-bottom: 4px;
  margin-bottom: 20px;
}

/* ─── POST CARD ──────────────────────────────────────────────────────────────── */

.cc-post-card {
  background: rgba(255,255,255,.035);
  border: 1px solid rgba(255,255,255,.055);
  border-radius: 20px;
  margin-bottom: 16px;
  animation: cc-up .5s cubic-bezier(.22,1,.36,1) both;
  transition: border-color .3s, box-shadow .3s, transform .3s;
  position: relative;
}
.cc-post-card:hover {
  border-color: rgba(255,255,255,.09);
  box-shadow: 0 10px 36px rgba(0,0,0,.22);
  transform: translateY(-1px);
}
.cc-post-card:nth-child(1) { animation-delay: .02s; }
.cc-post-card:nth-child(2) { animation-delay: .06s; }
.cc-post-card:nth-child(3) { animation-delay: .10s; }
.cc-post-card:nth-child(4) { animation-delay: .14s; }
.cc-post-card:nth-child(5) { animation-delay: .18s; }

.cc-post-card.friend {
  border-color: rgba(0,229,160,.12);
  box-shadow: 0 4px 24px rgba(0,229,160,.04), inset 0 0 0 1px rgba(0,229,160,.03);
}

.cc-post-header {
  padding: 20px 20px 12px;
  display: flex;
  align-items: flex-start;
  gap: 14px;
}

.cc-post-meta { flex: 1; min-width: 0; }

.cc-post-author-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 3px;
}
.cc-post-author {
  font-size: 13px;
  font-weight: 700;
}

.cc-badge {
  font-size: 9px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: .5px;
  padding: 3px 9px;
  border-radius: 50px;
}
.cc-badge-friend {
  color: #00e5a0;
  background: rgba(0,229,160,.1);
  border: 1px solid rgba(0,229,160,.2);
}
.cc-badge-crisis {
  color: #ff6b8a;
  background: rgba(255,107,138,.08);
  border: 1px solid rgba(255,107,138,.2);
}

.cc-post-edited {
  font-size: 9px;
  color: rgba(220,232,224,.3);
  font-style: italic;
}

.cc-post-info-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.cc-post-time {
  font-size: 10px;
  color: rgba(220,232,224,.3);
  text-transform: uppercase;
  letter-spacing: .5px;
  font-weight: 500;
}
.cc-post-tag {
  font-size: 9px;
  font-weight: 600;
  color: rgba(220,232,224,.3);
  background: rgba(255,255,255,.04);
  padding: 2px 8px;
  border-radius: 50px;
  border: 1px solid rgba(255,255,255,.05);
}

/* Post menu */
.cc-post-menu-wrap { position: relative; flex-shrink: 0; }
.cc-menu-trigger {
  background: none;
  border: none;
  cursor: pointer;
  color: rgba(220,232,224,.3);
  padding: 6px 8px;
  border-radius: 8px;
  font-size: 18px;
  transition: all .15s;
}
.cc-menu-trigger:hover {
  background: rgba(255,255,255,.05);
  color: rgba(220,232,224,.6);
}

.cc-menu-dropdown {
  position: absolute;
  right: 0;
  top: 36px;
  background: #0c1812;
  border: 1px solid rgba(255,255,255,.07);
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 20px 60px rgba(0,0,0,.5), 0 0 0 1px rgba(255,255,255,.03);
  z-index: 50;
  min-width: 195px;
  backdrop-filter: blur(20px);
  animation: cc-slide-down .2s cubic-bezier(.22,1,.36,1);
}

.cc-menu-item {
  width: 100%;
  padding: 12px 16px;
  background: none;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  font-weight: 600;
  text-align: left;
  font-family: 'DM Sans', sans-serif;
  transition: background .15s;
}
.cc-menu-item.green { color: #00e5a0; }
.cc-menu-item.green:hover { background: rgba(0,229,160,.05); }
.cc-menu-item.red { color: #ff6b8a; }
.cc-menu-item.red:hover { background: rgba(255,107,138,.05); }
.cc-menu-item.yellow { color: #ffd060; }
.cc-menu-item.yellow:hover { background: rgba(255,208,96,.05); }
.cc-menu-item.blue { color: #3d9eff; }
.cc-menu-item.blue:hover { background: rgba(61,158,255,.05); }

.cc-menu-sep { height: 1px; background: rgba(255,255,255,.05); }

/* Post content */
.cc-post-content {
  padding: 0 20px 18px;
}
.cc-post-content p {
  font-size: 15px;
  line-height: 1.75;
  margin: 0;
}
.cc-post-image {
  margin-top: 14px;
  width: 100%;
  max-height: 380px;
  object-fit: cover;
  border-radius: 14px;
  border: 1px solid rgba(255,255,255,.06);
  display: block;
  cursor: pointer;
  transition: opacity .2s;
}
.cc-post-image:hover { opacity: .92; }

/* Post actions */
.cc-post-actions {
  padding: 12px 20px;
  border-top: 1px solid rgba(255,255,255,.04);
  display: flex;
  align-items: center;
  gap: 4px;
}

.cc-hug-btn, .cc-reply-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: 10px;
  border: none;
  cursor: pointer;
  font-size: 12px;
  font-weight: 700;
  font-family: 'DM Sans', sans-serif;
  transition: all .22s cubic-bezier(.34,1.56,.64,1);
  background: transparent;
  color: rgba(220,232,224,.38);
}
.cc-hug-btn:hover, .cc-reply-btn:hover {
  transform: scale(1.05) translateY(-1px);
}
.cc-hug-btn.active {
  background: rgba(0,229,160,.1);
  color: #00e5a0;
}
.cc-reply-btn.active {
  background: rgba(61,158,255,.08);
  color: #3d9eff;
}
.cc-action-count { font-weight: 800; }
.cc-action-label { font-size: 11px; font-weight: 600; }

/* ─── COMMENTS ───────────────────────────────────────────────────────────────── */

.cc-comments-section {
  background: rgba(255,255,255,.015);
  border-top: 1px solid rgba(255,255,255,.04);
  padding: 16px 20px;
  border-radius: 0 0 20px 20px;
}

.cc-comment {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  margin-bottom: 12px;
  animation: cc-in .3s cubic-bezier(.22,1,.36,1) both;
}

.cc-comment-bubble {
  flex: 1;
  background: rgba(255,255,255,.03);
  border: 1px solid rgba(255,255,255,.05);
  border-radius: 12px;
  padding: 10px 14px;
}
.cc-comment-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}
.cc-comment-author {
  font-size: 11px;
  font-weight: 700;
  color: rgba(220,232,224,.7);
}
.cc-comment-right {
  display: flex;
  align-items: center;
  gap: 8px;
}
.cc-comment-time {
  font-size: 10px;
  color: rgba(220,232,224,.28);
}
.cc-comment-delete {
  background: none;
  border: none;
  cursor: pointer;
  color: rgba(220,232,224,.28);
  font-size: 11px;
  padding: 0 2px;
  opacity: .6;
  transition: opacity .15s;
}
.cc-comment-delete:hover { opacity: 1; }
.cc-comment-text {
  font-size: 13px;
  line-height: 1.6;
  margin: 0;
}

.cc-comment-input-wrap {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-top: 8px;
}
.cc-comment-input-box {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.cc-comment-input {
  width: 100%;
  padding: 10px 14px;
  background: rgba(255,255,255,.025);
  border: 1.5px solid rgba(255,255,255,.06);
  border-radius: 10px;
  color: #dce8e0;
  font-size: 13px;
  font-family: 'DM Sans', sans-serif;
  outline: none;
  transition: border-color .2s, box-shadow .2s;
  box-sizing: border-box;
}
.cc-comment-input:focus {
  border-color: rgba(0,229,160,.35);
  box-shadow: 0 0 0 3px rgba(0,229,160,.06);
}
.cc-comment-input::placeholder { color: rgba(220,232,224,.22); }

.cc-comment-send {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  border: none;
  background: linear-gradient(135deg, #00e5a0, #00c98b);
  color: #040a07;
  font-size: 16px;
  font-weight: 800;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: all .2s;
}
.cc-comment-send:hover:not(:disabled) { transform: translateY(-1px); }
.cc-comment-send:disabled { opacity: .35; cursor: not-allowed; }

/* ─── COMMENT THREADING ──────────────────────────────────────────────────────── */

.cc-comment-reply-btn {
  background: none;
  border: none;
  cursor: pointer;
  color: rgba(220,232,224,.28);
  font-size: 10px;
  font-weight: 600;
  font-family: 'DM Sans', sans-serif;
  padding: 2px 6px;
  border-radius: 4px;
  transition: all .15s;
}
.cc-comment-reply-btn:hover {
  color: rgba(220,232,224,.55);
  background: rgba(255,255,255,.04);
}

.cc-replies-group {
  margin-left: 38px;
  padding-left: 14px;
  border-left: 2px solid rgba(0,229,160,.1);
}

.cc-reply {
  display: flex;
  gap: 8px;
  align-items: flex-start;
  margin-bottom: 10px;
  animation: cc-in .3s cubic-bezier(.22,1,.36,1) both;
}

.cc-reply .cc-comment-bubble {
  background: rgba(0,229,160,.025);
  border-color: rgba(0,229,160,.06);
}

.cc-reply-indicator {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
  padding: 6px 12px;
  background: rgba(0,229,160,.04);
  border: 1px solid rgba(0,229,160,.1);
  border-radius: 8px;
  font-size: 11px;
  color: rgba(220,232,224,.5);
  font-weight: 500;
}
.cc-reply-indicator-name {
  font-weight: 700;
  color: #00e5a0;
}
.cc-reply-indicator-close {
  background: none;
  border: none;
  cursor: pointer;
  color: rgba(220,232,224,.35);
  font-size: 13px;
  padding: 0 2px;
  margin-left: auto;
  transition: color .15s;
}
.cc-reply-indicator-close:hover { color: rgba(220,232,224,.7); }

/* ─── TREND PANEL (RIGHT) ────────────────────────────────────────────────────── */

.cc-trend-panel {
  position: sticky;
  top: 64px;
  height: calc(100vh - 64px);
  overflow-y: auto;
  padding: 24px 28px 40px 20px;
  border-left: 1px solid rgba(255,255,255,.04);
}

.cc-trend-card {
  background: rgba(255,255,255,.03);
  border: 1px solid rgba(255,255,255,.05);
  border-radius: 16px;
  padding: 18px;
  margin-bottom: 16px;
}

.cc-trend-title {
  font-size: 13px;
  font-weight: 700;
  margin: 0 0 14px;
  color: rgba(220,232,224,.7);
}

.cc-trend-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: 12px;
  color: rgba(220,232,224,.45);
  line-height: 1.5;
}

.cc-trend-topics {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.cc-trend-topic {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 10px;
  transition: background .15s;
}
.cc-trend-topic:hover { background: rgba(255,255,255,.03); }
.cc-trend-emoji {
  width: 32px;
  height: 32px;
  background: rgba(255,255,255,.04);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
}
.cc-trend-topic-name {
  font-size: 13px;
  font-weight: 600;
  display: block;
  text-transform: capitalize;
}
.cc-trend-topic-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-width: 0;
}
.cc-trend-topic-count {
  font-size: 10px;
  color: rgba(220,232,224,.3);
  display: block;
  margin-top: 1px;
}

.cc-trend-crisis {
  border-color: rgba(255,107,138,.12);
}
.cc-trend-desc {
  font-size: 12px;
  color: rgba(220,232,224,.4);
  margin: 0 0 12px;
  line-height: 1.5;
}
.cc-trend-resource {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid rgba(255,255,255,.04);
  font-size: 12px;
}
.cc-trend-resource:last-child { border-bottom: none; }
.cc-trend-resource strong { color: rgba(220,232,224,.6); }
.cc-trend-resource span { color: #ff6b8a; font-weight: 700; }

/* ─── SHARED COMPONENTS ──────────────────────────────────────────────────────── */

.cc-avatar-wrap { position: relative; flex-shrink: 0; }
.cc-avatar {
  border-radius: 30%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  letter-spacing: -.3px;
  font-family: 'DM Sans', sans-serif;
}
.cc-avatar-badge {
  position: absolute;
  bottom: -2px;
  right: -2px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #00e5a0;
  border: 2px solid #060e09;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 7px;
  color: #060e09;
  font-weight: 800;
}

.cc-spinner {
  border-radius: 50%;
  border: 2px solid rgba(255,255,255,.12);
  border-top-color: #00e5a0;
  animation: cc-spin .7s linear infinite;
  flex-shrink: 0;
}

.cc-char-counter {
  font-size: 10px;
  color: rgba(220,232,224,.28);
  font-weight: 500;
  transition: color .2s;
}
.cc-char-counter.warn { color: #ffd060; font-weight: 700; }
.cc-char-counter.over { color: #ff6b8a; font-weight: 700; }

.cc-crisis-banner {
  padding: 16px 20px;
  border-radius: 16px;
  background: linear-gradient(135deg, rgba(255,107,138,.06), rgba(255,107,138,.025));
  border: 1px solid rgba(255,107,138,.14);
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 13px;
  color: rgba(255,107,138,.82);
  line-height: 1.65;
  box-shadow: 0 4px 16px rgba(255,107,138,.03);
  margin-bottom: 20px;
  animation: cc-fade .4s ease;
}
.cc-crisis-banner strong { color: #ff6b8a; }
.cc-crisis-icon {
  width: 42px;
  height: 42px;
  border-radius: 13px;
  flex-shrink: 0;
  background: rgba(255,107,138,.07);
  border: 1px solid rgba(255,107,138,.14);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
}

/* ─── SKELETON ───────────────────────────────────────────────────────────────── */

.cc-skeleton-post {
  background: rgba(255,255,255,.03);
  border: 1px solid rgba(255,255,255,.04);
  border-radius: 20px;
  padding: 20px;
  margin-bottom: 16px;
}
.cc-skeleton-header {
  display: flex;
  gap: 14px;
  align-items: center;
  margin-bottom: 16px;
}
.cc-skeleton-circle {
  width: 40px;
  height: 40px;
  border-radius: 30%;
  background: linear-gradient(90deg, rgba(255,255,255,.04), rgba(255,255,255,.08), rgba(255,255,255,.04));
  background-size: 200% 100%;
  animation: cc-shimmer 1.5s ease-in-out infinite;
}
.cc-skeleton-lines {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.cc-skeleton-line {
  height: 10px;
  border-radius: 6px;
  background: linear-gradient(90deg, rgba(255,255,255,.04), rgba(255,255,255,.08), rgba(255,255,255,.04));
  background-size: 200% 100%;
  animation: cc-shimmer 1.5s ease-in-out infinite;
}
.cc-skeleton-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 16px;
}
.cc-skeleton-footer {
  display: flex;
  gap: 12px;
}
.w20 { width: 20%; }
.w25 { width: 25%; }
.w40 { width: 40%; }
.w60 { width: 60%; }
.w90 { width: 90%; }
.w100 { width: 100%; }

/* ─── NEW POSTS BANNER ───────────────────────────────────────────────────────── */

.cc-new-posts-banner {
  margin-bottom: 16px;
  padding: 11px 18px;
  border-radius: 12px;
  background: rgba(0,229,160,.05);
  border: 1px solid rgba(0,229,160,.14);
  display: flex;
  align-items: center;
  justify-content: space-between;
  animation: cc-slide-down .3s cubic-bezier(.22,1,.36,1);
  font-size: 13px;
  color: #00e5a0;
  font-weight: 600;
}
.cc-new-posts-banner button {
  padding: 6px 16px;
  border-radius: 8px;
  border: 1px solid rgba(0,229,160,.14);
  background: rgba(0,229,160,.08);
  color: #00e5a0;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  font-family: 'DM Sans', sans-serif;
  transition: all .2s;
}
.cc-new-posts-banner button:hover {
  background: rgba(0,229,160,.15);
}

/* ─── EMPTY FEED ─────────────────────────────────────────────────────────────── */

.cc-empty-feed {
  text-align: center;
  padding: 60px 0;
  color: rgba(220,232,224,.38);
  animation: cc-fade .5s ease;
}
.cc-empty-icon { font-size: 48px; margin-bottom: 16px; }
.cc-empty-feed h3 {
  font-size: 16px;
  font-weight: 700;
  color: rgba(220,232,224,.55);
  margin: 0 0 8px;
}
.cc-empty-feed p {
  font-size: 13px;
  margin: 0;
}

/* ─── INFINITE SCROLL ────────────────────────────────────────────────────────── */

.cc-sentinel { padding: 20px 0; }
.cc-loading-more {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: rgba(220,232,224,.4);
  font-size: 13px;
  font-weight: 600;
}

/* ─── BANNED SCREEN ──────────────────────────────────────────────────────────── */

.cc-banned {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 40px;
  text-align: center;
}
.cc-banned-icon { font-size: 52px; margin-bottom: 20px; }
.cc-banned h2 {
  font-size: 22px;
  font-weight: 800;
  margin: 0 0 12px;
}
.cc-banned-text {
  font-size: 14px;
  color: rgba(220,232,224,.6);
  line-height: 1.7;
  margin: 0 0 10px;
}
.cc-banned-expiry {
  font-size: 13px;
  color: rgba(255,107,138,.7);
  line-height: 1.6;
  margin: 0 0 28px;
}

/* ─── MODALS ─────────────────────────────────────────────────────────────────── */

.cc-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 900;
  background: rgba(3,8,5,.82);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  animation: cc-fade .15s ease;
}

.cc-modal-card {
  background: #0c1812;
  border: 1px solid rgba(255,255,255,.07);
  border-radius: 24px;
  padding: 28px 24px;
  max-width: 440px;
  width: 100%;
  box-shadow: 0 40px 100px rgba(0,0,0,.6), 0 0 0 1px rgba(255,255,255,.04);
  animation: cc-up .3s cubic-bezier(.22,1,.36,1);
}

.cc-modal-heading {
  font-size: 16px;
  font-weight: 800;
  margin: 0 0 6px;
}
.cc-modal-sub {
  font-size: 12px;
  color: rgba(220,232,224,.38);
  margin: 0 0 18px;
}
.cc-modal-message {
  font-size: 15px;
  line-height: 1.65;
  margin: 0 0 22px;
  text-align: center;
  color: rgba(220,232,224,.8);
}

.cc-modal-actions {
  display: flex;
  gap: 10px;
}

.cc-modal-btn {
  flex: 1;
  padding: 12px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  font-family: 'DM Sans', sans-serif;
  transition: all .2s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}
.cc-modal-btn.secondary {
  background: transparent;
  border: 1px solid rgba(255,255,255,.07);
  color: rgba(220,232,224,.55);
}
.cc-modal-btn.secondary:hover { background: rgba(255,255,255,.04); }

.cc-modal-btn.primary.danger {
  background: linear-gradient(135deg, #ff6b8a, #e84d6e);
  border: none;
  color: #fff;
}
.cc-modal-btn.primary.safe {
  background: linear-gradient(135deg, #00e5a0, #00c98b);
  border: none;
  color: #040a07;
}
.cc-modal-btn.primary.mod-danger {
  background: linear-gradient(135deg, #ff6b8a, #e84d6e);
  border: none;
  color: #fff;
}
.cc-modal-btn.primary.mod-warn {
  background: linear-gradient(135deg, #ffd060, #e8b830);
  border: none;
  color: #040a07;
}
.cc-modal-btn.primary.mod-info {
  background: linear-gradient(135deg, #3d9eff, #2880e0);
  border: none;
  color: #fff;
}
.cc-modal-btn:disabled { opacity: .4; cursor: not-allowed; }
.cc-modal-btn.full { width: 100%; margin-top: 16px; }

/* Moderation alert */
.cc-mod-alert { text-align: center; }
.cc-mod-icon {
  width: 64px;
  height: 64px;
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  margin: 0 auto 16px;
}
.cc-mod-alert.mod-danger .cc-mod-icon { background: rgba(255,107,138,.08); border: 1px solid rgba(255,107,138,.2); }
.cc-mod-alert.mod-warn .cc-mod-icon { background: rgba(255,208,96,.07); border: 1px solid rgba(255,208,96,.2); }
.cc-mod-alert.mod-info .cc-mod-icon { background: rgba(61,158,255,.07); border: 1px solid rgba(61,158,255,.2); }
.cc-mod-title { font-size: 18px; font-weight: 800; margin: 0 0 8px; }
.cc-mod-category {
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: .6px;
  padding: 3px 10px;
  border-radius: 50px;
  display: inline-block;
  margin-bottom: 16px;
}
.cc-mod-alert.mod-danger .cc-mod-category { color: #ff6b8a; background: rgba(255,107,138,.08); border: 1px solid rgba(255,107,138,.2); }
.cc-mod-alert.mod-warn .cc-mod-category { color: #ffd060; background: rgba(255,208,96,.07); border: 1px solid rgba(255,208,96,.2); }
.cc-mod-reason { font-size: 14px; color: rgba(220,232,224,.6); line-height: 1.7; margin: 0 0 20px; }
.cc-mod-ban-notice {
  padding: 12px 16px;
  background: rgba(255,107,138,.06);
  border: 1px solid rgba(255,107,138,.18);
  border-radius: 12px;
  margin-bottom: 20px;
  font-size: 13px;
  color: rgba(255,107,138,.75);
  line-height: 1.6;
}

/* Report modal */
.cc-report-options {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 20px;
}
.cc-report-option {
  padding: 10px 14px;
  border-radius: 10px;
  border: 1.5px solid rgba(255,255,255,.06);
  background: transparent;
  color: rgba(220,232,224,.6);
  font-size: 13px;
  cursor: pointer;
  text-align: left;
  font-family: 'DM Sans', sans-serif;
  transition: all .15s;
}
.cc-report-option:hover { background: rgba(255,255,255,.03); }
.cc-report-option.active {
  border-color: rgba(255,107,138,.4);
  background: rgba(255,107,138,.06);
  color: #ff6b8a;
  font-weight: 700;
}

/* Edit modal */
.cc-edit-textarea {
  width: 100%;
  min-height: 120px;
  padding: 12px 14px;
  background: rgba(255,255,255,.025);
  border: 1.5px solid rgba(255,255,255,.06);
  border-radius: 12px;
  color: #dce8e0;
  font-size: 14px;
  line-height: 1.7;
  resize: vertical;
  font-family: 'DM Sans', sans-serif;
  box-sizing: border-box;
  outline: none;
  transition: border-color .2s;
}
.cc-edit-textarea:focus { border-color: rgba(0,229,160,.35); box-shadow: 0 0 0 3px rgba(0,229,160,.06); }
.cc-edit-counter { display: flex; justify-content: flex-end; margin-bottom: 14px; }
.cc-edit-error {
  margin-bottom: 14px;
  padding: 8px 12px;
  border-radius: 8px;
  background: rgba(255,107,138,.07);
  border: 1px solid rgba(255,107,138,.2);
  color: #ff6b8a;
  font-size: 12px;
}

/* Blocked modal */
.cc-blocked-empty {
  text-align: center;
  padding: 24px 0;
  color: rgba(220,232,224,.35);
  font-size: 13px;
}
.cc-blocked-modal { max-width: 380px; }
.cc-report-modal  { max-width: 420px; }
.cc-edit-modal    { max-width: 480px; }
.cc-blocked-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 0;
  border-bottom: 1px solid rgba(255,255,255,.05);
}
.cc-blocked-name { font-size: 13px; font-weight: 600; }
.cc-unblock-btn {
  padding: 5px 14px;
  border-radius: 8px;
  border: 1px solid rgba(0,229,160,.25);
  background: rgba(0,229,160,.07);
  color: #00e5a0;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  font-family: 'DM Sans', sans-serif;
  transition: all .2s;
}
.cc-unblock-btn:hover { background: rgba(0,229,160,.14); }

/* ─── RESPONSIVE ─────────────────────────────────────────────────────────────── */

@media (max-width: 1100px) {
  .cc-layout {
    grid-template-columns: minmax(0, 1fr) 260px;
  }
  .cc-sidebar { display: none; }
  .cc-mobile-tags { display: flex; }
}

@media (max-width: 768px) {
  .cc-layout {
    grid-template-columns: 1fr;
  }
  .cc-trend-panel { display: none; }
  .cc-topbar { padding: 0 14px; height: 56px; }
  .cc-feed { padding: 16px 14px 80px; }
  .cc-compose { padding: 18px; border-radius: 16px; }
  .cc-post-card { border-radius: 16px; }
  .cc-reaction-picker {
    left: -4px;
    padding: 6px 6px;
  }
  .cc-reaction-opt {
    padding: 6px 8px;
  }
  .cc-reaction-opt-emoji {
    font-size: 20px;
  }
}

/* ─── REACTION SYSTEM ────────────────────────────────────────────────────────── */

.cc-reaction-bar {
  padding: 12px 20px;
  border-top: 1px solid rgba(255,255,255,.04);
  display: flex;
  align-items: center;
  gap: 4px;
  position: relative;
  z-index: 2;
}

.cc-react-trigger {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: 10px;
  border: none;
  cursor: pointer;
  font-size: 12px;
  font-weight: 700;
  font-family: 'DM Sans', sans-serif;
  transition: all .22s cubic-bezier(.34,1.56,.64,1);
  background: transparent;
  color: rgba(220,232,224,.38);
}
.cc-react-trigger:hover {
  transform: scale(1.05) translateY(-1px);
  background: rgba(255,255,255,.04);
  color: rgba(220,232,224,.55);
}

.cc-reaction-picker-anchor {
  position: relative;
  display: inline-flex;
  z-index: 200;
}

.cc-reaction-picker {
  position: absolute;
  bottom: calc(100% + 12px);
  left: -8px;
  display: flex;
  gap: 2px;
  padding: 8px 10px;
  background: #0a1f14;
  border: 1.5px solid rgba(0,229,160,.18);
  border-radius: 16px;
  box-shadow: 0 20px 60px rgba(0,0,0,.7), 0 4px 16px rgba(0,0,0,.4), 0 0 0 1px rgba(255,255,255,.04);
  z-index: 210;
  animation: cc-picker-pop .22s cubic-bezier(.22,1,.36,1);
  white-space: nowrap;
}

@keyframes cc-picker-pop {
  from { opacity: 0; transform: translateY(6px) scale(.92); }
  to { opacity: 1; transform: none; }
}

.cc-reaction-picker::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 30px;
  border: 7px solid transparent;
  border-top-color: #0a1f14;
  filter: drop-shadow(0 2px 2px rgba(0,0,0,.3));
}

.cc-reaction-opt {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 8px 11px;
  border: none;
  background: transparent;
  cursor: pointer;
  border-radius: 12px;
  transition: all .18s cubic-bezier(.34,1.56,.64,1);
}
.cc-reaction-opt:hover {
  background: rgba(0,229,160,.1);
  transform: scale(1.2) translateY(-3px);
}
.cc-reaction-opt.selected {
  background: rgba(0,229,160,.12);
  border: 1px solid rgba(0,229,160,.18);
}
.cc-reaction-opt-emoji {
  font-size: 24px;
  line-height: 1;
  display: block;
  transition: transform .18s cubic-bezier(.34,1.56,.64,1);
}
.cc-reaction-opt:hover .cc-reaction-opt-emoji {
  transform: scale(1.1);
}
.cc-reaction-opt-label {
  font-size: 9px;
  font-weight: 700;
  color: rgba(220,232,224,.5);
  letter-spacing: .3px;
  font-family: 'DM Sans', sans-serif;
  white-space: nowrap;
  text-transform: uppercase;
}
.cc-reaction-opt.selected .cc-reaction-opt-label {
  color: #00e5a0;
}

.cc-reaction-summary {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 4px;
  flex-wrap: wrap;
}

.cc-reaction-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  background: rgba(255,255,255,.03);
  border: 1px solid rgba(255,255,255,.05);
  border-radius: 50px;
  font-size: 11px;
  cursor: pointer;
  transition: all .18s;
  font-family: 'DM Sans', sans-serif;
  color: rgba(220,232,224,.45);
}
.cc-reaction-chip:hover {
  background: rgba(255,255,255,.06);
  border-color: rgba(255,255,255,.08);
}
.cc-reaction-chip.mine {
  background: rgba(0,229,160,.06);
  border-color: rgba(0,229,160,.15);
  color: #00e5a0;
}
.cc-reaction-chip-emoji {
  font-size: 13px;
  line-height: 1;
}
.cc-reaction-chip-count {
  font-weight: 800;
  font-size: 11px;
}

@keyframes cc-reaction-float {
  0% { opacity: 1; transform: translateY(0) scale(1); }
  100% { opacity: 0; transform: translateY(-50px) scale(1.5); }
}
.cc-reaction-float {
  position: absolute;
  bottom: calc(100% + 4px);
  left: 50%;
  transform: translateX(-50%);
  font-size: 22px;
  pointer-events: none;
  z-index: 220;
  animation: cc-reaction-float .65s cubic-bezier(.22,1,.36,1) forwards;
}

.cc-reaction-total {
  font-size: 11px;
  color: rgba(220,232,224,.25);
  font-weight: 500;
  margin-left: 4px;
  padding-left: 8px;
  border-left: 1px solid rgba(255,255,255,.05);
}

/* ─── READ MORE ──────────────────────────────────────────────────────────────── */

.cc-post-text {
  font-size: 15px;
  line-height: 1.75;
  margin: 0;
  white-space: pre-wrap;
  word-break: break-word;
}

.cc-post-text-truncated {
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.cc-read-more-btn {
  display: inline-block;
  background: none;
  border: none;
  cursor: pointer;
  font-family: 'DM Sans', sans-serif;
  font-size: 13px;
  font-weight: 700;
  color: #00e5a0;
  padding: 6px 0 0;
  transition: all .2s;
}
.cc-read-more-btn:hover {
  color: #33edb8;
}
.cc-read-more-fade {
  position: relative;
}
.cc-read-more-fade.truncated::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 28px;
  background: linear-gradient(transparent, rgba(255,255,255,.035));
  border-radius: 0 0 8px 8px;
  pointer-events: none;
}

/* ─── SCROLLBAR ──────────────────────────────────────────────────────────────── */

.cc-root ::-webkit-scrollbar { width: 5px; }
.cc-root ::-webkit-scrollbar-track { background: transparent; }
.cc-root ::-webkit-scrollbar-thumb { background: rgba(0,229,160,.1); border-radius: 5px; }
.cc-root ::-webkit-scrollbar-thumb:hover { background: rgba(0,229,160,.18); }
`;
  document.head.appendChild(_s);
}

// ═══════════════════════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════════
// ─── Community Circle Constants ───────────────────────────────────────────────

const API = (typeof process !== 'undefined' && process.env?.REACT_APP_API_URL)
  || 'http://localhost:5000';

const MAX_POST_LEN = 1500;
const MAX_COMMENT_LEN = 500;
const POLL_INTERVAL = 30000;
const POSTS_PER_PAGE = 20;

const TAGS = [
  { key: 'all',           label: 'All',           emoji: '🌐' },
  { key: 'anxiety',       label: 'Anxiety',       emoji: '🌊' },
  { key: 'depression',    label: 'Depression',     emoji: '🌧️' },
  { key: 'grief',         label: 'Grief',          emoji: '🕊️' },
  { key: 'relationships', label: 'Relationships',  emoji: '💛' },
  { key: 'work',          label: 'Work',           emoji: '💼' },
  { key: 'wins',          label: 'Wins',           emoji: '🌟' },
  { key: 'general',       label: 'General',        emoji: '💬' },
];

const REPORT_REASONS = [
  'Harassment or bullying',
  'Hate speech',
  'Spam',
  'Self-harm instructions',
  'Inappropriate content',
  'Other',
];

const REACTIONS = [
  { key: 'hug',     emoji: '💚', label: 'Hug' },
  { key: 'proud',   emoji: '💪', label: 'Proud' },
  { key: 'relate',  emoji: '🫂', label: 'Relate' },
  { key: 'inspired',emoji: '🌟', label: 'Inspired' },
  { key: 'peace',   emoji: '🕊️', label: 'Peace' },
];

const POST_TRUNCATE_LEN = 300;


// ═══════════════════════════════════════════════════════════════════════════════
// API UTILITIES
// ═══════════════════════════════════════════════════════════════════════════════
// ─── API Utilities ────────────────────────────────────────────────────────────

const getAuthHeaders = () => {
  const token = (typeof localStorage !== 'undefined' && localStorage.getItem('hs_token')) || '';
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const getUploadHeaders = () => {
  const token = (typeof localStorage !== 'undefined' && localStorage.getItem('hs_token')) || '';
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// Generic fetch wrapper with error handling
const apiFetch = async (path, options = {}) => {
  const res = await fetch(`${API}${path}`, {
    headers: getAuthHeaders(),
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  return { res, data, ok: res.ok, status: res.status };
};


// ═══════════════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════════════
// ─── Helper Functions ─────────────────────────────────────────────────────────

const formatTime = (ts) => {
  const d = new Date(ts), now = new Date(), diff = (now - d) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 172800) return 'yesterday';
  return d.toLocaleDateString();
};

// Consistent avatar gradient from name
const AVATAR_GRADIENTS = [
  ['0,229,160', '61,158,255'],
  ['177,111,255', '0,212,224'],
  ['61,158,255', '177,111,255'],
  ['255,196,78', '0,229,160'],
  ['0,212,224', '120,86,255'],
  ['255,107,138', '255,196,78'],
];

const getAvatarColors = (name) => {
  const idx = name ? name.charCodeAt(0) % AVATAR_GRADIENTS.length : 0;
  return AVATAR_GRADIENTS[idx];
};


// ═══════════════════════════════════════════════════════════════════════════════
// CUSTOM HOOK — useCommunity
// ═══════════════════════════════════════════════════════════════════════════════
// ─── useCommunity Hook ────────────────────────────────────────────────────────
// Extracts ALL state + logic from the monolithic component into a clean hook.
// Components only receive what they need via props — no prop drilling of 20+ states.


function useCommunity(username) {
  // ── Core state ──────────────────────────────────────────────────────────────
  const [posts, setPosts] = useState([]);
  const [friends, setFriends] = useState([]);
  const [blocked, setBlocked] = useState([]);
  const [isBanned, setIsBanned] = useState(false);
  const [banInfo, setBanInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [newPostBanner, setNewPostBanner] = useState(false);

  // ── Compose state ───────────────────────────────────────────────────────────
  const [newPost, setNewPost] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [showCrisis, setShowCrisis] = useState(false);
  const [postError, setPostError] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [imagePreview, setImagePreview] = useState(null);
  const [imageUrl, setImageUrl] = useState(null);
  const [imageUploading, setImageUploading] = useState(false);

  // ── Feed filters ────────────────────────────────────────────────────────────
  const [activeTag, setActiveTag] = useState('all');

  // ── Thread / comment ────────────────────────────────────────────────────────
  const [activeThread, setActiveThread] = useState(null);
  const [commentInputs, setCommentInputs] = useState({});
  const [isCommenting, setIsCommenting] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null); // { postId, commentId, authorName }

  // ── Menus & modals ──────────────────────────────────────────────────────────
  const [openMenuId, setOpenMenuId] = useState(null);
  const [modAlert, setModAlert] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [reportingPost, setReportingPost] = useState(null);
  const [editingPost, setEditingPost] = useState(null);
  const [showBlockedList, setShowBlockedList] = useState(false);

  // ── Tab ──────────────────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState('circle');

  const menuRef = useRef(null);
  const fileInputRef = useRef(null);
  const lastTopTimestamp = useRef(null);
  const sentinelRef = useRef(null);

  const displayName = username || 'Anonymous Soul';

  // ── Comment helpers ─────────────────────────────────────────────────────────
  const getCommentInput = (postId) => commentInputs[postId] || '';
  const setCommentInput = (postId, val) =>
    setCommentInputs(prev => ({ ...prev, [postId]: val }));

  // ── Dialog helpers ──────────────────────────────────────────────────────────
  const showAlert = (message) =>
    new Promise(resolve => setConfirmDialog({ message, alertOnly: true, onResolve: resolve }));
  const showConfirm = (message, confirmLabel = 'Confirm', danger = true) =>
    new Promise(resolve => setConfirmDialog({ message, confirmLabel, danger, onResolve: resolve }));
  const handleConfirmAction = (result) => {
    const cb = confirmDialog?.onResolve;
    setConfirmDialog(null);
    cb?.(result);
  };

  // ── Initial load ────────────────────────────────────────────────────────────
  const loadData = useCallback(async () => {
    try {
      const banRes = await fetch(`${API}/api/community/status/${username}`, { headers: getAuthHeaders() });
      const banData = await banRes.json();
      if (banData.banned) {
        setIsBanned(true);
        setBanInfo({ permanent: banData.permanent, expiresAt: banData.expiresAt });
        setLoading(false);
        return;
      }
      const [postsRes, socialRes] = await Promise.all([
        fetch(`${API}/api/community/posts?username=${encodeURIComponent(username)}&page=1&limit=${POSTS_PER_PAGE}`, { headers: getAuthHeaders() }),
        fetch(`${API}/api/community/social/${encodeURIComponent(username)}`, { headers: getAuthHeaders() }),
      ]);
      const postsData = await postsRes.json();
      const socialData = await socialRes.json();
      const fetchedPosts = postsData.posts || [];
      setPosts(fetchedPosts);
      setHasMore(postsData.hasMore || false);
      setPage(1);
      setFriends(socialData.friends || []);
      setBlocked(socialData.blocked || []);
      if (fetchedPosts.length > 0) lastTopTimestamp.current = fetchedPosts[0].timestamp;
    } catch (err) {
      console.error('[Community] Load error:', err);
    } finally {
      setLoading(false);
    }
  }, [username]);

  useEffect(() => { loadData(); }, [loadData]);

  // ── Tag filter ──────────────────────────────────────────────────────────────
  const loadByTag = useCallback(async (tag) => {
    setLoading(true);
    setPage(1);
    try {
      const res = await fetch(`${API}/api/community/posts?username=${encodeURIComponent(username)}&page=1&limit=${POSTS_PER_PAGE}&tag=${tag}`, { headers: getAuthHeaders() });
      const data = await res.json();
      const fetched = data.posts || [];
      setPosts(fetched);
      setHasMore(data.hasMore || false);
      if (fetched.length > 0) lastTopTimestamp.current = fetched[0].timestamp;
    } catch (err) {
      console.error('[Community] Tag filter error:', err);
    } finally {
      setLoading(false);
    }
  }, [username]);

  const handleTagFilter = (tag) => {
    setActiveTag(tag);
    setNewPostBanner(false);
    loadByTag(tag);
  };

  // ── Infinite scroll (load more) ─────────────────────────────────────────────
  const handleLoadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    const nextPage = page + 1;
    try {
      const res = await fetch(`${API}/api/community/posts?username=${encodeURIComponent(username)}&page=${nextPage}&limit=${POSTS_PER_PAGE}&tag=${activeTag}`, { headers: getAuthHeaders() });
      const data = await res.json();
      setPosts(prev => [...prev, ...(data.posts || [])]);
      setHasMore(data.hasMore || false);
      setPage(nextPage);
    } catch (err) {
      console.error('[Community] Load more error:', err);
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, hasMore, page, username, activeTag]);

  // ── Infinite scroll observer ────────────────────────────────────────────────
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && hasMore && !loadingMore && !loading) {
        handleLoadMore();
      }
    }, { rootMargin: '200px' });
    obs.observe(el);
    return () => obs.disconnect();
  }, [hasMore, loadingMore, loading, handleLoadMore]);

  // ── Polling ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (isBanned) return;
    const poll = setInterval(async () => {
      try {
        const res = await fetch(`${API}/api/community/posts?username=${encodeURIComponent(username)}&page=1&limit=5&tag=${activeTag}`, { headers: getAuthHeaders() });
        const data = await res.json();
        const newest = (data.posts || [])[0];
        if (newest && lastTopTimestamp.current && newest.timestamp > lastTopTimestamp.current) {
          setNewPostBanner(true);
        }
      } catch (_) {}
    }, POLL_INTERVAL);
    return () => clearInterval(poll);
  }, [isBanned, username, activeTag]);

  const handleShowNewPosts = () => { setNewPostBanner(false); loadByTag(activeTag); };

  // ── Close menu on outside click ─────────────────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpenMenuId(null);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // ── Image upload ────────────────────────────────────────────────────────────
  const handleImageSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const MAX_MB = 5;
    if (file.size > MAX_MB * 1024 * 1024) {
      setPostError(`Image must be under ${MAX_MB} MB.`);
      e.target.value = '';
      return;
    }
    const localUrl = URL.createObjectURL(file);
    setImagePreview(localUrl);
    setImageUrl(null);
    setPostError('');
    setImageUploading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('username', username);
      const res = await fetch(`${API}/api/community/upload`, {
        method: 'POST',
        headers: getUploadHeaders(),
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setPostError(data.error || 'Image upload failed.');
        setImagePreview(null);
        setImageUrl(null);
      } else {
        setImageUrl(data.imageUrl);
      }
    } catch (err) {
      console.error('[Community] Image upload error:', err);
      setPostError('Network error — could not upload.');
      setImagePreview(null);
      setImageUrl(null);
    } finally {
      setImageUploading(false);
      e.target.value = '';
    }
  };

  const handleRemoveImage = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(null);
    setImageUrl(null);
  };

  // ── Create post ─────────────────────────────────────────────────────────────
  const handlePost = async () => {
    if (!newPost.trim() || isPosting || isBanned || newPost.length > MAX_POST_LEN) return;
    if (imageUploading) { setPostError('Please wait — image still uploading.'); return; }
    setIsPosting(true);
    setShowCrisis(false);
    setPostError('');
    try {
      const res = await fetch(`${API}/api/community/posts`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          username,
          authorName: displayName,
          content: newPost.trim(),
          imageUrl: imageUrl || null,
          tags: selectedTags,
        }),
      });
      let data = {};
      try { data = await res.json(); } catch (_) {}
      if (res.status === 422) {
        setModAlert({ severity: data.severity, reason: data.reason, category: data.category });
        if (data.severity === 'high') setIsBanned(true);
        return;
      }
      if (res.status === 403) { setIsBanned(true); return; }
      if (res.status === 429) { setPostError(data.message || 'Too many posts.'); return; }
      if (!res.ok) { setPostError(data.error || `Server error (${res.status}).`); return; }
      if (data.post?.isCrisis) setShowCrisis(true);
      setPosts(prev => [data.post, ...prev]);
      if (data.post?.timestamp) lastTopTimestamp.current = data.post.timestamp;
      setNewPost('');
      setImageUrl(null);
      setImagePreview(null);
      setSelectedTags([]);
    } catch (err) {
      setPostError('Cannot reach the server.');
      console.error('[Community] Post error:', err);
    } finally {
      setIsPosting(false);
    }
  };

  // ── Edit post ───────────────────────────────────────────────────────────────
  const handleEdit = async (postId, content) => {
    try {
      const res = await fetch(`${API}/api/community/posts/${postId}`, {
        method: 'PATCH', headers: getAuthHeaders(),
        body: JSON.stringify({ username, content }),
      });
      const data = await res.json();
      if (res.status === 422) {
        setModAlert({ severity: data.severity, reason: data.reason, category: data.category });
        if (data.severity === 'high') setIsBanned(true);
        return 'Content not allowed.';
      }
      if (!res.ok) return data.error || 'Could not save.';
      setPosts(prev => prev.map(p => p.id === postId ? data.post : p));
      return null;
    } catch (err) {
      console.error('[Community] Edit error:', err);
      return 'Network error.';
    }
  };

  // ── Delete post ─────────────────────────────────────────────────────────────
  const handleDelete = async (postId) => {
    setOpenMenuId(null);
    const ok = await showConfirm('Delete this post? This cannot be undone.', 'Delete', true);
    if (!ok) return;
    try {
      const res = await fetch(`${API}/api/community/posts/${postId}`, {
        method: 'DELETE', headers: getAuthHeaders(),
        body: JSON.stringify({ username }),
      });
      if (res.ok) setPosts(prev => prev.filter(p => p.id !== postId));
      else {
        const d = await res.json().catch(() => ({}));
        await showAlert(d.error || 'Could not delete.');
      }
    } catch (err) {
      console.error('[Community] Delete error:', err);
      await showAlert('Network error.');
    }
  };

  // ── Comment ─────────────────────────────────────────────────────────────────
  const handleComment = async (postId) => {
    const content = getCommentInput(postId).trim();
    if (!content || isCommenting || isBanned || content.length > MAX_COMMENT_LEN) return;
    setIsCommenting(true);
    const parentId = (replyingTo && replyingTo.postId === postId) ? replyingTo.commentId : null;
    try {
      const res = await fetch(`${API}/api/community/posts/${postId}/comments`, {
        method: 'POST', headers: getAuthHeaders(),
        body: JSON.stringify({ username, authorName: displayName, content, parentId }),
      });
      const data = await res.json();
      if (res.status === 422) {
        setModAlert({ severity: data.severity, reason: data.reason, category: data.category });
        if (data.severity === 'high') setIsBanned(true);
        return;
      }
      if (res.status === 403) { setIsBanned(true); return; }
      if (!res.ok) return;
      // Ensure the returned comment carries its parentId
      const newComment = { ...data.comment, parentId: parentId || null };
      setPosts(prev => prev.map(p =>
        p.id === postId ? { ...p, comments: [...(p.comments || []), newComment] } : p
      ));
      setCommentInput(postId, '');
      setReplyingTo(null);
    } catch (err) {
      console.error('[Community] Comment error:', err);
    } finally {
      setIsCommenting(false);
    }
  };

  // ── Delete comment ──────────────────────────────────────────────────────────
  const handleDeleteComment = async (postId, commentId) => {
    const ok = await showConfirm('Delete this comment?', 'Delete', true);
    if (!ok) return;
    try {
      const res = await fetch(`${API}/api/community/posts/${postId}/comments/${commentId}`, {
        method: 'DELETE', headers: getAuthHeaders(),
        body: JSON.stringify({ username }),
      });
      if (res.ok) {
        setPosts(prev => prev.map(p =>
          p.id === postId ? { ...p, comments: (p.comments || []).filter(c => c.id !== commentId) } : p
        ));
      }
    } catch (err) {
      console.error('[Community] Delete comment error:', err);
    }
  };

  // ── Hug (with optimistic update + rollback) ─────────────────────────────────
  // Extended to support multiple reaction types
  const handleReaction = async (postId, reactionKey = 'hug') => {
    const prevPosts = posts;
    setPosts(prev => prev.map(p => {
      if (p.id !== postId) return p;
      const reactions = { ...(p.reactions || {}) };
      const list = reactions[reactionKey] || [];
      const alreadyReacted = list.includes(username);
      reactions[reactionKey] = alreadyReacted
        ? list.filter(u => u !== username)
        : [...list, username];

      // Keep backward-compat fields in sync for 'hug'
      let hugs = p.hugs || 0;
      let huggedBy = [...(p.huggedBy || [])];
      if (reactionKey === 'hug') {
        hugs = alreadyReacted ? hugs - 1 : hugs + 1;
        huggedBy = alreadyReacted
          ? huggedBy.filter(u => u !== username)
          : [...huggedBy, username];
      }

      return { ...p, reactions, hugs, huggedBy };
    }));
    try {
      const res = await fetch(`${API}/api/community/posts/${postId}/hug`, {
        method: 'POST', headers: getAuthHeaders(),
        body: JSON.stringify({ username, reaction: reactionKey }),
      });
      if (!res.ok) setPosts(prevPosts);
    } catch (err) {
      setPosts(prevPosts);
      console.error('[Community] Reaction error:', err);
    }
  };

  // ── Guardian pulse state ───────────────────────────────────────────────────
  const [guardianActive, setGuardianActive] = useState(false);
  const guardianTimerRef = useRef(null);

  const triggerGuardianPulse = useCallback(() => {
    setGuardianActive(true);
    if (guardianTimerRef.current) clearTimeout(guardianTimerRef.current);
    guardianTimerRef.current = setTimeout(() => setGuardianActive(false), 5000);
  }, []);

  // ── Report ──────────────────────────────────────────────────────────────────
  const handleReport = async (postId, reason) => {
    try {
      const res = await fetch(`${API}/api/community/posts/${postId}/report`, {
        method: 'POST', headers: getAuthHeaders(),
        body: JSON.stringify({ username, reason }),
      });
      const data = await res.json();
      setReportingPost(null);
      if (res.status === 409) { await showAlert('You already reported this post.'); return; }
      if (!res.ok) { await showAlert(data.message || 'Could not report.'); return; }
      await showAlert('Report submitted. Thank you.');
    } catch (err) {
      console.error('[Community] Report error:', err);
    }
  };

  // ── Friend toggle ───────────────────────────────────────────────────────────
  const handleToggleFriend = async (authorName) => {
    setOpenMenuId(null);
    try {
      const res = await fetch(`${API}/api/community/friends`, {
        method: 'POST', headers: getAuthHeaders(),
        body: JSON.stringify({ username, friendName: authorName }),
      });
      const data = await res.json();
      setFriends(data.friends || []);
    } catch (err) {
      console.error('[Community] Friend error:', err);
    }
  };

  // ── Block / unblock ─────────────────────────────────────────────────────────
  const handleBlock = async (authorName) => {
    setOpenMenuId(null);
    const ok = await showConfirm(`Block ${authorName}?`, 'Block', true);
    if (!ok) return;
    try {
      const res = await fetch(`${API}/api/community/block`, {
        method: 'POST', headers: getAuthHeaders(),
        body: JSON.stringify({ username, blockedName: authorName }),
      });
      const data = await res.json();
      setBlocked(data.blocked || []);
      setFriends(prev => prev.filter(f => f !== authorName));
    } catch (err) {
      console.error('[Community] Block error:', err);
    }
  };

  const handleUnblock = async (blockedName) => {
    try {
      const res = await fetch(`${API}/api/community/block`, {
        method: 'DELETE', headers: getAuthHeaders(),
        body: JSON.stringify({ username, blockedName }),
      });
      const data = await res.json();
      setBlocked(data.blocked || []);
    } catch (err) {
      console.error('[Community] Unblock error:', err);
    }
  };

  // ── Compose tag toggle ──────────────────────────────────────────────────────
  const toggleComposeTag = (key) => {
    if (key === 'all') return;
    setSelectedTags(prev =>
      prev.includes(key) ? prev.filter(t => t !== key) : prev.length < 3 ? [...prev, key] : prev
    );
  };

  // ── Visible posts (filtered by blocks) ──────────────────────────────────────
  const visiblePosts = posts.filter(p => !blocked.includes(p.authorName));

  // ── Trigger guardian pulse on moderation ────────────────────────────────────
  useEffect(() => {
    if (modAlert) triggerGuardianPulse();
  }, [modAlert, triggerGuardianPulse]);

  return {
    // State
    posts: visiblePosts, friends, blocked, isBanned, banInfo,
    loading, hasMore, loadingMore, newPostBanner,
    newPost, isPosting, showCrisis, postError, selectedTags,
    imagePreview, imageUrl, imageUploading,
    activeTag, activeThread, commentInputs, isCommenting,
    openMenuId, modAlert, confirmDialog, reportingPost, editingPost,
    showBlockedList, activeTab, displayName, guardianActive,
    replyingTo,
    // Refs
    menuRef, fileInputRef, sentinelRef,
    // Setters
    setNewPost, setActiveThread, setOpenMenuId, setModAlert,
    setReportingPost, setEditingPost, setShowBlockedList,
    setActiveTab, setShowCrisis, setReplyingTo,
    // Handlers
    handleTagFilter, handleShowNewPosts, handleLoadMore,
    handleImageSelect, handleRemoveImage, handlePost,
    handleEdit, handleDelete, handleComment, handleDeleteComment,
    handleReaction, handleReport, handleToggleFriend,
    handleBlock, handleUnblock, handleConfirmAction,
    getCommentInput, setCommentInput, toggleComposeTag,
  };
}


// ═══════════════════════════════════════════════════════════════════════════════
// SHARED UI COMPONENTS
// ═══════════════════════════════════════════════════════════════════════════════
// ─── Shared UI Components ─────────────────────────────────────────────────────

// ── Avatar ────────────────────────────────────────────────────────────────────
const Avatar = ({ name, size = 38, isFriend = false }) => {
  const [a, b] = getAvatarColors(name);
  return (
    <div className="cc-avatar-wrap">
      <div className="cc-avatar" style={{
        width: size, height: size,
        background: `linear-gradient(145deg, rgba(${a},.2), rgba(${b},.15))`,
        border: `1.5px solid rgba(${a},.28)`,
        fontSize: size * 0.38,
        color: `rgba(${a},1)`,
        boxShadow: `0 4px 14px rgba(${a},.08)`,
      }}>
        {name?.[0]?.toUpperCase() || '?'}
      </div>
      {isFriend && <div className="cc-avatar-badge">✓</div>}
    </div>
  );
};

// ── Spinner ───────────────────────────────────────────────────────────────────
const Spinner = ({ size = 16, color = '#00e5a0' }) => (
  <div className="cc-spinner" style={{
    width: size, height: size,
    borderTopColor: color,
  }} />
);

// ── Skeleton loaders ──────────────────────────────────────────────────────────
const PostSkeleton = () => (
  <div className="cc-skeleton-post">
    <div className="cc-skeleton-header">
      <div className="cc-skeleton-circle" />
      <div className="cc-skeleton-lines">
        <div className="cc-skeleton-line w40" />
        <div className="cc-skeleton-line w25" />
      </div>
    </div>
    <div className="cc-skeleton-body">
      <div className="cc-skeleton-line w100" />
      <div className="cc-skeleton-line w90" />
      <div className="cc-skeleton-line w60" />
    </div>
    <div className="cc-skeleton-footer">
      <div className="cc-skeleton-line w20" />
      <div className="cc-skeleton-line w20" />
    </div>
  </div>
);

// ── CharCounter ───────────────────────────────────────────────────────────────
const CharCounter = ({ count, max }) => {
  const pct = count / max;
  const cls = pct >= 1 ? 'over' : pct >= 0.85 ? 'warn' : '';
  return <span className={`cc-char-counter ${cls}`}>{count}/{max}</span>;
};

// ── TagPill ───────────────────────────────────────────────────────────────────
const TagPill = ({ tag, selected, onClick }) => {
  const t = TAGS.find(x => x.key === tag) || { label: tag, emoji: '🏷️' };
  return (
    <button
      onClick={onClick}
      className={`cc-tag ${selected ? 'active' : ''}`}
    >
      <span className="cc-tag-emoji">{t.emoji}</span>
      {t.label}
    </button>
  );
};

// ── CrisisBanner ──────────────────────────────────────────────────────────────
const CrisisBanner = () => (
  <div className="cc-crisis-banner">
    <div className="cc-crisis-icon">💙</div>
    <span>
      It sounds like you may be going through something really difficult. If you're in crisis,
      please reach out — you deserve real support.{' '}
      <strong>iCall India: 9152987821</strong>
    </span>
  </div>
);


// ═══════════════════════════════════════════════════════════════════════════════
// TOPBAR
// ═══════════════════════════════════════════════════════════════════════════════
// ─── TopBar ───────────────────────────────────────────────────────────────────

const TopBar = ({ onNavigate, blocked, onShowBlocked, guardianActive }) => (
  <header className="cc-topbar">
    <div className="cc-topbar-left">
      <button className="cc-back-btn" onClick={() => onNavigate('dashboard')} aria-label="Back">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d="M12.5 15L7.5 10L12.5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>
      <div className="cc-topbar-brand">
        <div className="cc-topbar-logo">🫂</div>
        <div>
          <div className="cc-topbar-title">Support Circle</div>
          <div className="cc-topbar-sub">Anonymous · Safe · Supported</div>
        </div>
      </div>
    </div>
    <div className="cc-topbar-right">
      {blocked.length > 0 && (
        <button className="cc-blocked-btn" onClick={onShowBlocked}>
          🚫 Blocked ({blocked.length})
        </button>
      )}
      <div className={`cc-guardian ${guardianActive ? 'active' : ''}`}>
        <span className="cc-guardian-dot" />
        AI Guardian
      </div>
    </div>
  </header>
);



// ═══════════════════════════════════════════════════════════════════════════════
// SIDEBAR
// ═══════════════════════════════════════════════════════════════════════════════
// ─── Sidebar ──────────────────────────────────────────────────────────────────

const Sidebar = ({
  displayName, username, activeTab, setActiveTab,
  activeTag, onTagFilter, friends,
}) => {
  return (
    <aside className="cc-sidebar">
      {/* User card */}
      <div className="cc-sidebar-user">
        <Avatar name={displayName} size={44} />
        <div className="cc-sidebar-user-info">
          <span className="cc-sidebar-user-name">{displayName}</span>
          <span className="cc-sidebar-user-sub">Anonymous profile</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="cc-sidebar-nav">
        <button
          className={`cc-sidebar-nav-item ${activeTab === 'circle' ? 'active' : ''}`}
          onClick={() => setActiveTab('circle')}
        >
          <span>🫂</span>
          <span>Support Circle</span>
        </button>
        <button
          className={`cc-sidebar-nav-item ${activeTab === 'groups' ? 'active' : ''}`}
          onClick={() => setActiveTab('groups')}
        >
          <span>🤝</span>
          <span>Support Groups</span>
          <span className="cc-sidebar-count">7</span>
        </button>
      </nav>

      {/* Tag filters */}
      <div className="cc-sidebar-section">
        <h4 className="cc-sidebar-heading">Filter by topic</h4>
        <div className="cc-sidebar-tags">
          {TAGS.map(t => (
            <TagPill
              key={t.key}
              tag={t.key}
              selected={activeTag === t.key}
              onClick={() => onTagFilter(t.key)}
            />
          ))}
        </div>
      </div>

      {/* Quick stats */}
      <div className="cc-sidebar-section">
        <h4 className="cc-sidebar-heading">Your Circle</h4>
        <div className="cc-sidebar-stats">
          <div className="cc-stat">
            <span className="cc-stat-num">{friends.length}</span>
            <span className="cc-stat-label">Friends</span>
          </div>
        </div>
      </div>
    </aside>
  );
};



// ═══════════════════════════════════════════════════════════════════════════════
// COMPOSE BOX
// ═══════════════════════════════════════════════════════════════════════════════
// ─── ComposeBox ───────────────────────────────────────────────────────────────

const ComposeBox = ({
  displayName, newPost, setNewPost, selectedTags, toggleComposeTag,
  imagePreview, imageUrl, imageUploading, postError,
  isPosting, fileInputRef, handleImageSelect, handleRemoveImage, handlePost,
}) => {
  const overLimit = newPost.length > MAX_POST_LEN;

  return (
    <div className="cc-compose">
      <div className="cc-compose-header">
        <Avatar name={displayName} size={40} />
        <div>
          <div className="cc-compose-name">{displayName}</div>
          <div className="cc-compose-hint">Share what's on your mind — this is a safe space</div>
        </div>
      </div>

      <textarea
        className="cc-compose-textarea"
        value={newPost}
        onChange={e => setNewPost(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter' && e.ctrlKey) handlePost(); }}
        placeholder="What's weighing on your mind?..."
        style={{ borderColor: overLimit ? 'rgba(255,107,138,.5)' : undefined }}
      />

      <div className="cc-compose-meta">
        <CharCounter count={newPost.length} max={MAX_POST_LEN} />
      </div>

      {/* Tag picker */}
      <div className="cc-compose-tags">
        {TAGS.filter(t => t.key !== 'all').map(t => (
          <TagPill
            key={t.key}
            tag={t.key}
            selected={selectedTags.includes(t.key)}
            onClick={() => toggleComposeTag(t.key)}
          />
        ))}
      </div>

      {/* Image preview */}
      {imagePreview && (
        <div className="cc-compose-image-wrap">
          <img src={imagePreview} alt="preview" className="cc-compose-image" />
          {imageUploading && (
            <div className="cc-compose-image-overlay">
              <Spinner size={24} />
              <span>Uploading…</span>
            </div>
          )}
          {!imageUploading && (
            <button onClick={handleRemoveImage} className="cc-compose-image-remove" title="Remove">✕</button>
          )}
          {!imageUploading && imageUrl && (
            <div className="cc-compose-image-badge">✓ Uploaded</div>
          )}
        </div>
      )}

      <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleImageSelect} />

      {/* Actions row */}
      <div className="cc-compose-actions">
        <div className="cc-compose-tools">
          <button
            className="cc-tool-btn"
            onClick={() => !imageUploading && fileInputRef.current?.click()}
            disabled={imageUploading}
          >
            {imageUploading ? <Spinner size={14} /> : <span>📷</span>}
            <span>{imagePreview ? 'Photo added' : 'Photo'}</span>
          </button>
          <span className="cc-compose-shortcut">Ctrl+Enter</span>
        </div>
        <button
          className="cc-post-btn"
          onClick={handlePost}
          disabled={isPosting || imageUploading || !newPost.trim() || overLimit}
        >
          {isPosting ? <Spinner size={14} color="#040a07" /> : <span className="cc-post-btn-icon">↑</span>}
          Post
        </button>
      </div>

      {postError && (
        <div className="cc-compose-error">
          <span>⚠️</span>
          <span>{postError}</span>
        </div>
      )}
    </div>
  );
};



// ═══════════════════════════════════════════════════════════════════════════════
// POST CARD
// ═══════════════════════════════════════════════════════════════════════════════

// ── PostContent (with read-more truncation) ──────────────────────────────────
const PostContent = ({ content, imageUrl }) => {
  const [expanded, setExpanded] = useState(false);
  const needsTruncation = content.length > POST_TRUNCATE_LEN;

  return (
    <div className="cc-post-content">
      <div className={`cc-read-more-fade ${needsTruncation && !expanded ? 'truncated' : ''}`}>
        <p className={`cc-post-text ${needsTruncation && !expanded ? 'cc-post-text-truncated' : ''}`}>
          {content}
        </p>
      </div>
      {needsTruncation && (
        <button className="cc-read-more-btn" onClick={() => setExpanded(!expanded)}>
          {expanded ? '← Show less' : 'Read more →'}
        </button>
      )}
      {imageUrl && (
        <img
          src={imageUrl} alt="shared"
          className="cc-post-image"
          onClick={() => window.open(imageUrl, '_blank')}
        />
      )}
    </div>
  );
};

// ── ReactionPicker (popover with 5 empathetic reactions) ─────────────────────
const ReactionPicker = ({ postId, reactions, username, onReaction, onClose }) => {
  const [floatingEmoji, setFloatingEmoji] = useState(null);
  const pickerRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) onClose();
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  const handleReact = (rKey, emoji) => {
    setFloatingEmoji(emoji);
    onReaction(postId, rKey);
    setTimeout(() => { setFloatingEmoji(null); onClose(); }, 450);
  };

  return (
    <div className="cc-reaction-picker" ref={pickerRef}>
      {floatingEmoji && (
        <span className="cc-reaction-float" key={Date.now()}>{floatingEmoji}</span>
      )}
      {REACTIONS.map(r => {
        const reacted = (reactions[r.key] || []).includes(username);
        return (
          <button
            key={r.key}
            className={`cc-reaction-opt ${reacted ? 'selected' : ''}`}
            onClick={() => handleReact(r.key, r.emoji)}
            title={r.label}
          >
            <span className="cc-reaction-opt-emoji">{r.emoji}</span>
            <span className="cc-reaction-opt-label">{r.label}</span>
          </button>
        );
      })}
    </div>
  );
};

// ── ReactionSummary (grouped chips below the action bar) ─────────────────────
const ReactionSummary = ({ reactions, username, onReaction, postId }) => {
  const entries = REACTIONS
    .map(r => ({ ...r, users: reactions[r.key] || [] }))
    .filter(r => r.users.length > 0);

  if (entries.length === 0) return null;

  const total = entries.reduce((sum, r) => sum + r.users.length, 0);

  return (
    <div className="cc-reaction-summary" style={{ padding: '6px 20px 12px' }}>
      {entries.map(r => {
        const isMine = r.users.includes(username);
        return (
          <button
            key={r.key}
            className={`cc-reaction-chip ${isMine ? 'mine' : ''}`}
            onClick={() => onReaction(postId, r.key)}
            title={r.users.slice(0, 5).join(', ') + (r.users.length > 5 ? ` +${r.users.length - 5} more` : '')}
          >
            <span className="cc-reaction-chip-emoji">{r.emoji}</span>
            <span className="cc-reaction-chip-count">{r.users.length}</span>
          </button>
        );
      })}
      {total > 0 && (
        <span className="cc-reaction-total">{total} {total === 1 ? 'reaction' : 'reactions'}</span>
      )}
    </div>
  );
};

// ─── PostCard ─────────────────────────────────────────────────────────────────

const PostCard = ({
  post, username, friends, isFriend, hasHugged, isMyPost,
  threadOpen, activeThread, setActiveThread,
  openMenuId, setOpenMenuId, menuRef,
  onReaction, onComment, onDelete, onEdit, onReport,
  onToggleFriend, onBlock, onDeleteComment,
  getCommentInput, setCommentInput, isCommenting, displayName,
  replyingTo, setReplyingTo,
}) => {
  const [showPicker, setShowPicker] = useState(false);

  // Build reactions object — merge legacy huggedBy into reactions.hug for compat
  const reactions = { ...(post.reactions || {}) };
  if (!reactions.hug && (post.huggedBy || []).length > 0) {
    reactions.hug = [...(post.huggedBy || [])];
  }

  // Check if user has any reaction on this post
  const hasAnyReaction = REACTIONS.some(r => (reactions[r.key] || []).includes(username));

  // Group comments into top-level and replies
  const allComments = post.comments || [];
  const topLevel = allComments.filter(c => !c.parentId);
  const repliesByParent = {};
  allComments.filter(c => c.parentId).forEach(c => {
    if (!repliesByParent[c.parentId]) repliesByParent[c.parentId] = [];
    repliesByParent[c.parentId].push(c);
  });

  const isReplyingToThisPost = replyingTo && replyingTo.postId === post.id;

  return (
    <article className={`cc-post-card ${isFriend ? 'friend' : ''}`}>
      {/* ── Header ── */}
      <div className="cc-post-header">
        <Avatar name={post.authorName} size={40} isFriend={isFriend} />
        <div className="cc-post-meta">
          <div className="cc-post-author-row">
            <span className="cc-post-author">{post.authorName}</span>
            {isFriend && <span className="cc-badge cc-badge-friend">Friend</span>}
            {post.isCrisis && <span className="cc-badge cc-badge-crisis">💙 Needs support</span>}
            {post.edited && <span className="cc-post-edited">edited</span>}
          </div>
          <div className="cc-post-info-row">
            <span className="cc-post-time">{formatTime(post.timestamp)}</span>
            {(post.tags || []).map(tag => {
              const t = TAGS.find(x => x.key === tag);
              return t ? (
                <span key={tag} className="cc-post-tag">{t.emoji} {t.label}</span>
              ) : null;
            })}
          </div>
        </div>

        {/* Context menu trigger */}
        <div className="cc-post-menu-wrap" ref={openMenuId === post.id ? menuRef : null}>
          <button
            className="cc-menu-trigger"
            onClick={e => { e.stopPropagation(); setOpenMenuId(openMenuId === post.id ? null : post.id); }}
          >⋮</button>
          {openMenuId === post.id && (
            <div className="cc-menu-dropdown">
              {isMyPost ? (
                <>
                  <button className="cc-menu-item blue" onClick={() => { setOpenMenuId(null); onEdit(post); }}>
                    ✏️ Edit post
                  </button>
                  <div className="cc-menu-sep" />
                  <button className="cc-menu-item red" onClick={() => onDelete(post.id)}>
                    🗑️ Delete post
                  </button>
                </>
              ) : (
                <>
                  <button
                    className={`cc-menu-item ${isFriend ? 'red' : 'green'}`}
                    onClick={() => onToggleFriend(post.authorName)}
                  >
                    {isFriend ? '✕ Remove Friend' : '＋ Add Friend'}
                  </button>
                  <div className="cc-menu-sep" />
                  <button className="cc-menu-item yellow" onClick={() => { setOpenMenuId(null); onReport(post); }}>
                    🚩 Report
                  </button>
                  <div className="cc-menu-sep" />
                  <button className="cc-menu-item red" onClick={() => onBlock(post.authorName)}>
                    🚫 Block
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Content with read-more ── */}
      <PostContent content={post.content} imageUrl={post.imageUrl} />

      {/* ── Reaction bar ── */}
      <div className="cc-reaction-bar">
        <div className="cc-reaction-picker-anchor">
          <button
            className={`cc-react-trigger ${hasAnyReaction ? 'active' : ''}`}
            onClick={() => setShowPicker(!showPicker)}
            style={hasAnyReaction ? { background: 'rgba(0,229,160,.08)', color: '#00e5a0' } : {}}
          >
            <span>{hasAnyReaction ? '💚' : '🤍'}</span>
            <span className="cc-action-label">React</span>
          </button>
          {showPicker && (
            <ReactionPicker
              postId={post.id}
              reactions={reactions}
              username={username}
              onReaction={onReaction}
              onClose={() => setShowPicker(false)}
            />
          )}
        </div>
        <button
          className={`cc-reply-btn ${threadOpen ? 'active' : ''}`}
          onClick={() => setActiveThread(threadOpen ? null : post.id)}
        >
          <span>💬</span>
          <span className="cc-action-count">{allComments.length}</span>
          <span className="cc-action-label">Replies</span>
        </button>
      </div>

      {/* ── Reaction summary chips ── */}
      <ReactionSummary
        reactions={reactions}
        username={username}
        onReaction={onReaction}
        postId={post.id}
      />

      {/* ── Comments thread (with nesting) ── */}
      {(threadOpen || allComments.length > 0) && (
        <div className="cc-comments-section">
          {topLevel.map(c => {
            const isMyComment = c.authorId === username;
            const replies = repliesByParent[c.id] || [];
            return (
              <div key={c.id}>
                {/* Parent comment */}
                <div className="cc-comment">
                  <Avatar name={c.authorName} size={28} isFriend={friends.includes(c.authorName)} />
                  <div className="cc-comment-bubble">
                    <div className="cc-comment-head">
                      <span className="cc-comment-author">{c.authorName}</span>
                      <div className="cc-comment-right">
                        <span className="cc-comment-time">{formatTime(c.timestamp)}</span>
                        {threadOpen && (
                          <button
                            className="cc-comment-reply-btn"
                            onClick={() => setReplyingTo({ postId: post.id, commentId: c.id, authorName: c.authorName })}
                          >Reply</button>
                        )}
                        {isMyComment && (
                          <button
                            className="cc-comment-delete"
                            onClick={() => onDeleteComment(post.id, c.id)}
                            title="Delete"
                          >🗑</button>
                        )}
                      </div>
                    </div>
                    <p className="cc-comment-text">{c.content}</p>
                  </div>
                </div>

                {/* Nested replies (1 level deep) */}
                {replies.length > 0 && (
                  <div className="cc-replies-group">
                    {replies.map(r => {
                      const isMyReply = r.authorId === username;
                      return (
                        <div key={r.id} className="cc-reply">
                          <Avatar name={r.authorName} size={24} isFriend={friends.includes(r.authorName)} />
                          <div className="cc-comment-bubble">
                            <div className="cc-comment-head">
                              <span className="cc-comment-author">{r.authorName}</span>
                              <div className="cc-comment-right">
                                <span className="cc-comment-time">{formatTime(r.timestamp)}</span>
                                {isMyReply && (
                                  <button
                                    className="cc-comment-delete"
                                    onClick={() => onDeleteComment(post.id, r.id)}
                                    title="Delete"
                                  >🗑</button>
                                )}
                              </div>
                            </div>
                            <p className="cc-comment-text">{r.content}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {/* Comment input */}
          {threadOpen && (
            <>
              {/* Reply indicator */}
              {isReplyingToThisPost && (
                <div className="cc-reply-indicator">
                  <span>↩ Replying to </span>
                  <span className="cc-reply-indicator-name">{replyingTo.authorName}</span>
                  <button
                    className="cc-reply-indicator-close"
                    onClick={() => setReplyingTo(null)}
                    title="Cancel reply"
                  >✕</button>
                </div>
              )}
              <div className="cc-comment-input-wrap">
                <Avatar name={displayName} size={28} />
                <div className="cc-comment-input-box">
                  <input
                    className="cc-comment-input"
                    type="text"
                    value={getCommentInput(post.id)}
                    onChange={e => setCommentInput(post.id, e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') onComment(post.id); }}
                    placeholder={isReplyingToThisPost ? `Reply to ${replyingTo.authorName}…` : 'Reply with kindness…'}
                    maxLength={MAX_COMMENT_LEN + 10}
                    style={{
                      borderColor: getCommentInput(post.id).length > MAX_COMMENT_LEN
                        ? 'rgba(255,107,138,.5)' : undefined
                    }}
                  />
                  <CharCounter count={getCommentInput(post.id).length} max={MAX_COMMENT_LEN} />
                </div>
                <button
                  className="cc-comment-send"
                  onClick={() => onComment(post.id)}
                  disabled={!getCommentInput(post.id).trim() || isCommenting || getCommentInput(post.id).length > MAX_COMMENT_LEN}
                >
                  {isCommenting ? <Spinner size={12} color="#040a07" /> : '↑'}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </article>
  );
};



// ═══════════════════════════════════════════════════════════════════════════════
// TREND PANEL
// ═══════════════════════════════════════════════════════════════════════════════
// ─── TrendPanel (Right Column) ────────────────────────────────────────────────
// Fetches real tag counts from /api/community/trending (last 24 h) and
// refreshes every 60 seconds. Clicking a topic filters the main feed.

const TREND_REFRESH_MS = 60_000; // refresh every 60 s

const TrendPanel = ({ onTagFilter }) => {
  const [trending, setTrending]     = useState([]);
  const [trendLoad, setTrendLoad]   = useState(true);
  const [trendError, setTrendError] = useState(false);

  const fetchTrending = useCallback(async () => {
    try {
      const { ok, data } = await apiFetch('/api/community/trending');
      if (ok && Array.isArray(data.trending)) {
        setTrending(data.trending);
        setTrendError(false);
      } else {
        setTrendError(true);
      }
    } catch {
      setTrendError(true);
    } finally {
      setTrendLoad(false);
    }
  }, []);

  useEffect(() => {
    fetchTrending();
    const id = setInterval(fetchTrending, TREND_REFRESH_MS);
    return () => clearInterval(id);
  }, [fetchTrending]);

  return (
    <aside className="cc-trend-panel">
      {/* Community guidelines */}
      <div className="cc-trend-card">
        <h4 className="cc-trend-title">Community Guidelines</h4>
        <ul className="cc-trend-list">
          <li>💚 Be kind and supportive</li>
          <li>🔒 Respect anonymity</li>
          <li>🚫 No hate speech or bullying</li>
          <li>📞 Share crisis resources when needed</li>
        </ul>
      </div>

      {/* Trending topics — real data */}
      <div className="cc-trend-card">
        <h4 className="cc-trend-title">Trending Topics</h4>

        {trendLoad ? (
          /* Skeleton placeholders while loading */
          <div className="cc-trend-topics">
            {[1, 2, 3].map(i => (
              <div key={i} className="cc-trend-topic" style={{ opacity: .4 }}>
                <span className="cc-trend-emoji">···</span>
                <div className="cc-trend-topic-info">
                  <span className="cc-trend-topic-name" style={{
                    display: 'inline-block', width: 70,
                    height: 10, background: 'rgba(255,255,255,.08)',
                    borderRadius: 4,
                  }} />
                  <span className="cc-trend-topic-count" style={{
                    display: 'inline-block', width: 90,
                    height: 8, background: 'rgba(255,255,255,.05)',
                    borderRadius: 4, marginTop: 4,
                  }} />
                </div>
              </div>
            ))}
          </div>
        ) : trendError || trending.length === 0 ? (
          <p style={{ fontSize: 12, color: 'rgba(220,232,224,.3)', margin: '8px 0 0' }}>
            {trendError ? 'Could not load trends.' : 'No posts in the last 24 h yet.'}
          </p>
        ) : (
          <div className="cc-trend-topics">
            {trending.map(t => (
              <div
                key={t.tag}
                className="cc-trend-topic"
                style={{ cursor: onTagFilter ? 'pointer' : 'default' }}
                onClick={() => onTagFilter && onTagFilter(t.tag)}
                title={onTagFilter ? `Filter by #${t.tag}` : undefined}
              >
                <span className="cc-trend-emoji">{t.emoji}</span>
                <div className="cc-trend-topic-info">
                  <span className="cc-trend-topic-name">{t.tag}</span>
                  <span className="cc-trend-topic-count">
                    {t.count} {t.count === 1 ? 'post' : 'posts'} today
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Crisis resources */}
      <div className="cc-trend-card cc-trend-crisis">
        <h4 className="cc-trend-title">Crisis Support</h4>
        <p className="cc-trend-desc">If you or someone you know needs help:</p>
        <div className="cc-trend-resource">
          <strong>iCall India</strong>
          <span>9152987821</span>
        </div>
        <div className="cc-trend-resource">
          <strong>Vandrevala Foundation</strong>
          <span>1860-2662-345</span>
        </div>
      </div>
    </aside>
  );
};



// ═══════════════════════════════════════════════════════════════════════════════
// MODALS
// ═══════════════════════════════════════════════════════════════════════════════
// ─── Modals ───────────────────────────────────────────────────────────────────

// ── ConfirmModal ──────────────────────────────────────────────────────────────
const ConfirmModal = ({ dialog, onConfirm, onCancel }) => {
  if (!dialog) return null;
  const { message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = true, alertOnly = false } = dialog;
  const cls = danger ? 'danger' : 'safe';
  return (
    <div className="cc-modal-overlay" onClick={onCancel}>
      <div className="cc-modal-card" onClick={e => e.stopPropagation()}>
        <p className="cc-modal-message">{message}</p>
        <div className="cc-modal-actions">
          {!alertOnly && (
            <button className="cc-modal-btn secondary" onClick={onCancel}>{cancelLabel}</button>
          )}
          <button className={`cc-modal-btn primary ${cls}`} onClick={onConfirm}>
            {alertOnly ? 'OK' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

// ── ModerationAlert ───────────────────────────────────────────────────────────
const ModerationAlert = ({ isOpen, onClose, severity, reason, category, isBanned }) => {
  if (!isOpen) return null;
  const configs = {
    high:   { icon: '🚫', cls: 'mod-danger' },
    medium: { icon: '⚠️', cls: 'mod-warn' },
    low:    { icon: '💡', cls: 'mod-info' },
  };
  const c = configs[severity] || configs.medium;
  return (
    <div className="cc-modal-overlay" onClick={onClose}>
      <div className={`cc-modal-card cc-mod-alert ${c.cls}`} onClick={e => e.stopPropagation()}>
        <div className="cc-mod-icon">{c.icon}</div>
        <h3 className="cc-mod-title">{isBanned ? 'Account Restricted' : 'Content Not Allowed'}</h3>
        {category && <span className="cc-mod-category">{category}</span>}
        <p className="cc-mod-reason">{reason || "This content doesn't meet our safety guidelines."}</p>
        {isBanned && (
          <div className="cc-mod-ban-notice">
            Due to a severe violation, your community access has been restricted.
          </div>
        )}
        <button className={`cc-modal-btn primary ${c.cls}`} onClick={onClose}>Understood</button>
      </div>
    </div>
  );
};

// ── ReportModal ───────────────────────────────────────────────────────────────
const ReportModal = ({ post, onClose, onReport }) => {
  const [selected, setSelected] = useState('');
  const [submitting, setSubmitting] = useState(false);
  if (!post) return null;
  return (
    <div className="cc-modal-overlay" onClick={onClose}>
      <div className="cc-modal-card cc-report-modal" onClick={e => e.stopPropagation()}>
        <h3 className="cc-modal-heading">Report Post</h3>
        <p className="cc-modal-sub">Select a reason. Our team will review within 24h.</p>
        <div className="cc-report-options">
          {REPORT_REASONS.map(r => (
            <button
              key={r}
              onClick={() => setSelected(r)}
              className={`cc-report-option ${selected === r ? 'active' : ''}`}
            >{r}</button>
          ))}
        </div>
        <div className="cc-modal-actions">
          <button className="cc-modal-btn secondary" onClick={onClose}>Cancel</button>
          <button
            className="cc-modal-btn primary danger"
            disabled={!selected || submitting}
            onClick={async () => {
              if (!selected || submitting) return;
              setSubmitting(true);
              await onReport(post.id, selected);
              setSubmitting(false);
            }}
          >
            {submitting ? <Spinner size={12} color="#fff" /> : 'Submit Report'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ── EditModal ─────────────────────────────────────────────────────────────────
const EditModal = ({ post, onClose, onSave }) => {
  const [content, setContent] = useState(post?.content || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  if (!post) return null;
  const overLimit = content.length > MAX_POST_LEN;
  return (
    <div className="cc-modal-overlay" onClick={onClose}>
      <div className="cc-modal-card cc-edit-modal" onClick={e => e.stopPropagation()}>
        <h3 className="cc-modal-heading">Edit Post</h3>
        <textarea
          className="cc-edit-textarea"
          value={content}
          onChange={e => { setContent(e.target.value); setError(''); }}
          style={{ borderColor: overLimit ? 'rgba(255,107,138,.5)' : undefined }}
        />
        <div className="cc-edit-counter">
          <CharCounter count={content.length} max={MAX_POST_LEN} />
        </div>
        {error && <div className="cc-edit-error">{error}</div>}
        <div className="cc-modal-actions">
          <button className="cc-modal-btn secondary" onClick={onClose}>Cancel</button>
          <button
            className="cc-modal-btn primary safe"
            disabled={!content.trim() || saving || overLimit}
            onClick={async () => {
              if (!content.trim() || saving || overLimit) return;
              setSaving(true);
              const err = await onSave(post.id, content.trim());
              setSaving(false);
              if (err) setError(err); else onClose();
            }}
          >
            {saving ? <Spinner size={12} color="#040a07" /> : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ── BlockedListModal ──────────────────────────────────────────────────────────
const BlockedListModal = ({ blocked, onUnblock, onClose }) => (
  <div className="cc-modal-overlay" onClick={onClose}>
    <div className="cc-modal-card cc-blocked-modal" onClick={e => e.stopPropagation()}>
      <h3 className="cc-modal-heading">Blocked Users</h3>
      <p className="cc-modal-sub">Unblock someone to see their posts again.</p>
      {blocked.length === 0 ? (
        <div className="cc-blocked-empty">No blocked users.</div>
      ) : blocked.map(name => (
        <div key={name} className="cc-blocked-row">
          <span className="cc-blocked-name">{name}</span>
          <button className="cc-unblock-btn" onClick={() => onUnblock(name)}>Unblock</button>
        </div>
      ))}
      <button className="cc-modal-btn secondary full" onClick={onClose}>Close</button>
    </div>
  </div>
);


// ═══════════════════════════════════════════════════════════════════════════════
// MAIN ORCHESTRATOR
// ═══════════════════════════════════════════════════════════════════════════════

const CommunityCircle = ({ username, onNavigate, onLogout }) => {
  const ctx = useCommunity(username);

  // ── Support Groups full-screen view ─────────────────────────────────────────
  if (ctx.activeTab === 'groups') {
    return (
      <SupportGroups
        username={username}
        onNavigate={(page) => {
          if (page === 'community') ctx.setActiveTab('circle');
          else onNavigate(page);
        }}
        onLogout={onLogout}
      />
    );
  }

  // ── Banned screen ───────────────────────────────────────────────────────────
  if (ctx.isBanned) {
    const expiryText = ctx.banInfo?.permanent
      ? 'Your access has been permanently restricted.'
      : ctx.banInfo?.expiresAt
        ? `Restricted until ${new Date(ctx.banInfo.expiresAt).toLocaleDateString()}.`
        : 'Your access is temporarily restricted.';
    return (
      <div className="cc-root">
        <div className="cc-banned">
          <div className="cc-banned-icon">🚫</div>
          <h2>Community Access Restricted</h2>
          <p className="cc-banned-text">Our AI Guardian detected content that violates community safety policies.</p>
          <p className="cc-banned-expiry">{expiryText}</p>
          <button className="cc-post-btn" onClick={() => onNavigate('dashboard')}>← Back to Dashboard</button>
        </div>
      </div>
    );
  }

  // ── Main layout ─────────────────────────────────────────────────────────────
  return (
    <div className="cc-root">
      <TopBar
        onNavigate={onNavigate}
        blocked={ctx.blocked}
        onShowBlocked={() => ctx.setShowBlockedList(true)}
        guardianActive={ctx.guardianActive}
      />

      <div className="cc-layout">
        {/* ── Left sidebar (hidden on mobile) ── */}
        <Sidebar
          displayName={ctx.displayName}
          username={username}
          activeTab={ctx.activeTab}
          setActiveTab={ctx.setActiveTab}
          activeTag={ctx.activeTag}
          onTagFilter={ctx.handleTagFilter}
          friends={ctx.friends}
        />

        {/* ── Center feed ── */}
        <main className="cc-feed">
          {/* Crisis banner */}
          {ctx.showCrisis && <CrisisBanner />}

          {/* New posts nudge */}
          {ctx.newPostBanner && (
            <div className="cc-new-posts-banner">
              <span>✨ New posts available</span>
              <button onClick={ctx.handleShowNewPosts}>Refresh</button>
            </div>
          )}

          {/* Compose box */}
          <ComposeBox
            displayName={ctx.displayName}
            newPost={ctx.newPost}
            setNewPost={ctx.setNewPost}
            selectedTags={ctx.selectedTags}
            toggleComposeTag={ctx.toggleComposeTag}
            imagePreview={ctx.imagePreview}
            imageUrl={ctx.imageUrl}
            imageUploading={ctx.imageUploading}
            postError={ctx.postError}
            isPosting={ctx.isPosting}
            fileInputRef={ctx.fileInputRef}
            handleImageSelect={ctx.handleImageSelect}
            handleRemoveImage={ctx.handleRemoveImage}
            handlePost={ctx.handlePost}
          />

          {/* Mobile-only tag filter */}
          <div className="cc-mobile-tags">
            {['all','anxiety','depression','grief','relationships','work','wins','general'].map(t => (
              <TagPill key={t} tag={t} selected={ctx.activeTag === t} onClick={() => ctx.handleTagFilter(t)} />
            ))}
          </div>

          {/* Feed */}
          {ctx.loading ? (
            <div className="cc-skeleton-feed">
              {[1,2,3].map(i => <PostSkeleton key={i} />)}
            </div>
          ) : ctx.posts.length === 0 ? (
            <div className="cc-empty-feed">
              <div className="cc-empty-icon">🌱</div>
              <h3>{ctx.activeTag === 'all' ? 'Be the first to share' : `No "${ctx.activeTag}" posts yet`}</h3>
              <p>Your support circle is waiting. You're not alone here.</p>
            </div>
          ) : (
            <>
              {ctx.posts.map(post => (
                <PostCard
                  key={post.id}
                  post={post}
                  username={username}
                  friends={ctx.friends}
                  isFriend={ctx.friends.includes(post.authorName)}
                  hasHugged={(post.huggedBy || []).includes(username)}
                  isMyPost={post.authorId === username}
                  threadOpen={ctx.activeThread === post.id}
                  activeThread={ctx.activeThread}
                  setActiveThread={ctx.setActiveThread}
                  openMenuId={ctx.openMenuId}
                  setOpenMenuId={ctx.setOpenMenuId}
                  menuRef={ctx.menuRef}
                  onReaction={ctx.handleReaction}
                  onComment={ctx.handleComment}
                  onDelete={ctx.handleDelete}
                  onEdit={ctx.setEditingPost}
                  onReport={ctx.setReportingPost}
                  onToggleFriend={ctx.handleToggleFriend}
                  onBlock={ctx.handleBlock}
                  onDeleteComment={ctx.handleDeleteComment}
                  getCommentInput={ctx.getCommentInput}
                  setCommentInput={ctx.setCommentInput}
                  isCommenting={ctx.isCommenting}
                  displayName={ctx.displayName}
                  replyingTo={ctx.replyingTo}
                  setReplyingTo={ctx.setReplyingTo}
                />
              ))}

              {/* Infinite scroll sentinel */}
              <div ref={ctx.sentinelRef} className="cc-sentinel">
                {ctx.loadingMore && (
                  <div className="cc-loading-more">
                    <Spinner size={20} />
                    <span>Loading more…</span>
                  </div>
                )}
              </div>
            </>
          )}
        </main>

        {/* ── Right panel (hidden on mobile) ── */}
        <TrendPanel onTagFilter={ctx.handleTagFilter} />
      </div>

      {/* ── Modals ── */}
      <ModerationAlert
        isOpen={!!ctx.modAlert}
        onClose={() => ctx.setModAlert(null)}
        severity={ctx.modAlert?.severity || 'medium'}
        reason={ctx.modAlert?.reason || ''}
        category={ctx.modAlert?.category || ''}
        isBanned={ctx.isBanned}
      />
      <ConfirmModal
        dialog={ctx.confirmDialog}
        onConfirm={() => ctx.handleConfirmAction(true)}
        onCancel={() => ctx.handleConfirmAction(false)}
      />
      <ReportModal
        post={ctx.reportingPost}
        onClose={() => ctx.setReportingPost(null)}
        onReport={ctx.handleReport}
      />
      <EditModal
        post={ctx.editingPost}
        onClose={() => ctx.setEditingPost(null)}
        onSave={ctx.handleEdit}
      />
      {ctx.showBlockedList && (
        <BlockedListModal
          blocked={ctx.blocked}
          onUnblock={ctx.handleUnblock}
          onClose={() => ctx.setShowBlockedList(false)}
        />
      )}
    </div>
  );
};



export default CommunityCircle;