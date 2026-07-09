import React, { useState, useEffect, useRef, useCallback, useContext, createContext, useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

// ─── Constants ────────────────────────────────────────────────────────────────
const THEME_STORE_KEY = 'hs_theme_pref';
const GOALS_STORE_KEY = 'hs_pr_goals_v1';
const API = 'http://localhost:5000';

// ─── Font injection ───────────────────────────────────────────────────────────
if (!document.head.querySelector('[data-hs-prof-font]')) {
  const l = document.createElement('link');
  l.rel = 'stylesheet'; l.dataset.hsProfFont = '1';
  l.href = 'https://fonts.googleapis.com/css2?family=Cabinet+Grotesk:wght@400;500;600;700;800;900&family=Zodiak:ital,wght@0,700;1,400&family=JetBrains+Mono:wght@400;500&display=swap';
  document.head.appendChild(l);
}

// ─── Global CSS ───────────────────────────────────────────────────────────────
if (!document.head.querySelector('[data-hs-prof-css]')) {
  const s = document.createElement('style');
  s.dataset.hsProfCss = '1';
  s.textContent = `
    @keyframes hs-pr-in      { from{opacity:0;transform:translateY(18px) scale(.98)} to{opacity:1;transform:none} }
    @keyframes hs-pr-shimmer { 0%{background-position:-500px 0} 100%{background-position:500px 0} }
    @keyframes hs-pr-pulse   { 0%,100%{box-shadow:0 0 0 0 rgba(0,229,160,.4)} 70%{box-shadow:0 0 0 12px rgba(0,229,160,0)} }
    @keyframes hs-pr-drawer  { from{opacity:0;transform:translateX(36px)} to{opacity:1;transform:none} }
    @keyframes hs-pr-toast   { 0%{opacity:0;transform:translateY(12px) scale(.96)} 12%{opacity:1;transform:none} 80%{opacity:1} 100%{opacity:0} }
    @keyframes hs-pr-spin    { to{transform:rotate(360deg)} }
    @keyframes hs-pr-float   { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-6px)} }
    @keyframes hs-pr-badge-in { 0%{opacity:0;transform:scale(.65) rotate(-6deg)} 100%{opacity:1;transform:none} }
    @keyframes hs-pr-count   { 0%{opacity:0;transform:translateY(8px)} 100%{opacity:1;transform:none} }
    @keyframes hs-pr-hero-in { 0%{opacity:0;transform:translateY(-10px)} 100%{opacity:1;transform:none} }
    @keyframes hs-pr-bar-grow{ from{width:0} }
    @keyframes hs-pr-ring    { 0%{stroke-dashoffset:283} }
    @keyframes hs-pr-sweep   { 0%{opacity:0;transform:translateX(-16px)} 100%{opacity:1;transform:none} }
    @keyframes hs-pr-avatar-glow { 0%,100%{box-shadow:0 0 0 4px rgba(0,229,160,.12),0 0 0 8px rgba(0,229,160,.05)} 50%{box-shadow:0 0 0 6px rgba(0,229,160,.22),0 0 0 14px rgba(0,229,160,.08)} }

    .hs-pr-card {
      background: var(--hs-card); border: 1px solid var(--hs-border);
      border-radius: 20px; position: relative; overflow: hidden;
    }
    .hs-pr-card::before {
      content:''; position:absolute; top:0; left:0; right:0; height:1px;
      background: linear-gradient(90deg, transparent, rgba(0,229,160,.3), transparent);
      pointer-events: none;
    }
    .light .hs-pr-card::before {
      background: linear-gradient(90deg, transparent, rgba(0,158,109,.2), transparent);
    }

    .hs-pr-pulse-card {
      transition: transform .22s cubic-bezier(.34,1.56,.64,1), box-shadow .22s ease;
      cursor: default;
    }
    .hs-pr-pulse-card:hover {
      transform: translateY(-4px) scale(1.015);
      box-shadow: 0 12px 36px rgba(0,0,0,.22) !important;
    }

    .hs-pr-achieve {
      transition: transform .2s cubic-bezier(.34,1.56,.64,1), box-shadow .2s ease;
      cursor: default;
    }
    .hs-pr-achieve:hover { transform: translateY(-5px) scale(1.04); }

    .hs-pr-frow { transition: background .13s ease; border-radius: 10px; }
    .hs-pr-frow:hover { background: rgba(255,255,255,.04) !important; }
    .hs-pr-frow:hover .hs-pr-edit-btn { opacity: 1 !important; }
    .light .hs-pr-frow:hover { background: rgba(0,0,0,.028) !important; }
    .hs-pr-edit-btn { opacity: 0; transition: opacity .13s ease; }

    .hs-pr-back { transition: all .15s ease; }
    .hs-pr-back:hover { background: rgba(0,229,160,.1) !important; border-color: rgba(0,229,160,.4) !important; color: var(--hs-accent) !important; }

    .hs-pr-btn-primary {
      background: var(--hs-accent); color: #050c09; border: none; border-radius: 10px;
      padding: 10px 22px; font-size: 13px; font-weight: 800; cursor: pointer;
      transition: opacity .15s, transform .12s, box-shadow .15s;
      font-family: "Cabinet Grotesk","Segoe UI",sans-serif;
    }
    .hs-pr-btn-primary:hover { opacity: .9; transform: translateY(-1px); box-shadow: 0 6px 20px rgba(0,229,160,.28); }
    .hs-pr-btn-primary:active { transform: scale(.97); }
    .hs-pr-btn-primary:disabled { opacity: .4; cursor: not-allowed; transform: none; }

    .hs-pr-btn-ghost {
      background: transparent; border: 1px solid var(--hs-border); border-radius: 10px;
      padding: 10px 18px; font-size: 13px; font-weight: 600; cursor: pointer;
      transition: all .15s; color: var(--hs-mutedhi);
      font-family: "Cabinet Grotesk","Segoe UI",sans-serif;
    }
    .hs-pr-btn-ghost:hover { border-color: var(--hs-mutedhi); background: rgba(255,255,255,.04); }

    .hs-pr-overlay { position:fixed; inset:0; background:rgba(0,0,0,.6); z-index:400; backdrop-filter:blur(6px); }
    .hs-pr-drawer  { animation: hs-pr-drawer .24s cubic-bezier(.22,1,.36,1) both; }

    .hs-pr-input {
      width: 100%; box-sizing: border-box;
      background: var(--hs-card); border: 1.5px solid var(--hs-border);
      border-radius: 10px; padding: 10px 14px; font-size: 13px;
      color: var(--hs-text); font-family: "Cabinet Grotesk","Segoe UI",sans-serif;
      transition: border-color .15s, box-shadow .15s; outline: none;
    }
    .hs-pr-input:focus { border-color: var(--hs-accent); box-shadow: 0 0 0 3px rgba(0,229,160,.12); }
    .hs-pr-input::placeholder { color: var(--hs-muted); }

    .hs-pr-textarea {
      width: 100%; box-sizing: border-box; resize: vertical; min-height: 80px;
      background: var(--hs-card); border: 1.5px solid var(--hs-border);
      border-radius: 10px; padding: 10px 14px; font-size: 13px; line-height: 1.55;
      color: var(--hs-text); font-family: "Cabinet Grotesk","Segoe UI",sans-serif;
      transition: border-color .15s, box-shadow .15s; outline: none;
    }
    .hs-pr-textarea:focus { border-color: var(--hs-accent); box-shadow: 0 0 0 3px rgba(0,229,160,.12); }
    .hs-pr-textarea::placeholder { color: var(--hs-muted); }

    .hs-pr-select {
      width: 100%; box-sizing: border-box;
      background: var(--hs-card); border: 1.5px solid var(--hs-border);
      border-radius: 10px; padding: 10px 14px; font-size: 13px;
      color: var(--hs-text); font-family: "Cabinet Grotesk","Segoe UI",sans-serif;
      transition: border-color .15s; outline: none; cursor: pointer;
      appearance: none; -webkit-appearance: none;
    }
    .hs-pr-select:focus { border-color: var(--hs-accent); box-shadow: 0 0 0 3px rgba(0,229,160,.12); }

    .hs-pr-toggle-track {
      width: 44px; height: 24px; border-radius: 12px; cursor: pointer;
      transition: background .2s ease; position: relative; flex-shrink: 0;
      border: none; padding: 0;
    }
    .hs-pr-toggle-thumb {
      position: absolute; top: 3px; width: 18px; height: 18px;
      border-radius: 50%; background: white;
      transition: left .2s ease; box-shadow: 0 1px 4px rgba(0,0,0,.25);
    }

    .hs-pr-export-btn {
      display: flex; align-items: center; gap: 10px;
      padding: 13px 18px; border-radius: 13px; cursor: pointer;
      border: 1px solid var(--hs-border); background: transparent;
      transition: all .16s ease; font-family: "Cabinet Grotesk","Segoe UI",sans-serif;
      text-align: left; width: 100%;
    }
    .hs-pr-export-btn:hover { border-color: var(--hs-accent); background: rgba(0,229,160,.05); transform: translateY(-1px); }
    .hs-pr-export-btn:disabled { opacity: .5; cursor: not-allowed; transform: none; }

    .hs-pr-sk {
      background: linear-gradient(90deg, rgba(255,255,255,.04) 0%, rgba(255,255,255,.09) 50%, rgba(255,255,255,.04) 100%);
      background-size: 500px 100%; animation: hs-pr-shimmer 1.5s ease-in-out infinite; border-radius: 8px;
    }
    .light .hs-pr-sk {
      background: linear-gradient(90deg, rgba(0,0,0,.04) 0%, rgba(0,0,0,.09) 50%, rgba(0,0,0,.04) 100%);
      background-size: 500px 100%;
    }

    .hs-pr-badge { display:inline-flex; align-items:center; gap:5px; padding:4px 12px; border-radius:50px; font-size:11px; font-weight:700; white-space:nowrap; }
    .hs-pr-ms { transition: transform .18s cubic-bezier(.34,1.56,.64,1); }
    .hs-pr-ms:hover { transform: translateY(-4px) scale(1.03); }
    .hs-pr-toast { animation: hs-pr-toast 3.4s ease forwards; }

    .hs-pr-goal-item { transition: all .15s ease; border-radius: 14px; }
    .hs-pr-goal-item:hover { background: rgba(255,255,255,.04) !important; }

    .hs-pr-stat-btn { transition: all .15s ease; }
    .hs-pr-stat-btn:hover { opacity: .75; transform: scale(.97); }

    ::-webkit-scrollbar { width: 4px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: rgba(0,229,160,.2); border-radius: 3px; }

    select option { background: #0a1610; color: #e8f2ec; }

    @media (max-width: 680px) {
      .hs-pr-twocol { grid-template-columns: 1fr !important; }
      .hs-pr-pulsegrid { grid-template-columns: 1fr 1fr !important; }
      .hs-pr-achievegrid { grid-template-columns: repeat(3,1fr) !important; }
    }
    @media (max-width: 420px) {
      .hs-pr-achievegrid { grid-template-columns: repeat(2,1fr) !important; }
    }
  `;
  document.head.appendChild(s);
}

// ─── Theme ────────────────────────────────────────────────────────────────────
const ThemeCtx = createContext({ isDark: true, toggle: () => {} });
const useTheme = () => useContext(ThemeCtx);
const useTh = () => {
  const { isDark } = useTheme();
  return useMemo(() => ({
    bg: 'var(--hs-bg)', card: 'var(--hs-card)', border: 'var(--hs-border)',
    text: 'var(--hs-text)', muted: 'var(--hs-muted)', mutedHi: 'var(--hs-mutedhi)',
    accent: 'var(--hs-accent)', blue: 'var(--hs-blue)',
    isDark,
    accentRaw: isDark ? '#00e5a0' : '#009e6d',
    blueRaw:   isDark ? '#3d9eff' : '#1a7fd4',
    roseRaw:   isDark ? '#ff6b8a' : '#d63060',
    goldRaw:   isDark ? '#ffd060' : '#b87d00',
    violetRaw: isDark ? '#b16fff' : '#7c3fc4',
    tealRaw:   isDark ? '#00d4e0' : '#0099a8',
    body:    '"Cabinet Grotesk","Segoe UI",sans-serif',
    display: '"Zodiak","Cabinet Grotesk",serif',
    mono:    '"JetBrains Mono",monospace',
  }), [isDark]);
};

// ─── Gradient Mesh Background ─────────────────────────────────────────────────
const GradientMesh = () => {
  const ref = useRef(null);
  const { isDark } = useTheme();
  useEffect(() => {
    const cv = ref.current, ctx = cv.getContext('2d');
    let W = cv.width = window.innerWidth, H = cv.height = window.innerHeight, raf, t = 0;
    const pts = isDark ? [
      { cx:.12, cy:.15, r:560, col:[0,229,160],   a:.07,  ox:.09, oy:.07, spd:.00038, ph:0   },
      { cx:.82, cy:.10, r:480, col:[61,158,255],  a:.055, ox:.07, oy:.11, spd:.00044, ph:1.3 },
      { cx:.48, cy:.62, r:530, col:[177,111,255], a:.045, ox:.11, oy:.07, spd:.00031, ph:2.7 },
      { cx:.04, cy:.80, r:460, col:[0,212,224],   a:.04,  ox:.08, oy:.09, spd:.00040, ph:0.8 },
      { cx:.90, cy:.80, r:500, col:[255,107,138], a:.035, ox:.06, oy:.08, spd:.00035, ph:4.2 },
    ] : [
      { cx:.12, cy:.15, r:560, col:[0,158,109],   a:.055, ox:.09, oy:.07, spd:.00038, ph:0   },
      { cx:.82, cy:.10, r:480, col:[26,127,212],  a:.045, ox:.07, oy:.11, spd:.00044, ph:1.3 },
      { cx:.48, cy:.62, r:530, col:[124,63,196],  a:.035, ox:.11, oy:.07, spd:.00031, ph:2.7 },
      { cx:.04, cy:.80, r:460, col:[0,153,168],   a:.03,  ox:.08, oy:.09, spd:.00040, ph:0.8 },
      { cx:.90, cy:.80, r:500, col:[214,48,96],   a:.025, ox:.06, oy:.08, spd:.00035, ph:4.2 },
    ];
    const draw = () => {
      t++; ctx.clearRect(0, 0, W, H);
      pts.forEach(p => {
        const ang = t * p.spd + p.ph;
        const px = (p.cx + Math.sin(ang) * p.ox) * W, py = (p.cy + Math.cos(ang * .7) * p.oy) * H;
        const gr = ctx.createRadialGradient(px, py, 0, px, py, p.r);
        const [r, g, b] = p.col;
        gr.addColorStop(0,  `rgba(${r},${g},${b},${p.a})`);
        gr.addColorStop(.5, `rgba(${r},${g},${b},${p.a * .38})`);
        gr.addColorStop(1,  `rgba(${r},${g},${b},0)`);
        ctx.fillStyle = gr; ctx.beginPath();
        ctx.ellipse(px, py, p.r, p.r * .74, ang * .2, 0, Math.PI * 2); ctx.fill();
      });
      raf = requestAnimationFrame(draw);
    };
    draw();
    const onResize = () => { W = cv.width = window.innerWidth; H = cv.height = window.innerHeight; };
    window.addEventListener('resize', onResize);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); };
  }, [isDark]);
  return (
    <>
      <canvas ref={ref} style={{ position:'fixed', inset:0, pointerEvents:'none', zIndex:0, opacity: isDark ? 1 : .6 }}/>
      <svg style={{ position:'fixed', inset:0, width:'100%', height:'100%', pointerEvents:'none', zIndex:0, opacity: isDark ? .03 : .016 }}>
        <filter id="hs-pr-noise"><feTurbulence type="fractalNoise" baseFrequency=".72" numOctaves="4" stitchTiles="stitch"/></filter>
        <rect width="100%" height="100%" filter="url(#hs-pr-noise)"/>
      </svg>
    </>
  );
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
const Sk = ({ w='100%', h=14, radius=8, mb=0 }) => (
  <div className="hs-pr-sk" style={{ width:w, height:h, borderRadius:radius, marginBottom:mb, flexShrink:0 }}/>
);

