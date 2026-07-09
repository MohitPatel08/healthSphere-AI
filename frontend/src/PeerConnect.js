import React, { useState, useEffect, useRef, useCallback } from 'react';

// ═══════════════════════════════════════════════════════════════════════════════
// API BASE URL — update if your backend runs on a different host/port
// ═══════════════════════════════════════════════════════════════════════════════
const API_BASE = 'http://localhost:5000';

// ═══════════════════════════════════════════════════════════════════════════════
// CSS INJECTION — "Sanctuary" design system v2
// ═══════════════════════════════════════════════════════════════════════════════
const _oldPCStyle = document.head.querySelector('[data-pc-v2]');
if (_oldPCStyle) _oldPCStyle.remove();
const _pcStyle = document.createElement('style');
_pcStyle.dataset.pcV2 = '1';
_pcStyle.textContent = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300;0,9..144,400;0,9..144,500;0,9..144,600;1,9..144,400&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');

:root {
  --mood-r: 96; --mood-g: 148; --mood-b: 112;
  --mood-primary: rgb(var(--mood-r),var(--mood-g),var(--mood-b));
  --mood-glow: rgba(var(--mood-r),var(--mood-g),var(--mood-b),.15);
  --mood-soft: rgba(var(--mood-r),var(--mood-g),var(--mood-b),.09);
  --mood-border: rgba(var(--mood-r),var(--mood-g),var(--mood-b),.22);
  --mood-text: rgb(var(--mood-r),var(--mood-g),var(--mood-b));
  --tx: cubic-bezier(.22,1,.36,1);
  --tx-smooth: cubic-bezier(.4,0,.2,1);
  --surface-1: rgba(255,255,255,.68);
  --surface-2: #ffffff;
  --border: rgba(172,148,118,.14);
  --text: #352d26;
  --text-2: rgba(53,45,38,.56);
  --text-3: rgba(53,45,38,.32);
}

@keyframes pc-up    { from{opacity:0;transform:translateY(14px) scale(.97)} to{opacity:1;transform:none} }
@keyframes pc-in    { from{opacity:0;transform:translateX(-10px)} to{opacity:1;transform:none} }
@keyframes pc-fade  { from{opacity:0} to{opacity:1} }
@keyframes pc-spin  { to{transform:rotate(360deg)} }
@keyframes pc-pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.5;transform:scale(1.2)} }
@keyframes pc-slide-up { from{opacity:0;transform:translateY(24px)} to{opacity:1;transform:none} }
@keyframes pc-hug   { 0%{transform:scale(1)} 30%{transform:scale(1.5) rotate(-12deg)} 60%{transform:scale(1.25) rotate(6deg)} 100%{transform:scale(1)} }
@keyframes pc-breath-in  { 0%{transform:scale(1);box-shadow:0 0 20px var(--mood-glow)} 100%{transform:scale(1.45);box-shadow:0 0 55px var(--mood-glow)} }
@keyframes pc-breath-out { 0%{transform:scale(1.45);box-shadow:0 0 55px var(--mood-glow)} 100%{transform:scale(1);box-shadow:0 0 20px var(--mood-glow)} }
@keyframes pc-type  { 0%,80%,100%{transform:translateY(0) scale(.6);opacity:.3} 40%{transform:translateY(-5px) scale(1);opacity:1} }
@keyframes pc-shimmer { 0%{background-position:-400px 0} 100%{background-position:400px 0} }
@keyframes pc-pop   { 0%{transform:scale(.65)} 70%{transform:scale(1.12)} 100%{transform:scale(1)} }
@keyframes pc-hd-pulse { 0%,100%{opacity:.55} 50%{opacity:1} }
@keyframes pc-send  { 0%{opacity:0;transform:translateY(8px) scale(.97)} 60%{transform:translateY(-1px) scale(1.01)} 100%{opacity:1;transform:none} }
@keyframes pc-sending-pulse { 0%,100%{opacity:.4} 50%{opacity:.9} }
@keyframes pc-status-in { from{opacity:0;transform:scale(.6)} to{opacity:1;transform:scale(1)} }
@keyframes pc-typing-slide { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:none} }
@keyframes pc-float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-6px)} }
@keyframes pc-fail  { 0%,100%{transform:translateX(0)} 20%{transform:translateX(-5px)} 40%{transform:translateX(5px)} 60%{transform:translateX(-3px)} 80%{transform:translateX(3px)} }
@keyframes pc-dot-wave { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-5px)} }
@keyframes pc-search-shimmer { 0%{background-position:-200% 0} 100%{background-position:200% 0} }

/* ── Root ─────────────────────────────────────────────────── */
.pc-root {
  min-height:100vh;
  background:#f0ebe0;
  background-image:
    radial-gradient(ellipse 70% 55% at 10% 8%, rgba(var(--mood-r),var(--mood-g),var(--mood-b),.06) 0%, transparent 60%),
    radial-gradient(ellipse 50% 45% at 90% 90%, rgba(210,185,155,.12) 0%, transparent 60%),
    radial-gradient(ellipse 40% 35% at 50% 50%, rgba(255,255,255,.3) 0%, transparent 70%);
  font-family:'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif;
  color:#352d26;
  display:flex; flex-direction:column;
  position:relative; overflow:hidden;
  transition:background 1.2s var(--tx-smooth);
}

