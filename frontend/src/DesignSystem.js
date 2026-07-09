import React, {
  createContext, useContext, useState, useEffect, useCallback, useMemo,
} from 'react';


// ─────────────────────────────────────────────────────────────────────────────
// 1. FONT INJECTION — One <link> for ALL fonts used across the entire platform
// ─────────────────────────────────────────────────────────────────────────────
//
// Previously, EACH module injected its own Google Fonts import:
//   App.js:              Outfit
//   Dashboard.js:        Cabinet Grotesk + Zodiak + JetBrains Mono
//   Journaling.js:       Playfair Display + Caveat + Kalam + Indie Flower + etc
//   MentalHealthChatbot: Lora + Plus Jakarta Sans
//   HelpZone.js:         DM Sans + Playfair Display
//   CommunityCircle.js:  DM Sans
//   PeerConnect.js:      DM Sans
//   SupportGroups.js:    Fraunces + Plus Jakarta Sans
//   Profilepage.js:      Cabinet Grotesk + Zodiak + JetBrains Mono
//
// That's 9 separate network requests, some redundant, and means each page
// renders with a DIFFERENT typeface. Now we load once and share.
//
// FONT ROLES:
//   Body:    Plus Jakarta Sans  — clean geometric, superb readability, warm
//   Display: Cabinet Grotesk    — bold, premium, great for headings/stats
//   Mono:    JetBrains Mono     — data, code, timestamps
//   Diary:   Caveat + alternates — handwriting feel for journal content ONLY
//            (Kalam, Indie Flower, Dancing Script, Patrick Hand, Shadows Into Light)
//
// WHY these choices:
//   • Plus Jakarta Sans was already in Chatbot + SupportGroups. It's clinical
//     yet warm — the exact tone a mental health app needs.
//   • Cabinet Grotesk was in Dashboard + Profile (the most polished modules).
//     Its geometric boldness works for stats and section headings.
//   • Diary handwriting fonts are preserved as a DECORATIVE exception —
//     the journal intentionally feels different because it IS different
//     (personal space vs. clinical tool). But the UI chrome around it
//     uses the shared system.
// ─────────────────────────────────────────────────────────────────────────────

const HS_FONT_ID = 'hs-design-system-fonts';

if (typeof document !== 'undefined' && !document.getElementById(HS_FONT_ID)) {
  const link = document.createElement('link');
  link.id = HS_FONT_ID;
  link.rel = 'stylesheet';
  link.href = [
    'https://fonts.googleapis.com/css2?',
    'family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800',
    '&family=Cabinet+Grotesk:wght@400;500;600;700;800;900',
    '&family=JetBrains+Mono:wght@400;500',
    // Diary / handwriting fonts (Journaling module)
    '&family=Caveat:wght@400;500;600;700',
    '&family=Kalam:wght@300;400;700',
    '&family=Indie+Flower',
    '&family=Dancing+Script:wght@400;600;700',
    '&family=Patrick+Hand',
    '&family=Shadows+Into+Light',
    '&display=swap',
  ].join('');
  document.head.appendChild(link);
}


// ─────────────────────────────────────────────────────────────────────────────
// 2. CSS CUSTOM PROPERTIES + SHARED KEYFRAMES
// ─────────────────────────────────────────────────────────────────────────────
//
// THEME MECHANISM:
//   Default → dark theme
//   :root.hs-light → light theme
//
//   We use "hs-light" (not just "light") to avoid collision with
//   Dashboard.js's existing ".light" class during migration.
//
// NAMESPACE:
//   All variables prefixed with --hs-  (HealthSphere)
//   This replaces:
//     Dashboard/Profile:   --hs-*  (kept, values unified)
//     Chatbot:             --bg, --surface, --primary, etc. (REPLACED)
//     SupportGroups:       --hs-*  (conflicting values REPLACED)
//     HelpZone:            JS theme objects (KEPT as override layer)
//     Community/Peer:      hardcoded values (REPLACED with variables)
//     Journaling:          hardcoded values (REPLACED, diary-specific added)
//
// ACCENT COLOR CONSOLIDATION:
//   Before:  #00e5a0 (Dashboard/App/Community/Peer/Profile)
//            #4a7c6f (Chatbot)
//            #8b9dff (HelpZone)
//            #7dd3a3 (Journaling)
//            #2ECC8E (SupportGroups)
//   After:   #00e5a0 (dark) / #009e6d (light) — the dominant brand identity
//            HelpZone keeps mood-adaptive accents as an OVERRIDE layer
// ─────────────────────────────────────────────────────────────────────────────