const Toast = ({ message, type='success' }) => {
  const th = useTh();
  const color = type === 'success' ? th.accentRaw : th.roseRaw;
  return (
    <div className="hs-pr-toast" style={{
      position:'fixed', bottom:28, left:'50%', transform:'translateX(-50%)', zIndex:9999,
      background: th.isDark ? 'rgba(8,18,12,.97)' : 'rgba(240,252,246,.98)',
      border:`1px solid ${color}50`, borderRadius:14, padding:'12px 22px',
      display:'flex', alignItems:'center', gap:12,
      boxShadow:`0 6px 36px rgba(0,0,0,.4), 0 0 0 1px ${color}18`,
      backdropFilter:'blur(20px)', minWidth:230, maxWidth:380,
    }}>
      <div style={{
        width:24, height:24, borderRadius:'50%', flexShrink:0,
        background:`${color}20`, border:`1.5px solid ${color}60`,
        display:'flex', alignItems:'center', justifyContent:'center',
        fontSize:11, fontWeight:800, color,
      }}>{type === 'success' ? '✓' : '✕'}</div>
      <span style={{ fontSize:13, fontWeight:600, color:th.text, fontFamily:th.body }}>{message}</span>
    </div>
  );
};

const SH = ({ icon, title, action }) => {
  const th = useTh();
  return (
    <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:18 }}>
      <div style={{
        width:30, height:30, borderRadius:9, flexShrink:0,
        background:`linear-gradient(135deg,${th.accent}22,${th.blue}18)`,
        border:`1px solid ${th.accent}2a`,
        display:'flex', alignItems:'center', justifyContent:'center', fontSize:14,
      }}>{icon}</div>
      <span style={{ fontSize:11, fontWeight:800, color:th.mutedHi, textTransform:'uppercase',
        letterSpacing:'1.1px', fontFamily:th.body, flex:1 }}>{title}</span>
      {action}
    </div>
  );
};

// ─── Mood data helpers ────────────────────────────────────────────────────────
const MOOD_COLORS = ['', '#ff6b8a', '#ffd060', '#3d9eff', '#00d4e0', '#00e5a0'];
const MOOD_LABELS = ['', 'Struggling', 'Low', 'Neutral', 'Peaceful', 'Joyful'];
const MOOD_EMOJI  = ['', '😢', '😔', '😐', '😌', '😊'];
const moodColor = v => v ? (MOOD_COLORS[Math.round(v)] ?? 'rgba(128,128,128,.15)') : 'rgba(128,128,128,.15)';
const moodLabel = v => MOOD_LABELS[Math.round(v)] ?? '—';
const moodEmoji = v => MOOD_EMOJI[Math.round(v)]  ?? '—';

// ─── Journal stat calculation ─────────────────────────────────────────────────
const calcJournalStats = (entries) => {
  if (!entries?.length) return { count: 0, streak: 0, topMood: null, moodDist: {} };
  const sorted = [...entries].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  // streak
  let streak = 0;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = new Set(entries.map(e => new Date(e.timestamp).toDateString()));
  for (let d = new Date(today); ; d.setDate(d.getDate() - 1)) {
    if (days.has(d.toDateString())) streak++;
    else break;
  }
  // mood distribution
  const moodDist = {};
  entries.forEach(e => { (e.moods || []).forEach(m => { moodDist[m] = (moodDist[m] || 0) + 1; }); });
  const topMood = Object.entries(moodDist).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return { count: entries.length, streak, topMood, moodDist };
};

// ─── Wellness Archetype ───────────────────────────────────────────────────────
const getArchetype = (journalCount, helzoneSessions, memberDays) => {
  if (memberDays < 3) return { label:'New Explorer', emoji:'🌱', color:'#00e5a0', desc:'Just starting your wellness journey' };
  if (journalCount > 20 && journalCount > helzoneSessions * 2)
    return { label:'Reflective Writer', emoji:'✍️', color:'#b16fff', desc:'You find clarity through writing' };
  if (helzoneSessions > 15 && helzoneSessions > journalCount)
    return { label:'Mindful Meditator', emoji:'🧘', color:'#3d9eff', desc:'Breathing and stillness guide you' };
  if (journalCount > 10 && helzoneSessions > 10)
    return { label:'Wellness Warrior', emoji:'⚔️', color:'#ffd060', desc:'Balanced across all dimensions' };
  if (journalCount > 5)
    return { label:'Thoughtful Soul', emoji:'💭', color:'#00d4e0', desc:'Introspection is your superpower' };
  return { label:'Wellness Explorer', emoji:'🧭', color:'#00e5a0', desc:'Discovering what works for you' };
};

// ═══════════════════════════════════════════════════════════════════════════════
// WELLNESS PULSE — 4 animated stat cards
// ═══════════════════════════════════════════════════════════════════════════════
const PulseCard = ({ icon, label, value, sub, color, loading, delay=0, ring=false }) => {
  const th = useTh();
  const [show, setShow] = useState(false);
  useEffect(() => { const t = setTimeout(() => setShow(true), delay); return () => clearTimeout(t); }, [delay]);

  return (
    <div className="hs-pr-pulse-card hs-pr-card" style={{
      padding:'22px 20px',
      background: th.isDark
        ? `linear-gradient(145deg,${color}10 0%,${color}04 100%)`
        : `linear-gradient(145deg,${color}08 0%,${color}02 100%)`,
      opacity: show ? 1 : 0,
      transform: show ? 'none' : 'translateY(14px) scale(.97)',
      transition: `opacity .4s ease ${delay}ms, transform .4s cubic-bezier(.22,1,.36,1) ${delay}ms`,
      boxShadow: `0 4px 24px rgba(0,0,0,.12), inset 0 1px 0 ${color}18`,
    }}>
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:14 }}>
        <div style={{
          width:40, height:40, borderRadius:12, flexShrink:0,
          background:`${color}18`, border:`1px solid ${color}35`,
          display:'flex', alignItems:'center', justifyContent:'center', fontSize:18,
        }}>{icon}</div>
        {ring && !loading && (
          <svg width="44" height="44" style={{ flexShrink:0 }}>
            <circle cx="22" cy="22" r="18" fill="none" stroke={`${color}20`} strokeWidth="3.5"/>
            <circle cx="22" cy="22" r="18" fill="none" stroke={color} strokeWidth="3.5"
              strokeDasharray={`${((parseFloat(value)||0)/5)*113} 113`}
              strokeLinecap="round" transform="rotate(-90 22 22)"
              style={{ transition:'stroke-dasharray .9s cubic-bezier(.22,1,.36,1)' }}/>
            <text x="22" y="27" textAnchor="middle" fill={color} fontSize="10" fontWeight="800"
              fontFamily='"Cabinet Grotesk",sans-serif'>{value}</text>
          </svg>
        )}
      </div>
      {loading ? (
        <><Sk w="70%" h={28} mb={8}/><Sk w="50%" h={13}/></>
      ) : (
        <>
          <div style={{
            fontSize:28, fontWeight:900, color, fontFamily:th.display,
            lineHeight:1, marginBottom:5,
            animation: show ? `hs-pr-count .5s ease ${delay + 200}ms both` : 'none',
          }}>{value}</div>
          <div style={{ fontSize:13, fontWeight:700, color:th.text, marginBottom:3, fontFamily:th.body }}>{label}</div>
          {sub && <div style={{ fontSize:11, color:th.muted, fontFamily:th.body }}>{sub}</div>}
        </>
      )}
      <div style={{
        position:'absolute', bottom:0, left:0, right:0, height:3, borderRadius:'0 0 20px 20px',
        background:`linear-gradient(90deg,transparent,${color}50,transparent)`,
      }}/>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// ACHIEVEMENTS SYSTEM
// ═══════════════════════════════════════════════════════════════════════════════
const ACHIEVEMENTS = [
  { id:'first_step',    icon:'🌱', title:'First Step',       desc:'Joined HealthSphere',                color:'#00e5a0', unlock:d=>d.memberDays>=0 },
  { id:'ink_soul',      icon:'✍️', title:'Ink & Soul',       desc:'Wrote your first journal entry',     color:'#b16fff', unlock:d=>d.journalCount>=1 },
  { id:'mood_mapper',   icon:'📊', title:'Mood Mapper',      desc:'Logged mood for 7 days',             color:'#3d9eff', unlock:d=>d.moodDaysLogged>=7 },
  { id:'breath_first',  icon:'🌊', title:'First Breath',     desc:'Completed a mindfulness session',    color:'#00d4e0', unlock:d=>d.helzoneSessions>=1 },
  { id:'week_warrior',  icon:'🔥', title:'Week Warrior',     desc:'7-day journaling streak',            color:'#ffd060', unlock:d=>d.journalStreak>=7 },
  { id:'chatbot_friend',icon:'💬', title:'Open Heart',       desc:'Reached out to the AI companion',    color:'#ff6b8a', unlock:d=>d.chatSessionCount>=1 },
  { id:'monthly',       icon:'📅', title:'Monthly Maven',    desc:'30 days on HealthSphere',            color:'#00e5a0', unlock:d=>d.memberDays>=30 },
  { id:'zen_10',        icon:'🧘', title:'Zen Practitioner', desc:'10 mindfulness sessions completed',  color:'#3d9eff', unlock:d=>d.helzoneSessions>=10 },
  { id:'prolific',      icon:'📚', title:'Prolific Penman',  desc:'Wrote 30 journal entries',           color:'#b16fff', unlock:d=>d.journalCount>=30 },
  { id:'mindful_hour',  icon:'⏱️', title:'Mindful Hour',     desc:'60 minutes of mindfulness practice', color:'#00d4e0', unlock:d=>d.helpzoneMinutes>=60 },
  { id:'warrior_90',    icon:'🏆', title:'Wellness Warrior', desc:'90 days on HealthSphere',            color:'#ffd060', unlock:d=>d.memberDays>=90 },
  { id:'crystal',       icon:'💎', title:'Consistency Crystal', desc:'30-day journaling streak',        color:'#00e5a0', unlock:d=>d.journalStreak>=30 },
];

// progress toward next unlock (0–1)
const achieveProgress = (a, d) => {
  if (a.id === 'first_step')    return 1;
  if (a.id === 'ink_soul')      return Math.min(d.journalCount,1);
  if (a.id === 'mood_mapper')   return Math.min(d.moodDaysLogged/7, 1);
  if (a.id === 'breath_first')  return Math.min(d.helzoneSessions,1);
  if (a.id === 'week_warrior')  return Math.min(d.journalStreak/7, 1);
  if (a.id === 'chatbot_friend')return Math.min(d.chatSessionCount,1);
  if (a.id === 'monthly')       return Math.min(d.memberDays/30, 1);
  if (a.id === 'zen_10')        return Math.min(d.helzoneSessions/10, 1);
  if (a.id === 'prolific')      return Math.min(d.journalCount/30, 1);
  if (a.id === 'mindful_hour')  return Math.min(d.helpzoneMinutes/60, 1);
  if (a.id === 'warrior_90')    return Math.min(d.memberDays/90, 1);
  if (a.id === 'crystal')       return Math.min(d.journalStreak/30, 1);
  return 0;
};