/* ── Top bar ──────────────────────────────────────────────── */
.pc-topbar {
  position:sticky; top:0; z-index:200;
  background:rgba(248,244,236,.92);
  backdrop-filter:blur(28px) saturate(1.6);
  -webkit-backdrop-filter:blur(28px) saturate(1.6);
  border-bottom:1px solid rgba(172,148,118,.14);
  padding:0 24px; height:64px;
  display:flex; align-items:center; justify-content:space-between;
  box-shadow:0 1px 0 rgba(255,255,255,.8), 0 2px 16px rgba(140,120,90,.06);
}
.pc-topbar-left { display:flex; align-items:center; gap:14px; }
.pc-back-btn {
  background:none; border:none; cursor:pointer; color:var(--text-3);
  padding:8px; border-radius:11px; display:flex; align-items:center;
  transition:all .25s var(--tx); font-size:18px;
}
.pc-back-btn:hover { color:var(--text-2); background:rgba(172,148,118,.1); transform:translateX(-2px); }
.pc-topbar-logo {
  width:38px; height:38px; border-radius:14px;
  background:linear-gradient(145deg, rgba(var(--mood-r),var(--mood-g),var(--mood-b),.12), rgba(210,185,155,.2));
  border:1px solid rgba(var(--mood-r),var(--mood-g),var(--mood-b),.18);
  display:flex; align-items:center; justify-content:center; font-size:18px;
  box-shadow:0 4px 16px rgba(var(--mood-r),var(--mood-g),var(--mood-b),.1), inset 0 1px 0 rgba(255,255,255,.7);
  transition:all .5s var(--tx-smooth); animation:pc-float 6s ease-in-out infinite;
}
.pc-topbar-title { font-size:15px; font-weight:800; letter-spacing:-.3px; color:#352d26; }
.pc-topbar-sub   { font-size:10px; color:var(--text-3); text-transform:uppercase; letter-spacing:.7px; }
.pc-topbar-right { display:flex; align-items:center; gap:8px; }
.pc-help-btn {
  padding:7px 15px; border-radius:11px;
  background:rgba(195,120,130,.07); border:1px solid rgba(195,120,130,.18);
  color:rgba(185,100,112,.8); font-size:11px; font-weight:700;
  cursor:pointer; font-family:'Plus Jakarta Sans',sans-serif;
  transition:all .22s var(--tx); display:flex; align-items:center; gap:5px;
}
.pc-help-btn:hover { background:rgba(195,120,130,.14); transform:translateY(-1px); box-shadow:0 4px 12px rgba(195,120,130,.12); }

/* ── Body ─────────────────────────────────────────────────── */
.pc-body {
  display:flex; flex:1; height:calc(100vh - 64px);
  max-width:1280px; margin:0 auto; width:100%;
  position:relative; z-index:1;
}

/* ── Left panel ───────────────────────────────────────────── */
.pc-left {
  width:320px; min-width:320px;
  border-right:1px solid rgba(172,148,118,.13);
  display:flex; flex-direction:column;
  height:100%; overflow:hidden;
  background:rgba(255,255,255,.55);
  backdrop-filter:blur(20px);
  -webkit-backdrop-filter:blur(20px);
}
.pc-left-top { padding:16px 16px 6px; }
.pc-search-wrap { position:relative; margin-bottom:8px; }
.pc-search-icon { position:absolute; left:13px; top:50%; transform:translateY(-50%); font-size:14px; opacity:.3; pointer-events:none; }
.pc-search-clear {
  position:absolute; right:10px; top:50%; transform:translateY(-50%);
  background:none; border:none; cursor:pointer; color:var(--text-3);
  font-size:16px; padding:2px 5px; border-radius:6px;
  transition:color .2s; line-height:1;
}
.pc-search-clear:hover { color:var(--text-2); }
.pc-search-input {
  width:100%; padding:10px 34px 10px 38px; box-sizing:border-box;
  background:rgba(255,255,255,.75); border:1px solid rgba(172,148,118,.16);
  border-radius:14px; color:#352d26;
  font-size:13.5px; font-family:'Plus Jakarta Sans',sans-serif;
  outline:none; transition:all .25s var(--tx);
  box-shadow:0 2px 8px rgba(140,120,90,.05), inset 0 1px 0 rgba(255,255,255,.9);
}
.pc-search-input:focus {
  border-color:rgba(var(--mood-r),var(--mood-g),var(--mood-b),.35);
  background:#ffffff;
  box-shadow:0 0 0 3px rgba(var(--mood-r),var(--mood-g),var(--mood-b),.08), 0 2px 8px rgba(140,120,90,.06);
}
.pc-search-input::placeholder { color:var(--text-3); font-style:italic; }

/* Search loading bar */
.pc-search-loading-bar {
  height:2px; border-radius:2px; margin:0 4px 4px;
  background:linear-gradient(90deg, transparent, var(--mood-primary), transparent);
  background-size:200% 100%;
  animation:pc-search-shimmer 1.2s ease-in-out infinite;
}

.pc-my-status-row { display:flex; gap:6px; padding-bottom:8px; flex-wrap:wrap; }
.pc-status-chip {
  padding:5px 11px; border-radius:50px; font-size:11px; font-weight:600;
  cursor:pointer; border:1px solid transparent;
  transition:all .2s var(--tx); font-family:'Plus Jakarta Sans',sans-serif; opacity:.6;
}
.pc-status-chip:hover { opacity:.9; transform:translateY(-1px); }
.pc-status-chip.sel  { opacity:1; font-weight:800; }
.pc-status-chip.available { border-color:rgba(var(--mood-r),var(--mood-g),var(--mood-b),.28); color:rgb(var(--mood-r),var(--mood-g),var(--mood-b)); background:rgba(var(--mood-r),var(--mood-g),var(--mood-b),.08); }
.pc-status-chip.hard-day  { border-color:rgba(160,100,200,.28); color:rgba(148,88,188,1); background:rgba(160,100,200,.08); }
.pc-status-chip.dnd       { border-color:rgba(195,100,112,.28); color:rgba(185,90,105,1); background:rgba(195,100,112,.08); }
.pc-section-label { padding:10px 16px 5px; font-size:10px; font-weight:700; letter-spacing:.7px; text-transform:uppercase; color:var(--text-3); }

/* ── Friend list ──────────────────────────────────────────── */
.pc-list { flex:1; overflow-y:auto; }
.pc-list::-webkit-scrollbar { width:3px; }
.pc-list::-webkit-scrollbar-thumb { background:rgba(172,148,118,.15); border-radius:3px; }

.pc-friend-item {
  display:flex; align-items:center; gap:12px;
  padding:12px 16px; cursor:pointer;
  transition:background .2s var(--tx-smooth);
  position:relative; animation:pc-in .3s ease both;
}
.pc-friend-item:hover  { background:rgba(255,255,255,.55); }
.pc-friend-item.active { background:rgba(255,255,255,.8); }
.pc-friend-item.active::before {
  content:''; position:absolute; left:0; top:50%; transform:translateY(-50%);
  width:3px; height:52%; background:var(--mood-primary); border-radius:0 4px 4px 0;
  box-shadow:2px 0 8px var(--mood-glow);
}
.pc-friend-meta { flex:1; min-width:0; }
.pc-friend-name { font-size:14px; font-weight:700; display:block; color:#352d26; }
.pc-friend-preview {
  font-size:12px; color:var(--text-3); display:block;
  white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:170px;
}
.pc-friend-right { display:flex; flex-direction:column; align-items:flex-end; gap:4px; flex-shrink:0; }
.pc-friend-time  { font-size:10px; color:var(--text-3); }
.pc-unread-badge {
  min-width:18px; height:18px; border-radius:50%;
  background:var(--mood-primary); color:#ffffff; font-size:9px; font-weight:800;
  display:flex; align-items:center; justify-content:center; padding:0 4px;
  animation:pc-pop .3s var(--tx); box-shadow:0 2px 8px var(--mood-glow);
}
.pc-hd-badge { font-size:10px; color:rgba(148,88,188,1); font-weight:700; animation:pc-hd-pulse 2s ease-in-out infinite; }

/* ── Avatar ───────────────────────────────────────────────── */
.pc-avatar {
  width:42px; height:42px; border-radius:50%;
  display:flex; align-items:center; justify-content:center;
  font-size:20px; flex-shrink:0; position:relative;
  background:rgba(255,255,255,.9);
  border:1.5px solid rgba(172,148,118,.16);
  box-shadow:0 2px 8px rgba(140,120,90,.08);
  transition:transform .25s var(--tx);
}
.pc-avatar:hover { transform:scale(1.05); }
.pc-avatar.lg { width:52px; height:52px; font-size:24px; }
.pc-status-dot {
  position:absolute; bottom:1px; right:1px;
  width:11px; height:11px; border-radius:50%;
  border:2px solid #f0ebe0;
}
.pc-status-dot.online   { background:rgb(var(--mood-r),var(--mood-g),var(--mood-b)); animation:pc-pulse 2.5s ease-in-out infinite; }
.pc-status-dot.away     { background:#e5b84a; }
.pc-status-dot.hard-day { background:rgba(148,88,188,1); animation:pc-hd-pulse 2s ease-in-out infinite; }
.pc-status-dot.dnd      { background:rgba(185,90,105,1); }
.pc-status-dot.offline  { background:rgba(172,148,118,.28); }

/* ── Search results ───────────────────────────────────────── */
.pc-search-result {
  display:flex; align-items:center; gap:12px;
  padding:11px 16px; cursor:pointer; transition:background .15s;
  animation:pc-in .2s ease both;
}
.pc-search-result:hover { background:rgba(255,255,255,.5); }
.pc-result-meta { flex:1; min-width:0; }
.pc-result-name { font-size:14px; font-weight:700; color:#352d26; }
.pc-result-user { font-size:12px; color:var(--text-2); }
.pc-result-bio  { font-size:11px; color:var(--text-3); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:140px; }
.pc-add-btn {
  padding:5px 13px; border-radius:9px;
  border:1px solid rgba(var(--mood-r),var(--mood-g),var(--mood-b),.28);
  background:rgba(var(--mood-r),var(--mood-g),var(--mood-b),.07);
  color:rgb(var(--mood-r),var(--mood-g),var(--mood-b));
  font-size:11px; font-weight:700; cursor:pointer;
  font-family:'Plus Jakarta Sans',sans-serif; transition:all .2s var(--tx); flex-shrink:0;
}
.pc-add-btn:hover  { background:rgba(var(--mood-r),var(--mood-g),var(--mood-b),.16); transform:scale(1.04); box-shadow:0 2px 10px var(--mood-glow); }
.pc-add-btn.added  { background:rgba(var(--mood-r),var(--mood-g),var(--mood-b),.14); border-color:rgba(var(--mood-r),var(--mood-g),var(--mood-b),.4); }
.pc-msg-btn {
  padding:5px 13px; border-radius:9px;
  border:1px solid rgba(100,140,210,.28); background:rgba(100,140,210,.07);
  color:rgba(80,120,200,1); font-size:11px; font-weight:700; cursor:pointer;
  font-family:'Plus Jakarta Sans',sans-serif; transition:all .2s var(--tx); flex-shrink:0;
}
.pc-msg-btn:hover { background:rgba(100,140,210,.16); transform:scale(1.04); }

/* Search error / empty */
.pc-search-empty {
  padding:24px 20px; text-align:center;
  font-size:13px; color:var(--text-3); line-height:1.65;
}
.pc-search-empty span { font-size:30px; display:block; margin-bottom:10px; animation:pc-float 5s ease-in-out infinite; }
.pc-search-error {
  margin:8px 12px; padding:10px 14px; border-radius:12px;
  background:rgba(195,100,112,.05); border:1px solid rgba(195,100,112,.14);
  font-size:12px; color:rgba(185,85,100,.8); animation:pc-in .3s ease;
}

/* ── Right panel ──────────────────────────────────────────── */
.pc-right { flex:1; display:flex; flex-direction:column; height:100%; overflow:hidden; position:relative; }
.pc-chat-header {
  padding:14px 20px; border-bottom:1px solid rgba(172,148,118,.12);
  display:flex; align-items:center; gap:14px;
  background:rgba(255,255,255,.75);
  backdrop-filter:blur(20px); -webkit-backdrop-filter:blur(20px);
  flex-shrink:0;
  box-shadow:0 1px 0 rgba(255,255,255,.9), 0 2px 12px rgba(140,120,90,.05);
}
.pc-chat-header-info { flex:1; min-width:0; }
.pc-chat-name { font-size:15px; font-weight:800; color:#352d26; }
.pc-chat-sub  { font-size:12px; color:var(--text-2); display:flex; align-items:center; gap:6px; margin-top:2px; }
.pc-chat-actions { display:flex; gap:7px; }
.pc-icon-btn {
  width:35px; height:35px; border-radius:10px;
  background:rgba(255,255,255,.7); border:1px solid rgba(172,148,118,.14);
  display:flex; align-items:center; justify-content:center;
  cursor:pointer; font-size:15px; transition:all .22s var(--tx); color:var(--text-2);
  box-shadow:0 1px 4px rgba(140,120,90,.06);
}
.pc-icon-btn:hover { background:var(--mood-soft); border-color:var(--mood-border); color:var(--mood-primary); transform:scale(1.08); box-shadow:0 4px 14px var(--mood-glow); }
.pc-icon-btn.active { background:rgba(160,100,200,.08); border-color:rgba(160,100,200,.22); color:rgba(148,88,188,1); }

.pc-hard-day-banner {
  margin:10px 16px 0; padding:11px 14px; border-radius:13px;
  background:rgba(160,100,200,.06); border:1px solid rgba(160,100,200,.14);
  font-size:12.5px; color:rgba(148,88,188,.85); display:flex; align-items:center; gap:8px;
  animation:pc-in .4s var(--tx);
}
.pc-mood-shift-banner {
  padding:6px 20px; display:flex; align-items:center; gap:8px;
  font-size:12px; color:var(--text-3);
  border-bottom:1px solid rgba(172,148,118,.1); background:rgba(255,255,255,.4);
  animation:pc-fade .3s var(--tx);
}

/* ── Messages ─────────────────────────────────────────────── */
.pc-msg-list {
  flex:1; overflow-y:auto; padding:20px 20px 8px;
  display:flex; flex-direction:column; gap:4px; scroll-behavior:smooth;
  background:
    radial-gradient(ellipse 80% 50% at 50% 0%, rgba(255,255,255,.5) 0%, transparent 70%);
}
.pc-msg-list::-webkit-scrollbar { width:4px; }
.pc-msg-list::-webkit-scrollbar-thumb { background:rgba(172,148,118,.18); border-radius:4px; }
.pc-group       { display:flex; flex-direction:column; gap:3px; margin-bottom:6px; }
.pc-group.mine  { align-items:flex-end; }
.pc-group.theirs{ align-items:flex-start; }

.pc-bubble {
  max-width:68%; padding:11px 15px; border-radius:20px;
  font-size:14px; line-height:1.65; position:relative;
  animation:pc-send .28s var(--tx) both; word-break:break-word;
  font-family:'Plus Jakarta Sans',sans-serif;
}
.pc-bubble.mine {
  background:linear-gradient(135deg, rgba(var(--mood-r),var(--mood-g),var(--mood-b),.14), rgba(var(--mood-r),var(--mood-g),var(--mood-b),.08));
  border:1px solid rgba(var(--mood-r),var(--mood-g),var(--mood-b),.22);
  border-bottom-right-radius:5px; color:#2e2620;
  box-shadow:0 2px 12px rgba(var(--mood-r),var(--mood-g),var(--mood-b),.1), 0 1px 0 rgba(255,255,255,.6);
  transition:background .5s var(--tx-smooth),border-color .5s,box-shadow .3s;
}
.pc-bubble.theirs {
  background:#ffffff;
  border:1px solid rgba(172,148,118,.14);
  border-bottom-left-radius:5px; color:#352d26;
  box-shadow:0 2px 12px rgba(140,120,90,.08), 0 1px 0 rgba(255,255,255,.8);
}
.pc-bubble.mine:hover { box-shadow:0 4px 18px rgba(var(--mood-r),var(--mood-g),var(--mood-b),.18); }
.pc-bubble.mine.m-calm     { }
.pc-bubble.mine.m-hopeful  { background:linear-gradient(135deg,rgba(220,185,80,.12),rgba(220,185,80,.06)); border-color:rgba(220,185,80,.22); }
.pc-bubble.mine.m-anxious  { background:linear-gradient(135deg,rgba(100,140,210,.12),rgba(100,140,210,.06)); border-color:rgba(100,140,210,.22); }
.pc-bubble.mine.m-sad      { background:linear-gradient(135deg,rgba(160,100,200,.11),rgba(160,100,200,.06)); border-color:rgba(160,100,200,.2); }
.pc-bubble.mine.m-tired    { background:linear-gradient(135deg,rgba(148,163,184,.1),rgba(148,163,184,.05)); border-color:rgba(148,163,184,.18); }
.pc-bubble.mine.m-grateful { background:linear-gradient(135deg,rgba(215,140,80,.12),rgba(215,140,80,.06)); border-color:rgba(215,140,80,.2); }
.pc-bubble.theirs.m-hard-day { border-color:rgba(160,100,200,.16); background:rgba(160,100,200,.04); }
.pc-mood-tag { display:inline-flex; align-items:center; gap:3px; font-size:10px; color:var(--text-3); font-weight:600; margin-top:3px; padding:0 4px; }

/* ── Message status ───────────────────────────────────────── */
.pc-msg-status { display:inline-flex; align-items:center; gap:4px; font-size:10px; margin-top:3px; height:14px; }
.pc-msg-status-icon { display:inline-flex; align-items:center; justify-content:center; animation:pc-status-in .2s var(--tx) both; }
.pc-msg-status.sending .pc-msg-status-icon::before { content:''; width:6px; height:6px; border-radius:50%; background:var(--text-3); display:block; animation:pc-sending-pulse 1.2s ease-in-out infinite; }
.pc-msg-status.sent { color:rgba(53,45,38,.32); }
.pc-msg-status.sent .pc-msg-status-icon::before { content:'✓'; font-size:11px; }
.pc-msg-status.read { color:var(--mood-primary); }
.pc-msg-status.read .pc-msg-status-icon::before { content:'✓✓'; font-size:10px; letter-spacing:-1px; }
.pc-msg-status.failed { color:rgba(185,85,100,.75); }
.pc-msg-status.failed .pc-msg-status-icon::before { content:'!'; font-size:11px; font-weight:900; }
.pc-bubble.status-failed { animation:pc-fail .4s var(--tx); border-color:rgba(185,85,100,.25); }
.pc-retry-btn {
  font-size:10px; padding:2px 8px; border-radius:50px; cursor:pointer;
  background:rgba(185,85,100,.08); border:1px solid rgba(185,85,100,.2);
  color:rgba(185,85,100,.85); font-family:'Plus Jakarta Sans',sans-serif;
  transition:all .18s var(--tx); font-weight:600;
}
.pc-retry-btn:hover { background:rgba(185,85,100,.16); transform:scale(1.04); }

/* ── Deleted message ──────────────────────────────────────── */
.pc-bubble.deleted {
  opacity:.45; font-style:italic; color:var(--text-3) !important;
  border-style:dashed !important; background:transparent !important;
  box-shadow:none !important;
}

/* ── Context menu ─────────────────────────────────────────── */
.pc-ctx-menu {
  position:fixed; z-index:1000;
  background:rgba(255,253,248,.98);
  border:1px solid rgba(172,148,118,.16);
  border-radius:16px; padding:6px; min-width:150px;
  box-shadow:0 8px 32px rgba(140,120,90,.18), 0 2px 8px rgba(140,120,90,.08);
  animation:pc-pop .18s var(--tx);
}
.pc-ctx-item {
  display:flex; align-items:center; gap:9px;
  padding:9px 13px; border-radius:10px; cursor:pointer;
  font-size:13px; font-weight:600; color:var(--text-2);
  font-family:'Plus Jakarta Sans',sans-serif; transition:background .15s; user-select:none;
}
.pc-ctx-item:hover { background:rgba(172,148,118,.1); color:#352d26; }
.pc-ctx-item.danger { color:rgba(185,85,100,.85); }
.pc-ctx-item.danger:hover { background:rgba(185,85,100,.08); color:rgba(175,75,90,1); }

/* ── Reply strip ──────────────────────────────────────────── */
.pc-reply-strip {
  display:flex; align-items:center; gap:10px;
  padding:8px 12px; margin:0 0 6px;
  background:rgba(255,255,255,.6); border-left:3px solid var(--mood-primary);
  border-radius:0 12px 12px 0; animation:pc-in .2s var(--tx);
  box-shadow:0 2px 8px rgba(140,120,90,.06);
}
.pc-reply-strip-label { font-size:11px; font-weight:700; color:var(--mood-text); margin-bottom:2px; }
.pc-reply-strip-text { font-size:12px; color:var(--text-2); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.pc-reply-strip-cancel {
  background:none; border:none; cursor:pointer; color:var(--text-3);
  font-size:20px; line-height:1; padding:0 2px; flex-shrink:0;
  transition:color .15s; margin-left:auto;
}
.pc-reply-strip-cancel:hover { color:var(--text-2); }

/* ── In-bubble reply quote ────────────────────────────────── */
.pc-reply-quote {
  padding:7px 10px; margin-bottom:7px;
  background:rgba(172,148,118,.1); border-left:3px solid var(--mood-primary);
  border-radius:0 9px 9px 0; cursor:default; max-width:100%; overflow:hidden;
}
.pc-reply-quote-name { font-size:11px; font-weight:700; color:var(--mood-text); margin-bottom:2px; }
.pc-reply-quote-text { font-size:12px; color:var(--text-2); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }

/* ── Special message types ────────────────────────────────── */
.pc-affirmation-bubble {
  max-width:78%; border-radius:22px; overflow:hidden;
  animation:pc-send .35s var(--tx) both;
  background:linear-gradient(135deg, rgba(var(--mood-r),var(--mood-g),var(--mood-b),.08), rgba(215,190,150,.1));
  border:1px solid rgba(var(--mood-r),var(--mood-g),var(--mood-b),.2);
  box-shadow:0 4px 20px rgba(var(--mood-r),var(--mood-g),var(--mood-b),.1);
  position:relative;
}
.pc-affirmation-bubble::before {
  content:''; position:absolute; inset:0;
  background:linear-gradient(135deg, rgba(255,255,255,.5), transparent 55%, rgba(215,185,145,.06));
  pointer-events:none;
}
.pc-affirmation-inner { padding:24px 22px 18px; text-align:center; position:relative; z-index:1; }
.pc-aff-emoji  { font-size:42px; display:block; margin-bottom:13px; animation:pc-pop .4s var(--tx); }
.pc-aff-text   { font-size:14px; line-height:1.72; font-style:italic; color:#3a3028; font-family:'Fraunces',serif; }
.pc-aff-badge  { margin-top:13px; font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:.6px; color:var(--mood-text); opacity:.55; }
.pc-hug-bubble { font-size:54px; padding:4px 8px; text-align:center; animation:pc-hug .68s var(--tx) both; cursor:default; line-height:1; }

/* ── Voice note bubble ────────────────────────────────────── */
.pc-voice-bubble {
  display:flex; align-items:center; gap:10px;
  padding:10px 14px; border-radius:20px; max-width:300px;
  animation:pc-send .28s var(--tx) both; cursor:default;
}
.pc-voice-bubble.mine {
  background:linear-gradient(135deg,rgba(var(--mood-r),var(--mood-g),var(--mood-b),.14),rgba(var(--mood-r),var(--mood-g),var(--mood-b),.08));
  border:1px solid rgba(var(--mood-r),var(--mood-g),var(--mood-b),.22);
  border-bottom-right-radius:5px;
}
.pc-voice-bubble.theirs {
  background:#ffffff; border:1px solid rgba(172,148,118,.14);
  border-bottom-left-radius:5px;
  box-shadow:0 2px 12px rgba(140,120,90,.08);
}
.pc-voice-bubble audio { width:180px; height:32px; outline:none; }
.pc-rec-btn {
  padding:6px 12px; border-radius:9px;
  border:1px solid rgba(185,85,100,.28); background:rgba(185,85,100,.07);
  color:rgba(175,75,90,.85); font-size:12px; font-weight:600; cursor:pointer;
  font-family:'Plus Jakarta Sans',sans-serif; display:flex; align-items:center; gap:5px;
  transition:all .2s var(--tx); box-shadow:0 1px 3px rgba(140,120,90,.06);
}
.pc-rec-btn:hover { border-color:rgba(185,85,100,.45); background:rgba(185,85,100,.14); transform:translateY(-1px); }
.pc-rec-btn.recording {
  background:rgba(185,85,100,.15); border-color:rgba(185,85,100,.5);
  color:rgba(185,60,80,1); animation:pc-hd-pulse 1s ease-in-out infinite;
}

.pc-system-msg {
  text-align:center; padding:16px 20px;
  background:rgba(255,255,255,.65); border:1px solid rgba(172,148,118,.12);
  border-radius:18px; margin:8px 0;
  font-size:13px; color:var(--text-2);
  display:flex; flex-direction:column; align-items:center; gap:10px;
  animation:pc-fade .7s ease both;
  box-shadow:0 2px 12px rgba(140,120,90,.06);
}
.pc-sys-icon { font-size:24px; animation:pc-float 4s ease-in-out infinite; }
.pc-sys-text { line-height:1.6; max-width:340px; }
.pc-sys-actions { display:flex; gap:8px; }
.pc-sys-btn {
  padding:8px 18px; border-radius:50px;
  border:1px solid var(--mood-border); background:var(--mood-soft);
  color:var(--mood-primary); font-size:12px; font-weight:700; cursor:pointer;
  font-family:'Plus Jakarta Sans',sans-serif; transition:all .22s var(--tx);
}
.pc-sys-btn:hover { background:rgba(var(--mood-r),var(--mood-g),var(--mood-b),.16); transform:scale(1.04); box-shadow:0 4px 14px var(--mood-glow); }
.pc-sys-btn.ghost { border-color:rgba(172,148,118,.2); background:transparent; color:var(--text-2); }
.pc-sys-btn.ghost:hover { background:rgba(172,148,118,.08); }

.pc-date-sep { text-align:center; font-size:11px; color:var(--text-3); font-weight:600; padding:6px 0 2px; letter-spacing:.3px; }

/* ── Typing indicator ─────────────────────────────────────── */
.pc-typing-wrap {
  display:flex; align-items:flex-end; gap:10px; padding:2px 0;
  animation:pc-typing-slide .28s var(--tx) both;
}
.pc-typing-container { display:flex; flex-direction:column; gap:4px; }
.pc-typing-label { font-size:11px; color:var(--text-3); font-style:italic; font-weight:500; padding-left:4px; animation:pc-fade .3s ease both; font-family:'Fraunces',serif; }
.pc-typing-bubble {
  padding:12px 16px; border-radius:20px; border-bottom-left-radius:5px;
  background:#ffffff; border:1px solid rgba(172,148,118,.14);
  display:flex; align-items:center; gap:6px;
  box-shadow:0 2px 12px rgba(140,120,90,.08);
}
.pc-typing-dot { width:7px; height:7px; border-radius:50%; background:rgba(172,148,118,.45); }
.pc-typing-dot:nth-child(1) { animation:pc-dot-wave 1.4s ease-in-out infinite; }
.pc-typing-dot:nth-child(2) { animation:pc-dot-wave 1.4s ease-in-out .18s infinite; }
.pc-typing-dot:nth-child(3) { animation:pc-dot-wave 1.4s ease-in-out .36s infinite; }

.pc-msg-footer { display:flex; align-items:center; gap:8px; padding:0 4px; margin-top:2px; flex-wrap:wrap; }
.pc-msg-time   { font-size:10px; color:var(--text-3); }

/* ── Quick replies ────────────────────────────────────────── */
.pc-quick-wrap { display:flex; gap:7px; padding:8px 16px 4px; overflow-x:auto; scrollbar-width:none; flex-shrink:0; }
.pc-quick-wrap::-webkit-scrollbar { display:none; }
.pc-quick-pill {
  padding:6px 14px; border-radius:50px;
  border:1px solid rgba(172,148,118,.18);
  background:rgba(255,255,255,.7); color:var(--text-2);
  font-size:12px; font-weight:500; cursor:pointer; white-space:nowrap;
  font-family:'Plus Jakarta Sans',sans-serif; transition:all .2s var(--tx); flex-shrink:0;
  box-shadow:0 1px 4px rgba(140,120,90,.06);
}
.pc-quick-pill:hover { border-color:var(--mood-border); color:var(--mood-primary); background:#ffffff; transform:translateY(-2px); box-shadow:0 4px 12px var(--mood-glow); }

/* ── Input area ───────────────────────────────────────────── */
.pc-input-area {
  padding:8px 16px 18px;
  border-top:1px solid rgba(172,148,118,.12);
  background:rgba(255,255,255,.72);
  backdrop-filter:blur(16px); -webkit-backdrop-filter:blur(16px);
  flex-shrink:0;
}
.pc-input-tools { display:flex; gap:6px; margin-bottom:8px; align-items:center; }
.pc-tool-btn {
  padding:6px 12px; border-radius:9px;
  border:1px solid rgba(172,148,118,.16); background:rgba(255,255,255,.75);
  color:var(--text-2); font-size:12px; font-weight:600; cursor:pointer;
  font-family:'Plus Jakarta Sans',sans-serif; display:flex; align-items:center; gap:5px;
  transition:all .2s var(--tx); box-shadow:0 1px 3px rgba(140,120,90,.06);
}
.pc-tool-btn:hover { border-color:var(--mood-border); color:var(--mood-primary); background:#ffffff; transform:translateY(-1px); box-shadow:0 4px 12px var(--mood-glow); }
.pc-input-row { display:flex; align-items:flex-end; gap:10px; }
.pc-input-box {
  flex:1; padding:13px 16px; border-radius:18px;
  background:rgba(255,255,255,.85);
  border:1px solid rgba(172,148,118,.18);
  color:#352d26; font-size:14px; font-family:'Plus Jakarta Sans',sans-serif;
  outline:none; resize:none; min-height:46px; max-height:120px;
  transition:all .25s var(--tx); box-sizing:border-box; line-height:1.55;
  box-shadow:0 2px 8px rgba(140,120,90,.06), inset 0 1px 0 rgba(255,255,255,.9);
}
.pc-input-box:focus {
  border-color:rgba(var(--mood-r),var(--mood-g),var(--mood-b),.35);
  background:#ffffff;
  box-shadow:0 0 0 3px rgba(var(--mood-r),var(--mood-g),var(--mood-b),.08), 0 2px 8px rgba(140,120,90,.06);
}
.pc-input-box::placeholder { color:var(--text-3); font-style:italic; }
.pc-send-btn {
  width:46px; height:46px; border-radius:15px; border:none;
  background:linear-gradient(145deg, rgb(var(--mood-r),var(--mood-g),var(--mood-b)), rgba(var(--mood-r),var(--mood-g),var(--mood-b),.82));
  color:#ffffff; font-size:19px; cursor:pointer;
  display:flex; align-items:center; justify-content:center;
  transition:all .22s var(--tx); flex-shrink:0;
  box-shadow:0 4px 18px var(--mood-glow);
}
.pc-send-btn:hover:not(:disabled) { transform:scale(1.1) translateY(-2px); box-shadow:0 8px 26px var(--mood-glow); }
.pc-send-btn:active:not(:disabled) { transform:scale(.97); }
.pc-send-btn:disabled { opacity:.35; cursor:not-allowed; box-shadow:none; }
.pc-mood-indicator {
  padding:5px 12px; border-radius:50px; font-size:12px; font-weight:600;
  display:flex; align-items:center; gap:5px; cursor:pointer; transition:all .2s var(--tx);
  border:1px solid rgba(172,148,118,.16); background:rgba(255,255,255,.7); color:var(--text-2); margin-left:auto;
}
.pc-mood-indicator:hover { border-color:var(--mood-border); box-shadow:0 2px 10px var(--mood-glow); }

/* ── Empty state ──────────────────────────────────────────── */
.pc-empty {
  flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
  gap:16px; padding:40px; text-align:center;
  background:rgba(255,255,255,.15);
}
.pc-empty-icon  { font-size:64px; animation:pc-float 5s ease-in-out infinite; }
.pc-empty-title { font-size:22px; font-weight:600; color:#352d26; font-family:'Fraunces',serif; }
.pc-empty-sub   { font-size:14px; color:var(--text-2); line-height:1.72; max-width:340px; }
.pc-empty-features { display:flex; flex-direction:column; gap:8px; margin-top:10px; max-width:300px; }
.pc-empty-feat {
  display:flex; align-items:center; gap:12px; padding:11px 16px; border-radius:16px;
  background:rgba(255,255,255,.65); border:1px solid rgba(172,148,118,.12);
  font-size:13px; color:var(--text-2); text-align:left;
  animation:pc-up .5s ease both; transition:all .2s var(--tx);
  box-shadow:0 2px 8px rgba(140,120,90,.06);
}
.pc-empty-feat:hover { background:rgba(255,255,255,.9); border-color:var(--mood-border); transform:translateX(3px); }

/* ── Overlays ─────────────────────────────────────────────── */
.pc-overlay {
  position:fixed; inset:0; z-index:500;
  background:rgba(240,235,224,.75);
  backdrop-filter:blur(24px) saturate(1.4);
  -webkit-backdrop-filter:blur(24px) saturate(1.4);
  display:flex; align-items:center; justify-content:center;
  animation:pc-fade .24s ease;
}
.pc-gateway-card {
  background:rgba(255,253,248,.98);
  border:1px solid rgba(172,148,118,.16);
  border-radius:30px; padding:40px 42px; max-width:460px; width:92%; text-align:center;
  box-shadow:0 28px 75px rgba(140,120,90,.18), 0 8px 24px rgba(140,120,90,.1);
  animation:pc-slide-up .4s var(--tx);
}
.pc-gateway-pre   { font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:.7px; color:var(--mood-primary); margin-bottom:8px; }
.pc-gateway-title { font-size:23px; font-weight:500; margin-bottom:8px; font-family:'Fraunces',serif; color:#352d26; }
.pc-gateway-sub   { font-size:14px; color:var(--text-2); margin-bottom:28px; line-height:1.68; }
.pc-mood-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:9px; margin-bottom:22px; }
.pc-mood-btn {
  padding:17px 8px; border-radius:17px;
  border:1px solid rgba(172,148,118,.16);
  background:rgba(255,255,255,.75);
  cursor:pointer; display:flex; flex-direction:column; align-items:center; gap:7px;
  font-family:'Plus Jakarta Sans',sans-serif; transition:all .22s var(--tx);
  box-shadow:0 2px 8px rgba(140,120,90,.06);
}
.pc-mood-btn:hover { transform:translateY(-4px); border-color:var(--mood-border); background:#ffffff; box-shadow:0 8px 24px var(--mood-glow); }
.pc-mood-btn.sel  { border-color:var(--mood-border); background:rgba(var(--mood-r),var(--mood-g),var(--mood-b),.1); box-shadow:0 4px 18px var(--mood-glow); }
.pc-mood-emoji { font-size:30px; display:block; }
.pc-mood-label { font-size:11px; font-weight:700; color:var(--text-2); }
.pc-support-list { display:flex; flex-direction:column; gap:8px; margin-bottom:24px; text-align:left; }
.pc-support-btn {
  padding:15px 18px; border-radius:15px;
  border:1px solid rgba(172,148,118,.16);
  background:rgba(255,255,255,.75);
  cursor:pointer; font-family:'Plus Jakarta Sans',sans-serif;
  transition:all .2s var(--tx); display:flex; align-items:center; gap:13px;
  color:var(--text-2); font-size:14px;
  box-shadow:0 2px 8px rgba(140,120,90,.05);
}
.pc-support-btn:hover { background:#ffffff; border-color:var(--mood-border); transform:translateX(3px); box-shadow:0 4px 16px var(--mood-glow); }
.pc-support-btn.sel   { background:rgba(var(--mood-r),var(--mood-g),var(--mood-b),.09); border-color:var(--mood-border); color:var(--mood-primary); box-shadow:0 4px 16px var(--mood-glow); }
.pc-support-icon { font-size:22px; flex-shrink:0; }
.pc-support-desc { font-size:11px; color:var(--text-3); margin-top:2px; }
.pc-gateway-btn {
  width:100%; padding:14px; border-radius:15px; border:none;
  background:linear-gradient(135deg, rgb(var(--mood-r),var(--mood-g),var(--mood-b)), rgba(var(--mood-r),var(--mood-g),var(--mood-b),.82));
  color:#ffffff; font-size:15px; font-weight:700; cursor:pointer;
  font-family:'Plus Jakarta Sans',sans-serif; transition:all .22s var(--tx);
  box-shadow:0 6px 24px var(--mood-glow);
}
.pc-gateway-btn:hover:not(:disabled) { transform:translateY(-2px); box-shadow:0 10px 30px var(--mood-glow); }
.pc-gateway-btn:disabled { opacity:.38; cursor:not-allowed; }
.pc-gateway-skip { margin-top:14px; font-size:12px; color:var(--text-3); cursor:pointer; transition:color .2s; }
.pc-gateway-skip:hover { color:var(--text-2); }
.pc-gateway-step-dots { display:flex; gap:6px; justify-content:center; margin-bottom:24px; }
.pc-step-dot { width:7px; height:7px; border-radius:50%; background:rgba(172,148,118,.2); transition:all .35s var(--tx); }
.pc-step-dot.active { background:var(--mood-primary); width:24px; box-shadow:0 0 8px var(--mood-glow); }

/* ── Affirmation drawer ───────────────────────────────────── */
.pc-aff-drawer {
  position:absolute; bottom:0; left:0; right:0; z-index:300;
  background:rgba(255,253,248,.97);
  border-top:1px solid rgba(172,148,118,.14);
  border-radius:22px 22px 0 0; padding:18px 0 26px;
  animation:pc-slide-up .3s var(--tx);
  max-height:65%; overflow:hidden; display:flex; flex-direction:column;
  box-shadow:0 -8px 32px rgba(140,120,90,.1);
}
.pc-aff-drawer-handle { width:38px; height:4px; border-radius:2px; background:rgba(172,148,118,.2); margin:0 auto 14px; }
.pc-aff-drawer-title { padding:0 18px 12px; font-size:12px; font-weight:700; color:var(--text-3); text-transform:uppercase; letter-spacing:.6px; }
.pc-aff-grid { padding:0 14px; display:grid; grid-template-columns:repeat(2,1fr); gap:10px; overflow-y:auto; }
.pc-aff-grid::-webkit-scrollbar { display:none; }
.pc-aff-option {
  padding:18px 14px; border-radius:18px;
  background:rgba(var(--mood-r),var(--mood-g),var(--mood-b),.07);
  border:1px solid rgba(var(--mood-r),var(--mood-g),var(--mood-b),.16);
  cursor:pointer; text-align:center; transition:all .22s var(--tx);
}
.pc-aff-option:hover { background:rgba(var(--mood-r),var(--mood-g),var(--mood-b),.13); transform:scale(1.03) translateY(-2px); box-shadow:0 8px 20px var(--mood-glow); }
.pc-aff-opt-emoji { font-size:32px; display:block; margin-bottom:8px; }
.pc-aff-opt-text  { font-size:11.5px; color:var(--text-2); line-height:1.55; font-family:'Fraunces',serif; font-style:italic; }

/* ── Breathing card ───────────────────────────────────────── */
.pc-breathing-card {
  background:rgba(255,253,248,.99);
  border:1px solid rgba(var(--mood-r),var(--mood-g),var(--mood-b),.18);
  border-radius:30px; padding:50px 54px; max-width:380px; width:92%; text-align:center;
  box-shadow:0 30px 75px rgba(140,120,90,.18), 0 0 50px var(--mood-glow);
  animation:pc-slide-up .42s var(--tx);
}
.pc-breath-label { font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:.9px; color:var(--mood-primary); margin-bottom:10px; }
.pc-breath-title { font-size:23px; font-weight:500; margin-bottom:8px; font-family:'Fraunces',serif; color:#352d26; }
.pc-breath-sub   { font-size:14px; color:var(--text-2); margin-bottom:34px; line-height:1.65; }
.pc-breath-orb {
  width:115px; height:115px; border-radius:50%;
  background:radial-gradient(circle, rgba(var(--mood-r),var(--mood-g),var(--mood-b),.22), rgba(var(--mood-r),var(--mood-g),var(--mood-b),.04));
  border:2px solid rgba(var(--mood-r),var(--mood-g),var(--mood-b),.25);
  margin:0 auto 18px;
  display:flex; align-items:center; justify-content:center; font-size:46px;
  box-shadow:0 0 30px var(--mood-glow);
}
.pc-breath-orb.phase-in  { animation:pc-breath-in 4s ease-in-out forwards; }
.pc-breath-orb.phase-out { animation:pc-breath-out 4s ease-in-out forwards; }
.pc-breath-instruction { font-size:18px; font-weight:500; color:var(--mood-primary); margin-bottom:28px; min-height:28px; font-family:'Fraunces',serif; }
.pc-breath-skip {
  width:100%; padding:13px; border-radius:15px;
  border:1px solid rgba(172,148,118,.2); background:rgba(255,255,255,.8);
  color:var(--text-2); font-size:14px; font-weight:600; cursor:pointer;
  font-family:'Plus Jakarta Sans',sans-serif; transition:all .22s var(--tx);
}
.pc-breath-skip:hover { border-color:var(--mood-border); color:var(--mood-primary); transform:translateY(-1px); background:#ffffff; }

/* ── Crisis box ───────────────────────────────────────────── */
.pc-crisis-box { margin:8px 12px 0; padding:16px; border-radius:17px; background:rgba(185,85,100,.04); border:1px solid rgba(185,85,100,.14); animation:pc-in .3s ease; }
.pc-crisis-title { font-size:12px; font-weight:700; color:rgba(185,85,100,.85); display:flex; align-items:center; gap:7px; margin-bottom:10px; }
.pc-crisis-resource { display:flex; justify-content:space-between; align-items:center; padding:9px 10px; border-radius:10px; background:rgba(185,85,100,.04); border:1px solid rgba(185,85,100,.1); margin-bottom:6px; font-size:12px; color:rgba(175,75,90,.75); cursor:pointer; transition:all .18s var(--tx); }
.pc-crisis-resource:hover { background:rgba(185,85,100,.1); transform:translateX(2px); }
.pc-crisis-close { margin-top:10px; font-size:11px; color:var(--text-3); cursor:pointer; text-align:right; transition:color .2s; }
.pc-crisis-close:hover { color:var(--text-2); }

/* ── Sanctuary mode ───────────────────────────────────────── */
.pc-sanctuary-overlay { position:fixed; inset:0; z-index:400; background:rgba(240,235,224,.94); pointer-events:none; animation:pc-fade .45s ease; }
.pc-sanctuary-bar { position:fixed; top:0; left:0; right:0; z-index:401; background:rgba(248,244,236,.97); border-bottom:1px solid rgba(160,100,200,.14); padding:0 20px; height:50px; display:flex; align-items:center; justify-content:space-between; pointer-events:all; animation:pc-in .32s ease; backdrop-filter:blur(20px); }
.pc-sanctuary-label { font-size:12px; font-weight:700; color:rgba(148,88,188,.75); display:flex; align-items:center; gap:8px; font-family:'Fraunces',serif; font-style:italic; }
.pc-sanctuary-exit { padding:5px 14px; border-radius:9px; border:1px solid rgba(160,100,200,.22); background:rgba(160,100,200,.07); color:rgba(148,88,188,.75); font-size:12px; font-weight:700; cursor:pointer; font-family:'Plus Jakarta Sans',sans-serif; transition:all .18s var(--tx); }
.pc-sanctuary-exit:hover { background:rgba(160,100,200,.14); }

/* ── Friend request notification ─────────────────────────── */
.pc-fr-notif { display:flex; align-items:center; gap:10px; padding:10px 14px; margin:6px 12px; background:var(--mood-soft); border:1px solid var(--mood-border); border-radius:13px; font-size:12px; color:var(--text-2); animation:pc-in .3s ease; }
.pc-fr-notif-actions { display:flex; gap:6px; margin-left:auto; }
.pc-fr-accept,.pc-fr-decline { padding:4px 10px; border-radius:8px; font-size:11px; font-weight:700; cursor:pointer; font-family:'Plus Jakarta Sans',sans-serif; transition:all .18s; border:1px solid; }
.pc-fr-accept  { border-color:rgba(var(--mood-r),var(--mood-g),var(--mood-b),.3); background:rgba(var(--mood-r),var(--mood-g),var(--mood-b),.09); color:rgb(var(--mood-r),var(--mood-g),var(--mood-b)); }
.pc-fr-accept:hover  { background:rgba(var(--mood-r),var(--mood-g),var(--mood-b),.18); }
.pc-fr-decline { border-color:rgba(172,148,118,.2); background:transparent; color:var(--text-3); }
.pc-fr-decline:hover { background:rgba(172,148,118,.1); }

/* ── Misc ─────────────────────────────────────────────────── */
.pc-divider  { height:1px; background:rgba(172,148,118,.12); margin:6px 0; }
.pc-spinner  { width:18px; height:18px; border-radius:50%; border:2px solid rgba(172,148,118,.18); border-top-color:var(--mood-primary); animation:pc-spin .7s linear infinite; display:inline-block; }
.pc-no-friends { padding:28px 20px; text-align:center; font-size:13px; color:var(--text-3); line-height:1.7; }
.pc-no-friends span { font-size:34px; display:block; margin-bottom:12px; animation:pc-float 5s ease-in-out infinite; }

@media (max-width:768px) {
  .pc-left { width:100%; min-width:unset; border-right:none; }
  .pc-right { display:none; }
  .pc-body { flex-direction:column; }
}
`;
document.head.appendChild(_pcStyle);

// ═══════════════════════════════════════════════════════════════════════════════
// CONSTANTS & CONFIG
// ═══════════════════════════════════════════════════════════════════════════════

const STORAGE_KEY = 'pc_messages_v1';
const FRIENDS_KEY = 'pc_friends_v1';
const STATUS_KEY  = 'pc_status_v1';

const MOODS = [
  { id: 'calm',     emoji: '😌', label: 'Calm',      color: 'rgba(0,229,160,.8)',   rgb: '0,229,160' },
  { id: 'anxious',  emoji: '😰', label: 'Anxious',   color: 'rgba(61,158,255,.8)',  rgb: '61,158,255' },
  { id: 'sad',      emoji: '😢', label: 'Sad',       color: 'rgba(177,111,255,.8)', rgb: '177,111,255' },
  { id: 'hopeful',  emoji: '🌱', label: 'Hopeful',   color: 'rgba(255,208,96,.8)',  rgb: '255,208,96' },
  { id: 'tired',    emoji: '😴', label: 'Tired',     color: 'rgba(148,163,184,.8)', rgb: '148,163,184' },
  { id: 'grateful', emoji: '🙏', label: 'Grateful',  color: 'rgba(251,146,60,.8)',  rgb: '251,146,60' },
];

const SUPPORT_TYPES = [
  { id: 'vent',   icon: '💭', label: 'I just need to vent',    desc: 'Please listen — no advice needed' },
  { id: 'advice', icon: '🧭', label: "I'd love some guidance", desc: 'Open to suggestions and perspectives' },
  { id: 'chat',   icon: '☕', label: 'Just checking in',       desc: 'Casual conversation, no agenda' },
  { id: 'silent', icon: '🤫', label: 'Comfortable silence',    desc: 'Just knowing someone is there helps' },
];

const AFFIRMATIONS = [
  { id: 'a1', emoji: '🦁', text: 'You are braver than you believe, and stronger than you seem.' },
  { id: 'a2', emoji: '💚', text: 'Your feelings are valid. You never have to explain yourself to me.' },
  { id: 'a3', emoji: '🌱', text: 'One small step at a time. You\'re doing better than you think.' },
  { id: 'a4', emoji: '🤗', text: 'It\'s okay to not be okay. I\'m right here with you.' },
  { id: 'a5', emoji: '✨', text: 'You matter more than you know. I\'m glad you\'re here.' },
  { id: 'a6', emoji: '🌅', text: 'This moment will pass. You\'ve gotten through hard things before.' },
  { id: 'a7', emoji: '🌙', text: 'Rest is not giving up — it\'s gathering the strength to go on.' },
  { id: 'a8', emoji: '💫', text: 'Healing isn\'t linear. Every single day is its own quiet victory.' },
];

const QUICK_REPLIES = [
  "I'm here for you 💚",
  "That sounds really hard. I'm listening.",
  "You're not alone in this.",
  "Take all the time you need.",
  "Want to talk more about it?",
  "Sending you a big hug 🤗",
];

// DEMO_USERS — kept ONLY for mock auto-reply simulation.
// These are NOT searched anymore. Real search goes to MongoDB via backend API.
const DEMO_USERS_MOCK = [
  'serene_jay', 'gentle_river', 'starlight_sam', 'quiet_oak',
  'brave_dawn', 'moonbeam_alex', 'warm_ember', 'silver_cloud',
  'lotus_rose', 'steady_pine',
];

const MOCK_RESPONSES = {
  calm:     ["I'm here with you. Take all the time you need. 💚", "That makes so much sense. How long have you been feeling this way?", "I really appreciate you opening up to me. You're safe here.", "Whatever you're going through, I'll listen without judgement."],
  hopeful:  ["That's beautiful! What's been helping you feel more hopeful lately?", "Love seeing your growth. You've come so far. 🌱", "Hold onto that feeling — it's real and it's yours.", "You're inspiring me just by sharing this. Thank you."],
  anxious:  ["I know that feeling too well. One breath at a time, okay?", "Your feelings are real and they make sense. I'm not going anywhere.", "Have you tried grounding yourself? 5 things you can see right now?", "Let's take it slow together. What feels the most pressing right now?"],
  sad:      ["I'm so glad you reached out. That took courage. 💜", "Grief and sadness are forms of love. You're allowed to feel this.", "I'll sit in this with you. You don't have to carry it alone.", "What would help right now — talking, or just knowing someone is here?"],
  tired:    ["Rest is not weakness. You're doing so much already.", "Your body is asking you to slow down — that's wisdom, not defeat.", "What would feel most nurturing for yourself right now?", "I'm here. You don't have to perform okayness for me. 💚"],
  grateful: ["That gratitude is contagious ✨ Thank you for sharing this.", "Beautiful. What small thing made you feel this today?", "I love that about you — you find the light even in hard places.", "Your perspective lifts me up too. Grateful for you."],
};

const TYPING_PHRASES = [
  (name) => `${name} is typing…`,
  (name) => `${name} is gathering their thoughts…`,
  (name) => `${name} is taking a moment…`,
  (name) => `${name} is composing something thoughtful…`,
  (name) => `${name} is here with you…`,
];

const MOOD_CSS_VARS = {
  calm: '0, 229, 160', anxious: '61, 158, 255',
  sad: '177, 111, 255', hopeful: '255, 208, 96',
  tired: '148, 163, 184', grateful: '251, 146, 60',
};

// ═══════════════════════════════════════════════════════════════════════════════
// UTILITIES
// ═══════════════════════════════════════════════════════════════════════════════

const getChatId        = (a, b) => [a, b].sort().join('||');
const loadAllChats     = ()    => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch { return {}; } };
const saveChat         = (chatId, msgs) => { const all = loadAllChats(); all[chatId] = msgs; localStorage.setItem(STORAGE_KEY, JSON.stringify(all)); };
const loadFriends      = (u)   => { try { return JSON.parse(localStorage.getItem(`${FRIENDS_KEY}_${u}`) || '[]'); } catch { return []; } };
const persistFriends   = (u, f) => localStorage.setItem(`${FRIENDS_KEY}_${u}`, JSON.stringify(f));
const loadStatus       = (u)   => { try { return localStorage.getItem(`${STATUS_KEY}_${u}`) || 'available'; } catch { return 'available'; } };
const saveStatus       = (u, s) => localStorage.setItem(`${STATUS_KEY}_${u}`, s);
const getMoodById      = (id)  => MOODS.find(m => m.id === id) || MOODS[0];
const uid              = ()    => Math.random().toString(36).slice(2, 10);

const fmtTime = (ts) => {
  const d = new Date(ts), now = new Date();
  if (now - d < 60000) return 'Just now';
  if (now - d < 3600000) return `${Math.floor((now - d) / 60000)}m ago`;
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (now - d < 86400000 * 2) return 'Yesterday';
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
};
const fmtFull = (ts) => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const fmtDate = (ts) => {
  const d = new Date(ts), now = new Date();
  if (d.toDateString() === now.toDateString()) return 'Today';
  if (now - d < 86400000 * 2) return 'Yesterday';
  return d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
};

// ═══════════════════════════════════════════════════════════════════════════════
// SUB-COMPONENTS
// ═══════════════════════════════════════════════════════════════════════════════

const Avatar = ({ user, size = 'md', showDot = true }) => (
  <div className={`pc-avatar${size === 'lg' ? ' lg' : ''}`}>
    <span>{user.avatar || '🌿'}</span>
    {showDot && <div className={`pc-status-dot ${user.status || 'offline'}`} />}
  </div>
);

const StatusText = ({ status, mood }) => {
  const labels = { online: 'Online', away: 'Stepping away for a moment', 'hard-day': '💜 Having a hard day', dnd: 'Needs some quiet time', offline: 'Currently not available' };
  const moodObj = getMoodById(mood);
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'rgba(220,232,224,.38)' }}>
      {status === 'hard-day' ? <span style={{ color: '#b16fff' }}>💜 Having a hard day</span> : (labels[status] || 'Currently not available')}
      {mood && status !== 'offline' && <span style={{ opacity: .6 }}>· {moodObj.emoji} {moodObj.label}</span>}
    </span>
  );
};

const MessageBubble = ({ msg, isMe, onRetry, onContext, username }) => {
  const moodClass   = msg.mood ? `m-${msg.mood}` : '';
  const statusClass = msg.status === 'failed' ? 'status-failed' : '';
  const moodObj     = msg.mood ? getMoodById(msg.mood) : null;

  // Deleted message — show placeholder for both sides
  if (msg.deleted) {
    return (
      <div
        className={`pc-bubble ${isMe ? 'mine' : 'theirs'} deleted`}
        style={{ alignSelf: isMe ? 'flex-end' : 'flex-start' }}
      >
        🚫 This message was deleted
      </div>
    );
  }

  if (msg.type === 'affirmation') {
    const aff = AFFIRMATIONS.find(a => a.id === msg.affirmationId) || AFFIRMATIONS[0];
    return (
      <div
        className="pc-affirmation-bubble"
        style={{ alignSelf: isMe ? 'flex-end' : 'flex-start' }}
        onContextMenu={e => { e.preventDefault(); onContext(e, msg, isMe); }}
      >
        <div className="pc-affirmation-inner">
          <span className="pc-aff-emoji">{aff.emoji}</span>
          <p className="pc-aff-text">{aff.text}</p>
          <div className="pc-aff-badge">✦ Affirmation Card · sent with care</div>
        </div>
      </div>
    );
  }
  if (msg.type === 'hug') return (
    <div
      className="pc-hug-bubble"
      style={{ alignSelf: isMe ? 'flex-end' : 'flex-start' }}
      onContextMenu={e => { e.preventDefault(); onContext(e, msg, isMe); }}
    >🫂</div>
  );
  if (msg.type === 'voice') return (
    <div
      className={`pc-voice-bubble ${isMe ? 'mine' : 'theirs'}`}
      style={{ alignSelf: isMe ? 'flex-end' : 'flex-start' }}
      onContextMenu={e => { e.preventDefault(); onContext(e, msg, isMe); }}
    >
      <span style={{ fontSize: 18, flexShrink: 0 }}>🎙️</span>
      {msg.audioData
        ? <audio controls src={msg.audioData} preload="metadata" />
        : <span style={{ fontSize: 12, opacity: .5, fontStyle: 'italic' }}>Voice note unavailable</span>
      }
    </div>
  );
  if (msg.type === 'system') return null;

  // Tick logic: sending → grey dot | sent → single grey ✓ | read → double teal ✓✓
  const tickStatus = isMe ? (msg.status || 'sent') : null;

  return (
    <div
      className={`pc-bubble ${isMe ? 'mine' : 'theirs'} ${moodClass} ${statusClass}`}
      onContextMenu={e => { e.preventDefault(); onContext(e, msg, isMe); }}
    >
      {/* Reply quote */}
      {msg.replyTo && (
        <div className="pc-reply-quote">
          <div className="pc-reply-quote-name">
            {msg.replyTo.fromUsername === username ? 'You' : msg.replyTo.fromUsername}
          </div>
          <div className="pc-reply-quote-text">
            {msg.replyTo.type === 'hug' ? '🫂 Sent a hug'
             : msg.replyTo.type === 'affirmation' ? '🃏 Affirmation card'
             : msg.replyTo.text || '…'}
          </div>
        </div>
      )}

      {msg.text}

      {moodObj && isMe && (
        <div className="pc-mood-tag" style={{ color: moodObj.color, opacity: .65 }}>
          {moodObj.emoji} feeling {moodObj.label.toLowerCase()}
        </div>
      )}
      {tickStatus && (
        <div className={`pc-msg-status ${tickStatus}`}>
          <span className="pc-msg-status-icon" />
          {tickStatus === 'failed' && (
            <button className="pc-retry-btn" onClick={() => onRetry?.(msg)}>Try again</button>
          )}
        </div>
      )}
    </div>
  );
};

const WellbeingNudge = ({ onBreathing, onContinue }) => (
  <div className="pc-system-msg">
    <span className="pc-sys-icon">💚</span>
    <p className="pc-sys-text">
      <strong>Gentle check-in</strong> — You've both been sharing for a while.
      A breathing pause can help you reset and deepen the conversation.
    </p>
    <div className="pc-sys-actions">
      <button className="pc-sys-btn" onClick={onBreathing}>Take a breath together 🌬️</button>
      <button className="pc-sys-btn ghost" onClick={onContinue}>Keep going</button>
    </div>
  </div>
);

const MoodGateway = ({ friendName, step, selectedMood, selectedSupport, onMood, onSupport, onBack, onContinue, onSkip }) => (
  <div className="pc-overlay">
    <div className="pc-gateway-card">
      <div className="pc-gateway-step-dots">
        {[0, 1].map(i => <div key={i} className={`pc-step-dot ${i === step ? 'active' : ''}`} />)}
      </div>
      {step === 0 && (
        <>
          <div className="pc-gateway-pre">Before you enter</div>
          <h2 className="pc-gateway-title">How are you feeling right now?</h2>
          <p className="pc-gateway-sub">
            Your mood shows as a gentle aura on your messages — no need to explain yourself.
            {friendName} will just know how you arrived.
          </p>
          <div className="pc-mood-grid">
            {MOODS.map(m => (
              <button key={m.id} className={`pc-mood-btn${selectedMood === m.id ? ' sel' : ''}`} onClick={() => onMood(m.id)}>
                <span className="pc-mood-emoji">{m.emoji}</span>
                <span className="pc-mood-label">{m.label}</span>
              </button>
            ))}
          </div>
          <button className="pc-gateway-btn" disabled={!selectedMood} onClick={onContinue}>Continue →</button>
          <p className="pc-gateway-skip" onClick={onSkip}>Skip for now</p>
        </>
      )}
      {step === 1 && (
        <>
          <div className="pc-gateway-pre">Almost there</div>
          <h2 className="pc-gateway-title">What kind of support do you need?</h2>
          <p className="pc-gateway-sub">Let {friendName} know how to show up for you. You can always change this.</p>
          <div className="pc-support-list">
            {SUPPORT_TYPES.map(s => (
              <button key={s.id} className={`pc-support-btn${selectedSupport === s.id ? ' sel' : ''}`} onClick={() => onSupport(s.id)}>
                <span className="pc-support-icon">{s.icon}</span>
                <div>
                  <div style={{ fontWeight: 700 }}>{s.label}</div>
                  <div className="pc-support-desc">{s.desc}</div>
                </div>
              </button>
            ))}
          </div>
          <button className="pc-gateway-btn" disabled={!selectedSupport} onClick={onContinue}>Enter the conversation 💚</button>
          <p className="pc-gateway-skip" onClick={onSkip}>Skip</p>
        </>
      )}
    </div>
  </div>
);

const BreathingBreak = ({ onDone }) => {
  const [phase, setPhase]             = useState('in');
  const [count, setCount]             = useState(0);
  const [instruction, setInstruction] = useState('Breathe in…');
  const cycles = 4;

  useEffect(() => {
    const seq = [
      { duration: 4000, phase: 'in',   text: 'Breathe in…' },
      { duration: 1500, phase: 'hold', text: 'Hold…' },
      { duration: 4000, phase: 'out',  text: 'Breathe out…' },
      { duration: 1000, phase: 'in',   text: '' },
    ];
    let idx = 0, cc = 0, timer;
    const run = () => {
      if (cc >= cycles) { onDone(); return; }
      const step = seq[idx];
      setPhase(step.phase); setInstruction(step.text);
      timer = setTimeout(() => { idx = (idx + 1) % seq.length; if (idx === 0) cc++; setCount(cc); run(); }, step.duration);
    };
    run();
    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <div className="pc-overlay">
      <div className="pc-breathing-card">
        <div className="pc-breath-label">Breathing Together</div>
        <h2 className="pc-breath-title">Take a moment 🌬️</h2>
        <p className="pc-breath-sub">Follow the orb. Let your breath slow the world down for just a minute.</p>
        <div className={`pc-breath-orb phase-${phase}`}>🍃</div>
        <p className="pc-breath-instruction">{instruction}</p>
        <p style={{ fontSize: 12, color: 'rgba(220,232,224,.28)', marginBottom: 20 }}>Cycle {Math.min(count + 1, cycles)} of {cycles}</p>
        <button className="pc-breath-skip" onClick={onDone}>Return to conversation</button>
      </div>
    </div>
  );
};

const AffirmationDrawer = ({ onSend, onClose }) => (
  <div className="pc-aff-drawer">
    <div className="pc-aff-drawer-handle" />
    <div className="pc-aff-drawer-title">✦ Send an Affirmation Card</div>
    <div className="pc-aff-grid">
      {AFFIRMATIONS.map(aff => (
        <div key={aff.id} className="pc-aff-option" onClick={() => { onSend(aff.id); onClose(); }}>
          <span className="pc-aff-opt-emoji">{aff.emoji}</span>
          <p className="pc-aff-opt-text">{aff.text}</p>
        </div>
      ))}
    </div>
  </div>
);

const CrisisPanel = ({ onClose }) => (
  <div className="pc-crisis-box">
    <div className="pc-crisis-title">🆘 You are not alone — support is here</div>
    {[
      { name: 'iCall Helpline (India)', number: '9152987821' },
      { name: 'Vandrevala Foundation',  number: '1860-2662-345' },
      { name: 'AASRA (24/7)',           number: '91-22-27546669' },
      { name: 'iHCall (Chat Support)',  number: 'ihcall.in' },
    ].map(r => (
      <div key={r.name} className="pc-crisis-resource">
        <span>{r.name}</span><span style={{ fontWeight: 700 }}>{r.number}</span>
      </div>
    ))}
    <div className="pc-crisis-close" onClick={onClose}>✕ Close</div>
  </div>
);

const EmptyChat = () => (
  <div className="pc-empty">
    <div className="pc-empty-icon">🌿</div>
    <h2 className="pc-empty-title">Your Safe Space to Connect</h2>
    <p className="pc-empty-sub">Find a friend and start a conversation. Every chat begins with a gentle check-in — you get to choose how you arrive.</p>
    <div className="pc-empty-features">
      {[
        ['😌', 'Mood Aura — your emotional state shows as a color, not words'],
        ['🃏', 'Affirmation Cards — send encouragement that feels real'],
        ['🌬️', 'Breathing Breaks — pause together, mid-conversation'],
        ['🌙', 'Sanctuary Mode — distraction-free space for deep conversations'],
      ].map(([icon, text], i) => (
        <div key={i} className="pc-empty-feat" style={{ animationDelay: `${i * 0.08}s` }}>
          <span style={{ fontSize: 20, flexShrink: 0 }}>{icon}</span><span>{text}</span>
        </div>
      ))}
    </div>
  </div>
);

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

const PeerConnect = ({ username = 'you', onNavigate, onLogout, ccFriends = [] }) => {

  // ── Core state ─────────────────────────────────────────────────────────────
  const [searchQuery, setSearchQuery]       = useState('');
  const [friends, setFriends]               = useState([]);
  const [activeFriend, setActiveFriend]     = useState(null);
  const [messages, setMessages]             = useState([]);
  const [inputText, setInputText]           = useState('');
  const [myStatus, setMyStatus]             = useState(() => loadStatus(username));

  // ── FIX: Real search results from backend API ──────────────────────────────
  const [searchResults, setSearchResults]   = useState([]);
  const [searchLoading, setSearchLoading]   = useState(false);
  const [searchError, setSearchError]       = useState('');
  const searchDebounceRef                   = useRef(null);

  // Gateway
  const [gatewayOpen, setGatewayOpen]       = useState(false);
  const [gatewayStep, setGatewayStep]       = useState(0);
  const [gatewayMood, setGatewayMood]       = useState(null);
  const [gatewaySupport, setGatewaySupport] = useState(null);
  const [pendingFriend, setPendingFriend]   = useState(null);

  // Per-session
  const [currentMood, setCurrentMood]       = useState(null);
  const [supportType, setSupportType]       = useState(null);

  // UI
  const [showAffirmations, setShowAffirmations] = useState(false);
  const [showBreathing, setShowBreathing]       = useState(false);
  const [showCrisis, setShowCrisis]             = useState(false);
  const [whisperMode, setWhisperMode]           = useState(false);
  const [isTyping, setIsTyping]                 = useState(false);
  const [nudgeShown, setNudgeShown]             = useState(false);
  const [showNudge, setShowNudge]               = useState(false);
  const [msgCount, setMsgCount]                 = useState(0);
  const [friendRequests, setFriendRequests]     = useState([]);
  const [addedUsers, setAddedUsers]             = useState(() => {
    try { return JSON.parse(localStorage.getItem(`pc_added_${username}`) || '[]'); } catch { return []; }
  });

  // ── New: reply + context menu ──────────────────────────────────────────────
  const [replyingTo, setReplyingTo]   = useState(null); // message being replied to
  const [contextMenu, setContextMenu] = useState(null); // { x, y, msg, isMe }

  // Typing UX
  const [typingPhraseIdx, setTypingPhraseIdx] = useState(0);
  const [typingVisible, setTypingVisible]     = useState(false);
  const typingPhraseTimer                     = useRef(null);
  const typingStabilityTimer                  = useRef(null);
  const msgListRef                            = useRef(null);
  const inputRef                              = useRef(null);
  const typingTimer                           = useRef(null);
  const typingBackendRef                      = useRef(null); // debounce for POST /api/peer/typing

  // Voice recording
  const [isRecording, setIsRecording]         = useState(false);
  const mediaRecorderRef                      = useRef(null);
  const audioChunksRef                        = useRef([]);

  // ── Sync ccFriends ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!ccFriends.length) return;
    setFriends(prev => {
      const existing = new Set(prev.map(f => f.username));
      const toAdd = ccFriends
        .filter(name => !existing.has(name))
        .map(name => ({ username: name.toLowerCase().replace(/\s+/g, '_'), displayName: name, avatar: '🌿', bio: '', mood: 'calm', status: 'offline' }));
      if (!toAdd.length) return prev;
      const updated = [...prev, ...toAdd];
      persistFriends(username, updated);
      return updated;
    });
  }, [ccFriends, username]);

  // ── Load messages from backend (polls every 5s while a chat is open) ────────
  useEffect(() => {
    if (!activeFriend) { setMessages([]); return; }
    setMsgCount(0); setNudgeShown(false); setShowNudge(false);
    setReplyingTo(null); // clear any pending reply when switching chats

    const isMock = DEMO_USERS_MOCK.includes(activeFriend.username);
    if (isMock) {
      const chatId = getChatId(username, activeFriend.username);
      setMessages(loadAllChats()[chatId] || []);
      return;
    }

    const fetchMessages = async () => {
      try {
        const res = await fetch(
          `${API_BASE}/api/peer/messages/${encodeURIComponent(username)}/${encodeURIComponent(activeFriend.username)}`
        );
        if (!res.ok) return;
        const data = await res.json();
        setMessages((data.messages || []).map(m => ({
          id:            m.id,
          from:          m.fromUsername,
          type:          m.type || 'text',
          text:          m.text || '',
          mood:          m.mood || null,
          affirmationId: m.affirmationId || null,
          audioData:     m.audioData || null,
          replyTo:       m.replyTo || null,
          deleted:       m.deleted || false,
          ts:            m.ts,
          status:        m.read ? 'read' : 'sent',
        })));
      } catch (e) {
        console.error('[PeerConnect] Failed to fetch messages:', e);
      }
    };

    fetchMessages();
    const interval = setInterval(fetchMessages, 5000);
    return () => clearInterval(interval);
  }, [activeFriend, username]);

  // ── Mark peer messages as read whenever a chat is open ───────────────────
  useEffect(() => {
    if (!activeFriend) return;
    if (DEMO_USERS_MOCK.includes(activeFriend.username)) return;
    fetch(`${API_BASE}/api/peer/messages/read`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, peerUsername: activeFriend.username }),
    }).catch(() => {});
  }, [activeFriend, username]);

  // ── Auto-scroll ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (msgListRef.current) msgListRef.current.scrollTop = msgListRef.current.scrollHeight;
  }, [messages, typingVisible]);

  // ── Status persistence + backend sync ────────────────────────────────────
  useEffect(() => {
    saveStatus(username, myStatus);
    // Push live status to backend so other users see accurate presence
    fetch(`${API_BASE}/api/peer/status/${encodeURIComponent(username)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, status: myStatus }),
    }).catch(() => {});
  }, [myStatus, username]);

  // ── Poll incoming friend requests from backend (every 10s) ───────────────
  useEffect(() => {
    if (!username) return;
    const fetchRequests = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/peer/friends/requests/${encodeURIComponent(username)}`);
        if (!res.ok) return;
        const data = await res.json();
        setFriendRequests(data.requests || []);
      } catch (e) { console.error('[PeerConnect] Failed to fetch friend requests:', e); }
    };
    fetchRequests();
    const interval = setInterval(fetchRequests, 10000);
    return () => clearInterval(interval);
  }, [username]);

  // ── Fetch conversations from backend (every 10s) — replaces /friends ────────
  // Uses /conversations which gives accurate unread counts + correct sort order
  useEffect(() => {
    if (!username) return;
    const fetchConversations = async () => {
      try {
        const res = await fetch(
          `${API_BASE}/api/peer/messages/conversations/${encodeURIComponent(username)}`
        );
        if (!res.ok) return;
        const data = await res.json();
        // Normalize: backend uses peerUsername + lastMessage, list uses username + lastMsg
        const fetched = (data.conversations || []).map(c => ({
          ...c,
          username: c.peerUsername,
          lastMsg:  c.lastMessage || null,
        }));
        setFriends(fetched);
        persistFriends(username, fetched);
      } catch (e) {
        console.error('[PeerConnect] Failed to fetch conversations:', e);
        setFriends(loadFriends(username));
      }
    };
    fetchConversations();
    const interval = setInterval(fetchConversations, 10000);
    return () => clearInterval(interval);
  }, [username]);

  // ── Close context menu on outside click ──────────────────────────────────
  useEffect(() => {
    if (!contextMenu) return;
    const close = () => setContextMenu(null);
    window.addEventListener('click', close);
    window.addEventListener('scroll', close, true);
    return () => { window.removeEventListener('click', close); window.removeEventListener('scroll', close, true); };
  }, [contextMenu]);

  // ── Mood-based CSS vars ───────────────────────────────────────────────────
  useEffect(() => {
    const rgb = currentMood ? (MOOD_CSS_VARS[currentMood] || '0, 229, 160') : '0, 229, 160';
    const [r, g, b] = rgb.split(',').map(s => s.trim());
    document.documentElement.style.setProperty('--mood-r', r);
    document.documentElement.style.setProperty('--mood-g', g);
    document.documentElement.style.setProperty('--mood-b', b);
  }, [currentMood]);

  // ── Typing indicator stability ────────────────────────────────────────────
  useEffect(() => {
    if (isTyping) {
      setTypingVisible(true);
      clearTimeout(typingStabilityTimer.current);
      setTypingPhraseIdx(0);
      typingPhraseTimer.current = setInterval(() => {
        setTypingPhraseIdx(i => (i + 1) % TYPING_PHRASES.length);
      }, 4000);
    } else {
      clearInterval(typingPhraseTimer.current);
      typingStabilityTimer.current = setTimeout(() => { setTypingVisible(false); setTypingPhraseIdx(0); }, 1400);
    }
    return () => { clearInterval(typingPhraseTimer.current); clearTimeout(typingStabilityTimer.current); };
  }, [isTyping]);

  // ── Bug Fix: Typing events → POST /api/peer/typing ───────────────────────
  // Declared here so the poll useEffect and sendMessage both resolve it correctly.
  const sendTypingEvent = useCallback((isTyping) => {
    if (!activeFriend || DEMO_USERS_MOCK.includes(activeFriend.username)) return;
    fetch(`${API_BASE}/api/peer/typing`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, to: activeFriend.username, isTyping }),
    }).catch(() => {});
  }, [activeFriend, username]);

  // ── Poll backend for real-user typing (every 3 s while chat is open) ─────
  // Demo users still use the mock setIsTyping path; real users use this poll.
  useEffect(() => {
    if (!activeFriend || DEMO_USERS_MOCK.includes(activeFriend.username)) return;
    const poll = async () => {
      try {
        const res = await fetch(
          `${API_BASE}/api/peer/typing/${encodeURIComponent(username)}`
        );
        if (!res.ok) return;
        const data = await res.json();
        setIsTyping((data.typingFrom || []).includes(activeFriend.username));
      } catch { /* network blip — ignore */ }
    };
    poll();
    const iv = setInterval(poll, 3000);
    return () => { clearInterval(iv); setIsTyping(false); };
  }, [activeFriend, username]);

  // ═══════════════════════════════════════════════════════════════════════════
  // ★ THE CORE FIX: Real-time backend search with debounce
  //   Replaces the old DEMO_USERS.filter() that missed real database users
  // ═══════════════════════════════════════════════════════════════════════════
  useEffect(() => {
    const q = searchQuery.trim();

    // Clear results immediately when query is cleared
    if (q.length < 2) {
      setSearchResults([]);
      setSearchError('');
      setSearchLoading(false);
      clearTimeout(searchDebounceRef.current);
      return;
    }

    // Debounce: wait 400ms after user stops typing before hitting the API
    setSearchLoading(true);
    setSearchError('');
    clearTimeout(searchDebounceRef.current);

    searchDebounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(
          `${API_BASE}/api/peer/users/search?q=${encodeURIComponent(q)}&me=${encodeURIComponent(username)}`,
          { headers: { 'Content-Type': 'application/json' } }
        );

        if (!res.ok) throw new Error(`Server responded with ${res.status}`);
        const data = await res.json();
        setSearchResults(data.users || []);
        setSearchError('');
      } catch (err) {
        console.error('[PeerConnect] Search error:', err);
        setSearchResults([]);
        // Emotionally warm error message instead of a harsh error
        setSearchError('Something didn\'t go as expected. Please check your connection and try again.');
      } finally {
        setSearchLoading(false);
      }
    }, 400);

    return () => clearTimeout(searchDebounceRef.current);
  }, [searchQuery, username]);

  // ── Open chat ─────────────────────────────────────────────────────────────
  const openChat = useCallback((friend) => {
    setActiveFriend(null);
    setPendingFriend(friend);
    setGatewayStep(0); setGatewayMood(null); setGatewaySupport(null);
    setGatewayOpen(true); setSearchQuery('');
  }, []);

  // ── Gateway navigation ────────────────────────────────────────────────────
  const handleGatewayNext = useCallback(() => {
    if (gatewayStep === 0) { setGatewayStep(1); return; }
    setCurrentMood(gatewayMood); setSupportType(gatewaySupport);
    setActiveFriend(pendingFriend); setGatewayOpen(false);
    setShowAffirmations(false); setWhisperMode(false);
    setShowNudge(false); setNudgeShown(false); setMsgCount(0);
    setTimeout(() => inputRef.current?.focus(), 200);

    if (gatewaySupport && pendingFriend) {
      const chatId = getChatId(username, pendingFriend.username);
      const all = loadAllChats();
      const msgs = all[chatId] || [];
      const supportLabel = SUPPORT_TYPES.find(s => s.id === gatewaySupport)?.label || '';
      const systemMsg = { id: uid(), type: 'support-notice', from: '__system', text: `${username} entered as: ${supportLabel}`, ts: Date.now() };
      if (!msgs.length || msgs[msgs.length - 1].type !== 'support-notice') {
        const updated = [...msgs, systemMsg];
        saveChat(chatId, updated); setMessages(updated);
      } else {
        setMessages(msgs);
      }
    }
  }, [gatewayStep, gatewayMood, gatewaySupport, pendingFriend, username]);

  const skipGateway = useCallback(() => {
    setCurrentMood(null); setSupportType(null);
    setActiveFriend(pendingFriend); setGatewayOpen(false); setSearchQuery('');
    setTimeout(() => inputRef.current?.focus(), 200);
  }, [pendingFriend]);

  // ── Add friend ────────────────────────────────────────────────────────────
  const handleAddFriend = useCallback(async (user) => {
    try {
      const res = await fetch(`${API_BASE}/api/peer/friends/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, to: user.username }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        console.error('[PeerConnect] Friend request failed:', err.error);
        return;
      }
    } catch (e) { console.error('[PeerConnect] Friend request network error:', e); return; }

    setAddedUsers(prev => {
      const updated = [...prev, user.username];
      localStorage.setItem(`pc_added_${username}`, JSON.stringify(updated));
      return updated;
    });
  }, [username]);

  // ── Send message (Optimistic UI + backend persist) ────────────────────────
  const sendMessage = useCallback(async (type, extra = {}) => {
    if (!activeFriend) return;
    if (type === 'text' && !inputText.trim()) return;

    const chatId  = getChatId(username, activeFriend.username);
    const msgId   = uid();
    const replyTo = replyingTo ? {
      id:           replyingTo.id,
      fromUsername: replyingTo.from,
      text:         replyingTo.text,
      type:         replyingTo.type,
    } : null;
    const msg = {
      id: msgId, from: username, type,
      text: type === 'text' ? inputText.trim() : '',
      mood: currentMood, ts: Date.now(),
      replyTo, ...extra,
    };

    setMessages(prev => [...prev, { ...msg, status: 'sending' }]);
    setInputText('');
    setReplyingTo(null);

    // Clear typing indicator immediately on send (real users only)
    if (!DEMO_USERS_MOCK.includes(activeFriend.username)) {
      clearTimeout(typingBackendRef.current);
      sendTypingEvent(false);
    }

    const isMock = DEMO_USERS_MOCK.includes(activeFriend.username);

    if (!isMock) {
      // Real user — send to backend
      try {
        const res = await fetch(`${API_BASE}/api/peer/messages`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            from:          username,
            to:            activeFriend.username,
            type,
            text:          msg.text,
            mood:          currentMood,
            affirmationId: extra.affirmationId || null,
            audioData:     extra.audioData     || null,
            replyToId:     replyingTo?.id || null,
          }),
        });
        const status = res.ok ? 'sent' : 'failed';
        setMessages(prev => prev.map(m => m.id === msgId ? { ...m, status } : m));
      } catch {
        setMessages(prev => prev.map(m => m.id === msgId ? { ...m, status: 'failed' } : m));
      }
    } else {
      // Demo user — localStorage path
      setTimeout(() => {
        const all = loadAllChats();
        const current = all[chatId] || [];
        const updated = [...current.filter(m => m.id !== msgId), { ...msg, status: 'sent' }];
        saveChat(chatId, updated);
        setMessages(prev => prev.map(m => m.id === msgId ? { ...m, status: 'sent' } : m));
      }, 350);
    }

    const newCount = msgCount + 1;
    setMsgCount(newCount);
    if (newCount >= 8 && !nudgeShown) { setNudgeShown(true); setTimeout(() => setShowNudge(true), 1500); }

    // Mock auto-reply for demo users only
    if (isMock && type !== 'support-notice') {
      setIsTyping(true);
      const delay = 1500 + Math.random() * 2500;
      typingTimer.current = setTimeout(() => {
        setIsTyping(false);
        const mood = activeFriend.mood || 'calm';
        const responses = MOCK_RESPONSES[mood] || MOCK_RESPONSES.calm;
        const replyText = responses[Math.floor(Math.random() * responses.length)];
        const reply = { id: uid(), from: activeFriend.username, type: 'text', text: replyText, mood: activeFriend.mood, ts: Date.now(), status: 'sent' };
        const fresh = loadAllChats();
        const withReply = [...(fresh[chatId] || []), reply];
        saveChat(chatId, withReply);
        setMessages(withReply);
        setMsgCount(c => c + 1);
      }, delay);
    }
  }, [activeFriend, inputText, username, currentMood, msgCount, nudgeShown, replyingTo, sendTypingEvent]);

  const retryMessage = useCallback((failedMsg) => {
    if (!activeFriend) return;
    const chatId = getChatId(username, activeFriend.username);
    setMessages(prev => prev.map(m => m.id === failedMsg.id ? { ...m, status: 'sending' } : m));
    setTimeout(() => {
      const all = loadAllChats();
      const retried = { ...failedMsg, status: 'sent', ts: Date.now() };
      const updated = [...(all[chatId] || []).filter(m => m.id !== failedMsg.id), retried];
      saveChat(chatId, updated);
      setMessages(prev => prev.map(m => m.id === failedMsg.id ? { ...m, status: 'sent', ts: Date.now() } : m));
    }, 600);
  }, [activeFriend, username]);

  // ── Voice note recording ──────────────────────────────────────────────────
  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      audioChunksRef.current = [];
      mr.ondataavailable = e => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      mr.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        if (blob.size > 800000) {
          console.warn('[PeerConnect] Voice note too large — max ~30 s');
          return;
        }
        const reader = new FileReader();
        reader.onloadend = () => sendMessage('voice', { audioData: reader.result });
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setIsRecording(true);
    } catch (e) {
      console.error('[PeerConnect] Microphone access denied:', e);
    }
  }, [sendMessage]);

  const stopRecording = useCallback(() => {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
  }, []);

  // ── Delete message ────────────────────────────────────────────────────────
  const handleDeleteMessage = useCallback(async (msg) => {
    const isMock = DEMO_USERS_MOCK.includes(activeFriend?.username);
    if (isMock) {
      // Demo path — soft-delete locally
      setMessages(prev => prev.map(m => m.id === msg.id ? { ...m, deleted: true, text: '' } : m));
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/peer/messages/${msg.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username }),
      });
      if (res.ok) {
        setMessages(prev => prev.map(m => m.id === msg.id ? { ...m, deleted: true, text: '' } : m));
      }
    } catch (e) {
      console.error('[PeerConnect] Delete message failed:', e);
    }
  }, [activeFriend, username]);

  // ── Show context menu on right-click ─────────────────────────────────────
  const handleShowContext = useCallback((e, msg, isMe) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, msg, isMe });
  }, []);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage('text'); }
  }, [sendMessage]);

  const sendQuickReply = useCallback(async (text) => {
    if (!activeFriend) return;
    const isMock = DEMO_USERS_MOCK.includes(activeFriend.username);
    const chatId = getChatId(username, activeFriend.username);
    const msgId  = uid();
    const msg    = { id: msgId, from: username, type: 'text', text, mood: currentMood, ts: Date.now(), status: 'sending' };
    setMessages(prev => [...prev, msg]);
    setMsgCount(c => c + 1);

    if (!isMock) {
      // Real user — hit the same backend endpoint as sendMessage
      try {
        const res = await fetch(`${API_BASE}/api/peer/messages`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ from: username, to: activeFriend.username, type: 'text', text, mood: currentMood }),
        });
        const status = res.ok ? 'sent' : 'failed';
        setMessages(prev => prev.map(m => m.id === msgId ? { ...m, status } : m));
      } catch {
        setMessages(prev => prev.map(m => m.id === msgId ? { ...m, status: 'failed' } : m));
      }
    } else {
      // Demo user — localStorage path
      setTimeout(() => {
        const all   = loadAllChats();
        const final = { ...msg, status: 'sent' };
        saveChat(chatId, [...(all[chatId] || []).filter(m => m.id !== msgId), final]);
        setMessages(prev => prev.map(m => m.id === msgId ? { ...m, status: 'sent' } : m));
      }, 350);
    }
  }, [username, activeFriend, currentMood]);

  // ── Render messages ───────────────────────────────────────────────────────
  const renderMessages = useCallback(() => {
    const nodes = [];
    let lastDate = null, groupFrom = null, groupMsgs = [];

    const flushGroup = () => {
      if (!groupMsgs.length) return;
      const isMe = groupFrom === username;
      nodes.push(
        <div key={`g-${groupMsgs[0].id}`} className={`pc-group ${isMe ? 'mine' : 'theirs'}`}>
          {groupMsgs.map((m) => (
            <MessageBubble key={m.id} msg={m} isMe={isMe} onRetry={retryMessage} onContext={handleShowContext} username={username} />
          ))}
          <div className="pc-msg-footer">
            <span className="pc-msg-time">{fmtFull(groupMsgs[groupMsgs.length - 1].ts)}</span>
          </div>
        </div>
      );
      groupMsgs = []; groupFrom = null;
    };

    for (const msg of messages) {
      const dateLabel = fmtDate(msg.ts);
      if (dateLabel !== lastDate) { flushGroup(); lastDate = dateLabel; nodes.push(<div key={`date-${msg.ts}`} className="pc-date-sep">{dateLabel}</div>); }
      if (msg.type === 'support-notice') {
        flushGroup();
        const supportObj = SUPPORT_TYPES.find(s => msg.text.includes(s.label));
        nodes.push(
          <div key={msg.id} className="pc-system-msg">
            <span className="pc-sys-icon">{supportObj?.icon || '💚'}</span>
            <p className="pc-sys-text" style={{ fontSize: 12 }}>{msg.text}</p>
          </div>
        );
        continue;
      }
      if (msg.from !== groupFrom) { flushGroup(); groupFrom = msg.from; }
      groupMsgs.push(msg);
    }
    flushGroup();
    return nodes;
  }, [messages, username, retryMessage, handleShowContext]);

  // ── Cleanup ───────────────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      clearTimeout(typingTimer.current);
      clearInterval(typingPhraseTimer.current);
      clearTimeout(typingStabilityTimer.current);
      clearTimeout(searchDebounceRef.current);
    };
  }, []);

  // ── Friends with previews ─────────────────────────────────────────────────
  // lastMsg and unreadCount now come directly from the /conversations API —
  // no more reading stale localStorage for preview text or fake counts.
  const friendsWithPreviews = friends.map(f => ({
    ...f,
    // Zero out the badge when that chat is currently open
    unreadCount: activeFriend?.username === f.username ? 0 : (f.unreadCount || 0),
  }));

  const showingSearch   = searchQuery.trim().length >= 2;
  const friendIsHardDay = activeFriend?.status === 'hard-day';
  const typingLabel     = activeFriend ? TYPING_PHRASES[typingPhraseIdx](activeFriend.displayName) : '';

  // ═══════════════════════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════════════════════
  return (
    <div className="pc-root">

      {/* ── Top Bar ──────────────────────────────────────────────────────── */}
      <header className="pc-topbar">
        <div className="pc-topbar-left">
          <button className="pc-back-btn" onClick={() => onNavigate?.('dashboard')}>←</button>
          <div className="pc-topbar-logo">🌿</div>
          <div>
            <div className="pc-topbar-title">PeerConnect</div>
            <div className="pc-topbar-sub">Peer-to-peer support</div>
          </div>
        </div>
        <div className="pc-topbar-right">
          <button className="pc-help-btn" onClick={() => setShowCrisis(v => !v)}>🆘 Need Help?</button>
        </div>
      </header>

      {/* ── Body ─────────────────────────────────────────────────────────── */}
      <div className="pc-body">

        {/* ══ Left panel ════════════════════════════════════════════════════ */}
        <aside className="pc-left">
          <div className="pc-left-top">
            <div className="pc-search-wrap">
              <span className="pc-search-icon">🔍</span>
              <input
                className="pc-search-input"
                placeholder="Find someone to connect with…"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button className="pc-search-clear" onClick={() => { setSearchQuery(''); setSearchResults([]); }}>×</button>
              )}
            </div>

            {/* Loading shimmer bar while API call is in flight */}
            {searchLoading && <div className="pc-search-loading-bar" />}

            <div className="pc-my-status-row">
              {[
                { id: 'available', label: '● Available' },
                { id: 'hard-day',  label: '💜 Hard day' },
                { id: 'dnd',       label: '🔕 Do not disturb' },
              ].map(s => (
                <button
                  key={s.id}
                  className={`pc-status-chip ${s.id}${myStatus === s.id ? ' sel' : ''}`}
                  onClick={() => setMyStatus(s.id)}
                >{s.label}</button>
              ))}
            </div>
          </div>

          {showCrisis && <CrisisPanel onClose={() => setShowCrisis(false)} />}

          {/* Incoming friend requests — polled from backend every 10s */}
          {friendRequests.map(req => (
            <div key={req.fromUsername} className="pc-fr-notif">
              <Avatar user={{ avatar: req.avatar || '🌿', status: 'online' }} showDot={false} />
              <span><strong>{req.displayName || req.fromUsername}</strong> wants to connect 💚</span>
              <div className="pc-fr-notif-actions">
                <button className="pc-fr-accept" onClick={async () => {
                  try {
                    const res = await fetch(`${API_BASE}/api/peer/friends/accept`, {
                      method: 'POST', headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ username, fromUsername: req.fromUsername }),
                    });
                    if (res.ok) {
                      const data = await res.json();
                      setFriends(prev => {
                        if (prev.some(f => f.username === req.fromUsername)) return prev;
                        const updated = [...prev, data.friend];
                        persistFriends(username, updated);
                        return updated;
                      });
                      setFriendRequests(prev => prev.filter(r => r.fromUsername !== req.fromUsername));
                    }
                  } catch (e) { console.error('[PeerConnect] Accept failed:', e); }
                }}>✓ Accept</button>
                <button className="pc-fr-decline" onClick={async () => {
                  try {
                    await fetch(`${API_BASE}/api/peer/friends/decline`, {
                      method: 'POST', headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ username, fromUsername: req.fromUsername }),
                    });
                  } catch (e) { console.error('[PeerConnect] Decline failed:', e); }
                  finally { setFriendRequests(prev => prev.filter(r => r.fromUsername !== req.fromUsername)); }
                }}>✕</button>
              </div>
            </div>
          ))}

          {/* ── Search Results (from real backend API) ─────────────────────── */}
          {showingSearch ? (
            <>
              <div className="pc-section-label">
                {searchLoading ? 'Searching…' : `Search Results${searchResults.length ? ` · ${searchResults.length}` : ''}`}
              </div>

              {/* Search API error */}
              {searchError && (
                <div className="pc-search-error">
                  🌿 {searchError}
                </div>
              )}

              <div className="pc-list">
                {!searchLoading && !searchError && searchResults.length === 0 && (
                  <div className="pc-search-empty">
                    <span>🌱</span>
                    No one found for "<strong>{searchQuery}</strong>"<br />
                    <span style={{ fontSize: 11, opacity: .7 }}>Try a different username or name.</span>
                  </div>
                )}

                {searchResults.map((user, i) => {
                  const isFriend = friends.some(f => f.username === user.username);
                  const isAdded  = addedUsers.includes(user.username);
                  return (
                    <div key={user.username} className="pc-search-result" style={{ animationDelay: `${i * 0.04}s` }}>
                      <Avatar user={user} />
                      <div className="pc-result-meta">
                        <div className="pc-result-name">{user.displayName || user.username}</div>
                        <div className="pc-result-user">@{user.username}</div>
                        {user.bio && <div className="pc-result-bio">{user.bio}</div>}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                        {!isFriend ? (
                          <button
                            className={`pc-add-btn${isAdded ? ' added' : ''}`}
                            onClick={() => !isAdded && handleAddFriend(user)}
                          >
                            {isAdded ? '✓ Added' : '+ Connect'}
                          </button>
                        ) : (
                          <button className="pc-msg-btn" onClick={() => openChat(user)}>Message</button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <div className="pc-section-label">Your Friends · {friends.length}</div>
              <div className="pc-list">
                {friends.length === 0 ? (
                  <div className="pc-no-friends">
                    <span>🌱</span>
                    No friends yet. Search for someone to connect with, or add friends from Community Circle.
                  </div>
                ) : friendsWithPreviews.map((friend, i) => {
                  const lastMsgText = friend.lastMsg?.type === 'affirmation'
                    ? '🃏 Sent an affirmation card'
                    : friend.lastMsg?.type === 'hug' ? '🫂 Sent a hug'
                    : friend.lastMsg?.text?.slice(0, 36) || 'Start a conversation';
                  return (
                    <div
                      key={friend.username}
                      className={`pc-friend-item${activeFriend?.username === friend.username ? ' active' : ''}`}
                      style={{ animationDelay: `${i * 0.05}s` }}
                      onClick={() => openChat(friend)}
                    >
                      <Avatar user={friend} />
                      <div className="pc-friend-meta">
                        <span className="pc-friend-name">{friend.displayName}</span>
                        <span className="pc-friend-preview">{lastMsgText}</span>
                      </div>
                      <div className="pc-friend-right">
                        {friend.lastMsg && <span className="pc-friend-time">{fmtTime(friend.lastMsg.ts)}</span>}
                        {friend.status === 'hard-day' && <span className="pc-hd-badge">💜</span>}
                        {friend.unreadCount > 0 && <span className="pc-unread-badge">{friend.unreadCount}</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </aside>

        {/* ══ Right panel ═══════════════════════════════════════════════════ */}
        <main className="pc-right">
          {!activeFriend ? (
            <EmptyChat />
          ) : (
            <>
              <div className="pc-chat-header">
                <Avatar user={activeFriend} size="lg" />
                <div className="pc-chat-header-info">
                  <div className="pc-chat-name">{activeFriend.displayName || activeFriend.username}</div>
                  <div className="pc-chat-sub">
                    <StatusText status={activeFriend.status} mood={activeFriend.mood} />
                    {supportType && (
                      <span style={{ opacity: .5 }}>
                        · {SUPPORT_TYPES.find(s => s.id === supportType)?.icon} {SUPPORT_TYPES.find(s => s.id === supportType)?.label}
                      </span>
                    )}
                  </div>
                </div>
                <div className="pc-chat-actions">
                  <button className={`pc-icon-btn${whisperMode ? ' active' : ''}`} title="Sanctuary Mode" onClick={() => setWhisperMode(v => !v)}>🌙</button>
                  <button className="pc-icon-btn" title="Breathing break" onClick={() => setShowBreathing(true)}>🌬️</button>
                  <button className="pc-icon-btn" title="Crisis resources" onClick={() => setShowCrisis(v => !v)}>🆘</button>
                </div>
              </div>

              {friendIsHardDay && (
                <div className="pc-hard-day-banner">
                  💜 <strong>{activeFriend.displayName || activeFriend.username}</strong> is having a hard day today. Extra presence means everything right now.
                </div>
              )}

              {currentMood && (
                <div className="pc-mood-shift-banner">
                  <span>You arrived as:</span>
                  <span style={{ color: getMoodById(currentMood).color, fontWeight: 700 }}>
                    {getMoodById(currentMood).emoji} {getMoodById(currentMood).label}
                  </span>
                  <span
                    style={{ marginLeft: 'auto', cursor: 'pointer', opacity: .45, fontSize: 11, transition: 'opacity .2s' }}
                    onMouseEnter={e => e.target.style.opacity = '.8'}
                    onMouseLeave={e => e.target.style.opacity = '.45'}
                    onClick={() => { setGatewayStep(0); setGatewayOpen(true); setPendingFriend(activeFriend); }}
                  >Update ↗</span>
                </div>
              )}

              <div className="pc-msg-list" ref={msgListRef}>
                {messages.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '44px 20px', color: 'rgba(220,232,224,.3)', fontSize: 13 }}>
                    <div style={{ fontSize: 44, marginBottom: 14, animation: 'pc-float 5s ease-in-out infinite' }}>{activeFriend.avatar || '🌿'}</div>
                    <span style={{ fontFamily: "'Lora', serif", fontStyle: 'italic', fontSize: 15 }}>
                      Say hello to <strong style={{ color: 'rgba(220,232,224,.65)' }}>{activeFriend.displayName || activeFriend.username}</strong> 👋
                    </span>
                    <br /><br />
                    <span style={{ opacity: .55, fontSize: 12 }}>Your conversation is private and held with care.</span>
                  </div>
                )}

                {renderMessages()}

                {showNudge && (
                  <WellbeingNudge
                    onBreathing={() => { setShowNudge(false); setShowBreathing(true); }}
                    onContinue={() => setShowNudge(false)}
                  />
                )}

                {typingVisible && (
                  <div className="pc-typing-wrap">
                    <Avatar user={activeFriend} showDot={false} />
                    <div className="pc-typing-container">
                      <div className="pc-typing-label">{typingLabel}</div>
                      <div className="pc-typing-bubble">
                        <div className="pc-typing-dot" /><div className="pc-typing-dot" /><div className="pc-typing-dot" />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="pc-quick-wrap">
                {QUICK_REPLIES.map(r => (
                  <button key={r} className="pc-quick-pill" onClick={() => sendQuickReply(r)}>{r}</button>
                ))}
              </div>

              {showAffirmations && (
                <AffirmationDrawer
                  onSend={(affId) => sendMessage('affirmation', { affirmationId: affId })}
                  onClose={() => setShowAffirmations(false)}
                />
              )}

              <div className="pc-input-area">
                <div className="pc-input-tools">
                  <button className="pc-tool-btn" onClick={() => setShowAffirmations(v => !v)}>🃏 <span>Affirmation</span></button>
                  <button className="pc-tool-btn" onClick={() => sendMessage('hug')}>🫂 <span>Send Hug</span></button>
                  <button className="pc-tool-btn" onClick={() => setShowBreathing(true)}>🌬️ <span>Breathe</span></button>
                  <button
                    className={`pc-tool-btn pc-rec-btn${isRecording ? ' recording' : ''}`}
                    onClick={isRecording ? stopRecording : startRecording}
                    title={isRecording ? 'Stop recording and send' : 'Record a voice note'}
                  >
                    🎙️ <span>{isRecording ? '⏹ Stop' : 'Voice'}</span>
                  </button>
                  {currentMood && (
                    <div className="pc-mood-indicator">
                      {getMoodById(currentMood).emoji} <span>{getMoodById(currentMood).label}</span>
                    </div>
                  )}
                </div>

                {/* Reply strip — shown when replying to a message */}
                {replyingTo && (
                  <div className="pc-reply-strip">
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="pc-reply-strip-label">
                        Replying to {replyingTo.from === username ? 'yourself' : (activeFriend?.displayName || replyingTo.from)}
                      </div>
                      <div className="pc-reply-strip-text">
                        {replyingTo.type === 'hug' ? '🫂 Sent a hug'
                         : replyingTo.type === 'affirmation' ? '🃏 Affirmation card'
                         : replyingTo.text}
                      </div>
                    </div>
                    <button className="pc-reply-strip-cancel" onClick={() => setReplyingTo(null)}>×</button>
                  </div>
                )}

                <div className="pc-input-row">
                  <textarea
                    ref={inputRef}
                    className="pc-input-box"
                    placeholder={
                      supportType === 'silent' ? 'Comfortable silence… type when ready.'
                      : supportType === 'vent'  ? "Let it all out. I'm here to listen…"
                      : replyingTo ? 'Write your reply…'
                      : 'Write something kind…'
                    }
                    value={inputText}
                    rows={1}
                    onChange={e => {
                      setInputText(e.target.value);
                      // Bug Fix: send typing event to backend (debounced, real users only)
                      if (activeFriend && !DEMO_USERS_MOCK.includes(activeFriend.username)) {
                        clearTimeout(typingBackendRef.current);
                        sendTypingEvent(true);
                        // Auto-clear after 6 s in case user stops without sending
                        typingBackendRef.current = setTimeout(() => sendTypingEvent(false), 6000);
                      }
                    }}
                    onKeyDown={handleKeyDown}
                  />
                  <button className="pc-send-btn" disabled={!inputText.trim()} onClick={() => sendMessage('text')}>↑</button>
                </div>
              </div>
            </>
          )}
        </main>
      </div>

      {/* ── Overlays ─────────────────────────────────────────────────────── */}
      {gatewayOpen && (
        <MoodGateway
          friendName={pendingFriend?.displayName || pendingFriend?.username || 'your friend'}
          step={gatewayStep} selectedMood={gatewayMood} selectedSupport={gatewaySupport}
          onMood={setGatewayMood} onSupport={setGatewaySupport}
          onBack={() => gatewayStep > 0 ? setGatewayStep(s => s - 1) : setGatewayOpen(false)}
          onContinue={handleGatewayNext} onSkip={skipGateway}
        />
      )}
      {showBreathing && <BreathingBreak onDone={() => setShowBreathing(false)} />}
      {whisperMode && (
        <>
          <div className="pc-sanctuary-overlay" />
          <div className="pc-sanctuary-bar">
            <div className="pc-sanctuary-label">🌙 Sanctuary Mode — just you two</div>
            <button className="pc-sanctuary-exit" onClick={() => setWhisperMode(false)}>Exit ✕</button>
          </div>
        </>
      )}

      {/* ── Context menu ─────────────────────────────────────────────────── */}
      {contextMenu && (
        <div
          className="pc-ctx-menu"
          style={{ top: contextMenu.y, left: contextMenu.x }}
          onClick={e => e.stopPropagation()}
        >
          {/* Reply — available for all non-deleted messages */}
          {!contextMenu.msg.deleted && (
            <div className="pc-ctx-item" onClick={() => {
              setReplyingTo(contextMenu.msg);
              setContextMenu(null);
              setTimeout(() => inputRef.current?.focus(), 50);
            }}>
              ↩ Reply
            </div>
          )}
          {/* Delete — only sender can delete their own messages */}
          {contextMenu.isMe && !contextMenu.msg.deleted && (
            <div className="pc-ctx-item danger" onClick={() => {
              handleDeleteMessage(contextMenu.msg);
              setContextMenu(null);
            }}>
              🗑 Delete
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PeerConnect;