const HS_CSS_ID = 'hs-design-system-css';

if (typeof document !== 'undefined' && !document.getElementById(HS_CSS_ID)) {
  const style = document.createElement('style');
  style.id = HS_CSS_ID;
  style.textContent = `
/* ═══════════════════════════════════════════════════════════════════════════════
   HEALTHSPHERE UNIFIED DESIGN TOKENS
   ═══════════════════════════════════════════════════════════════════════════════ */

:root {
  /* ── Typography ─────────────────────────────────────────────────────────── */
  --hs-font-body:    'Plus Jakarta Sans', 'DM Sans', system-ui, -apple-system, sans-serif;
  --hs-font-display: 'Cabinet Grotesk', 'Plus Jakarta Sans', 'Segoe UI', sans-serif;
  --hs-font-mono:    'JetBrains Mono', 'SF Mono', 'Cascadia Code', monospace;
  --hs-font-diary:   'Caveat', cursive;

  /* ── Dark Theme (Default) ───────────────────────────────────────────────── */
  --hs-bg:           #050c09;
  --hs-bg-elevated:  #0a1410;
  --hs-sidebar:      #060d0a;
  --hs-card:         rgba(255,255,255,.045);
  --hs-card-hover:   rgba(255,255,255,.07);
  --hs-border:       rgba(255,255,255,.08);
  --hs-border-md:    rgba(255,255,255,.12);
  --hs-border-str:   rgba(255,255,255,.18);
  --hs-text:         #e8f2ec;
  --hs-text-hi:      #f0f7f3;
  --hs-muted:        rgba(232,242,236,.42);
  --hs-mutedhi:      rgba(232,242,236,.72);
  --hs-accent:       #00e5a0;
  --hs-accent-dk:    #00a36e;
  --hs-accent-soft:  rgba(0,229,160,.12);
  --hs-accent-mid:   rgba(0,229,160,.20);
  --hs-blue:         #3d9eff;
  --hs-rose:         #ff6b8a;
  --hs-gold:         #ffd060;
  --hs-violet:       #b16fff;
  --hs-teal:         #00d4e0;
  --hs-overlay:      rgba(3,8,5,.82);
  --hs-topbar:       rgba(5,12,9,.8);
  --hs-modal-bg:     #0a1410;
  --hs-tip-bg:       rgba(5,12,9,.96);
  --hs-shadow-sm:    0 1px 3px rgba(0,0,0,.2), 0 1px 2px rgba(0,0,0,.15);
  --hs-shadow-md:    0 4px 16px rgba(0,0,0,.25), 0 2px 6px rgba(0,0,0,.18);
  --hs-shadow-lg:    0 12px 40px rgba(0,0,0,.35), 0 4px 12px rgba(0,0,0,.25);
  --hs-shadow-xl:    0 24px 64px rgba(0,0,0,.45), 0 8px 20px rgba(0,0,0,.3);
  --hs-shimmer1:     rgba(255,255,255,.04);
  --hs-shimmer2:     rgba(255,255,255,.1);
  --hs-radius-sm:    8px;
  --hs-radius-md:    14px;
  --hs-radius-lg:    20px;
  --hs-radius-xl:    28px;

  /* ── Diary-specific (warm tones for journal content) ───────────────────── */
  --hs-diary-bg:     #141008;
  --hs-diary-paper:  rgba(255,248,230,.04);
  --hs-diary-text:   #d4c8b0;
  --hs-diary-muted:  #8a7a6a;
  --hs-diary-accent: #7dd3a3;
  --hs-diary-rule:   rgba(210,120,120,.15);
  --hs-diary-line-bg: repeating-linear-gradient(to bottom, transparent 0px, transparent 30px, rgba(180,160,130,.08) 30px, rgba(180,160,130,.08) 31px);

  /* ── Chatbot backward-compat aliases ───────────────────────────────────── */
  --bg:              var(--hs-bg);
  --surface:         var(--hs-bg-elevated);
  --surface-2:       var(--hs-card);
  --surface-3:       var(--hs-card-hover);
  --border:          var(--hs-border);
  --border-2:        var(--hs-border-md);
  --primary:         var(--hs-accent);
  --primary-2:       var(--hs-accent-dk);
  --primary-light:   var(--hs-accent-soft);
  --primary-glow:    var(--hs-accent-mid);
  --accent:          var(--hs-gold);
  --accent-light:    rgba(255,208,96,.12);
  --text-1:          var(--hs-text);
  --text-2:          var(--hs-mutedhi);
  --text-3:          var(--hs-muted);
  --text-4:          var(--hs-border-md);
  --danger:          var(--hs-rose);
  --danger-light:    rgba(255,107,138,.08);
  --danger-btn-bg:   rgba(255,107,138,.1);
  --warning:         var(--hs-gold);
  --warning-light:   rgba(255,208,96,.08);
  --success:         var(--hs-accent);
  --success-light:   var(--hs-accent-soft);
  --user-bubble:     #0a6e4f;
  --user-bubble-2:   #085c42;
  --sidebar-bg:      var(--hs-sidebar);
  --sidebar-border:  var(--hs-border);
  --sidebar-hover:   var(--hs-card);
  --sidebar-active:  var(--hs-accent-soft);
  --sidebar-text:    var(--hs-mutedhi);
  --sidebar-text-dim:var(--hs-muted);
  --sidebar-width:   280px;
  --shadow-sm:       var(--hs-shadow-sm);
  --shadow-md:       var(--hs-shadow-md);
  --shadow-lg:       var(--hs-shadow-lg);
  --shadow-xl:       var(--hs-shadow-xl);
  --radius-sm:       var(--hs-radius-sm);
  --radius-md:       var(--hs-radius-md);
  --radius-lg:       var(--hs-radius-lg);
  --radius-xl:       var(--hs-radius-xl);
  --font-display:    var(--hs-font-display);
  --font-body:       var(--hs-font-body);
  --theme-transition: 0.28s ease;
}

/* ── Light Theme ─────────────────────────────────────────────────────────── */
:root.hs-light {
  --hs-bg:           #f2f7f4;
  --hs-bg-elevated:  #eef5f1;
  --hs-sidebar:      #e8f0eb;
  --hs-card:         rgba(255,255,255,.78);
  --hs-card-hover:   rgba(255,255,255,.92);
  --hs-border:       rgba(0,0,0,.09);
  --hs-border-md:    rgba(0,0,0,.13);
  --hs-border-str:   rgba(0,0,0,.18);
  --hs-text:         #0f2018;
  --hs-text-hi:      #081410;
  --hs-muted:        rgba(15,32,24,.44);
  --hs-mutedhi:      rgba(15,32,24,.72);
  --hs-accent:       #009e6d;
  --hs-accent-dk:    #007a54;
  --hs-accent-soft:  rgba(0,158,109,.1);
  --hs-accent-mid:   rgba(0,158,109,.18);
  --hs-blue:         #1a7fd4;
  --hs-rose:         #d63060;
  --hs-gold:         #b87d00;
  --hs-violet:       #7c3fc4;
  --hs-teal:         #0099a8;
  --hs-overlay:      rgba(10,30,18,.6);
  --hs-topbar:       rgba(242,247,244,.88);
  --hs-modal-bg:     #eef5f1;
  --hs-tip-bg:       rgba(240,248,243,.98);
  --hs-shadow-sm:    0 1px 3px rgba(0,0,0,.06), 0 1px 2px rgba(0,0,0,.04);
  --hs-shadow-md:    0 4px 16px rgba(0,0,0,.08), 0 2px 6px rgba(0,0,0,.05);
  --hs-shadow-lg:    0 12px 40px rgba(0,0,0,.12), 0 4px 12px rgba(0,0,0,.07);
  --hs-shadow-xl:    0 24px 60px rgba(0,0,0,.16), 0 8px 20px rgba(0,0,0,.08);
  --hs-shimmer1:     rgba(0,0,0,.04);
  --hs-shimmer2:     rgba(0,0,0,.1);

  /* ── Diary light ── */
  --hs-diary-bg:     #faf6ee;
  --hs-diary-paper:  #fffef8;
  --hs-diary-text:   #3a3028;
  --hs-diary-muted:  #8a7060;
  --hs-diary-accent: #4a8a5a;
  --hs-diary-rule:   rgba(210,120,120,.2);
  --hs-diary-line-bg: repeating-linear-gradient(to bottom, transparent 0px, transparent 30px, rgba(180,160,130,.15) 30px, rgba(180,160,130,.15) 31px);

  /* ── Chatbot backward-compat overrides ── */
  --user-bubble:     #009e6d;
  --user-bubble-2:   #007a54;
  --accent:          var(--hs-gold);
  --accent-light:    rgba(184,125,0,.08);
  --danger-btn-bg:   #fff0f0;
}

/* ── Legacy class aliases for backward compatibility during migration ────── */
:root.light {
  --hs-bg:           #f2f7f4;
  --hs-bg-elevated:  #eef5f1;
  --hs-sidebar:      #e8f0eb;
  --hs-card:         rgba(255,255,255,.78);
  --hs-card-hover:   rgba(255,255,255,.92);
  --hs-border:       rgba(0,0,0,.09);
  --hs-border-md:    rgba(0,0,0,.13);
  --hs-border-str:   rgba(0,0,0,.18);
  --hs-text:         #0f2018;
  --hs-text-hi:      #081410;
  --hs-muted:        rgba(15,32,24,.44);
  --hs-mutedhi:      rgba(15,32,24,.72);
  --hs-accent:       #009e6d;
  --hs-accent-dk:    #007a54;
  --hs-accent-soft:  rgba(0,158,109,.1);
  --hs-accent-mid:   rgba(0,158,109,.18);
  --hs-blue:         #1a7fd4;
  --hs-rose:         #d63060;
  --hs-gold:         #b87d00;
  --hs-violet:       #7c3fc4;
  --hs-teal:         #0099a8;
  --hs-overlay:      rgba(10,30,18,.6);
  --hs-topbar:       rgba(242,247,244,.88);
  --hs-modal-bg:     #eef5f1;
  --hs-tip-bg:       rgba(240,248,243,.98);
  --hs-shadow-sm:    0 1px 3px rgba(0,0,0,.06), 0 1px 2px rgba(0,0,0,.04);
  --hs-shadow-md:    0 4px 16px rgba(0,0,0,.08), 0 2px 6px rgba(0,0,0,.05);
  --hs-shadow-lg:    0 12px 40px rgba(0,0,0,.12), 0 4px 12px rgba(0,0,0,.07);
  --hs-shadow-xl:    0 24px 60px rgba(0,0,0,.16), 0 8px 20px rgba(0,0,0,.08);
  --hs-shimmer1:     rgba(0,0,0,.04);
  --hs-shimmer2:     rgba(0,0,0,.1);
  --hs-diary-bg:     #faf6ee;
  --hs-diary-paper:  #fffef8;
  --hs-diary-text:   #3a3028;
  --hs-diary-muted:  #8a7060;
  --hs-diary-accent: #4a8a5a;
  --hs-diary-rule:   rgba(210,120,120,.2);
  --hs-diary-line-bg: repeating-linear-gradient(to bottom, transparent 0px, transparent 30px, rgba(180,160,130,.15) 30px, rgba(180,160,130,.15) 31px);
  --user-bubble:     #009e6d;
  --user-bubble-2:   #007a54;
  --accent:          var(--hs-gold);
  --accent-light:    rgba(184,125,0,.08);
  --danger-btn-bg:   #fff0f0;
}

/* ── Chatbot data-theme backward compat ── */
[data-theme="dark"] {
  --user-bubble:     #0a6e4f;
  --user-bubble-2:   #085c42;
}

/* ═══ GLOBAL RESETS & BASE STYLES ═════════════════════════════════════════════ */

*, *::before, *::after { box-sizing: border-box; }

body {
  font-family: var(--hs-font-body);
  background: var(--hs-bg);
  color: var(--hs-text);
  margin: 0;
  padding: 0;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  transition: background .35s ease, color .35s ease;
}

/* ── Scrollbar (unified) ── */
::-webkit-scrollbar { width: 4px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: var(--hs-accent-soft); border-radius: 4px; }
::-webkit-scrollbar-thumb:hover { background: var(--hs-accent-mid); }

/* ── Focus (unified) ── */
input:focus, select:focus, textarea:focus {
  border-color: var(--hs-accent) !important;
  box-shadow: 0 0 0 3px var(--hs-accent-soft), 0 4px 20px var(--hs-accent-soft) !important;
  outline: none;
}
select option { background: var(--hs-bg); color: var(--hs-text); }
::placeholder { color: var(--hs-muted); }

/* ── Button base ── */
button { font-family: var(--hs-font-body); }
button:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.06); }
button:active:not(:disabled) { transform: translateY(0); }
button:disabled { opacity: 0.45; cursor: not-allowed; }


/* ═══ SHARED KEYFRAMES ════════════════════════════════════════════════════════ */

@keyframes hs-fade-up {
  from { opacity: 0; transform: translateY(18px) scale(.97); }
  to   { opacity: 1; transform: none; }
}
@keyframes hs-fade-in {
  from { opacity: 0; }
  to   { opacity: 1; }
}
@keyframes hs-slide-in {
  from { opacity: 0; transform: translateX(-12px); }
  to   { opacity: 1; transform: none; }
}
@keyframes hs-slide-out {
  from { opacity: 1; transform: none; }
  to   { opacity: 0; transform: translateX(24px) scale(.98); }
}
@keyframes hs-modal-in {
  from { opacity: 0; transform: scale(.9) translateY(18px); }
  to   { opacity: 1; transform: none; }
}
@keyframes hs-pop {
  0%  { transform: scale(.7); }
  70% { transform: scale(1.1); }
  100%{ transform: scale(1); }
}
@keyframes hs-spin { to { transform: rotate(360deg); } }
@keyframes hs-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50%      { opacity: .5; transform: scale(1.2); }
}
@keyframes hs-float {
  0%, 100% { transform: translateY(0); }
  50%      { transform: translateY(-7px); }
}
@keyframes hs-shimmer {
  0%   { background-position: -400px 0; }
  100% { background-position:  400px 0; }
}
@keyframes hs-glow {
  0%, 100% { box-shadow: 0 0 18px var(--hs-accent-mid), 0 0 50px var(--hs-accent-soft); }
  50%      { box-shadow: 0 0 36px var(--hs-accent-mid), 0 0 80px var(--hs-accent-soft); }
}
@keyframes hs-ripple {
  0%   { transform: scale(0); opacity: .45; }
  100% { transform: scale(4.5); opacity: 0; }
}
@keyframes hs-ring { from { stroke-dashoffset: 283; } }
@keyframes hs-confetti {
  0%   { transform: translateY(0) rotate(0); opacity: 1; }
  100% { transform: translateY(-150px) rotate(720deg); opacity: 0; }
}

/* ── Skeleton loading ── */
.hs-skeleton {
  background: linear-gradient(90deg, var(--hs-shimmer1) 25%, var(--hs-shimmer2) 50%, var(--hs-shimmer1) 75%);
  background-size: 800px 100%;
  animation: hs-shimmer 1.6s ease-in-out infinite;
  border-radius: 10px;
}

/* ── Card base class ── */
.hs-card {
  background: var(--hs-card);
  border: 1px solid var(--hs-border);
  border-radius: var(--hs-radius-lg);
  position: relative;
  overflow: hidden;
  animation: hs-fade-up .6s cubic-bezier(.22,1,.36,1) both;
  transition: background .35s ease, border-color .35s ease, box-shadow .35s ease;
}
.hs-card::before {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--hs-accent-soft), transparent);
  pointer-events: none;
}

/* ── Staggered card animation ── */
.hs-card:nth-child(1) { animation-delay: .05s; }
.hs-card:nth-child(2) { animation-delay: .11s; }
.hs-card:nth-child(3) { animation-delay: .17s; }
.hs-card:nth-child(4) { animation-delay: .23s; }
.hs-card:nth-child(5) { animation-delay: .29s; }
.hs-card:nth-child(6) { animation-delay: .35s; }
.hs-card:nth-child(7) { animation-delay: .41s; }
.hs-card:nth-child(8) { animation-delay: .47s; }

/* ── Page exit transition ── */
.hs-page-exit {
  animation: hs-slide-out .28s cubic-bezier(.4,0,1,1) forwards;
}
`;
  document.head.appendChild(style);
}