const AchievementBadge = ({ achievement, unlocked, progress, delay }) => {
  const th = useTh();
  const [show, setShow] = useState(false);
  const [hov, setHov] = useState(false);
  useEffect(() => { const t = setTimeout(() => setShow(true), delay); return () => clearTimeout(t); }, [delay]);
  const pct = Math.round((progress || 0) * 100);

  return (
    <div
      className="hs-pr-achieve"
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        padding:'16px 12px',
        borderRadius:16,
        border:`1px solid ${unlocked ? `${achievement.color}40` : th.border}`,
        background: unlocked
          ? th.isDark ? `${achievement.color}10` : `${achievement.color}08`
          : th.isDark ? 'rgba(255,255,255,.025)' : 'rgba(0,0,0,.02)',
        display:'flex', flexDirection:'column', alignItems:'center', gap:8, textAlign:'center',
        position:'relative', overflow:'hidden',
        boxShadow: unlocked && hov ? `0 0 24px ${achievement.color}30` : 'none',
        opacity: show ? 1 : 0,
        transform: show ? 'none' : 'scale(.7) translateY(8px)',
        transition: `opacity .35s ease ${delay}ms, transform .35s cubic-bezier(.34,1.56,.64,1) ${delay}ms, box-shadow .2s ease`,
        filter: unlocked ? 'none' : 'grayscale(1) opacity(.4)',
      }}
    >
      {/* Glow when unlocked */}
      {unlocked && (
        <div style={{
          position:'absolute', inset:0, borderRadius:16,
          background:`radial-gradient(ellipse at 50% 30%,${achievement.color}14 0%,transparent 65%)`,
          pointerEvents:'none',
        }}/>
      )}

      <div style={{
        fontSize:28, lineHeight:1,
        filter: unlocked ? 'none' : 'grayscale(1)',
        animation: unlocked ? 'hs-pr-float 4s ease-in-out infinite' : 'none',
        animationDelay: `${delay * .3}ms`,
      }}>{achievement.icon}</div>

      <div>
        <div style={{ fontSize:11, fontWeight:800, color: unlocked ? achievement.color : th.muted,
          fontFamily:th.body, lineHeight:1.2, marginBottom:3 }}>{achievement.title}</div>
        <div style={{ fontSize:10, color:th.muted, fontFamily:th.body, lineHeight:1.4 }}>{achievement.desc}</div>
      </div>

      {/* Progress bar for locked */}
      {!unlocked && pct > 0 && (
        <div style={{ width:'100%', height:3, borderRadius:99, background:th.isDark?'rgba(255,255,255,.06)':'rgba(0,0,0,.06)' }}>
          <div style={{ height:'100%', width:`${pct}%`, borderRadius:99,
            background:`linear-gradient(90deg,${achievement.color}70,${achievement.color})`,
            animation:'hs-pr-bar-grow .8s ease both', animationDelay:`${delay + 300}ms`,
          }}/>
        </div>
      )}

      {!unlocked && pct > 0 && (
        <div style={{ fontSize:9, color:th.muted, fontFamily:th.body }}>{pct}% complete</div>
      )}

      {unlocked && (
        <div style={{
          position:'absolute', top:8, right:8,
          width:16, height:16, borderRadius:'50%',
          background:achievement.color,
          display:'flex', alignItems:'center', justifyContent:'center',
          fontSize:8, color:'#050c09', fontWeight:900,
        }}>✓</div>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// WELLNESS GOALS
// ═══════════════════════════════════════════════════════════════════════════════
const GOAL_TEMPLATES = [
  { id:'journal_daily', icon:'📝', title:'Journal Daily',      desc:'Write at least one entry per day',     unit:'day streak', autoKey:'journalStreak' },
  { id:'meditate_3pw',  icon:'🧘', title:'Meditate 3× Week',   desc:'Complete 3 mindfulness sessions weekly', unit:'sessions',   autoKey:'helzoneSessions' },
  { id:'mood_log',      icon:'📊', title:'Daily Mood Logging', desc:'Log your mood every day this week',    unit:'days',       autoKey:'moodDaysLogged' },
  { id:'breathing',     icon:'🌊', title:'Breathwork Practice',desc:'Complete 10 breathing exercises',      unit:'sessions',   autoKey:'helzoneSessions' },
  { id:'community',     icon:'👥', title:'Connect with Others', desc:'Engage in the Community Circle',      unit:'days active',autoKey:'memberDays' },
];

const GoalsCard = ({ userStats }) => {
  const th = useTh();
  const [goals, setGoals] = useState(() => {
    try { return JSON.parse(localStorage.getItem(GOALS_STORE_KEY) || '[]'); } catch { return []; }
  });
  const [adding, setAdding] = useState(false);
  const [selTemplate, setSelTemplate] = useState(GOAL_TEMPLATES[0].id);
  const [target, setTarget] = useState(7);

  const saveGoals = (g) => {
    setGoals(g);
    try { localStorage.setItem(GOALS_STORE_KEY, JSON.stringify(g)); } catch {}
  };

  const addGoal = () => {
    const tmpl = GOAL_TEMPLATES.find(t => t.id === selTemplate);
    if (!tmpl) return;
    const newGoal = { id: Date.now(), templateId: tmpl.id, icon: tmpl.icon, title: tmpl.title,
      desc: tmpl.desc, target: Number(target), unit: tmpl.unit, autoKey: tmpl.autoKey,
      createdAt: new Date().toISOString() };
    saveGoals([...goals, newGoal]);
    setAdding(false);
  };

  const removeGoal = (id) => saveGoals(goals.filter(g => g.id !== id));

  const getProgress = (goal) => {
    const val = userStats?.[goal.autoKey] ?? 0;
    return Math.min(val / goal.target, 1);
  };

  return (
    <div className="hs-pr-card" style={{ padding:'22px 20px' }}>
      <SH icon="🎯" title="Wellness Goals"
        action={
          !adding && (
            <button onClick={() => setAdding(true)} style={{
              fontSize:11, fontWeight:700, color:th.accentRaw, background:'none', border:'none',
              cursor:'pointer', padding:'4px 10px', borderRadius:7, fontFamily:th.body,
              transition:'background .13s',
            }}
              onMouseEnter={e => e.currentTarget.style.background = `${th.accentRaw}12`}
              onMouseLeave={e => e.currentTarget.style.background = 'none'}
            >+ Add Goal</button>
          )
        }
      />

      {/* Add goal form */}
      {adding && (
        <div style={{
          padding:'14px', borderRadius:12, marginBottom:14,
          background: th.isDark ? 'rgba(0,229,160,.05)' : 'rgba(0,158,109,.04)',
          border:`1px solid ${th.accentRaw}28`,
        }}>
          <div style={{ fontSize:12, fontWeight:700, color:th.mutedHi, marginBottom:10, fontFamily:th.body }}>
            Choose a goal template
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:6, marginBottom:12 }}>
            {GOAL_TEMPLATES.map(t => (
              <label key={t.id} style={{
                display:'flex', alignItems:'center', gap:10, padding:'8px 10px', borderRadius:9,
                cursor:'pointer', border:`1px solid ${selTemplate===t.id?`${th.accentRaw}50`:th.border}`,
                background: selTemplate===t.id ? `${th.accentRaw}0a` : 'transparent',
                transition:'all .13s',
              }}>
                <input type="radio" name="goal-tmpl" value={t.id}
                  checked={selTemplate===t.id} onChange={() => setSelTemplate(t.id)}
                  style={{ accentColor:th.accentRaw, flexShrink:0 }}/>
                <span style={{ fontSize:14 }}>{t.icon}</span>
                <div>
                  <div style={{ fontSize:12, fontWeight:700, color:th.text, fontFamily:th.body }}>{t.title}</div>
                  <div style={{ fontSize:10, color:th.muted, fontFamily:th.body }}>{t.desc}</div>
                </div>
              </label>
            ))}
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:12 }}>
            <label style={{ fontSize:11, fontWeight:700, color:th.mutedHi, fontFamily:th.body, flexShrink:0 }}>
              Target:
            </label>
            <input type="number" min={1} max={365} value={target}
              onChange={e => setTarget(e.target.value)}
              className="hs-pr-input" style={{ width:80, padding:'6px 10px', fontSize:13 }}/>
            <span style={{ fontSize:11, color:th.muted, fontFamily:th.body }}>
              {GOAL_TEMPLATES.find(t => t.id === selTemplate)?.unit}
            </span>
          </div>
          <div style={{ display:'flex', gap:8 }}>
            <button className="hs-pr-btn-primary" onClick={addGoal} style={{ fontSize:12, padding:'8px 16px' }}>
              Add Goal
            </button>
            <button className="hs-pr-btn-ghost" onClick={() => setAdding(false)} style={{ fontSize:12, padding:'8px 14px' }}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Goals list */}
      {goals.length === 0 && !adding ? (
        <div style={{
          padding:'28px 16px', textAlign:'center',
          border:`1.5px dashed ${th.border}`, borderRadius:14,
        }}>
          <div style={{ fontSize:28, marginBottom:8 }}>🎯</div>
          <div style={{ fontSize:13, color:th.muted, fontFamily:th.body, marginBottom:12, lineHeight:1.6 }}>
            Set personal wellness goals to stay motivated and track your growth
          </div>
          <button className="hs-pr-btn-primary" onClick={() => setAdding(true)} style={{ fontSize:12, padding:'9px 18px' }}>
            Set Your First Goal
          </button>
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
          {goals.map((goal, i) => {
            const prog = getProgress(goal);
            const pct = Math.round(prog * 100);
            const done = pct >= 100;
            return (
              <div key={goal.id} className="hs-pr-goal-item" style={{
                padding:'14px 16px',
                border:`1px solid ${done ? `${th.accentRaw}40` : th.border}`,
                background: done ? `${th.accentRaw}08` : 'transparent',
                animation:`hs-pr-sweep .35s ease ${i * 60}ms both`,
              }}>
                <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:10 }}>
                  <div style={{
                    width:34, height:34, borderRadius:10, flexShrink:0,
                    background: done ? `${th.accentRaw}20` : `${th.blueRaw}14`,
                    border:`1px solid ${done?`${th.accentRaw}40`:`${th.blueRaw}30`}`,
                    display:'flex', alignItems:'center', justifyContent:'center', fontSize:15,
                  }}>{done ? '✅' : goal.icon}</div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontSize:13, fontWeight:700, color:th.text, fontFamily:th.body }}>{goal.title}</div>
                    <div style={{ fontSize:10, color:th.muted, fontFamily:th.body }}>{goal.desc}</div>
                  </div>
                  <div style={{ textAlign:'right', flexShrink:0 }}>
                    <div style={{ fontSize:13, fontWeight:800, color:done?th.accentRaw:th.text, fontFamily:th.body }}>
                      {Math.min(userStats?.[goal.autoKey]??0, goal.target)}/{goal.target}
                    </div>
                    <div style={{ fontSize:10, color:th.muted, fontFamily:th.body }}>{goal.unit}</div>
                  </div>
                  <button onClick={() => removeGoal(goal.id)} title="Remove" style={{
                    width:26, height:26, borderRadius:8, background:'none',
                    border:`1px solid rgba(255,107,138,.2)`, cursor:'pointer',
                    display:'flex', alignItems:'center', justifyContent:'center',
                    fontSize:11, color:th.roseRaw, flexShrink:0, transition:'all .13s',
                  }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,107,138,.1)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'none'}
                  >✕</button>
                </div>
                <div style={{ height:6, borderRadius:99, background:th.isDark?'rgba(255,255,255,.06)':'rgba(0,0,0,.06)' }}>
                  <div style={{
                    height:'100%', width:`${pct}%`, borderRadius:99,
                    background: done
                      ? `linear-gradient(90deg,${th.accentRaw},${th.tealRaw})`
                      : `linear-gradient(90deg,${th.blueRaw},${th.accentRaw})`,
                    transition:'width .9s cubic-bezier(.22,1,.36,1)',
                    boxShadow: done ? `0 0 10px ${th.accentRaw}40` : 'none',
                  }}/>
                </div>
                <div style={{ display:'flex', justifyContent:'space-between', marginTop:5 }}>
                  <span style={{ fontSize:10, color:done?th.accentRaw:th.muted, fontFamily:th.body, fontWeight:done?700:400 }}>
                    {done ? '🎉 Goal achieved!' : `${pct}% complete`}
                  </span>
                  <span style={{ fontSize:10, color:th.muted, fontFamily:th.body }}>
                    Started {new Date(goal.createdAt).toLocaleDateString('en-US',{month:'short',day:'numeric'})}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// MOOD HEATMAP (30-day)
// ═══════════════════════════════════════════════════════════════════════════════
const MoodHeatmap = ({ days }) => {
  const th = useTh();
  const [hov, setHov] = useState(null);
  if (!days?.length) return null;
  const firstDow = new Date(days[0].date + 'T12:00:00').getDay();
  const padded = [...Array(firstDow).fill(null), ...days];
  const rem = padded.length % 7;
  const full = rem ? [...padded, ...Array(7 - rem).fill(null)] : padded;
  return (
    <div>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:6, marginBottom:8 }}>
        {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => (
          <div key={d} style={{ textAlign:'center', fontSize:9, fontWeight:700,
            color:th.muted, fontFamily:th.body, letterSpacing:'.2px' }}>{d}</div>
        ))}
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:6 }}>
        {full.map((d, i) => {
          if (!d) return <div key={i} style={{ aspectRatio:'1', borderRadius:9, background:'transparent' }}/>;
          const col = moodColor(d.mood);
          const isH = hov?.i === i;
          const ds = d.date ? new Date(d.date + 'T12:00:00').toLocaleDateString('en-US',
            { weekday:'short', month:'short', day:'numeric' }) : '';
          return (
            <div key={i}
              onMouseEnter={() => setHov({ ...d, ds, i })}
              onMouseLeave={() => setHov(null)}
              style={{
                aspectRatio:'1', borderRadius:9, background:col, boxSizing:'border-box',
                cursor:'default',
                border: isH ? `2.5px solid ${th.accentRaw}` : '2.5px solid transparent',
                boxShadow: isH ? `0 0 14px ${col}90` : 'none',
                transform: isH ? 'scale(1.14)' : 'scale(1)',
                transition:'transform .12s ease,border-color .12s,box-shadow .12s',
              }}/>
          );
        })}
      </div>
      <div style={{
        marginTop:14, minHeight:52, padding:'12px 16px',
        background: th.isDark ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.03)',
        borderRadius:12, border:`1px solid ${hov ? th.border : 'transparent'}`,
        display:'flex', alignItems:'center', gap:12, transition:'border-color .14s',
      }}>
        {hov ? (
          <>
            <span style={{ fontSize:26 }}>{hov.mood ? moodEmoji(hov.mood) : '😶'}</span>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:13, fontWeight:700, color:th.text, fontFamily:th.body }}>{hov.ds}</div>
              {hov.mood
                ? <div style={{ fontSize:12, color:th.muted, marginTop:2 }}>
                    <span style={{ color:moodColor(hov.mood), fontWeight:700 }}>{moodLabel(hov.mood)}</span>
                    {' · '}{hov.mood}/5
                  </div>
                : <div style={{ fontSize:12, color:th.muted, marginTop:2 }}>No mood logged</div>}
            </div>
            {hov.mood && (
              <div style={{ width:34, height:34, borderRadius:'50%', flexShrink:0,
                background:`${moodColor(hov.mood)}20`, border:`2px solid ${moodColor(hov.mood)}50`,
                display:'flex', alignItems:'center', justifyContent:'center',
                fontSize:11, fontWeight:800, color:moodColor(hov.mood) }}>{hov.mood}/5</div>
            )}
          </>
        ) : (
          <span style={{ fontSize:12, color:th.muted, fontStyle:'italic', fontFamily:th.body }}>
            Hover over any day to see mood details
          </span>
        )}
      </div>
      {/* Legend */}
      <div style={{ display:'flex', flexWrap:'wrap', gap:10, marginTop:12, alignItems:'center' }}>
        <span style={{ fontSize:10, color:th.muted, fontWeight:700, fontFamily:th.body }}>Scale:</span>
        {MOOD_LABELS.slice(1).map((lbl, i) => (
          <div key={lbl} style={{ display:'flex', alignItems:'center', gap:4 }}>
            <div style={{ width:10, height:10, borderRadius:3, background:MOOD_COLORS[i+1], flexShrink:0 }}/>
            <span style={{ fontSize:10, color:th.muted, fontFamily:th.body }}>{lbl}</span>
          </div>
        ))}
        <div style={{ display:'flex', alignItems:'center', gap:4 }}>
          <div style={{ width:10, height:10, borderRadius:3, background:'rgba(128,128,128,.25)', flexShrink:0 }}/>
          <span style={{ fontSize:10, color:th.muted, fontFamily:th.body }}>No data</span>
        </div>
      </div>
    </div>
  );
};

// ─── Mood Trend Chart (7-day area chart) ──────────────────────────────────────
const MoodTrendChart = ({ heatmap }) => {
  const th = useTh();
  if (!heatmap?.length) return null;
  const last7 = [...heatmap].slice(-7).map(d => ({
    day: d.date ? new Date(d.date + 'T12:00:00').toLocaleDateString('en-US',{ weekday:'short' }) : '—',
    mood: d.mood || null,
    fill: moodColor(d.mood),
  }));
  if (!last7.some(d => d.mood)) return null;

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.[0]) return null;
    const val = payload[0].value;
    return (
      <div style={{
        background: th.isDark ? 'rgba(8,18,12,.95)' : 'rgba(240,252,246,.97)',
        border:`1px solid ${th.border}`, borderRadius:10, padding:'8px 12px',
        fontSize:12, color:th.text, fontFamily:th.body,
        boxShadow:'0 4px 20px rgba(0,0,0,.3)',
      }}>
        <div style={{ fontWeight:700 }}>{val ? `${moodEmoji(val)} ${moodLabel(val)}` : 'No data'}</div>
        {val && <div style={{ color:th.muted, fontSize:10 }}>{val}/5</div>}
      </div>
    );
  };

  return (
    <ResponsiveContainer width="100%" height={110}>
      <AreaChart data={last7} margin={{ top:10, right:8, left:-28, bottom:0 }}>
        <defs>
          <linearGradient id="moodGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={th.accentRaw} stopOpacity={0.25}/>
            <stop offset="95%" stopColor={th.accentRaw} stopOpacity={0}/>
          </linearGradient>
        </defs>
        <XAxis dataKey="day" tick={{ fontSize:10, fill:th.muted, fontFamily:th.body }} axisLine={false} tickLine={false}/>
        <YAxis domain={[0,5]} tick={{ fontSize:9, fill:th.muted }} axisLine={false} tickLine={false} ticks={[1,2,3,4,5]}/>
        <Tooltip content={<CustomTooltip/>}/>
        <Area type="monotone" dataKey="mood" stroke={th.accentRaw} strokeWidth={2}
          fill="url(#moodGrad)" dot={{ r:3, fill:th.accentRaw, strokeWidth:0 }}
          activeDot={{ r:5, fill:th.accentRaw, strokeWidth:0 }} connectNulls={false}/>
      </AreaChart>
    </ResponsiveContainer>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// PROFILE COMPLETENESS
// ═══════════════════════════════════════════════════════════════════════════════
const PROFILE_FIELDS = [
  { key:'full_name', label:'Full Name' },
  { key:'age',       label:'Age' },
  { key:'phone',     label:'Phone' },
  { key:'country',   label:'Country' },
  { key:'state',     label:'State/Region' },
  { key:'bio',       label:'Bio' },
  { key:'gender',    label:'Gender', skip: v => ['Prefer not to say','prefer_not_to_say'].includes(v) },
];

const ProfileCompleteness = ({ profile, onEdit }) => {
  const th = useTh();
  const filled  = PROFILE_FIELDS.filter(f => { const v = profile?.[f.key]; return v && !(f.skip && f.skip(v)); });
  const missing = PROFILE_FIELDS.filter(f => { const v = profile?.[f.key]; return !v || (f.skip && f.skip(v)); });
  const pct     = Math.round((filled.length / PROFILE_FIELDS.length) * 100);
  const color   = pct === 100 ? th.accentRaw : pct >= 60 ? th.goldRaw : th.roseRaw;
  const [barW,  setBarW] = useState(0);
  useEffect(() => { const t = setTimeout(() => setBarW(pct), 400); return () => clearTimeout(t); }, [pct]);

  return (
    <div style={{
      background: th.isDark ? `${color}0c` : `${color}07`,
      border:`1px solid ${color}2a`, borderRadius:16, padding:'16px 20px',
    }}>
      <div style={{ display:'flex', alignItems:'center', gap:14, flexWrap:'wrap' }}>
        <div style={{
          width:52, height:52, borderRadius:'50%', flexShrink:0,
          background:`conic-gradient(${color} ${pct * 3.6}deg, ${th.isDark?'rgba(255,255,255,.06)':'rgba(0,0,0,.06)'} 0deg)`,
          display:'flex', alignItems:'center', justifyContent:'center',
        }}>
          <div style={{
            width:38, height:38, borderRadius:'50%',
            background: th.isDark ? '#050c09' : '#f0f8f4',
            display:'flex', alignItems:'center', justifyContent:'center',
            fontSize:11, fontWeight:800, color, fontFamily:th.body,
          }}>{pct}%</div>
        </div>
        <div style={{ flex:1, minWidth:120 }}>
          <div style={{ fontSize:13, fontWeight:700, color:th.text, marginBottom:2, fontFamily:th.body }}>
            {pct === 100 ? '✓ Profile complete!' : `Profile ${pct}% complete`}
          </div>
          {missing.length > 0 && (
            <div style={{ fontSize:11, color:th.muted, fontFamily:th.body, lineHeight:1.5 }}>
              Missing: {missing.map(f => f.label).join(' · ')}
            </div>
          )}
        </div>
        {missing.length > 0 && (
          <button className="hs-pr-btn-primary" onClick={onEdit} style={{ fontSize:12, padding:'8px 16px', flexShrink:0 }}>
            Complete Profile →
          </button>
        )}
      </div>
      <div style={{ marginTop:12, height:5, borderRadius:99,
        background: th.isDark ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.06)' }}>
        <div style={{ height:'100%', width:`${barW}%`, borderRadius:99, background:color,
          transition:'width .9s cubic-bezier(.4,0,.2,1)' }}/>
      </div>
    </div>
  );
};

// ─── Milestone card ───────────────────────────────────────────────────────────
const Milestone = ({ icon, label, value, color, sub }) => {
  const th = useTh();
  return (
    <div className="hs-pr-ms" style={{
      flex:'1 1 130px', padding:'18px 14px', borderRadius:16,
      background: th.isDark ? 'rgba(255,255,255,.032)' : 'rgba(0,0,0,.022)',
      border:`1px solid ${th.border}`,
      display:'flex', flexDirection:'column', alignItems:'center', gap:6, textAlign:'center',
    }}>
      <div style={{ width:38, height:38, borderRadius:11, background:`${color}18`,
        border:`1px solid ${color}33`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:17 }}>
        {icon}
      </div>
      <div style={{ fontSize:17, fontWeight:900, color, fontFamily:th.display, lineHeight:1 }}>{value}</div>
      <div style={{ fontSize:11, fontWeight:600, color:th.mutedHi, fontFamily:th.body }}>{label}</div>
      {sub && <div style={{ fontSize:10, color:th.muted, fontFamily:th.body }}>{sub}</div>}
    </div>
  );
};

// ─── Field row (editable) ────────────────────────────────────────────────────
const FieldRow = ({ icon, label, value, mono=false, accent=false, onEdit, onClear }) => {
  const th = useTh();
  const empty = !value;
  return (
    <div className="hs-pr-frow" style={{
      display:'flex', alignItems:'center', padding:'10px 10px', marginBottom:2, position:'relative',
    }}>
      <span style={{ fontSize:16, width:28, flexShrink:0, textAlign:'center', opacity:empty?.4:1 }}>{icon}</span>
      <span style={{ fontSize:11, fontWeight:600, color:th.muted, width:110, flexShrink:0,
        paddingLeft:4, fontFamily:th.body }}>{label}</span>
      {empty ? (
        <button onClick={onEdit} style={{ flex:1, textAlign:'left', background:'none', border:'none', cursor:'pointer',
          padding:'2px 4px', display:'flex', alignItems:'center', gap:5 }}>
          <span style={{ fontSize:11, color:th.accentRaw, fontWeight:700, fontFamily:th.body }}>+ Add</span>
        </button>
      ) : (
        <span style={{
          fontSize:13, fontWeight:600, flex:1, paddingLeft:4, paddingRight:4,
          color: accent ? th.accentRaw : th.text,
          fontFamily: mono ? th.mono : th.body,
          overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap',
        }}>{value}</span>
      )}
      <div className="hs-pr-edit-btn" style={{ display:'flex', gap:4, flexShrink:0 }}>
        <button onClick={onEdit} title="Edit" style={{
          width:26, height:26, borderRadius:7, background:'none',
          border:`1px solid ${th.border}`, cursor:'pointer',
          display:'flex', alignItems:'center', justifyContent:'center',
          fontSize:12, color:th.muted, transition:'all .13s',
        }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = th.accentRaw; e.currentTarget.style.color = th.accentRaw; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = th.border; e.currentTarget.style.color = th.muted; }}
        >✎</button>
        {!empty && onClear && (
          <button onClick={onClear} title="Clear" style={{
            width:26, height:26, borderRadius:7, background:'none',
            border:'1px solid rgba(255,107,138,.3)', cursor:'pointer',
            display:'flex', alignItems:'center', justifyContent:'center',
            fontSize:12, color:'#ff6b8a', transition:'all .13s',
          }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,107,138,.1)'}
            onMouseLeave={e => e.currentTarget.style.background = 'none'}
          >✕</button>
        )}
      </div>
    </div>
  );
};

const AccountRow = ({ icon, label, value, mono=false, accent=false }) => {
  const th = useTh();
  if (!value) return null;
  return (
    <div style={{ display:'flex', alignItems:'center', padding:'10px 10px', marginBottom:2 }}>
      <span style={{ fontSize:16, width:28, flexShrink:0, textAlign:'center' }}>{icon}</span>
      <span style={{ fontSize:11, fontWeight:600, color:th.muted, width:120, flexShrink:0,
        paddingLeft:4, fontFamily:th.body }}>{label}</span>
      <span style={{ fontSize:13, fontWeight:600, flex:1, paddingLeft:4,
        color: accent ? th.accentRaw : th.text,
        fontFamily: mono ? th.mono : th.body,
        overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{value}</span>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// BIO CARD
// ═══════════════════════════════════════════════════════════════════════════════
const BioCard = ({ bio, username, onUpdated, showToast }) => {
  const th = useTh();
  const [editing, setEditing] = useState(false);
  const [text,    setText]    = useState(bio || '');
  const [saving,  setSaving]  = useState(false);
  useEffect(() => { setText(bio || ''); }, [bio]);

  const handleSave = async () => {
    if (text.length > 200) { showToast('Bio must be 200 characters or fewer', 'error'); return; }
    setSaving(true);
    try {
      const res = await fetch(`${API}/api/user/${username}`, {
        method:'PUT', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ bio: text.trim() || null }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      onUpdated(text.trim() || null);
      setEditing(false);
      showToast('Bio updated!');
    } catch(e) { showToast(e.message || 'Failed to save bio', 'error'); }
    setSaving(false);
  };

  return (
    <div className="hs-pr-card" style={{ padding:'22px 24px', marginBottom:16 }}>
      <SH icon="📝" title="About Me"
        action={
          !editing && (
            <button onClick={() => setEditing(true)} style={{
              fontSize:11, fontWeight:700, color:th.accentRaw, background:'none', border:'none',
              cursor:'pointer', padding:'4px 8px', borderRadius:6, fontFamily:th.body, transition:'background .13s',
            }}
              onMouseEnter={e => e.currentTarget.style.background = `${th.accentRaw}12`}
              onMouseLeave={e => e.currentTarget.style.background = 'none'}
            >{bio ? '✎ Edit' : '+ Add'}</button>
          )
        }
      />
      {editing ? (
        <div>
          <textarea className="hs-pr-textarea" value={text} onChange={e => setText(e.target.value)}
            placeholder="Share something about yourself or your wellness journey…"
            maxLength={200} autoFocus style={{ marginBottom:6, borderColor:text.length>200?th.roseRaw:undefined }}/>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:12 }}>
            <span style={{ fontSize:11, color:text.length>180?th.roseRaw:th.muted, fontFamily:th.body }}>
              {text.length}/200
            </span>
          </div>
          <div style={{ display:'flex', gap:8 }}>
            <button className="hs-pr-btn-primary" onClick={handleSave} disabled={saving||text.length>200}
              style={{ fontSize:12, padding:'8px 18px' }}>
              {saving ? 'Saving…' : 'Save'}
            </button>
            <button className="hs-pr-btn-ghost" onClick={() => { setEditing(false); setText(bio||''); }}
              style={{ fontSize:12, padding:'8px 14px' }}>Cancel</button>
          </div>
        </div>
      ) : bio ? (
        <p style={{ margin:0, fontSize:14, color:th.text, lineHeight:1.7, fontFamily:th.body,
          fontStyle:'italic', borderLeft:`3px solid ${th.accentRaw}`, paddingLeft:14 }}>
          "{bio}"
        </p>
      ) : (
        <div style={{ padding:'20px', textAlign:'center', border:`1.5px dashed ${th.border}`, borderRadius:12 }}>
          <div style={{ fontSize:24, marginBottom:8 }}>📝</div>
          <div style={{ fontSize:13, color:th.muted, fontFamily:th.body, marginBottom:10 }}>
            Share something about yourself or your wellness journey
          </div>
          <button className="hs-pr-btn-primary" onClick={() => setEditing(true)} style={{ fontSize:12, padding:'8px 18px' }}>
            + Add Bio
          </button>
        </div>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// PREFERENCES CARD
// ═══════════════════════════════════════════════════════════════════════════════
const TIMEZONES = [
  'UTC','America/New_York','America/Chicago','America/Denver','America/Los_Angeles',
  'America/Sao_Paulo','Europe/London','Europe/Paris','Europe/Berlin','Europe/Moscow',
  'Asia/Dubai','Asia/Kolkata','Asia/Dhaka','Asia/Bangkok','Asia/Singapore',
  'Asia/Shanghai','Asia/Tokyo','Asia/Seoul','Australia/Sydney','Pacific/Auckland',
];
const LOCALES = [
  {value:'en',label:'English'},{value:'hi',label:'हिन्दी (Hindi)'},{value:'es',label:'Español (Spanish)'},
  {value:'fr',label:'Français (French)'},{value:'de',label:'Deutsch (German)'},
  {value:'pt',label:'Português (Portuguese)'},{value:'ar',label:'العربية (Arabic)'},
  {value:'ja',label:'日本語 (Japanese)'},{value:'zh',label:'中文 (Chinese)'},
  {value:'ko',label:'한국어 (Korean)'},{value:'ru',label:'Русский (Russian)'},
];

const PreferencesCard = ({ profile, username, onUpdated, showToast }) => {
  const th = useTh();
  const { isDark, toggle } = useTheme();
  const [tz,     setTz]     = useState(profile?.timezone || '');
  const [locale, setLocale] = useState(profile?.locale   || '');
  const [saving, setSaving] = useState('');

  const savePref = async (field, value) => {
    setSaving(field);
    try {
      const res = await fetch(`${API}/api/user/${username}`, {
        method:'PUT', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ [field]: value || null }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      onUpdated({ [field]: value || null });
      showToast('Preference saved!');
    } catch(e) { showToast(e.message || 'Failed to save', 'error'); }
    setSaving('');
  };

  const rowStyle = { display:'flex', alignItems:'center', justifyContent:'space-between',
    padding:'14px 0', borderBottom:`1px solid ${th.border}`, gap:16 };
  const labelStyle = { display:'flex', flexDirection:'column', gap:3, flex:1 };

  return (
    <div className="hs-pr-card" style={{ padding:'22px 24px', marginBottom:16 }}>
      <SH icon="⚙️" title="Preferences"/>

      <div style={rowStyle}>
        <div style={labelStyle}>
          <span style={{ fontSize:13, fontWeight:700, color:th.text, fontFamily:th.body }}>
            {isDark ? '🌙 Dark Mode' : '☀️ Light Mode'}
          </span>
          <span style={{ fontSize:11, color:th.muted, fontFamily:th.body }}>
            Appearance — synced across all modules
          </span>
        </div>
        <button className="hs-pr-toggle-track" onClick={toggle}
          style={{ background:isDark?th.accentRaw:'rgba(128,128,128,.2)' }}>
          <div className="hs-pr-toggle-thumb" style={{ left:isDark?23:3 }}/>
        </button>
      </div>

      <div style={{ ...rowStyle, flexWrap:'wrap' }}>
        <div style={labelStyle}>
          <span style={{ fontSize:13, fontWeight:700, color:th.text, fontFamily:th.body }}>🕐 Timezone</span>
          <span style={{ fontSize:11, color:th.muted, fontFamily:th.body }}>Used for mood and journal timestamps</span>
        </div>
        <div style={{ display:'flex', gap:8, alignItems:'center', flexShrink:0 }}>
          <div style={{ position:'relative', width:200 }}>
            <select className="hs-pr-select" value={tz} onChange={e => setTz(e.target.value)}
              style={{ width:200, padding:'8px 30px 8px 12px', fontSize:12 }}>
              <option value="">Select timezone</option>
              {TIMEZONES.map(z => <option key={z} value={z}>{z.replace(/_/g,' ')}</option>)}
            </select>
            <div style={{ position:'absolute', right:10, top:'50%', transform:'translateY(-50%)',
              pointerEvents:'none', color:th.muted, fontSize:10 }}>▾</div>
          </div>
          <button className="hs-pr-btn-primary" onClick={() => savePref('timezone', tz)}
            disabled={saving==='timezone'||tz===(profile?.timezone||'')}
            style={{ fontSize:12, padding:'8px 14px', flexShrink:0 }}>
            {saving==='timezone' ? '…' : 'Save'}
          </button>
        </div>
      </div>

      <div style={{ ...rowStyle, borderBottom:'none', flexWrap:'wrap' }}>
        <div style={labelStyle}>
          <span style={{ fontSize:13, fontWeight:700, color:th.text, fontFamily:th.body }}>🗣 Language</span>
          <span style={{ fontSize:11, color:th.muted, fontFamily:th.body }}>Your preferred app interface language</span>
        </div>
        <div style={{ display:'flex', gap:8, alignItems:'center', flexShrink:0 }}>
          <div style={{ position:'relative', width:200 }}>
            <select className="hs-pr-select" value={locale} onChange={e => setLocale(e.target.value)}
              style={{ width:200, padding:'8px 30px 8px 12px', fontSize:12 }}>
              <option value="">English (default)</option>
              {LOCALES.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
            </select>
            <div style={{ position:'absolute', right:10, top:'50%', transform:'translateY(-50%)',
              pointerEvents:'none', color:th.muted, fontSize:10 }}>▾</div>
          </div>
          <button className="hs-pr-btn-primary" onClick={() => savePref('locale', locale)}
            disabled={saving==='locale'||locale===(profile?.locale||'')}
            style={{ fontSize:12, padding:'8px 14px', flexShrink:0 }}>
            {saving==='locale' ? '…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// DATA EXPORT CARD
// ═══════════════════════════════════════════════════════════════════════════════
const toCSV = (rows, cols) => {
  const escape = v => { const s = v==null?'':String(v); return s.includes(',')||s.includes('"')||s.includes('\n')?`"${s.replace(/"/g,'""')}"`:s; };
  return [cols.join(','), ...rows.map(r => cols.map(c => escape(r[c])).join(','))].join('\n');
};
const downloadBlob = (content, filename, mime='text/csv') => {
  const blob = new Blob([content], { type:mime });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
};

const DataExportCard = ({ username, showToast }) => {
  const th = useTh();
  const [loadJ, setLoadJ] = useState(false);
  const [loadM, setLoadM] = useState(false);

  const exportJournals = async () => {
    setLoadJ(true);
    try {
      const res  = await fetch(`${API}/api/journal/${username}`);
      if (!res.ok) throw new Error('Failed to fetch journals');
      const data = await res.json();
      if (!data.length) { showToast('No journal entries to export', 'error'); return; }
      const rows = data.map(j => ({
        Date: j.timestamp ? new Date(j.timestamp).toLocaleDateString('en-US') : '',
        Time: j.timestamp ? new Date(j.timestamp).toLocaleTimeString('en-US') : '',
        Sentiment: j.sentiment || '', Moods: (j.moods||[]).join('; '),
        Tags: (j.tags||[]).join('; '), Entry: (j.content||'').replace(/\n/g,' '),
        Insight: (j.insight||'').replace(/\n/g,' '),
      }));
      downloadBlob(toCSV(rows,['Date','Time','Sentiment','Moods','Tags','Entry','Insight']),
        `healthsphere-journals-${username}-${new Date().toISOString().slice(0,10)}.csv`);
      showToast(`Exported ${data.length} journal ${data.length===1?'entry':'entries'}`);
    } catch(e) { showToast(e.message||'Export failed','error'); }
    setLoadJ(false);
  };

  const exportMoods = async () => {
    setLoadM(true);
    try {
      const res  = await fetch(`${API}/api/mood/${username}?days=365`);
      if (!res.ok) throw new Error('Failed to fetch moods');
      const data = await res.json();
      if (!data.length) { showToast('No mood data to export','error'); return; }
      const rows = data.map(m => ({ Date:m.date||'', 'Mood Value':m.value||'', 'Mood Label':m.label||'', Source:m.source||'' }));
      downloadBlob(toCSV(rows,['Date','Mood Value','Mood Label','Source']),
        `healthsphere-moods-${username}-${new Date().toISOString().slice(0,10)}.csv`);
      showToast(`Exported ${data.length} mood entries`);
    } catch(e) { showToast(e.message||'Export failed','error'); }
    setLoadM(false);
  };

  const Spin = () => <span style={{ width:16, height:16, borderRadius:'50%', flexShrink:0,
    border:`2px solid ${th.accentRaw}40`, borderTopColor:th.accentRaw,
    display:'inline-block', animation:'hs-pr-spin .6s linear infinite' }}/>;

  return (
    <div className="hs-pr-card" style={{ padding:'22px 24px', marginBottom:16 }}>
      <SH icon="📤" title="Export Your Data"/>
      <p style={{ margin:'0 0 18px', fontSize:12, color:th.muted, fontFamily:th.body, lineHeight:1.6 }}>
        Download a complete copy of your personal data as CSV files. Your data belongs to you.
      </p>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
        <button className="hs-pr-export-btn" onClick={exportJournals} disabled={loadJ||loadM}>
          <div style={{ width:40, height:40, borderRadius:12, flexShrink:0,
            background:`${th.accentRaw}16`, border:`1px solid ${th.accentRaw}35`,
            display:'flex', alignItems:'center', justifyContent:'center', fontSize:18 }}>
            {loadJ ? <Spin/> : '📓'}
          </div>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:13, fontWeight:700, color:th.text, fontFamily:th.body }}>Journal Entries</div>
            <div style={{ fontSize:11, color:th.muted, marginTop:2, fontFamily:th.body }}>
              {loadJ ? 'Preparing…' : 'All entries with moods & tags — CSV'}
            </div>
          </div>
          {!loadJ && <span style={{ fontSize:16, color:th.muted, flexShrink:0 }}>↓</span>}
        </button>

        <button className="hs-pr-export-btn" onClick={exportMoods} disabled={loadJ||loadM}>
          <div style={{ width:40, height:40, borderRadius:12, flexShrink:0,
            background:`${th.blueRaw}16`, border:`1px solid ${th.blueRaw}35`,
            display:'flex', alignItems:'center', justifyContent:'center', fontSize:18 }}>
            {loadM ? <Spin/> : '📊'}
          </div>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:13, fontWeight:700, color:th.text, fontFamily:th.body }}>Mood History</div>
            <div style={{ fontSize:11, color:th.muted, marginTop:2, fontFamily:th.body }}>
              {loadM ? 'Preparing…' : 'Last 365 days of mood logs — CSV'}
            </div>
          </div>
          {!loadM && <span style={{ fontSize:16, color:th.muted, flexShrink:0 }}>↓</span>}
        </button>
      </div>
      <div style={{ marginTop:14, padding:'10px 14px', borderRadius:10,
        background:`${th.accentRaw}08`, border:`1px solid ${th.accentRaw}20`,
        fontSize:11, color:th.muted, fontFamily:th.body, lineHeight:1.6,
        display:'flex', alignItems:'flex-start', gap:8 }}>
        <span style={{ fontSize:13, flexShrink:0 }}>🔒</span>
        Files are generated locally in your browser — no data is sent to any third party.
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// EDIT DRAWER
// ═══════════════════════════════════════════════════════════════════════════════
const GENDER_OPTIONS = [
  {value:'',               label:'Prefer not to say'},
  {value:'Male',           label:'Male'},
  {value:'Female',         label:'Female'},
  {value:'Non-binary',     label:'Non-binary'},
  {value:'Other',          label:'Other'},
];

const EditDrawer = ({ profile, username, onClose, onSaved }) => {
  const th = useTh();
  const [form, setForm] = useState({
    full_name: profile?.full_name  || '',
    phone:     profile?.phone      || '',
    age:       profile?.age        || '',
    gender:    (profile?.gender && !['Prefer not to say','prefer_not_to_say'].includes(profile.gender)) ? profile.gender : '',
    country:   profile?.country    || '',
    state:     profile?.state      || '',
    bio:       profile?.bio        || '',
  });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const set = (k, v) => { setForm(f => ({ ...f, [k]:v })); setErrors(e => ({ ...e, [k]:'' })); };

  const validate = () => {
    const e = {};
    if (form.age!==''&&form.age!==null) { const n=Number(form.age); if(!Number.isInteger(n)||n<1||n>120) e.age='Age must be 1–120'; }
    if (form.phone&&!/^[+\d\s\-().]{6,20}$/.test(form.phone)) e.phone='Enter a valid phone number';
    if (form.bio.length>200) e.bio=`Bio is ${form.bio.length}/200 characters`;
    return e;
  };

  const handleSave = async () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setSaving(true);
    try {
      const payload = {
        full_name: form.full_name.trim()||null, phone:form.phone.trim()||null,
        age: form.age!==''?Number(form.age):null, gender:form.gender||null,
        country:form.country.trim()||null, state:form.state.trim()||null, bio:form.bio.trim()||null,
      };
      const res = await fetch(`${API}/api/user/${username}`, {
        method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error||'Save failed');
      onSaved(payload);
    } catch(err) { onSaved(null, err.message); }
    setSaving(false);
  };

  const backdropRef = useRef(null);
  const handleBackdrop = e => { if (e.target === backdropRef.current) onClose(); };

  return (
    <div ref={backdropRef} className="hs-pr-overlay" onClick={handleBackdrop}
      style={{ display:'flex', alignItems:'flex-start', justifyContent:'flex-end' }}>
      <div className="hs-pr-drawer" style={{
        width:Math.min(460, window.innerWidth - 24), height:'100vh', overflowY:'auto',
        background: th.isDark ? '#0a1610' : '#f4fbf7',
        borderLeft:`1px solid ${th.border}`, padding:'32px 28px 48px',
        boxShadow:'-10px 0 60px rgba(0,0,0,.45)', fontFamily:th.body,
      }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:28 }}>
          <div>
            <h2 style={{ margin:0, fontSize:20, fontWeight:900, color:th.text, fontFamily:th.display }}>Edit Profile</h2>
            <p style={{ margin:'4px 0 0', fontSize:12, color:th.muted }}>Changes are saved to your account</p>
          </div>
          <button onClick={onClose} style={{ width:34, height:34, borderRadius:10, background:'none',
            border:`1px solid ${th.border}`, cursor:'pointer', color:th.muted, fontSize:16,
            display:'flex', alignItems:'center', justifyContent:'center', transition:'all .13s' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor=th.roseRaw; e.currentTarget.style.color=th.roseRaw; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor=th.border; e.currentTarget.style.color=th.muted; }}
          >✕</button>
        </div>

        <div style={{ height:1, background:th.border, marginBottom:24 }}/>
        <div style={{ padding:'10px 14px', borderRadius:10, marginBottom:24,
          background:`${th.blueRaw}0d`, border:`1px solid ${th.blueRaw}22`,
          fontSize:11, color:th.muted, lineHeight:1.6 }}>
          🔐 <strong style={{ color:th.mutedHi }}>Username</strong> and <strong style={{ color:th.mutedHi }}>email</strong> cannot be changed here.
        </div>

        <div style={{ marginBottom:18 }}>
          <label style={{ display:'flex', alignItems:'center', justifyContent:'space-between',
            fontSize:12, fontWeight:700, color:th.mutedHi, marginBottom:7, fontFamily:th.body }}>
            <span>📝 Bio / About Me</span>
            <span style={{ fontSize:10, fontWeight:600, color:form.bio.length>180?th.roseRaw:th.muted }}>
              {form.bio.length}/200
            </span>
          </label>
          <textarea className="hs-pr-textarea" value={form.bio} onChange={e => set('bio',e.target.value)}
            placeholder="Write something about yourself or your wellness journey…" maxLength={200}
            style={{ borderColor:errors.bio?th.roseRaw:undefined }}/>
          {errors.bio && <div style={{ fontSize:11, color:th.roseRaw, marginTop:5 }}>⚠ {errors.bio}</div>}
        </div>

        {[
          {key:'full_name',label:'Full Name',      icon:'👤',type:'text',  placeholder:'Your full name'},
          {key:'phone',    label:'Phone Number',   icon:'📱',type:'tel',   placeholder:'+1 555 000 0000'},
          {key:'age',      label:'Age',            icon:'🎂',type:'number',placeholder:'e.g. 25'},
          {key:'country',  label:'Country',        icon:'🌍',type:'text',  placeholder:'e.g. India'},
          {key:'state',    label:'State / Region', icon:'📍',type:'text',  placeholder:'e.g. Gujarat'},
        ].map(({ key, label, icon, type, placeholder }) => (
          <div key={key} style={{ marginBottom:18 }}>
            <label style={{ display:'flex', alignItems:'center', gap:6,
              fontSize:12, fontWeight:700, color:th.mutedHi, marginBottom:7, fontFamily:th.body }}>
              <span>{icon}</span> {label}
              {form[key] && (
                <button onClick={() => set(key,'')} style={{ marginLeft:'auto', fontSize:10, fontWeight:700,
                  color:th.roseRaw, background:'none', border:'none', cursor:'pointer',
                  padding:'2px 6px', borderRadius:5, transition:'background .13s' }}
                  onMouseEnter={e => e.currentTarget.style.background='rgba(255,107,138,.1)'}
                  onMouseLeave={e => e.currentTarget.style.background='none'}
                >✕ Clear</button>
              )}
            </label>
            <input className="hs-pr-input" type={type} value={form[key]}
              onChange={e => set(key,e.target.value)} placeholder={placeholder}
              min={type==='number'?1:undefined} max={type==='number'?120:undefined}
              style={{ borderColor:errors[key]?th.roseRaw:undefined }}/>
            {errors[key] && <div style={{ fontSize:11, color:th.roseRaw, marginTop:5 }}>⚠ {errors[key]}</div>}
          </div>
        ))}

        <div style={{ marginBottom:24 }}>
          <label style={{ display:'flex', alignItems:'center', gap:6,
            fontSize:12, fontWeight:700, color:th.mutedHi, marginBottom:7, fontFamily:th.body }}>
            <span>⚧️</span> Gender
          </label>
          <div style={{ position:'relative' }}>
            <select className="hs-pr-select" value={form.gender} onChange={e => set('gender',e.target.value)}>
              {GENDER_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <div style={{ position:'absolute', right:12, top:'50%', transform:'translateY(-50%)',
              pointerEvents:'none', color:th.muted, fontSize:11 }}>▾</div>
          </div>
        </div>

        <div style={{ display:'flex', gap:10, marginTop:8 }}>
          <button className="hs-pr-btn-primary" onClick={handleSave} disabled={saving} style={{ flex:1 }}>
            {saving ? (
              <span style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:7 }}>
                <span style={{ width:13, height:13, borderRadius:'50%', border:'2px solid rgba(5,12,9,.3)',
                  borderTopColor:'#050c09', display:'inline-block', animation:'hs-pr-spin .6s linear infinite' }}/>
                Saving…
              </span>
            ) : 'Save Changes'}
          </button>
          <button className="hs-pr-btn-ghost" onClick={onClose} style={{ flexShrink:0 }}>Cancel</button>
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN PROFILE PAGE
// ═══════════════════════════════════════════════════════════════════════════════
const ProfilePage = ({ username, onBack }) => {
  const th = useTh();

  // ── Core state ────────────────────────────────────────────────────────────
  const [profile,       setProfile]       = useState(null);
  const [heatmap,       setHeatmap]       = useState(null);
  const [journalStats,  setJournalStats]  = useState({ count:0, streak:0, topMood:null });
  const [helzoneStats,  setHelzoneStats]  = useState({ totalMinutes:0, sessionsCompleted:0, currentStreak:0 });
  const [chatSessionCount, setChatSessionCount] = useState(0);
  const [loading,       setLoading]       = useState(true);
  const [entered,       setEntered]       = useState(false);
  const [editOpen,      setEditOpen]      = useState(false);
  const [toast,         setToast]         = useState(null);
  const [activeTab,     setActiveTab]     = useState('overview'); // overview | info | settings

  const showToast = useCallback((message, type='success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3400);
  }, []);

  // ── Data loading ──────────────────────────────────────────────────────────
  const loadAll = useCallback(async () => {
    setLoading(true);
    
    try {
      const [pr, wr, jr, cr] = await Promise.allSettled([
        fetch(`${API}/api/user/${username}`),
        fetch(`${API}/api/wellness/${username}`),
        fetch(`${API}/api/journal/${username}`),
        fetch(`${API}/api/chat/sessions/${username}`),
      ]);
      if (pr.status==='fulfilled' && pr.value.ok) setProfile(await pr.value.json());
      if (wr.status==='fulfilled' && wr.value.ok) {
        const w = await wr.value.json();
        setHeatmap(w.heatmap ?? null);
      }
      if (jr.status==='fulfilled' && jr.value.ok) {
        const entries = await jr.value.json();
        setJournalStats(calcJournalStats(entries));
      }
      if (cr.status==='fulfilled' && cr.value.ok) {
        const sessions = await cr.value.json();
        setChatSessionCount(Array.isArray(sessions) ? sessions.length : 0);
      }
    } catch {}

    // HelpZone stats from localStorage
    try {
      const hz = JSON.parse(localStorage.getItem('helpzone_prefs') || '{}');
      if (hz.stats) setHelzoneStats({
        totalMinutes:    hz.stats.totalMinutes    || 0,
        sessionsCompleted:hz.stats.sessionsCompleted || 0,
        currentStreak:   hz.stats.currentStreak   || 0,
      });
    } catch {}

    setLoading(false);
  }, [username]);

  useEffect(() => {
    loadAll();
    const t = setTimeout(() => setEntered(true), 60);
    return () => clearTimeout(t);
  }, [loadAll]);

  // ── Derived values ────────────────────────────────────────────────────────
  const fmtDate = (iso, opts={ year:'numeric', month:'long', day:'numeric' }) =>
    iso ? new Date(iso).toLocaleDateString('en-US', opts) : null;

  const memberDays  = profile?.member_since ? Math.floor((Date.now() - new Date(profile.member_since)) / 86400000) : null;
  const memberWeeks = memberDays !== null ? Math.floor(memberDays / 7) : null;
  const genderDisplay = (profile?.gender && !['Prefer not to say','prefer_not_to_say'].includes(profile.gender)) ? profile.gender : null;
  const location    = [profile?.state, profile?.country].filter(Boolean).join(', ') || null;
  const ageFmt      = profile?.age ? `${profile.age} years old` : null;

  const avgMood = useMemo(() => {
    if (!heatmap?.length) return null;
    const vals = heatmap.filter(d => d.mood).map(d => d.mood);
    if (!vals.length) return null;
    return (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1);
  }, [heatmap]);

  const moodDaysLogged = useMemo(() => heatmap?.filter(d => d.mood).length ?? 0, [heatmap]);


  // Archetype
  const archetype = useMemo(() =>
    getArchetype(journalStats.count, helzoneStats.sessionsCompleted, memberDays ?? 0),
  [journalStats.count, helzoneStats.sessionsCompleted, memberDays]);

  // User stats object (for achievements & goals)
  const userStats = useMemo(() => ({
    memberDays:         memberDays ?? 0,
    journalCount:       journalStats.count,
    journalStreak:      journalStats.streak,
    moodDaysLogged,
    helzoneSessions:    helzoneStats.sessionsCompleted,
    helpzoneMinutes:    helzoneStats.totalMinutes,
    chatSessionCount,
  }), [memberDays, journalStats, moodDaysLogged, helzoneStats, chatSessionCount]);

  // Achievements
  const { unlocked: unlockedAchievements, locked: lockedAchievements } = useMemo(() => {
    const unlocked = ACHIEVEMENTS.filter(a => a.unlock(userStats));
    const locked   = ACHIEVEMENTS.filter(a => !a.unlock(userStats));
    return { unlocked, locked };
  }, [userStats]);

  const handleSaved = useCallback((patch, errMsg) => {
    if (errMsg) { showToast(errMsg, 'error'); return; }
    setProfile(p => {
      if (!p) return p;
      const next = { ...p, ...patch };
      if (patch.gender===null||patch.gender==='') next.gender = 'Prefer not to say';
      return next;
    });
    setEditOpen(false);
    showToast('Profile updated!');
  }, [showToast]);

  const clearField = useCallback(async (field) => {
    try {
      const res = await fetch(`${API}/api/user/${username}`, {
        method:'PUT', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({ [field]:null }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      setProfile(p => ({ ...p, [field]:null }));
      showToast(`${field.replace(/_/g,' ')} cleared`);
    } catch(e) { showToast(e.message||'Failed to clear','error'); }
  }, [username, showToast]);

  const patchProfile = useCallback((patch) => setProfile(p => p ? { ...p, ...patch } : p), []);

  // ── Tab config ────────────────────────────────────────────────────────────
  const tabs = [
    { id:'overview',  label:'Overview',  icon:'🧭' },
    { id:'info',      label:'Profile',   icon:'👤' },
    { id:'settings',  label:'Settings',  icon:'⚙️' },
  ];

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div style={{
      minHeight:'100vh', background:th.bg, fontFamily:th.body,
      overflowX:'hidden', position:'relative',
      opacity: entered ? 1 : 0, transform: entered ? 'none' : 'translateY(10px)',
      transition:'opacity .3s ease, transform .3s ease',
    }}>
      <GradientMesh/>

      {/* ─── TOP BAR ──────────────────────────────────────────────────────── */}
      <div style={{
        position:'sticky', top:0, zIndex:200,
        background: th.isDark ? 'rgba(5,12,9,.88)' : 'rgba(242,250,246,.92)',
        backdropFilter:'blur(22px)', WebkitBackdropFilter:'blur(22px)',
        borderBottom:`1px solid ${th.border}`,
        padding:'0 24px', height:56,
        display:'flex', alignItems:'center', justifyContent:'space-between', gap:12,
      }}>
        <button className="hs-pr-back" onClick={onBack} style={{
          display:'flex', alignItems:'center', gap:8,
          padding:'7px 15px 7px 11px', borderRadius:10,
          border:`1px solid ${th.border}`, background:'transparent',
          cursor:'pointer', color:th.mutedHi, fontSize:13, fontWeight:700, fontFamily:th.body,
        }}>
          <span style={{ fontSize:17 }}>←</span> Dashboard
        </button>

        {/* Breadcrumb */}
        <div style={{ display:'flex', alignItems:'center', gap:6 }}>
          <span style={{ fontSize:12, color:th.muted }}>HealthSphere</span>
          <span style={{ fontSize:12, color:th.muted }}>›</span>
          <span style={{ fontSize:12, fontWeight:700, color:th.text }}>
            {!loading && profile?.full_name ? profile.full_name : username}
          </span>
        </div>

        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <span style={{ fontSize:18 }}>🧠</span>
          <span style={{ fontSize:14, fontWeight:800, color:th.accent, fontFamily:th.body }}>HealthSphere</span>
        </div>
      </div>

      {/* ─── HERO BANNER ──────────────────────────────────────────────────── */}
      <div style={{
        position:'relative', overflow:'hidden',
        background: th.isDark
          ? 'linear-gradient(160deg,rgba(0,229,160,.09) 0%,rgba(61,158,255,.07) 40%,rgba(177,111,255,.05) 100%)'
          : 'linear-gradient(160deg,rgba(0,158,109,.07) 0%,rgba(26,127,212,.05) 40%,rgba(124,63,196,.03) 100%)',
        borderBottom:`1px solid ${th.border}`,
        animation:'hs-pr-hero-in .5s ease both',
      }}>
        {/* Decorative blobs */}
        <div style={{ position:'absolute', top:-80, right:-80, width:320, height:320, borderRadius:'50%', pointerEvents:'none',
          background:`radial-gradient(circle,${th.isDark?'rgba(0,229,160,.12)':'rgba(0,158,109,.08)'} 0%,transparent 70%)` }}/>
        <div style={{ position:'absolute', bottom:-60, left:-60, width:260, height:260, borderRadius:'50%', pointerEvents:'none',
          background:`radial-gradient(circle,${th.isDark?'rgba(61,158,255,.09)':'rgba(26,127,212,.07)'} 0%,transparent 70%)` }}/>
        <div style={{ position:'absolute', top:'30%', left:'55%', width:200, height:200, borderRadius:'50%', pointerEvents:'none',
          background:`radial-gradient(circle,${th.isDark?'rgba(177,111,255,.07)':'rgba(124,63,196,.05)'} 0%,transparent 70%)` }}/>

        <div style={{ maxWidth:880, margin:'0 auto', padding:'40px 28px 32px', position:'relative', zIndex:1 }}>
          <div style={{ display:'flex', alignItems:'flex-start', gap:28, flexWrap:'wrap' }}>

            {/* Avatar */}
            <div style={{ position:'relative', flexShrink:0 }}>
              <div style={{
                width:100, height:100, borderRadius:28, flexShrink:0,
                background:`linear-gradient(135deg,${th.accentRaw}55,${th.blueRaw}44,${th.violetRaw}33)`,
                border:`2.5px solid ${th.accentRaw}60`,
                display:'flex', alignItems:'center', justifyContent:'center',
                fontSize:42, fontWeight:900, color:'white', fontFamily:th.display,
                animation:'hs-pr-avatar-glow 3.5s ease-in-out infinite',
                textShadow:`0 2px 12px ${th.accentRaw}50`,
              }}>
                {username?.[0]?.toUpperCase() || 'U'}
              </div>
              {/* Online indicator */}
              <div style={{
                position:'absolute', bottom:6, right:6, width:18, height:18, borderRadius:'50%',
                background:'linear-gradient(135deg,#10b981,#059669)',
                border:`3px solid ${th.isDark?'#050c09':'#f0f8f4'}`,
                boxShadow:'0 0 10px rgba(16,185,129,.7)',
              }}/>
            </div>

            {/* Identity block */}
            <div style={{ flex:1, minWidth:200 }}>
              {loading ? (
                <><Sk w={240} h={34} mb={8}/><Sk w={160} h={16} mb={14}/><Sk w={300} h={28}/></>
              ) : (
                <>
                  <div style={{ display:'flex', alignItems:'center', gap:10, flexWrap:'wrap', marginBottom:4 }}>
                    <h1 style={{ fontSize:30, fontWeight:900, color:th.text, lineHeight:1.05,
                      fontFamily:th.display, margin:0, letterSpacing:'-.4px' }}>
                      {profile?.full_name || username}
                    </h1>
                    {/* Archetype badge */}
                    <span style={{
                      padding:'4px 12px', borderRadius:50, fontSize:11, fontWeight:800,
                      background:`${archetype.color}18`, border:`1px solid ${archetype.color}40`,
                      color:archetype.color, display:'flex', alignItems:'center', gap:5,
                      animation:'hs-pr-badge-in .5s ease .3s both',
                    }}>
                      {archetype.emoji} {archetype.label}
                    </span>
                  </div>

                  <div style={{ fontSize:12, color:th.muted, marginBottom:12,
                    fontFamily:th.mono, display:'flex', alignItems:'center', gap:6, flexWrap:'wrap' }}>
                    <span style={{ color:th.accentRaw }}>@{username}</span>
                    {location && <><span style={{ color:th.border }}>·</span><span>📍 {location}</span></>}
                    {profile?.age && <><span style={{ color:th.border }}>·</span><span>🎂 {profile.age} yrs</span></>}
                    {profile?.timezone && <><span style={{ color:th.border }}>·</span><span>🕐 {profile.timezone.split('/').pop().replace(/_/g,' ')}</span></>}
                  </div>

                  {/* Archetype tagline */}
                  <p style={{ margin:'0 0 14px', fontSize:13, color:th.muted, fontFamily:th.body,
                    fontStyle:'italic', lineHeight:1.5 }}>
                    "{archetype.desc}"
                  </p>

                  {/* Badges row */}
                  <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
                    <span className="hs-pr-badge" style={{ background:`${th.accentRaw}16`,
                      border:`1px solid ${th.accentRaw}38`, color:th.accentRaw }}>✦ HealthSphere Member</span>
                    {profile?.email_verified && (
                      <span className="hs-pr-badge" style={{ background:'rgba(16,185,129,.12)',
                        border:'1px solid rgba(16,185,129,.3)', color:'#10b981' }}>✓ Verified</span>
                    )}
                    {genderDisplay && (
                      <span className="hs-pr-badge" style={{ background:`${th.goldRaw}14`,
                        border:`1px solid ${th.goldRaw}30`, color:th.goldRaw }}>{genderDisplay}</span>
                    )}
                    {memberDays !== null && (
                      <span className="hs-pr-badge" style={{ background:`${th.violetRaw}12`,
                        border:`1px solid ${th.violetRaw}28`, color:th.violetRaw }}>
                        🗓 {memberDays === 0 ? 'Joined today' : `${memberDays} day${memberDays===1?'':'s'} on platform`}
                      </span>
                    )}
                    {unlockedAchievements.length > 0 && (
                      <span className="hs-pr-badge" style={{ background:`${th.goldRaw}14`,
                        border:`1px solid ${th.goldRaw}30`, color:th.goldRaw }}>
                        🏅 {unlockedAchievements.length} Achievement{unlockedAchievements.length!==1?'s':''}
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Edit button */}
            {!loading && (
              <button className="hs-pr-btn-primary" onClick={() => setEditOpen(true)}
                style={{ flexShrink:0, alignSelf:'flex-start' }}>
                ✎ Edit Profile
              </button>
            )}
          </div>

          {/* Member since strip */}
          {!loading && profile?.member_since && (
            <div style={{ marginTop:24, paddingTop:18, borderTop:`1px solid ${th.border}30`,
              display:'flex', alignItems:'center', gap:16, flexWrap:'wrap' }}>
              <div style={{
                display:'inline-flex', alignItems:'center', gap:8,
                padding:'7px 14px', borderRadius:10,
                background: th.isDark ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.03)',
                border:`1px solid ${th.border}`, fontSize:12, color:th.mutedHi, fontFamily:th.body,
              }}>
                🌱 Member since <strong style={{ color:th.text }}>
                  {fmtDate(profile.member_since, { month:'long', day:'numeric', year:'numeric' })}
                </strong>
                {memberWeeks !== null && memberWeeks > 0 && (
                  <span style={{ color:th.muted }}>— {
                    memberWeeks >= 52 ? `${Math.floor(memberWeeks/52)} yr${Math.floor(memberWeeks/52)>1?'s':''} ago` :
                    memberWeeks >= 4  ? `${Math.floor(memberWeeks/4)} mo${Math.floor(memberWeeks/4)>1?'s':''} ago` :
                    `${memberWeeks} wk${memberWeeks>1?'s':''} ago`
                  }</span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ─── TABS ────────────────────────────────────────────────────────── */}
      <div style={{
        position:'sticky', top:56, zIndex:190,
        background: th.isDark ? 'rgba(5,12,9,.85)' : 'rgba(242,250,246,.9)',
        backdropFilter:'blur(18px)', borderBottom:`1px solid ${th.border}`,
        padding:'0 28px',
      }}>
        <div style={{ maxWidth:880, margin:'0 auto', display:'flex', gap:4, padding:'8px 0' }}>
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
              padding:'8px 16px', borderRadius:10, border:'none', cursor:'pointer',
              fontSize:13, fontWeight:700, fontFamily:th.body, transition:'all .15s',
              display:'flex', alignItems:'center', gap:6,
              background: activeTab === tab.id ? th.accentRaw : 'transparent',
              color: activeTab === tab.id ? '#050c09' : th.muted,
            }}
              onMouseEnter={e => { if (activeTab!==tab.id) { e.currentTarget.style.background='rgba(255,255,255,.05)'; e.currentTarget.style.color=th.text; } }}
              onMouseLeave={e => { if (activeTab!==tab.id) { e.currentTarget.style.background='transparent'; e.currentTarget.style.color=th.muted; } }}
            >
              <span>{tab.icon}</span> {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ─── BODY ─────────────────────────────────────────────────────────── */}
      <div style={{ maxWidth:880, margin:'0 auto', padding:'28px 24px 100px', position:'relative', zIndex:1 }}>

        {/* ══════ TAB: OVERVIEW ══════ */}
        {activeTab === 'overview' && (
          <>
            {/* ── Profile completeness ── */}
            {!loading && profile && (
              <div style={{ marginBottom:20, animation:'hs-pr-in .45s ease both' }}>
                <ProfileCompleteness profile={profile} onEdit={() => setEditOpen(true)}/>
              </div>
            )}
            {loading && <Sk h={84} mb={20} radius={16}/>}

            {/* ── WELLNESS PULSE ── */}
            <div className="hs-pr-pulsegrid" style={{
              display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:20,
            }}>
              <PulseCard icon="🔥" label="Journal Streak" color={th.goldRaw} delay={0}
                value={loading ? '—' : `${journalStats.streak}d`}
                sub="consecutive days" loading={loading}/>
              <PulseCard icon="🧘" label="Mindful Minutes" color={th.blueRaw} delay={80}
                value={loading ? '—' : `${helzoneStats.totalMinutes}m`}
                sub={`${helzoneStats.sessionsCompleted} sessions`} loading={loading}/>
              <PulseCard icon="📊" label="Avg Mood" color={th.accentRaw} delay={160}
                value={loading ? '—' : (avgMood ?? '—')}
                sub={avgMood ? `${moodLabel(parseFloat(avgMood))} · /5` : 'No mood data'} loading={loading} ring={!!avgMood}/>
              <PulseCard icon="📅" label="Days Active" color={th.violetRaw} delay={240}
                value={loading ? '—' : (memberDays !== null ? `${memberDays}d` : '—')}
                sub={memberDays !== null ? `since ${fmtDate(profile?.member_since,{month:'short',year:'numeric'})||'—'}` : ''} loading={loading}/>
            </div>

            {/* ── Cross-module activity strip ── */}
            {!loading && (
              <div className="hs-pr-card" style={{ padding:'16px 24px', marginBottom:20,
                animation:'hs-pr-in .5s ease .1s both' }}>
                <div style={{ display:'flex', gap:0, overflowX:'auto', scrollbarWidth:'none' }}>
                  {[
                    { icon:'📓', label:'Journal Entries',    val:journalStats.count,              color:th.goldRaw },
                    { icon:'🧘', label:'Mindfulness Sessions',val:helzoneStats.sessionsCompleted,  color:th.blueRaw },
                    { icon:'💬', label:'AI Chat Sessions',    val:chatSessionCount,                    color:th.roseRaw },
                    { icon:'📊', label:'Moods Logged',        val:moodDaysLogged,                  color:th.accentRaw },
                    { icon:'🔥', label:'Best Streak',         val:`${journalStats.streak}d`,       color:th.goldRaw },
                  ].map((item, i) => (
                    <div key={i} style={{
                      flex:'1 0 120px', textAlign:'center', padding:'10px 14px',
                      borderRight: i < 4 ? `1px solid ${th.border}` : 'none',
                    }}>
                      <div style={{ fontSize:20, marginBottom:6 }}>{item.icon}</div>
                      <div style={{ fontSize:20, fontWeight:900, color:item.color, fontFamily:th.display, lineHeight:1 }}>
                        {item.val}
                      </div>
                      <div style={{ fontSize:10, color:th.muted, fontFamily:th.body, marginTop:4 }}>{item.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {loading && <Sk h={80} mb={20} radius={20}/>}

            {/* ── ACHIEVEMENTS ── */}
            <div className="hs-pr-card" style={{ padding:'22px 20px', marginBottom:20,
              animation:'hs-pr-in .52s ease .14s both' }}>
              <SH icon="🏅" title="Achievements"
                action={
                  <span style={{ fontSize:11, color:th.muted, fontFamily:th.body }}>
                    {unlockedAchievements.length}/{ACHIEVEMENTS.length} unlocked
                  </span>
                }/>

              {loading ? (
                <div style={{ display:'grid', gridTemplateColumns:'repeat(6,1fr)', gap:10 }}>
                  {[...Array(12)].map((_,i) => <Sk key={i} h={100} radius={16}/>)}
                </div>
              ) : (
                <>
                  {unlockedAchievements.length > 0 && (
                    <div style={{ marginBottom:14 }}>
                      <div style={{ fontSize:11, fontWeight:700, color:th.accentRaw, letterSpacing:'.8px',
                        textTransform:'uppercase', marginBottom:10, fontFamily:th.body }}>
                        ✦ Unlocked ({unlockedAchievements.length})
                      </div>
                      <div className="hs-pr-achievegrid" style={{ display:'grid', gridTemplateColumns:'repeat(6,1fr)', gap:10 }}>
                        {ACHIEVEMENTS.filter(a => a.unlock(userStats)).map((a, i) => (
                          <AchievementBadge key={a.id} achievement={a} unlocked={true}
                            progress={1} delay={i * 50}/>
                        ))}
                      </div>
                    </div>
                  )}

                  {lockedAchievements.length > 0 && (
                    <div>
                      <div style={{ fontSize:11, fontWeight:700, color:th.muted, letterSpacing:'.8px',
                        textTransform:'uppercase', marginBottom:10, fontFamily:th.body }}>
                        🔒 Locked ({lockedAchievements.length})
                      </div>
                      <div className="hs-pr-achievegrid" style={{ display:'grid', gridTemplateColumns:'repeat(6,1fr)', gap:10 }}>
                        {ACHIEVEMENTS.filter(a => !a.unlock(userStats)).map((a, i) => (
                          <AchievementBadge key={a.id} achievement={a} unlocked={false}
                            progress={achieveProgress(a, userStats)} delay={i * 40 + 200}/>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* ── MOOD INTELLIGENCE ── */}
            {(loading || heatmap?.length > 0) && (
              <div className="hs-pr-card" style={{ padding:'22px 24px', marginBottom:20,
                animation:'hs-pr-in .54s ease .18s both' }}>
                <SH icon="🧠" title="Mood Intelligence"
                  action={<span style={{ fontSize:11, color:th.muted, fontStyle:'italic' }}>Last 30 days</span>}/>

                {loading ? (
                  <><Sk h={140} radius={10} mb={12}/><Sk w="80%" h={14}/></>
                ) : (
                  <div>
                    {/* Mood stats row */}
                    {avgMood && (
                      <div style={{ display:'flex', gap:12, marginBottom:20, flexWrap:'wrap' }}>
                        {[
                          { label:'Average Mood', val:`${avgMood}/5 · ${moodLabel(parseFloat(avgMood))} ${moodEmoji(parseFloat(avgMood))}`, color:moodColor(parseFloat(avgMood)) },
                          { label:'Days Tracked', val:`${moodDaysLogged} of 30 days`, color:th.blueRaw },
                          { label:'Coverage', val:`${Math.round((moodDaysLogged/30)*100)}%`, color:th.accentRaw },
                        ].map((s, i) => (
                          <div key={i} style={{ flex:'1 1 120px', padding:'12px 16px', borderRadius:12,
                            background:`${s.color}0d`, border:`1px solid ${s.color}25` }}>
                            <div style={{ fontSize:10, color:th.muted, fontFamily:th.body, marginBottom:4, textTransform:'uppercase', letterSpacing:'.6px', fontWeight:700 }}>{s.label}</div>
                            <div style={{ fontSize:14, fontWeight:800, color:s.color, fontFamily:th.body }}>{s.val}</div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* 7-day trend */}
                    {heatmap?.slice(-7).some(d => d.mood) && (
                      <div style={{ marginBottom:20 }}>
                        <div style={{ fontSize:11, fontWeight:700, color:th.mutedHi, letterSpacing:'.5px',
                          textTransform:'uppercase', marginBottom:10, fontFamily:th.body }}>7-Day Mood Trend</div>
                        <MoodTrendChart heatmap={heatmap}/>
                      </div>
                    )}

                    {/* Heatmap */}
                    <div style={{ fontSize:11, fontWeight:700, color:th.mutedHi, letterSpacing:'.5px',
                      textTransform:'uppercase', marginBottom:12, fontFamily:th.body }}>Monthly Calendar</div>
                    <MoodHeatmap days={heatmap}/>
                  </div>
                )}
              </div>
            )}

            {/* ── GOALS ── */}
            <div style={{ marginBottom:20, animation:'hs-pr-in .56s ease .22s both' }}>
              {loading ? <Sk h={220} radius={20}/> : <GoalsCard userStats={userStats}/>}
            </div>

            {/* ── JOURNEY MILESTONES ── */}
            {!loading && profile && (memberDays !== null || profile.member_since || profile.age) && (
              <div className="hs-pr-card" style={{ padding:'22px 20px', marginBottom:20,
                animation:'hs-pr-in .58s ease .26s both' }}>
                <SH icon="🛤️" title="Journey Milestones"/>
                <div style={{ display:'flex', gap:12, flexWrap:'wrap' }}>
                  {memberDays !== null && (
                    <Milestone icon="🌱" label="Days on Platform" color={th.accentRaw} value={memberDays}
                      sub={memberDays===0?'Welcome!':`Since ${fmtDate(profile.member_since,{month:'short',year:'numeric'})}`}/>
                  )}
                  {memberWeeks !== null && memberWeeks > 0 && (
                    <Milestone icon="📅" label="Weeks Active" color={th.blueRaw} value={memberWeeks} sub="Keep the habit going"/>
                  )}
                  {journalStats.count > 0 && (
                    <Milestone icon="📓" label="Journal Entries" color={th.goldRaw} value={journalStats.count} sub="thoughts captured"/>
                  )}
                  {helzoneStats.sessionsCompleted > 0 && (
                    <Milestone icon="🧘" label="Mindful Sessions" color={th.violetRaw} value={helzoneStats.sessionsCompleted} sub="moments of peace"/>
                  )}
                  {helzoneStats.totalMinutes > 0 && (
                    <Milestone icon="⏱️" label="Mindful Minutes" color={th.tealRaw} value={`${helzoneStats.totalMinutes}m`} sub="invested in yourself"/>
                  )}
                  {profile?.age && (
                    <Milestone icon="🎂" label="Age" color={th.roseRaw} value={String(profile.age)} sub="years young"/>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {/* ══════ TAB: PROFILE INFO ══════ */}
        {activeTab === 'info' && (
          <>
            {/* Bio */}
            {!loading && profile ? (
              <div style={{ animation:'hs-pr-in .4s ease both' }}>
                <BioCard bio={profile.bio} username={username}
                  onUpdated={bio => patchProfile({ bio })} showToast={showToast}/>
              </div>
            ) : loading ? <Sk h={110} mb={16} radius={20}/> : null}

            {/* Two column: Personal Info | Account & Security */}
            <div className="hs-pr-twocol" style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:16,
              animation:'hs-pr-in .45s ease .05s both' }}>

              {/* Personal Information */}
              <div className="hs-pr-card" style={{ padding:'22px 16px' }}>
                <SH icon="👤" title="Personal Information"
                  action={!loading && (
                    <button onClick={() => setEditOpen(true)} style={{
                      fontSize:11, fontWeight:700, color:th.accentRaw, background:'none', border:'none',
                      cursor:'pointer', padding:'4px 8px', borderRadius:6, fontFamily:th.body, transition:'background .13s',
                    }}
                      onMouseEnter={e => e.currentTarget.style.background=`${th.accentRaw}12`}
                      onMouseLeave={e => e.currentTarget.style.background='none'}
                    >✎ Edit all</button>
                  )}
                />
                {loading ? (
                  <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                    {[...Array(7)].map((_,i) => <Sk key={i} h={42}/>)}
                  </div>
                ) : (
                  <>
                    <FieldRow icon="✉️" label="Email"       value={profile?.email}     mono onEdit={() => setEditOpen(true)} onClear={null}/>
                    <FieldRow icon="👤" label="Full Name"   value={profile?.full_name}  onEdit={() => setEditOpen(true)} onClear={() => clearField('full_name')}/>
                    <FieldRow icon="📱" label="Phone"       value={profile?.phone}     mono onEdit={() => setEditOpen(true)} onClear={() => clearField('phone')}/>
                    <FieldRow icon="🎂" label="Age"         value={ageFmt}              onEdit={() => setEditOpen(true)} onClear={() => clearField('age')}/>
                    <FieldRow icon="⚧️" label="Gender"      value={genderDisplay}       onEdit={() => setEditOpen(true)} onClear={() => clearField('gender')}/>
                    <FieldRow icon="🌍" label="Country"     value={profile?.country}    onEdit={() => setEditOpen(true)} onClear={() => clearField('country')}/>
                    <FieldRow icon="📍" label="State/Region"value={profile?.state}      onEdit={() => setEditOpen(true)} onClear={() => clearField('state')}/>
                  </>
                )}
              </div>

              {/* Account & Security */}
              <div className="hs-pr-card" style={{ padding:'22px 16px' }}>
                <SH icon="🔐" title="Account & Security"/>
                {loading ? (
                  <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                    {[...Array(5)].map((_,i) => <Sk key={i} h={42}/>)}
                  </div>
                ) : (
                  <>
                    <AccountRow icon="🔖" label="Username"     value={`@${username}`}                                     mono accent/>
                    <AccountRow icon="🗓️" label="Member Since" value={fmtDate(profile?.member_since)}/>
                    <AccountRow icon="⏱️" label="Days Active"  value={memberDays!==null?`${memberDays} day${memberDays===1?'':'s'}`:null}/>
                    <AccountRow icon="🛡️" label="Email Status" value={profile?.email_verified?'✓ Verified':'✗ Not Verified'} accent={profile?.email_verified}/>
                    {profile?.locale && <AccountRow icon="🗣" label="Language" value={LOCALES.find(l=>l.value===profile.locale)?.label||profile.locale}/>}
                    {profile?.timezone && <AccountRow icon="🕐" label="Timezone" value={profile.timezone.replace(/_/g,' ')}/>}
                  </>
                )}
                {!loading && (
                  <div style={{ marginTop:16, padding:'11px 13px',
                    background:`${th.blueRaw}08`, border:`1px solid ${th.blueRaw}20`, borderRadius:10,
                    fontSize:11, color:th.muted, fontFamily:th.body, lineHeight:1.6,
                    display:'flex', alignItems:'flex-start', gap:8 }}>
                    <span style={{ fontSize:13, flexShrink:0 }}>🔐</span>
                    Username and email cannot be changed here. Your data is encrypted and never shared.
                  </div>
                )}
              </div>
            </div>

            {/* Profile completeness */}
            {!loading && profile && (
              <div style={{ animation:'hs-pr-in .5s ease .1s both' }}>
                <ProfileCompleteness profile={profile} onEdit={() => setEditOpen(true)}/>
              </div>
            )}
          </>
        )}

        {/* ══════ TAB: SETTINGS ══════ */}
        {activeTab === 'settings' && (
          <>
            {!loading && profile ? (
              <div style={{ animation:'hs-pr-in .4s ease both' }}>
                <PreferencesCard profile={profile} username={username} onUpdated={patchProfile} showToast={showToast}/>
              </div>
            ) : loading ? <Sk h={180} mb={16} radius={20}/> : null}

            {!loading ? (
              <div style={{ animation:'hs-pr-in .45s ease .05s both' }}>
                <DataExportCard username={username} showToast={showToast}/>
              </div>
            ) : <Sk h={180} mb={16} radius={20}/>}

            {/* Privacy note */}
            {!loading && (
              <div style={{ textAlign:'center', padding:'20px 16px', animation:'hs-pr-in .5s ease .1s both' }}>
                <div style={{ fontSize:22, marginBottom:8 }}>🔒</div>
                <p style={{ margin:0, fontSize:12, color:th.muted, fontFamily:th.body, lineHeight:1.8, maxWidth:480, marginInline:'auto' }}>
                  This profile is private and only visible to you. HealthSphere does not sell, share,
                  or use your personal wellness data for advertising.
                  {profile?.member_since && ` You've been with us since ${fmtDate(profile.member_since,{month:'long',year:'numeric'})}.`}
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* ─── EDIT DRAWER ──────────────────────────────────────────────────── */}
      {editOpen && (
        <EditDrawer
          profile={profile}
          username={username}
          onClose={() => setEditOpen(false)}
          onSaved={handleSaved}
        />
      )}

      {/* ─── TOAST ────────────────────────────────────────────────────────── */}
      {toast && <Toast message={toast.message} type={toast.type}/>}
    </div>
  );
};

// ─── Theme Provider Wrapper ───────────────────────────────────────────────────
const ProfilePageWithTheme = (props) => {
  const [isDark, setIsDark] = useState(() => {
    try { const p = localStorage.getItem(THEME_STORE_KEY); return p !== null ? JSON.parse(p) : true; }
    catch { return true; }
  });
  const toggle = useCallback(() => {
    setIsDark(d => {
      const next = !d;
      try { localStorage.setItem(THEME_STORE_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle('light', !isDark);
  }, [isDark]);
  return (
    <ThemeCtx.Provider value={{ isDark, toggle }}>
      <ProfilePage {...props}/>
    </ThemeCtx.Provider>
  );
};

export default ProfilePageWithTheme;