// ─────────────────────────────────────────────────────────────────────────────
// 3. THEME CONTEXT — Global dark/light state, persisted to localStorage
// ─────────────────────────────────────────────────────────────────────────────
//
// This REPLACES:
//   Dashboard.js:   ThemeCtx + DashboardWithTheme wrapper
//   Chatbot.js:     data-theme attribute + localStorage('mindspace-theme')
//   HelpZone.js:    prefs.theme (partially — HelpZone keeps mood-adaptive overlay)
//   Profile.js:     reads THEME_STORE_KEY from Dashboard
//
// All modules now share ONE theme state.
// ─────────────────────────────────────────────────────────────────────────────

const THEME_KEY = 'hs_theme_pref';

const ThemeContext = createContext({
  isDark: true,
  toggle: () => {},
  setTheme: () => {},
});

export const useTheme = () => useContext(ThemeContext);

export const ThemeProvider = ({ children }) => {
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === 'undefined') return true;
    try {
      const stored = localStorage.getItem(THEME_KEY);
      if (stored !== null) return JSON.parse(stored);
      // Also check legacy keys for backward compatibility
      const legacy = localStorage.getItem('mindspace-theme');
      if (legacy) return legacy === 'dark' || legacy === 'contrast';
      // Respect OS preference
      return !window.matchMedia?.('(prefers-color-scheme: light)').matches;
    } catch {
      return true;
    }
  });

  const toggle = useCallback(() => {
    setIsDark(d => {
      const next = !d;
      try { localStorage.setItem(THEME_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const setTheme = useCallback((dark) => {
    setIsDark(dark);
    try { localStorage.setItem(THEME_KEY, JSON.stringify(dark)); } catch {}
  }, []);

  // Apply theme class to document root
  useEffect(() => {
    const root = document.documentElement;

    // Set the canonical class
    root.classList.toggle('hs-light', !isDark);

    // Backward compatibility: also set legacy mechanisms
    // so modules not yet fully migrated still work
    root.classList.toggle('light', !isDark);                     // Dashboard.js
    root.setAttribute('data-theme', isDark ? 'dark' : 'light'); // Chatbot.js
  }, [isDark]);

  const value = useMemo(() => ({ isDark, toggle, setTheme }), [isDark, toggle, setTheme]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};


// ─────────────────────────────────────────────────────────────────────────────
// 4. DESIGN TOKENS HOOK — All tokens, reactive to theme changes
// ─────────────────────────────────────────────────────────────────────────────
//
// Returns CSS variable references (for style={} props) AND raw resolved
// values (for <canvas>, <svg>, or computed styles that can't use CSS vars).
//
// Replaces:
//   Dashboard.js:  useTh()
//   Profile.js:    useTh()  (imported from Dashboard)
//   Chatbot.js:    inline theme object
//   Community.js:  hardcoded color constants
//   Peer.js:       hardcoded color constants
// ─────────────────────────────────────────────────────────────────────────────

export const useDesignTokens = () => {
  const { isDark } = useTheme();

  return useMemo(() => ({
    // ── CSS variable references (use in style={} props) ──
    bg:          'var(--hs-bg)',
    bgElevated:  'var(--hs-bg-elevated)',
    sidebar:     'var(--hs-sidebar)',
    card:        'var(--hs-card)',
    cardHover:   'var(--hs-card-hover)',
    border:      'var(--hs-border)',
    borderMd:    'var(--hs-border-md)',
    borderStr:   'var(--hs-border-str)',
    text:        'var(--hs-text)',
    textHi:      'var(--hs-text-hi)',
    muted:       'var(--hs-muted)',
    mutedHi:     'var(--hs-mutedhi)',
    accent:      'var(--hs-accent)',
    accentDk:    'var(--hs-accent-dk)',
    accentSoft:  'var(--hs-accent-soft)',
    accentMid:   'var(--hs-accent-mid)',
    blue:        'var(--hs-blue)',
    rose:        'var(--hs-rose)',
    gold:        'var(--hs-gold)',
    violet:      'var(--hs-violet)',
    teal:        'var(--hs-teal)',
    overlay:     'var(--hs-overlay)',
    topbar:      'var(--hs-topbar)',
    modalBg:     'var(--hs-modal-bg)',
    tipBg:       'var(--hs-tip-bg)',
    shadowSm:    'var(--hs-shadow-sm)',
    shadowMd:    'var(--hs-shadow-md)',
    shadowLg:    'var(--hs-shadow-lg)',
    shadowXl:    'var(--hs-shadow-xl)',

    // ── Diary tokens ──
    diaryBg:      'var(--hs-diary-bg)',
    diaryPaper:   'var(--hs-diary-paper)',
    diaryText:    'var(--hs-diary-text)',
    diaryMuted:   'var(--hs-diary-muted)',
    diaryAccent:  'var(--hs-diary-accent)',
    diaryRule:    'var(--hs-diary-rule)',

    // ── Raw resolved values (for canvas, SVG, computed) ──
    accentRaw:    isDark ? '#00e5a0' : '#009e6d',
    accentDkRaw:  isDark ? '#00a36e' : '#007a54',
    blueRaw:      isDark ? '#3d9eff' : '#1a7fd4',
    roseRaw:      isDark ? '#ff6b8a' : '#d63060',
    goldRaw:      isDark ? '#ffd060' : '#b87d00',
    violetRaw:    isDark ? '#b16fff' : '#7c3fc4',
    tealRaw:      isDark ? '#00d4e0' : '#0099a8',
    textRaw:      isDark ? '#e8f2ec' : '#0f2018',
    mutedRaw:     isDark ? 'rgba(232,242,236,.42)' : 'rgba(15,32,24,.44)',
    bgRaw:        isDark ? '#050c09' : '#f2f7f4',

    // ── Font stacks (for style={} props) ──
    fontBody:     'var(--hs-font-body)',
    fontDisplay:  'var(--hs-font-display)',
    fontMono:     'var(--hs-font-mono)',
    fontDiary:    'var(--hs-font-diary)',

    // ── Raw font strings (for canvas or inline) ──
    body:         "'Plus Jakarta Sans', 'DM Sans', system-ui, sans-serif",
    display:      "'Cabinet Grotesk', 'Plus Jakarta Sans', sans-serif",
    mono:         "'JetBrains Mono', monospace",

    // ── Radii ──
    radiusSm:     'var(--hs-radius-sm)',
    radiusMd:     'var(--hs-radius-md)',
    radiusLg:     'var(--hs-radius-lg)',
    radiusXl:     'var(--hs-radius-xl)',

    // ── Theme state ──
    isDark,
  }), [isDark]);
};


// ─────────────────────────────────────────────────────────────────────────────
// 5. COMPATIBILITY ALIASES
// ─────────────────────────────────────────────────────────────────────────────
//
// Dashboard.js and Profile.js currently call useTh() — this alias makes
// migration zero-effort for those files.

export const useTh = useDesignTokens;


// ─────────────────────────────────────────────────────────────────────────────
// 6. HELPZONE MOOD-ADAPTIVE PALETTE HELPER
// ─────────────────────────────────────────────────────────────────────────────
//
// HelpZone legitimately uses different colors based on the user's current
// emotional state (e.g., calming blue for anxiety, warm amber for sadness).
// This is a THERAPEUTIC feature, not a design inconsistency. But it should
// still be built on top of the shared system rather than replacing it.
//
// This helper generates an override palette that layers on top of
// the base tokens, so HelpZone still inherits shared typography,
// spacing, and structural tokens.

export const createMoodPalette = (bgHex, accentRgb, options = {}) => {
  const [r, g, b] = accentRgb;
  const strength = options.gradientStrength || 0.14;

  return {
    // Override colors
    bg:          bgHex,
    bgGradient:  `radial-gradient(ellipse at 50% 0%, rgba(${r},${g},${b},${strength}) 0%, rgba(${r},${g},${b},0.04) 50%, ${bgHex} 100%)`,
    card:        `rgba(${r},${g},${b},0.08)`,
    cardHover:   `rgba(${r},${g},${b},0.15)`,
    accent:      `rgb(${r},${g},${b})`,
    accentGlow:  `rgba(${r},${g},${b},0.32)`,
    text:        '#ffffff',
    textMuted:   options.mutedHex || `rgba(${Math.min(r+40,255)},${Math.min(g+40,255)},${Math.min(b+40,255)},0.75)`,
    shadow:      '0 8px 32px rgba(0,0,0,0.35)',
    glow:        `0 0 20px rgba(${r},${g},${b},0.22)`,
    // Inherit shared tokens for everything else
    fontBody:    'var(--hs-font-body)',
    fontDisplay: 'var(--hs-font-display)',
    fontMono:    'var(--hs-font-mono)',
    border:      'var(--hs-border)',
    ...options,
  };
};


// ─────────────────────────────────────────────────────────────────────────────
// 7. UTILITY: Ripple effect (shared by Dashboard, Community, Peer)
// ─────────────────────────────────────────────────────────────────────────────

export const useRipple = () => useCallback((e) => {
  const btn = e.currentTarget;
  const r = document.createElement('span');
  const rect = btn.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height) * 2;
  Object.assign(r.style, {
    position: 'absolute', borderRadius: '50%', pointerEvents: 'none', zIndex: 999,
    width: size + 'px', height: size + 'px',
    left: (e.clientX - rect.left - size / 2) + 'px',
    top: (e.clientY - rect.top - size / 2) + 'px',
    background: 'rgba(255,255,255,.18)',
    animation: 'hs-ripple .6s ease-out forwards',
  });
  btn.appendChild(r);
  setTimeout(() => r.remove(), 650);
}, []);


// ─────────────────────────────────────────────────────────────────────────────
// DEFAULT EXPORT
// ─────────────────────────────────────────────────────────────────────────────

export default {
  ThemeProvider,
  useTheme,
  useDesignTokens,
  useTh,
  useRipple,
  createMoodPalette,
};