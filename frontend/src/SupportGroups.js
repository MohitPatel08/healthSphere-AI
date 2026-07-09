import React, { useState, useEffect, useCallback, useRef } from 'react';

const _HS_COMMUNITY_STYLE_ID = 'data-hs-community';

const useStyleInjection = () => {
  useEffect(() => {
    if (document.head.querySelector(`[${_HS_COMMUNITY_STYLE_ID}]`)) return;
    const s = document.createElement('style');
    s.setAttribute(_HS_COMMUNITY_STYLE_ID, '1');
  s.textContent = `
    @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,600;0,9..144,700;1,9..144,400&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

    :root {
      --hs-bg:          #F5F2EC;
      --hs-surface:     #FFFFFF;
      --hs-surface-2:   #F0EDE6;
      --hs-surface-3:   #E8E4DB;
      --hs-border:      rgba(0,0,0,.08);
      --hs-border-md:   rgba(0,0,0,.13);
      --hs-border-str:  rgba(0,0,0,.18);
      --hs-text:        #1C1E2A;
      --hs-text-hi:     #2D3142;
      --hs-muted:       #7B8497;
      --hs-mutedhi:     #4A5166;
      --hs-accent:      #2ECC8E;
      --hs-accent-2:    #27B87E;
      --hs-accent-soft: rgba(46,204,142,.1);
      --hs-accent-mid:  rgba(46,204,142,.18);
      --hs-shadow-xs:   0 1px 4px rgba(0,0,0,.05);
      --hs-shadow-sm:   0 2px 12px rgba(0,0,0,.07);
      --hs-shadow-md:   0 6px 24px rgba(0,0,0,.09);
      --hs-shadow-lg:   0 16px 48px rgba(0,0,0,.11);
      --hs-overlay:     rgba(28,30,42,.45);
      --hs-font-body:   'Plus Jakarta Sans','DM Sans',sans-serif;
      --hs-font-head:   'Fraunces','Georgia',serif;
    }

    @keyframes cc-up      { from{opacity:0;transform:translateY(18px) scale(.97)} to{opacity:1;transform:none} }
    @keyframes cc-in      { from{opacity:0;transform:translateX(-12px)} to{opacity:1;transform:none} }
    @keyframes cc-fade    { from{opacity:0} to{opacity:1} }
    @keyframes cc-spin    { to{transform:rotate(360deg)} }
    @keyframes cc-pulse   { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.6;transform:scale(1.15)} }
    @keyframes cc-slide-down { from{opacity:0;transform:translateY(-8px) scale(.97)} to{opacity:1;transform:none} }
    @keyframes sg-shimmer { 0%{background-position:-600px 0} 100%{background-position:600px 0} }
    @keyframes sg-badge   { from{transform:scale(.7);opacity:0} to{transform:scale(1);opacity:1} }
    @keyframes sg-float   { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-4px)} }
    @keyframes sg-member-in { from{opacity:0;transform:translateX(-6px)} to{opacity:1;transform:none} }
    @keyframes sg-breathe { 0%,100%{opacity:.5;transform:scale(1)} 50%{opacity:1;transform:scale(1.1)} }
    @keyframes sg-reaction-pop { 0%{transform:scale(0) translateY(0);opacity:0} 40%{transform:scale(1.35) translateY(-14px);opacity:1} 100%{transform:scale(0) translateY(-44px);opacity:0} }
    @keyframes sg-wave { 0%{transform:scaleY(.35)} 50%{transform:scaleY(1)} 100%{transform:scaleY(.35)} }
    @keyframes sg-soft-in { from{opacity:0;transform:translateY(8px) scale(.98)} to{opacity:1;transform:none} }
    @keyframes sg-ring-pulse { 0%,100%{box-shadow:0 0 0 0 rgba(46,204,142,.3)} 50%{box-shadow:0 0 0 8px rgba(46,204,142,0)} }
    @keyframes sg-zoom-out { to{opacity:0;transform:scale(1.06);filter:blur(6px)} }
    @keyframes sg-float-slow { 0%{transform:translateY(0) translateX(0)} 100%{transform:translateY(-12px) translateX(6px)} }
    @keyframes sg-glow-pulse { 0%,100%{box-shadow:0 4px 20px rgba(46,204,142,.2)} 50%{box-shadow:0 6px 32px rgba(46,204,142,.32)} }
    @keyframes sg-room-in { from{opacity:0;transform:translateY(10px) scale(.98)} to{opacity:1;transform:none} }
    @keyframes sg-spot-fill { 0%{transform:scale(0);opacity:0} 60%{transform:scale(1.3);opacity:1} 100%{transform:scale(1);opacity:1} }
    @keyframes sg-confirm-in { from{opacity:0;transform:translateY(6px) scale(.96)} to{opacity:1;transform:none} }
    @keyframes sg-countdown-tick { 0%{transform:scale(1)} 50%{transform:scale(1.04)} 100%{transform:scale(1)} }
    @keyframes sg-speaker-glow { 0%,100%{box-shadow:0 0 0 0 rgba(46,204,142,.25),0 0 20px rgba(46,204,142,.1)} 50%{box-shadow:0 0 0 10px rgba(46,204,142,0),0 0 30px rgba(46,204,142,.2)} }
    @keyframes sg-emoji-float { 0%{transform:scale(0) translateY(0);opacity:0} 15%{transform:scale(1.2) translateY(-20px);opacity:1} 60%{transform:scale(1) translateY(-60px);opacity:.9} 100%{transform:scale(.6) translateY(-120px);opacity:0} }
    @keyframes sg-quote-in { from{opacity:0;transform:translateX(-10px)} to{opacity:1;transform:none} }
    @keyframes sg-sheet-up   { from{transform:translateY(100%);opacity:.7} to{transform:translateY(0);opacity:1} }
    @keyframes sg-overlay-in { from{opacity:0} to{opacity:1} }

    .sg-entry-card {
      transition: all .26s cubic-bezier(.22,1,.36,1);
      position: relative; overflow: hidden; cursor: pointer;
    }
    .sg-entry-card:hover { transform: translateY(-3px) scale(1.015); }

    .cc-post     { animation: cc-up .45s cubic-bezier(.22,1,.36,1) both; }
    .cc-post:nth-child(1){animation-delay:.04s} .cc-post:nth-child(2){animation-delay:.08s}
    .cc-post:nth-child(3){animation-delay:.12s} .cc-post:nth-child(4){animation-delay:.16s}

    .cc-btn { transition: all .2s cubic-bezier(.34,1.56,.64,1); }
    .cc-btn:hover:not(:disabled) { transform: translateY(-2px) scale(1.02); filter: brightness(1.06); }
    .cc-btn:active:not(:disabled) { transform: scale(.94); }
    .cc-btn:disabled { opacity:.4; cursor:not-allowed; filter: saturate(.5); }

    .cc-comment { animation: cc-in .28s cubic-bezier(.22,1,.36,1) both; }
    .cc-menu    { animation: cc-slide-down .18s cubic-bezier(.22,1,.36,1); }

    .sg-card {
      animation: cc-up .45s cubic-bezier(.22,1,.36,1) both;
      transition: transform .26s cubic-bezier(.22,1,.36,1), box-shadow .26s ease, border-color .2s;
      cursor: pointer;
    }
    .sg-card:hover { transform: translateY(-5px) scale(1.01); box-shadow: 0 18px 48px rgba(0,0,0,.13) !important; }

    .sg-skeleton {
      background: linear-gradient(90deg, #F0EDE6 0%, #E4E0D8 40%, #F0EDE6 80%);
      background-size: 600px 100%;
      animation: sg-shimmer 1.5s infinite linear;
      border-radius: 8px;
    }

    .sg-chip { transition: all .2s cubic-bezier(.34,1.56,.64,1); cursor: pointer; }
    .sg-chip:hover { transform: translateY(-1px); filter: brightness(1.04); }

    .sg-mychip { transition: all .2s cubic-bezier(.34,1.56,.64,1); cursor: pointer; }
    .sg-mychip:hover { transform: translateY(-1px) scale(1.04); }

    .sg-member-row {
      transition: background .15s, transform .15s;
      animation: sg-member-in .28s cubic-bezier(.22,1,.36,1) both;
      border-radius: 10px;
    }
    .sg-member-row:hover { background: #F5F2EC !important; }

    .cc-input {
      transition: all .2s ease;
      background: #FFFFFF;
      border: 1.5px solid rgba(0,0,0,.1);
      color: #1C1E2A;
    }
    .cc-input:focus {
      border-color: rgba(46,204,142,.55) !important;
      box-shadow: 0 0 0 3px rgba(46,204,142,.1), 0 2px 10px rgba(0,0,0,.06) !important;
      background: #FFFFFF !important;
    }
    .cc-textarea:focus {
      border-color: rgba(46,204,142,.55) !important;
      box-shadow: 0 0 0 3px rgba(46,204,142,.1), 0 2px 10px rgba(0,0,0,.06) !important;
      outline: none;
    }
    ::-webkit-scrollbar { width: 4px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: rgba(0,0,0,.12); border-radius: 4px; }
    ::-webkit-scrollbar-thumb:hover { background: rgba(0,0,0,.22); }

    .sg-joined-badge { animation: sg-badge .3s cubic-bezier(.34,1.56,.64,1); }

    .sg-session-card {
      transition: transform .28s cubic-bezier(.22,1,.36,1), box-shadow .28s ease, border-color .2s;
      animation: sg-soft-in .45s cubic-bezier(.22,1,.36,1) both;
      position: relative; overflow: hidden;
    }
    .sg-session-card:hover {
      transform: translateY(-3px) scale(1.003);
      box-shadow: 0 12px 40px rgba(0,0,0,.1);
    }

    .sg-react-btn {
      transition: all .2s cubic-bezier(.34,1.56,.64,1);
      position: relative; overflow: hidden;
    }
    .sg-react-btn:hover { transform: scale(1.06) translateY(-1px); box-shadow: 0 4px 16px rgba(0,0,0,.1); }
    .sg-react-btn:active { transform: scale(.92); }

    /* ── Responsive ── */
    @media (max-width: 1023px) {
      .sg-group-layout { flex-direction: column !important; }
      .sg-sidebar-left, .sg-sidebar-right {
        width: 100% !important; position: static !important;
        flex-direction: row !important; flex-wrap: wrap !important;
      }
      .sg-sidebar-left  { order: 2; }
      .sg-sidebar-right { order: 3; }
      .sg-main-col      { order: 1; }
    }
    @media (max-width: 640px) {
      .sg-sidebar-left, .sg-sidebar-right { display: none !important; }
      .sg-main-col { padding-bottom: 80px !important; }
    }

    .sg-sheet-overlay {
      position: fixed; inset: 0; z-index: 200;
      background: rgba(28,30,42,.4); backdrop-filter: blur(8px);
      animation: sg-overlay-in .2s ease;
    }
    .sg-bottom-sheet {
      position: fixed; left: 0; right: 0; bottom: 0; z-index: 201;
      background: #FFFFFF;
      border: 1px solid rgba(0,0,0,.1);
      border-bottom: none;
      border-radius: 24px 24px 0 0;
      max-height: 82vh;
      display: flex; flex-direction: column;
      animation: sg-sheet-up .3s cubic-bezier(.22,1,.36,1);
      overflow: hidden;
      box-shadow: 0 -12px 48px rgba(0,0,0,.12);
    }
    .sg-sheet-handle {
      flex-shrink: 0; width: 36px; height: 4px; border-radius: 4px;
      background: rgba(0,0,0,.15); margin: 12px auto 0;
    }
    .sg-sheet-body { overflow-y: auto; flex: 1; padding: 0 0 32px; }

    .sg-mobile-tab-bar { display: none; }
    @media (max-width: 640px) {
      .sg-mobile-tab-bar {
        display: flex;
        position: fixed; bottom: 0; left: 0; right: 0; z-index: 80;
        background: rgba(245,242,236,.97); backdrop-filter: blur(20px);
        border-top: 1px solid rgba(0,0,0,.08);
        padding: 10px 16px calc(10px + env(safe-area-inset-bottom,0px));
        gap: 10px;
      }
    }
  `;
  document.head.appendChild(s);
    return () => {
      // Clean up on unmount so hot-reload doesn't accumulate duplicate tags
      const el = document.head.querySelector(`[${_HS_COMMUNITY_STYLE_ID}]`);
      if (el) el.remove();
    };
  }, []);
};

// ── Config ────────────────────────────────────────────────────────────────────
const API = (typeof process !== 'undefined' && process.env?.REACT_APP_API_URL)
  || 'http://localhost:5000';

const MAX_POST_LEN    = 1500;
const MAX_COMMENT_LEN = 500;
const MAX_SUGGESTION_LEN = 200;
const SUGGESTION_COOLDOWN_MS = 15000;

const getAuthHeaders = () => {
  const token = (typeof localStorage !== 'undefined' && localStorage.getItem('hs_token')) || '';
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

// ── Spinner ───────────────────────────────────────────────────────────────────
const Spinner = ({ size = 16, color = '#2ECC8E' }) => (
  <div style={{
    width: size, height: size, borderRadius: '50%',
    border: `2px solid rgba(0,0,0,.1)`,
    borderTop: `2px solid ${color}`,
    animation: 'cc-spin .7s linear infinite', flexShrink: 0,
  }} />
);

// ── SkeletonCard ──────────────────────────────────────────────────────────────
const SkeletonCard = () => (
  <div style={{
    background: '#FFFFFF',
    border: '1px solid var(--hs-border,rgba(0,0,0,.07))',
    borderRadius: 22, overflow: 'hidden',
  }}>
    <div style={{ height: 4, background: 'rgba(0,0,0,.05)' }} />
    <div style={{ padding: '20px 22px' }}>
      <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', marginBottom: 16 }}>
        <div className="sg-skeleton" style={{ width: 52, height: 52, borderRadius: 16, flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          <div className="sg-skeleton" style={{ height: 16, width: '55%', marginBottom: 8 }} />
          <div className="sg-skeleton" style={{ height: 11, width: '35%' }} />
        </div>
      </div>
      <div className="sg-skeleton" style={{ height: 12, width: '100%', marginBottom: 6 }} />
      <div className="sg-skeleton" style={{ height: 12, width: '80%', marginBottom: 6 }} />
      <div className="sg-skeleton" style={{ height: 12, width: '60%', marginBottom: 18 }} />
      <div className="sg-skeleton" style={{ height: 38, width: '100%', borderRadius: 12 }} />
    </div>
  </div>
);

// ── CharCounter ───────────────────────────────────────────────────────────────
const CharCounter = ({ count, max }) => {
  const pct = count / max;
  const color = pct >= 1 ? '#EF4444' : pct >= 0.85 ? '#D97706' : 'var(--hs-muted)';
  return (
    <span style={{ fontSize: 10, color, fontWeight: pct >= 0.85 ? 700 : 400, transition: 'color .2s' }}>
      {count}/{max}
    </span>
  );
};

// ── Avatar ────────────────────────────────────────────────────────────────────
const Avatar = ({ name, size = 36 }) => {
  const palettes = [
    ['46,204,142','59,130,246'], ['139,92,246','46,204,142'],
    ['59,130,246','139,92,246'], ['234,179,8','46,204,142'],
    ['20,184,166','59,130,246'],
  ];
  const idx = name ? name.charCodeAt(0) % palettes.length : 0;
  const [a, b] = palettes[idx];
  return (
    <div style={{
      width: size, height: size, borderRadius: size * 0.3, flexShrink: 0,
      background: `linear-gradient(145deg,rgba(${a},.18),rgba(${b},.09))`,
      border: `1px solid rgba(${a},.22)`,
      boxShadow: `0 2px 8px rgba(${a},.15)`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.4, fontWeight: 700, color: `rgba(${a},1)`,
      fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
    }}>
      {name?.[0]?.toUpperCase() || '?'}
    </div>
  );
};

// ── ModerationAlert ───────────────────────────────────────────────────────────
const ModerationAlert = ({ isOpen, onClose, severity, reason, category, isBanned }) => {
  if (!isOpen) return null;
  const colors = {
    high:   { bg: 'rgba(239,68,68,.08)', border: 'rgba(239,68,68,.3)', icon: '🚫', accent: '#EF4444' },
    medium: { bg: 'rgba(217,119,6,.07)',  border: 'rgba(217,119,6,.3)',  icon: '⚠️', accent: '#D97706' },
    low:    { bg: 'rgba(61,158,255,.07)',  border: 'rgba(61,158,255,.3)',  icon: '💡', accent: '#3B82F6' },
  };
  const c = colors[severity] || colors.medium;
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 900, background: 'rgba(28,30,42,.42)',
      backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center',
      justifyContent: 'center', padding: 20 }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        background: '#FFFFFF', border: `1.5px solid ${c.border}`,
        borderRadius: 24, padding: '36px 30px', maxWidth: 440, width: '100%',
        boxShadow: '0 8px 40px rgba(0,0,0,.12)', animation: 'cc-up .35s cubic-bezier(.22,1,.36,1)',
      }}>
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div style={{ width: 68, height: 68, borderRadius: 22, background: c.bg,
            border: `1px solid ${c.border}`, display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: 30, margin: '0 auto 18px' }}>{c.icon}</div>
          <h3 style={{ fontSize: 19, fontWeight: 800, color: 'var(--hs-text,#1C1E2A)',
            margin: '0 0 10px', fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif', color: '#1C1E2A' }}>
            {isBanned ? 'Account Restricted' : 'Content Not Allowed'}
          </h3>
          {category && (
            <span style={{ fontSize: 10, fontWeight: 700, color: c.accent, textTransform: 'uppercase',
              letterSpacing: '.7px', background: c.bg, padding: '4px 12px', borderRadius: 50,
              border: `1px solid ${c.border}` }}>{category}</span>
          )}
        </div>
        <p style={{ fontSize: 14, color: 'var(--hs-mutedhi,#4A5166)',
          lineHeight: 1.7, margin: '0 0 26px', textAlign: 'center' }}>
          {reason || "This content doesn't meet our community safety guidelines."}
        </p>
        <button className="cc-btn" onClick={onClose} style={{
          width: '100%', padding: '14px', borderRadius: 14, border: 'none',
          background: `linear-gradient(135deg,${c.accent},${c.accent}cc)`,
          color: severity === 'high' ? '#fff' : '#0D1117',
          fontSize: 14, fontWeight: 800, cursor: 'pointer',
          fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
        }}>Understood</button>
      </div>
    </div>
  );
};

// ── Emoji & colour palettes for group creation ────────────────────────────────
const GROUP_EMOJIS = [
  '🫂','🌿','🧠','💙','🌊','🌸','✨','🦋','🕊️','🌻','💛','🌙',
  '🔥','🌈','🧘','💪','🎯','🌱','💬','🤝','🛡️','🏡','🎗️','⚡',
];
const GROUP_COLORS = [
  '#2ECC8E','#3B82F6','#8B5CF6','#D97706','#EF4444',
  '#14B8A6','#ff9f43','#a8e063','#f368e0','#48dbfb',
];

const GROUP_CATEGORIES = [
  { key: 'anxiety',       label: 'Anxiety',      emoji: '🌊', color: '#2563EB' },
  { key: 'depression',    label: 'Depression',   emoji: '🌧️', color: '#7C3AED' },
  { key: 'grief',         label: 'Grief & Loss', emoji: '🕊️', color: '#D97706' },
  { key: 'relationships', label: 'Relationships',emoji: '💛', color: '#ff9f43' },
  { key: 'lgbtq',         label: 'LGBTQ+',       emoji: '🌈', color: '#f368e0' },
  { key: 'parenting',     label: 'Parenting',    emoji: '🏡', color: '#a8e063' },
  { key: 'work',          label: 'Work Stress',  emoji: '💼', color: '#74c0fc' },
  { key: 'trauma',        label: 'Trauma',       emoji: '🛡️', color: '#DC2626' },
  { key: 'addiction',     label: 'Addiction',    emoji: '🔥', color: '#ff9f43' },
  { key: 'wins',          label: 'Wins',         emoji: '🌟', color: '#2ECC8E' },
  { key: 'general',       label: 'General',      emoji: '💬', color: '#14B8A6' },
];

// ── Session Reactions Config ─────────────────────────────────────────────────
const SESSION_REACTIONS = [
  { key: 'support', emoji: '💚', label: 'I support you' },
  { key: 'hug',     emoji: '🤗', label: 'Sending a hug' },
  { key: 'relate',  emoji: '🤝', label: 'I relate' },
  { key: 'strength',emoji: '💪', label: 'Stay strong' },
  { key: 'listen',  emoji: '👂', label: 'I hear you' },
];

// ── Fallback: generate sessions client-side when backend API is unavailable ──
const _generateFallbackSessions = (groupId) => {
  const sessions = [];
  const today = new Date();
  for (let d = 0; d < 7; d++) {
    const date = new Date(today);
    date.setDate(date.getDate() + d);
    const day = date.getDay();
    const isWeekend = day === 0 || day === 6;
    const hours = isWeekend ? [9, 12, 16, 20] : [11, 19];
    const dateStr = date.toISOString().split('T')[0];
    hours.forEach((hour, idx) => {
      const sh = String(hour).padStart(2, '0');
      const eh = String(hour + 1).padStart(2, '0');
      sessions.push({
        id: `fallback-${groupId}-${dateStr}-${idx}`,
        groupId, dateStr, date: date.getTime(),
        dayType: isWeekend ? 'weekend' : 'weekday',
        slotIndex: idx,
        label: (isWeekend ? ['Morning','Afternoon','Late Afternoon','Evening'] : ['Morning','Evening'])[idx] + ' Session',
        startTime: `${sh}:00`, endTime: `${eh}:00`,
        speakers: [], speakerCount: 0, isSpeaker: false, isFull: false, maxSpeakers: 5,
        status: 'open', messages: [], reactions: {},
        currentSpeakerIndex: 0, turnStartTime: 0, turnDuration: 180000,
      });
    });
  }
  const now = new Date();
  return sessions.filter(s => {
    if (s.endTime) return new Date(s.dateStr + 'T' + s.endTime + ':00') > now;
    return new Date(s.dateStr + 'T' + s.startTime + ':00') > now;
  });
};

// ── CreateGroupModal ──────────────────────────────────────────────────────────
const CreateGroupModal = ({ onClose, onCreate, username }) => {
  const [step,        setStep]       = useState(1);
  const [name,        setName]       = useState('');
  const [emoji,       setEmoji]      = useState('🫂');
  const [color,       setColor]      = useState('#2ECC8E');
  const [description, setDesc]       = useState('');
  const [rules,       setRules]      = useState(['']);
  const [loading,     setLoading]    = useState(false);
  const [nameError,   setNameError]  = useState('');
  const [error,       setError]      = useState('');
  const [isPrivate,   setIsPrivate]  = useState(false);
  const [category,    setCategory]   = useState('');

  const API_BASE = (typeof process !== 'undefined' && process.env?.REACT_APP_API_URL) || 'http://localhost:5000';

  const checkName = async (val) => {
    if (!val.trim()) return;
    try {
      const res = await fetch(
        `${API_BASE}/api/community/groups/check-name?name=${encodeURIComponent(val.trim())}`,
        { headers: getAuthHeaders() }
      );
      const data = await res.json();
      if (data.taken) setNameError('This group name is already taken. Try another.');
      else setNameError('');
    } catch { /* network error — allow form to proceed */ }
  };

  const addRule    = () => setRules(r => r.length < 10 ? [...r, ''] : r);
  const removeRule = (i) => setRules(r => r.filter((_, idx) => idx !== i));
  const updateRule = (i, val) => setRules(r => r.map((x, idx) => idx === i ? val : x));

  const handleNext = () => {
    if (!name.trim())  { setNameError('Group name is required.'); return; }
    if (nameError)     { return; }
    setStep(2);
  };

  const handleSubmit = async () => {
    const validRules = rules.map(r => r.trim()).filter(Boolean);
    if (!description.trim()) { setError('Please add a group description.'); return; }
    if (validRules.length === 0) { setError('Add at least one group rule.'); return; }
    setLoading(true); setError('');
    try {
      const res = await fetch(`${API_BASE}/api/community/groups`, {
        method: 'POST', headers: getAuthHeaders(),
        body: JSON.stringify({ username, name: name.trim(), emoji, color,
          description: description.trim(), rules: validRules, isPrivate, category }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || `Server error (${res.status}).`);
        if (res.status === 409) { setStep(1); setNameError(data.error); }
        return;
      }
      onCreate(data.group);
    } catch {
      setError('Cannot reach the server. Is Flask running?');
    } finally { setLoading(false); }
  };

  const inputStyle = (hasError) => ({
    width: '100%', padding: '11px 14px', boxSizing: 'border-box',
    background: 'rgba(0,0,0,.025)',
    border: `1.5px solid ${hasError ? 'rgba(239,68,68,.5)' : 'rgba(0,0,0,.08)'}`,
    borderRadius: 12, color: 'var(--hs-text)', fontSize: 14,
    fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif', outline: 'none', transition: 'all .2s',
  });

  const labelStyle = {
    fontSize: 11, fontWeight: 700, color: 'var(--hs-muted)',
    textTransform: 'uppercase', letterSpacing: '.7px', display: 'block', marginBottom: 8,
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 950,
      background: 'rgba(28,30,42,.42)', backdropFilter: 'blur(10px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
    }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        background: '#FFFFFF', border: '1px solid rgba(46,204,142,.14)',
        borderRadius: 28, padding: '34px 30px', maxWidth: 480, width: '100%',
        maxHeight: '90vh', overflowY: 'auto',
        boxShadow: '0 48px 120px rgba(0,0,0,.75), 0 0 0 1px rgba(46,204,142,.05)',
        animation: 'cc-up .35s cubic-bezier(.22,1,.36,1)',
      }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 26 }}>
          <div>
            <h3 style={{ fontSize: 19, fontWeight: 600, color: 'var(--hs-text,#1C1E2A)',
              margin: '0 0 8px', fontFamily: '"Fraunces",Georgia,serif' }}>
              {step === 1 ? '✨ Create a Group' : '📋 Rules & Description'}
            </h3>
            <div style={{ display: 'flex', gap: 5 }}>
              {[1, 2].map(s => (
                <div key={s} style={{
                  height: 4, borderRadius: 4,
                  width: s === step ? 28 : 10,
                  background: s <= step ? '#2ECC8E' : 'rgba(0,0,0,.08)',
                  transition: 'all .3s cubic-bezier(.34,1.56,.64,1)',
                }} />
              ))}
            </div>
          </div>
          <button onClick={onClose} style={{
            background: 'rgba(0,0,0,.03)', border: '1px solid rgba(255,255,255,.09)',
            borderRadius: 10, width: 34, height: 34, cursor: 'pointer',
            color: 'var(--hs-muted)', fontSize: 16, display: 'flex',
            alignItems: 'center', justifyContent: 'center', transition: 'all .15s',
          }}>✕</button>
        </div>

        {step === 1 && (
          <>
            <div style={{ marginBottom: 22 }}>
              <label style={labelStyle}>Group Name *</label>
              <input className="cc-input" type="text" value={name} maxLength={50}
                placeholder="e.g. Morning Mindfulness Circle"
                onChange={e => { setName(e.target.value); setNameError(''); }}
                onBlur={() => checkName(name)} style={inputStyle(!!nameError)} />
              {nameError && (
                <div style={{ fontSize: 11, color: '#DC2626', marginTop: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span>⚠️</span> {nameError}
                </div>
              )}
              <div style={{ fontSize: 10, color: 'var(--hs-muted)', marginTop: 6 }}>
                This becomes your group's unique search name. Choose carefully.
              </div>
            </div>

            <div style={{ marginBottom: 22 }}>
              <label style={labelStyle}>Group Emoji</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {GROUP_EMOJIS.map(e => (
                  <button key={e} onClick={() => setEmoji(e)} style={{
                    width: 42, height: 42, borderRadius: 11, border: 'none', cursor: 'pointer',
                    fontSize: 20, background: emoji === e ? 'rgba(46,204,142,.18)' : 'rgba(0,0,0,.025)',
                    outline: emoji === e ? '2px solid rgba(46,204,142,.55)' : '2px solid transparent',
                    transition: 'all .15s cubic-bezier(.34,1.56,.64,1)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transform: emoji === e ? 'scale(1.1)' : 'scale(1)',
                  }}>{e}</button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: 30 }}>
              <label style={labelStyle}>Accent Colour</label>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
                {GROUP_COLORS.map(c => (
                  <button key={c} onClick={() => setColor(c)} style={{
                    width: 34, height: 34, borderRadius: '50%', border: 'none',
                    cursor: 'pointer', background: c, flexShrink: 0,
                    outline: color === c ? `3px solid ${c}` : '3px solid transparent',
                    outlineOffset: 3,
                    boxShadow: color === c ? `0 0 14px ${c}77` : 'none',
                    transition: 'all .18s cubic-bezier(.34,1.56,.64,1)',
                    transform: color === c ? 'scale(1.15)' : 'scale(1)',
                  }} />
                ))}
              </div>
              <div style={{ padding: '12px 16px', borderRadius: 14,
                background: `${color}10`, border: `1px solid ${color}2e`,
                display: 'flex', alignItems: 'center', gap: 12, transition: 'all .2s' }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: `${color}22`,
                  border: `1.5px solid ${color}44`, display: 'flex',
                  alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>{emoji}</div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 800, color }}>{name || 'Your Group Name'}</div>
                  <div style={{ fontSize: 10, color: 'var(--hs-muted)', marginTop: 2 }}>Preview</div>
                </div>
              </div>
            </div>

            {/* Category picker */}
            <div style={{ marginBottom: 22 }}>
              <label style={labelStyle}>Category <span style={{ color: 'var(--hs-muted)', fontWeight: 400, textTransform: 'none' }}>(optional)</span></label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                {GROUP_CATEGORIES.map(cat => (
                  <button key={cat.key} onClick={() => setCategory(category === cat.key ? '' : cat.key)} style={{
                    display: 'flex', alignItems: 'center', gap: 5,
                    padding: '5px 12px', borderRadius: 50, border: 'none', cursor: 'pointer', fontSize: 11, fontWeight: 700,
                    background: category === cat.key ? `${cat.color}22` : 'rgba(0,0,0,.025)',
                    color: category === cat.key ? cat.color : 'var(--hs-mutedhi)',
                    outline: category === cat.key ? `1.5px solid ${cat.color}55` : '1.5px solid rgba(255,255,255,.08)',
                    transition: 'all .15s cubic-bezier(.34,1.56,.64,1)',
                    transform: category === cat.key ? 'scale(1.05)' : 'scale(1)',
                    fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
                  }}><span>{cat.emoji}</span> {cat.label}</button>
                ))}
              </div>
            </div>

            {/* Privacy toggle */}
            <div style={{ marginBottom: 26, padding: '14px 16px', borderRadius: 14,
              background: isPrivate ? 'rgba(61,158,255,.06)' : 'rgba(0,0,0,.018)',
              border: isPrivate ? '1px solid rgba(61,158,255,.22)' : '1px solid rgba(255,255,255,.08)',
              transition: 'all .2s' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 800,
                    color: isPrivate ? '#3B82F6' : 'var(--hs-mutedhi)', marginBottom: 3 }}>
                    {isPrivate ? '🔒 Private Group' : '🌍 Public Group'}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--hs-muted)', lineHeight: 1.5 }}>
                    {isPrivate
                      ? 'Invite-only · Hidden from Discover · Members join via invite code'
                      : 'Visible in Discover · Anyone can find and join'}
                  </div>
                </div>
                <div onClick={() => setIsPrivate(p => !p)} style={{
                  width: 44, height: 24, borderRadius: 12, cursor: 'pointer', flexShrink: 0,
                  background: isPrivate ? '#3B82F6' : 'rgba(0,0,0,.08)',
                  position: 'relative', transition: 'background .2s', marginLeft: 16,
                  border: isPrivate ? '1px solid rgba(61,158,255,.5)' : '1px solid rgba(255,255,255,.12)',
                }}>
                  <div style={{
                    position: 'absolute', top: 2, width: 18, height: 18, borderRadius: '50%',
                    background: '#fff', boxShadow: '0 2px 6px rgba(0,0,0,.3)',
                    left: isPrivate ? 22 : 2, transition: 'left .2s cubic-bezier(.34,1.56,.64,1)',
                  }} />
                </div>
              </div>
            </div>

            <button className="cc-btn" onClick={handleNext} style={{
              width: '100%', padding: '14px', borderRadius: 14, border: 'none',
              background: 'linear-gradient(135deg,#00e5a0,#00c98b)',
              color: '#0D1117', fontSize: 14, fontWeight: 800, cursor: 'pointer',
              fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
            }}>Continue →</button>
          </>
        )}

        {step === 2 && (
          <>
            <div style={{ marginBottom: 22 }}>
              <label style={labelStyle}>Description *</label>
              <textarea className="cc-textarea" value={description}
                onChange={e => setDesc(e.target.value)} maxLength={400}
                placeholder="What is this group for? Who should join?"
                style={{ width: '100%', minHeight: 96, padding: '12px 14px', boxSizing: 'border-box',
                  background: 'rgba(0,0,0,.025)', border: '1.5px solid rgba(255,255,255,.1)',
                  borderRadius: 12, color: 'var(--hs-text)', fontSize: 13,
                  lineHeight: 1.65, resize: 'none',
                  fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif', outline: 'none', transition: 'all .2s' }} />
              <div style={{ textAlign: 'right', fontSize: 10, color: 'var(--hs-muted)', marginTop: 4 }}>
                {description.length}/400
              </div>
            </div>

            <div style={{ marginBottom: 26 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <label style={{ ...labelStyle, marginBottom: 0 }}>Group Rules * (min 1, max 10)</label>
                <button onClick={addRule} disabled={rules.length >= 10} style={{
                  background: 'rgba(46,204,142,.1)', border: '1px solid rgba(46,204,142,.3)',
                  borderRadius: 8, padding: '4px 12px', color: '#2ECC8E',
                  fontSize: 11, fontWeight: 700, cursor: 'pointer',
                  fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
                  opacity: rules.length >= 10 ? 0.4 : 1, transition: 'all .15s',
                }}>+ Add rule</button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {rules.map((rule, i) => (
                  <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <div style={{ width: 24, height: 24, borderRadius: 7, flexShrink: 0,
                      background: 'rgba(46,204,142,.1)', border: '1px solid rgba(46,204,142,.25)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 10, fontWeight: 800, color: '#2ECC8E' }}>{i + 1}</div>
                    <input className="cc-input" type="text" value={rule} maxLength={200}
                      placeholder={`Rule ${i + 1}…`} onChange={e => updateRule(i, e.target.value)}
                      style={{ flex: 1, padding: '9px 12px', background: 'rgba(0,0,0,.025)',
                        border: '1.5px solid rgba(255,255,255,.09)', borderRadius: 10,
                        color: 'var(--hs-text)', fontSize: 13,
                        fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif', outline: 'none', transition: 'all .2s' }} />
                    {rules.length > 1 && (
                      <button onClick={() => removeRule(i)} style={{
                        background: 'rgba(239,68,68,.08)', border: '1px solid rgba(239,68,68,.2)',
                        borderRadius: 8, width: 32, height: 32, cursor: 'pointer',
                        color: '#DC2626', fontSize: 14, flexShrink: 0,
                        display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all .15s',
                      }}>✕</button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {error && (
              <div style={{ marginBottom: 16, padding: '11px 14px', borderRadius: 11,
                background: 'rgba(239,68,68,.08)', border: '1px solid rgba(239,68,68,.3)',
                color: '#DC2626', fontSize: 12, display: 'flex', gap: 7, alignItems: 'center' }}>
                <span>⚠️</span> {error}
              </div>
            )}

            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setStep(1)} style={{
                flex: 1, padding: '13px', borderRadius: 14,
                border: '1px solid rgba(255,255,255,.1)', background: 'transparent',
                color: 'var(--hs-mutedhi)', fontSize: 13, fontWeight: 700,
                cursor: 'pointer', fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif', transition: 'all .15s',
              }}>← Back</button>
              <button className="cc-btn" onClick={handleSubmit} disabled={loading} style={{
                flex: 2, padding: '13px', borderRadius: 14, border: 'none',
                background: 'linear-gradient(135deg,#00e5a0,#00c98b)',
                color: '#0D1117', fontSize: 14, fontWeight: 800, cursor: 'pointer',
                fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              }}>
                {loading ? <><Spinner size={14} color="#050c09" /> Creating…</> : '🌱 Create Group'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

// ── GroupCard ─────────────────────────────────────────────────────────────────
const GroupCard = ({ group, onSelect, onToggleMembership, joiningId, index }) => {
  const isJoining = joiningId === group.id;
  const [hovered, setHovered] = useState(false);
  return (
    <div className="sg-card" style={{
      background: hovered ? '#F8F6F1' : '#FFFFFF',
      border: `1px solid ${group.isMember ? group.color + '55' : hovered ? 'rgba(0,0,0,.1)' : 'rgba(0,0,0,.07)'}`,
      borderRadius: 22, overflow: 'hidden',
      boxShadow: group.isMember ? `0 4px 24px ${group.color}22, 0 1px 4px rgba(0,0,0,.06)`
        : hovered ? '0 12px 36px rgba(0,0,0,.1)' : '0 2px 12px rgba(0,0,0,.06)',
      animationDelay: `${index * 0.06}s`,
    }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div style={{ height: 3, background: `linear-gradient(90deg, ${group.color}, ${group.color}55, transparent)` }} />

      <div style={{ padding: '20px 22px 16px' }} onClick={() => onSelect(group)}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, marginBottom: 14 }}>
          <div style={{ width: 52, height: 52, borderRadius: 16, flexShrink: 0,
            background: `${group.color}1e`, border: `1.5px solid ${group.color}40`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24,
            transition: 'transform .2s', transform: hovered ? 'scale(1.06)' : 'scale(1)',
          }}>{group.emoji}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 5 }}>
              <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--hs-text,#1C1E2A)',
                fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{group.name}</span>
              {group.isMember && (
                <span className="sg-joined-badge" style={{ fontSize: 9, fontWeight: 800, color: group.color,
                  textTransform: 'uppercase', letterSpacing: '.6px',
                  background: `${group.color}1a`, padding: '3px 9px', borderRadius: 50,
                  border: `1px solid ${group.color}44`, whiteSpace: 'nowrap' }}>✓ Joined</span>
              )}
              {group.isPrivate && (
                <span style={{ fontSize: 9, fontWeight: 800, color: '#2563EB',
                  background: 'rgba(61,158,255,.1)', padding: '3px 9px', borderRadius: 50,
                  border: '1px solid rgba(61,158,255,.25)', whiteSpace: 'nowrap' }}>🔒 Private</span>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 11, color: 'var(--hs-muted)', display: 'flex', alignItems: 'center', gap: 4,
                background: 'rgba(0,0,0,.025)', padding: '3px 8px', borderRadius: 8 }}>
                👥 <strong style={{ color: 'var(--hs-mutedhi)' }}>{(group.memberCount || 0).toLocaleString()}</strong>
              </span>
              <span style={{ fontSize: 11, color: 'var(--hs-muted)', display: 'flex', alignItems: 'center', gap: 4,
                background: 'rgba(0,0,0,.025)', padding: '3px 8px', borderRadius: 8 }}>
                💬 <strong style={{ color: 'var(--hs-mutedhi)' }}>{group.postCount || 0}</strong>
              </span>
            </div>
          </div>
        </div>

        <p style={{ fontSize: 13, color: 'var(--hs-mutedhi,#4A5166)',
          lineHeight: 1.68, margin: '0 0 14px',
          display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {group.description}
        </p>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {group.focusArea && (
            <span style={{ fontSize: 10, fontWeight: 700, color: group.color,
              background: `${group.color}12`, padding: '4px 10px', borderRadius: 50,
              border: `1px solid ${group.color}2e`, letterSpacing: '.3px' }}>{group.focusArea}</span>
          )}
          {group.category && group.category !== group.focusArea && (() => {
            const cat = GROUP_CATEGORIES.find(c => c.key === group.category);
            return cat ? (
              <span style={{ fontSize: 10, fontWeight: 700, color: cat.color,
                background: `${cat.color}12`, padding: '4px 10px', borderRadius: 50,
                border: `1px solid ${cat.color}2e` }}>{cat.emoji} {cat.label}</span>
            ) : null;
          })()}
          <span style={{ fontSize: 10, color: 'var(--hs-muted)',
            background: 'rgba(0,0,0,.025)', padding: '4px 10px', borderRadius: 50,
            border: '1px solid rgba(255,255,255,.07)' }}>
            📋 {(group.rules || []).length} rules
          </span>
        </div>
      </div>

      <div style={{ height: 1, background: 'rgba(0,0,0,.06)', margin: '0 22px' }} />

      <div style={{ padding: '14px 22px 18px' }} onClick={e => e.stopPropagation()}>
        <button className="cc-btn" onClick={() => onToggleMembership(group)} disabled={isJoining}
          style={{ width: '100%', padding: '11px 16px', borderRadius: 13, border: 'none',
            background: group.isMember ? 'rgba(239,68,68,.09)' : `linear-gradient(135deg,${group.color},${group.color}cc)`,
            color: group.isMember ? '#EF4444' : '#0D1117',
            fontSize: 13, fontWeight: 800, cursor: isJoining ? 'default' : 'pointer',
            fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
            transition: 'all .28s cubic-bezier(.22,1,.36,1)',
            ...(group.isMember ? { border: '1px solid rgba(239,68,68,.22)' } : { boxShadow: `0 4px 18px ${group.color}33` }),
          }}>
          {group.isMember ? '✕  Leave Group' : <><span style={{ fontSize: 15 }}>+</span> Join {group.name}</>}
        </button>
      </div>
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════════
// SESSION MANAGER MODAL — Creator-only: schedule / edit / start sessions
// ════════════════════════════════════════════════════════════════════════════
const SessionManagerModal = ({ mode, session, groupColor, onClose, onSave, onStartNow }) => {
  const isEdit = mode === 'edit' && session;
  const todayStr = new Date().toISOString().slice(0, 10);

  const [dateStr,     setDateStr]     = useState(isEdit ? (session.dateStr  || todayStr) : todayStr);
  const [startTime,   setStartTime]   = useState(isEdit ? (session.startTime || '09:00')  : '09:00');
  const [maxSpeakers, setMaxSpeakers] = useState(isEdit ? (session.maxSpeakers || 5) : 5);
  const [error,       setError]       = useState('');
  const [saving,      setSaving]      = useState(false);

  const gc = groupColor || '#2ECC8E';

  const validate = () => {
    if (!dateStr)    { setError('Please pick a date.');          return false; }
    if (!startTime)  { setError('Please set a start time.');     return false; }
    if (maxSpeakers < 1 || maxSpeakers > 20) { setError('Max speakers must be 1–20.'); return false; }
    return true;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSaving(true);
    await onSave({ dateStr, startTime, maxSpeakers: Number(maxSpeakers) });
    setSaving(false);
  };

  const inputStyle = {
    width: '100%', padding: '10px 13px', boxSizing: 'border-box',
    background: 'rgba(0,0,0,.025)', border: '1.5px solid rgba(0,0,0,.08)',
    borderRadius: 11, color: 'var(--hs-text)', fontSize: 13,
    fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif', outline: 'none', transition: 'all .2s',
  };
  const labelStyle = {
    fontSize: 10, fontWeight: 700, color: 'var(--hs-muted)',
    textTransform: 'uppercase', letterSpacing: '.7px', display: 'block', marginBottom: 7,
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 950,
      background: 'rgba(28,30,42,.45)', backdropFilter: 'blur(10px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
    }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        background: '#FFFFFF', borderRadius: 26, padding: '30px 28px',
        maxWidth: 440, width: '100%', maxHeight: '90vh', overflowY: 'auto',
        border: `1px solid ${gc}22`,
        boxShadow: '0 40px 100px rgba(0,0,0,.65), 0 0 0 1px rgba(46,204,142,.06)',
        animation: 'cc-up .32s cubic-bezier(.22,1,.36,1)',
      }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <div>
            <h3 style={{ fontSize: 18, fontWeight: 600, margin: '0 0 4px',
              fontFamily: '"Fraunces",Georgia,serif', color: 'var(--hs-text)' }}>
              {isEdit ? '✏️ Edit Session' : '📅 Schedule Session'}
            </h3>
            <p style={{ fontSize: 11, color: 'var(--hs-muted)', margin: 0 }}>
              {isEdit ? 'Change timing or max speakers' : 'Create a new session for your group'}
            </p>
          </div>
          <button onClick={onClose} style={{
            background: 'rgba(0,0,0,.04)', border: 'none', borderRadius: 10,
            width: 32, height: 32, cursor: 'pointer', color: 'var(--hs-muted)',
            fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>✕</button>
        </div>

        {/* Date */}
        <div style={{ marginBottom: 18 }}>
          <label style={labelStyle}>Date</label>
          <input className="cc-input" type="date" value={dateStr}
            min={todayStr} onChange={e => { setDateStr(e.target.value); setError(''); }}
            style={inputStyle} />
        </div>

        {/* Start time */}
        <div style={{ marginBottom: 18 }}>
          <label style={labelStyle}>Start Time</label>
          <input className="cc-input" type="time" value={startTime}
            onChange={e => { setStartTime(e.target.value); setError(''); }}
            style={inputStyle} />
          <div style={{ fontSize: 10, color: 'var(--hs-muted)', marginTop: 5, fontStyle: 'italic' }}>
            The session runs until the creator ends it — no fixed end time.
          </div>
        </div>

        {/* Max speakers */}
        <div style={{ marginBottom: 22 }}>
          <label style={labelStyle}>Max Speakers (1–20)</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <input className="cc-input" type="range" min={1} max={20} value={maxSpeakers}
              onChange={e => setMaxSpeakers(e.target.value)}
              style={{ flex: 1, accentColor: gc, cursor: 'pointer' }} />
            <div style={{ minWidth: 36, height: 36, borderRadius: 10,
              background: `${gc}18`, border: `1px solid ${gc}33`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 14, fontWeight: 800, color: gc }}>
              {maxSpeakers}
            </div>
          </div>
          <div style={{ fontSize: 10, color: 'var(--hs-muted)', marginTop: 5 }}>
            How many members can sign up as speakers
          </div>
        </div>

        {/* Preview */}
        <div style={{ marginBottom: 22, padding: '14px 16px', borderRadius: 14,
          background: `${gc}0a`, border: `1px solid ${gc}22` }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: gc,
            textTransform: 'uppercase', letterSpacing: '.6px', marginBottom: 6 }}>Preview</div>
          <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--hs-text)',
            fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif' }}>
            {dateStr ? new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US',
              { weekday: 'long', month: 'long', day: 'numeric' }) : '—'}
          </div>
          <div style={{ fontSize: 13, color: 'var(--hs-mutedhi)', marginTop: 3 }}>
            {startTime
              ? `Starts at ${startTime} · Open-ended · ${maxSpeakers} speaker spot${maxSpeakers !== 1 ? 's' : ''}`
              : '—'}
          </div>
        </div>

        {error && (
          <div style={{ marginBottom: 16, padding: '10px 14px', borderRadius: 10,
            background: 'rgba(239,68,68,.08)', border: '1px solid rgba(239,68,68,.25)',
            color: '#DC2626', fontSize: 12, display: 'flex', gap: 7, alignItems: 'center' }}>
            ⚠️ {error}
          </div>
        )}

        {/* Action buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button className="cc-btn" onClick={handleSubmit} disabled={saving} style={{
            padding: '13px', borderRadius: 14, border: 'none', cursor: 'pointer',
            background: `linear-gradient(135deg, ${gc}, ${gc}cc)`,
            color: '#0D1117', fontSize: 14, fontWeight: 800,
            fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          }}>
            {saving ? <><Spinner size={14} color="#0D1117" /> Saving…</> : isEdit ? '✓ Save Changes' : '📅 Schedule Session'}
          </button>

          {/* Start Now — only on existing sessions */}
          {isEdit && onStartNow && (
            <button className="cc-btn" onClick={() => { onStartNow(session); onClose(); }} style={{
              padding: '11px', borderRadius: 13,
              background: 'linear-gradient(135deg, #00e5a0, #00c98b)',
              border: 'none', color: '#0D1117', fontSize: 13, fontWeight: 800, cursor: 'pointer',
              fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
            }}>
              <span>▶</span> Start Session Now
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ════════════════════════════════════════════════════════════════════════════
const SupportGroups = ({ username, onNavigate }) => {

  // ── Inject styles (browser-only, SSR-safe) ───────────────────────────────────
  useStyleInjection();

  // ── View state ───────────────────────────────────────────────────────────────
  const [view,         setView]         = useState('discover');
  const [activeGroup,  setActiveGroup]  = useState(null);

  // ── Groups state ─────────────────────────────────────────────────────────────
  const [groups,       setGroups]       = useState([]);
  const [loadingGroups,setLoadingGroups]= useState(true);
  const [joiningId,    setJoiningId]    = useState(null);

  // ── Group feed state (kept for compatibility but no longer rendered) ────────
  const [posts,        setPosts]        = useState([]);
  const [loadingFeed,  setLoadingFeed]  = useState(false);
  const [hasMore,      setHasMore]      = useState(false);
  const [page,         setPage]         = useState(1);
  const [loadingMore,  setLoadingMore]  = useState(false);

  // ── Members state ──────────────────────────────────────────────────────────
  const [members,        setMembers]        = useState([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [memberSearch,   setMemberSearch]   = useState('');

  // ── Compose state (kept for compatibility) ──────────────────────────────────
  const [newPost,      setNewPost]      = useState('');
  const [isPosting,    setIsPosting]    = useState(false);
  const [postError,    setPostError]    = useState('');

  // ── Comment state (kept for compatibility) ──────────────────────────────────
  const [activeThread, setActiveThread]  = useState(null);
  const [commentInputs,setCommentInputs] = useState({});
  const [isCommenting, setIsCommenting]  = useState(false);

  // ── Modals ────────────────────────────────────────────────────────────────────
  const [modAlert,          setModAlert]         = useState(null);
  const [isBanned,          setIsBanned]         = useState(false);
  const [membershipError,   setMembershipError]  = useState(''); // user-facing join/leave errors

  // ── Discover controls ─────────────────────────────────────────────────────────
  const [showCreate,    setShowCreate]   = useState(false);
  const [searchQuery,   setSearchQuery]  = useState('');
  const [inviteInput,   setInviteInput]  = useState('');
  const [inviteError,   setInviteError]  = useState('');
  const [joiningByCode, setJoiningByCode]= useState(false);
  const [copiedCode,    setCopiedCode]   = useState(false);
  const [activeFilter,  setActiveFilter] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [removingMember,   setRemovingMember]   = useState(null);
  const [activeSheet,      setActiveSheet]      = useState(null);

  // ═══════════════════════════════════════════════════════════════════════════
  // ── SESSION-BASED STATE (backend-driven — session object is source of truth)
  // ═══════════════════════════════════════════════════════════════════════════
  const [sessions,          setSessions]          = useState([]);
  const [sessionsAreOffline,setSessionsAreOffline]= useState(false); // true = showing fallback previews, not real DB sessions
  const [loadingSessions,   setLoadingSessions]   = useState(false); // true while API call is in-flight
  const [myBookings,        setMyBookings]        = useState([]);   // session IDs
  const [activeSession,     setActiveSession]     = useState(null); // live session object (source of truth)
  const [groupTab,          setGroupTab]          = useState('home'); // 'home' | 'sessions' | 'starting' | 'livenow' | 'bookings' | 'entry' | 'live'
  const [sessionReactions,  setSessionReactions]  = useState({}); // { reactionKey: count }
  const [floatingReactions, setFloatingReactions] = useState([]);
  const [suggestionText,    setSuggestionText]    = useState('');
  const [suggestions,       setSuggestions]       = useState([]);
  const [lastSuggestionTime, setLastSuggestionTime] = useState(0);
  // Timer state removed — no per-turn countdown needed in therapy room (no time limit)
  // NOTE: renderTick state was removed. The 1-second interval now lives inside
  
  const [roomRole,         setRoomRole]         = useState(null);   // 'speaker' | 'audience' | null
  const [shareInput,       setShareInput]       = useState('');
  const [shares,           setShares]           = useState([]);
  const [entryAnimating,   setEntryAnimating]   = useState(false);
  const [bookingConfirmedId, setBookingConfirmedId] = useState(null); // session ID that just got booked
  const [toggledReactions, setToggledReactions] = useState({}); // reaction toggle state for live session

  // ── Creator session-management state ──────────────────────────────────────────
  const [showSessionManager, setShowSessionManager] = useState(false);
  const [editingSession,     setEditingSession]     = useState(null);  // null = schedule new
  const [sessionManagerMode, setSessionManagerMode] = useState('edit'); // 'edit' | 'schedule'

  // ── Speaker message state (live session — speaker's turn to share) ────────────
  const [speakerMessage,   setSpeakerMessage]   = useState('');
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [speakerMsgError,  setSpeakerMsgError]  = useState('');

  // ── Mic-passing / speaker-queue state ────────────────────────────────────────
  const [isPassingMic,        setIsPassingMic]        = useState(false);
  const [isJoiningAsSpeaker,  setIsJoiningAsSpeaker]  = useState(false);
  const [micPassedNotice,     setMicPassedNotice]     = useState(false); // flash "mic passed!"

  // ── Session report state ──────────────────────────────────────────────────────
  const [showReport,      setShowReport]      = useState(false);
  const [reportData,      setReportData]      = useState(null);
  const [reportSession,   setReportSession]   = useState(null);
  const [loadingReport,   setLoadingReport]   = useState(false);
  const [reportError,     setReportError]     = useState('');

  const floatIdRef = useRef(0);

  const displayName = username || 'Anonymous Soul';

  // ── Helpers ───────────────────────────────────────────────────────────────────
  const getCommentInput = (id) => commentInputs[id] || '';
  const setCommentInput = (id, val) => setCommentInputs(prev => ({ ...prev, [id]: val }));

  const formatTime = (ts) => {
    const d = new Date(ts), now = new Date(), diff = (now - d) / 1000;
    if (diff < 60)    return 'just now';
    if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return d.toLocaleDateString();
  };

  const formatJoinDate = (ts) => {
    if (!ts) return '';
    const d = new Date(ts);
    return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  };

  // Format "HH:MM" → "10:00 AM"
  const formatSessionTime = (hhmm) => {
    if (!hhmm || !hhmm.includes(':')) return hhmm || '';
    const [h, m] = hhmm.split(':').map(Number);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
  };

  // Format "YYYY-MM-DD" → "Today" / "Tomorrow" / "Wed, Mar 21"
  const formatSessionDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr + 'T00:00:00');
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (d.toDateString() === today.toDateString()) return 'Today';
    if (d.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const formatTimerDisplay = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // ── Load all groups ────────────────────────────────────────────────────────────
  const loadGroups = useCallback(async () => {
    setLoadingGroups(true);
    try {
      const res  = await fetch(
        `${API}/api/community/groups?username=${encodeURIComponent(username)}`,
        { headers: getAuthHeaders() }
      );
      const data = await res.json();
      setGroups(data.groups || []);
    } catch (err) {
      console.error('[Groups] Load error:', err);
    } finally {
      setLoadingGroups(false);
    }
  }, [username]);

  useEffect(() => { loadGroups(); }, [loadGroups]);

  // ── Load group feed (kept for compatibility) ───────────────────────────────
  const loadGroupFeed = useCallback(async (groupId, pageNum = 1) => {
    if (pageNum === 1) setLoadingFeed(true);
    try {
      const res = await fetch(
        `${API}/api/community/groups/${groupId}/posts?username=${encodeURIComponent(username)}&page=${pageNum}&limit=20`,
        { headers: getAuthHeaders() }
      );
      const data = await res.json();
      if (res.status === 403) return;
      if (pageNum === 1) { setPosts(data.posts || []); }
      else { setPosts(prev => [...prev, ...(data.posts || [])]); }
      setHasMore(data.hasMore || false);
      setPage(pageNum);
    } catch (err) {
      console.error('[Groups] Feed error:', err);
    } finally {
      setLoadingFeed(false);
    }
  }, [username]);

  // ── Load group members ────────────────────────────────────────────────────────
  const loadGroupMembers = useCallback(async (groupId) => {
    setLoadingMembers(true);
    setMembers([]);
    try {
      const res = await fetch(
        `${API}/api/community/groups/${groupId}/members`,
        { headers: getAuthHeaders() }
      );
      if (!res.ok) {
        console.warn('[Groups] Members endpoint not available:', res.status);
        setMembers([]);
        return;
      }
      const data = await res.json();
      setMembers(data.members || []);
    } catch (err) {
      console.error('[Groups] Members error:', err);
      setMembers([]);
    } finally {
      setLoadingMembers(false);
    }
  }, []);

  // ── Load sessions — tries backend API first, falls back to local generation ─
  const loadGroupSessions = useCallback(async (groupId) => {
    setLoadingSessions(true);
    try {
      const res = await fetch(
        `${API}/api/community/groups/${groupId}/sessions?username=${encodeURIComponent(username)}`,
        { headers: getAuthHeaders() }
      );
      if (res.ok) {
        const data = await res.json();
        const list = data.sessions || [];
        if (list.length > 0) {
          // Real sessions from the database — mark as online and display them
          setSessions(list);
          setMyBookings(list.filter(s => s.isSpeaker).map(s => s.id));
          setSessionsAreOffline(false);
          console.log('[Sessions] ✅ Loaded', list.length, 'from backend');
          return;
        }
        // API responded OK but returned zero sessions. This is common for brand-new
        // groups before the backend seeding runs. Fall through to offline previews
        // so the UI is not blank, but flag as offline so the user can retry.
        console.warn('[Sessions] API returned 0 sessions — backend seeding may still be running');
      } else {
        console.warn('[Sessions] API returned', res.status, '— showing offline previews');
      }
    } catch (err) {
      console.warn('[Sessions] API unreachable:', err.message, '— showing offline previews');
    }
    // ── Offline fallback ──────────────────────────────────────────────────────
    // Generate local preview sessions so the schedule layout is visible.
    // These are NOT bookable — fake IDs are never persisted to MongoDB.
    const fallback = _generateFallbackSessions(groupId);
    setSessions(fallback);
    setSessionsAreOffline(true);
    // Preserve any real bookings already loaded in this session
    setMyBookings(prev => prev.length > 0 ? prev : []);
    console.log('[Sessions] ℹ️  Showing', fallback.length, 'offline preview sessions');
  }, [username]);

  // Safety net: reload sessions whenever the user enters a group view with no
  // real sessions OR with only offline previews visible. Placed HERE — after
  // loadGroupSessions is defined — because const is not hoisted and referencing
  // it above its declaration causes a silent ReferenceError that stops sessions
  // from ever loading.
  useEffect(() => {
    if (view === 'group' && activeGroup?.isMember && (sessions.length === 0 || sessionsAreOffline)) {
      loadGroupSessions(activeGroup.id);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, activeGroup?.id, activeGroup?.isMember]);

  // ── Open a group ──────────────────────────────────────────────────────────────
  const handleSelectGroup = (group) => {
    setActiveGroup(group);
    setView('group');
    setPosts([]);
    setMembers([]);
    setNewPost('');
    setPostError('');
    setActiveThread(null);
    setMemberSearch('');
    setGroupTab('home');
    setActiveSession(null);
    setSessionReactions({});
    setSuggestionText('');
    setSuggestions([]);
    setLastSuggestionTime(0);
    setRoomRole(null);
    setShareInput('');
    setShares([]);
    setEntryAnimating(false);
    // Always load members (visible even to non-members)
    loadGroupMembers(group.id);
    if (group.isMember) {
      loadGroupSessions(group.id);
      loadGroupFeed(group.id);
    }
  };

  // ── Back to discover ──────────────────────────────────────────────────────────
  const handleBack = () => {
    setView('discover');
    setActiveGroup(null);
    setPosts([]);
    setMembers([]);
    setActiveSheet(null);
    setActiveSession(null);
    setSessions([]);
    setSessionsAreOffline(false);
  };

  // ── Join / leave toggle — OPTIMISTIC ─────────────────────────────────────────
  const handleToggleMembership = async (group) => {
    const wasJoining   = !group.isMember;
    const prevCount    = group.memberCount ?? 0;
    const optimisticCount = Math.max(0, prevCount + (wasJoining ? 1 : -1));

    setMembershipError(''); // clear previous error

    const applyOptimistic = (joining, count) => {
      setGroups(prev => prev.map(g =>
        g.id === group.id ? { ...g, isMember: joining, memberCount: count } : g
      ));
      if (activeGroup?.id === group.id) {
        setActiveGroup(prev => ({ ...prev, isMember: joining, memberCount: count }));
      }
    };

    applyOptimistic(wasJoining, optimisticCount);

    // Initialize sessions on join
    if (activeGroup?.id === group.id) {
      if (wasJoining) loadGroupSessions(group.id);
      else { setSessions([]); setMyBookings([]); }
    }

    setJoiningId(group.id);

    try {
      const method = wasJoining ? 'POST' : 'DELETE';
      const url    = `${API}/api/community/groups/${group.id}/${wasJoining ? 'join' : 'leave'}`;
      const res    = await fetch(url, {
        method, headers: getAuthHeaders(),
        body: JSON.stringify({ username }),
      });
      const data = await res.json();

      if (!res.ok && res.status !== 409) {
        applyOptimistic(group.isMember, prevCount);
        if (activeGroup?.id === group.id) {
          if (group.isMember) loadGroupSessions(group.id);
          else { setSessions([]); setMyBookings([]); }
        }
        // Surface the error to the user
        if (data.error === 'BANNED') {
          setIsBanned(true);
          setMembershipError('Your account is restricted and cannot join groups.');
        } else if (data.error === 'PRIVATE_GROUP') {
          setMembershipError('This group is invite-only. Use an invite code to join.');
        } else {
          setMembershipError(data.message || data.error || 'Could not update membership. Please try again.');
        }
        console.error('[Groups] Membership error:', data);
        return;
      }

      if (data.memberCount !== undefined) {
        setGroups(prev => prev.map(g =>
          g.id === group.id ? { ...g, memberCount: data.memberCount } : g
        ));
        if (activeGroup?.id === group.id) {
          setActiveGroup(prev => ({ ...prev, memberCount: data.memberCount }));
        }
      }

      if (activeGroup?.id === group.id) {
        loadGroupMembers(group.id);
      }
    } catch (err) {
      applyOptimistic(group.isMember, prevCount);
      if (activeGroup?.id === group.id) {
        if (group.isMember) loadGroupSessions(group.id);
        else { setSessions([]); setMyBookings([]); }
      }
      setMembershipError('Cannot reach the server. Please check your connection.');
      console.error('[Groups] Membership error:', err);
    } finally {
      setJoiningId(null);
    }
  };

  // ── Create post (kept for compatibility) ──────────────────────────────────────
  const handlePost = async () => {
    if (!newPost.trim() || isPosting || isBanned || newPost.length > MAX_POST_LEN) return;
    setIsPosting(true); setPostError('');
    try {
      const res = await fetch(`${API}/api/community/groups/${activeGroup.id}/posts`, {
        method: 'POST', headers: getAuthHeaders(),
        body: JSON.stringify({ username, authorName: displayName, content: newPost.trim() }),
      });
      const data = await res.json();
      if (res.status === 422) {
        setModAlert({ severity: data.severity, reason: data.reason, category: data.category });
        if (data.severity === 'high') setIsBanned(true);
        return;
      }
      if (res.status === 403) {
        if (data.error === 'BANNED') setIsBanned(true);
        else setPostError(data.message || 'You must be a member to post here.');
        return;
      }
      if (!res.ok) { setPostError(data.error || `Server error (${res.status}).`); return; }
      setPosts(prev => [data.post, ...prev]);
      setNewPost('');
      setActiveGroup(prev => ({ ...prev, postCount: (prev.postCount || 0) + 1 }));
      setGroups(prev => prev.map(g =>
        g.id === activeGroup.id ? { ...g, postCount: (g.postCount || 0) + 1 } : g
      ));
    } catch (err) {
      setPostError('Cannot reach the server.');
      console.error('[Groups] Post error:', err);
    } finally { setIsPosting(false); }
  };

  // ── Add comment (kept for compatibility) ──────────────────────────────────────
  const handleComment = async (postId) => {
    const content = getCommentInput(postId).trim();
    if (!content || isCommenting || content.length > MAX_COMMENT_LEN) return;
    setIsCommenting(true);
    try {
      const res = await fetch(`${API}/api/community/posts/${postId}/comments`, {
        method: 'POST', headers: getAuthHeaders(),
        body: JSON.stringify({ username, authorName: displayName, content }),
      });
      const data = await res.json();
      if (res.status === 422) {
        setModAlert({ severity: data.severity, reason: data.reason, category: data.category });
        if (data.severity === 'high') setIsBanned(true);
        return;
      }
      if (!res.ok) return;
      setPosts(prev => prev.map(p =>
        p.id === postId ? { ...p, comments: [...(p.comments || []), data.comment] } : p
      ));
      setCommentInput(postId, '');
    } catch (err) {
      console.error('[Groups] Comment error:', err);
    } finally { setIsCommenting(false); }
  };

  // ── Hug (kept for compatibility) ──────────────────────────────────────────────
  const handleHug = async (postId) => {
    const prevPosts = posts;
    setPosts(prev => prev.map(p => {
      if (p.id !== postId) return p;
      const already = (p.huggedBy || []).includes(username);
      return { ...p, hugs: already ? p.hugs - 1 : p.hugs + 1,
        huggedBy: already ? p.huggedBy.filter(u => u !== username) : [...(p.huggedBy || []), username] };
    }));
    try {
      const res = await fetch(`${API}/api/community/posts/${postId}/hug`, {
        method: 'POST', headers: getAuthHeaders(), body: JSON.stringify({ username }),
      });
      if (!res.ok) setPosts(prevPosts);
    } catch { setPosts(prevPosts); }
  };

  // ── Load more (kept for compatibility) ─────────────────────────────────────────
  const handleLoadMore = async () => {
    if (loadingMore || !hasMore || !activeGroup) return;
    setLoadingMore(true);
    await loadGroupFeed(activeGroup.id, page + 1);
    setLoadingMore(false);
  };

  // ── Create group ──────────────────────────────────────────────────────────────
  const handleCreateGroup = (newGroup) => {
    const groupWithMember = { ...newGroup, isMember: true };
    setGroups(prev => [groupWithMember, ...prev]);
    setShowCreate(false);
    handleSelectGroup(groupWithMember);
  };

  // ── Join by invite code ───────────────────────────────────────────────────────
  const handleJoinByCode = async () => {
    const code = inviteInput.trim().toUpperCase();
    if (!code) return;
    setJoiningByCode(true); setInviteError('');
    try {
      const res = await fetch(`${API}/api/community/groups/join-by-invite`, {
        method: 'POST', headers: getAuthHeaders(),
        body: JSON.stringify({ username, inviteCode: code }),
      });
      const data = await res.json();
      if (!res.ok) { setInviteError(data.error || 'Invalid or expired invite code.'); return; }
      const joined = { ...data.group, isMember: true };
      setGroups(prev => {
        const exists = prev.find(g => g.id === joined.id);
        if (exists) return prev.map(g => g.id === joined.id ? joined : g);
        return [joined, ...prev];
      });
      setInviteInput('');
      handleSelectGroup(joined);
    } catch { setInviteError('Cannot reach the server.'); }
    finally { setJoiningByCode(false); }
  };

  // ── Copy invite code ──────────────────────────────────────────────────────────
  const handleCopyInvite = (group) => {
    const code = group.inviteCode || '';
    if (!code) return;

    const doCopy = () => {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    };

    // Clipboard API requires HTTPS / secure context. Fall back to the legacy
    // execCommand approach when it's unavailable (HTTP dev environments, older browsers).
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(code).then(doCopy).catch(() => {
        legacyCopy(code);
        doCopy();
      });
    } else {
      legacyCopy(code);
      doCopy();
    }
  };

  const legacyCopy = (text) => {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try { document.execCommand('copy'); } catch (_) {}
    document.body.removeChild(ta);
  };

  // ── Moderator: delete any post in own group ───────────────────────────────────
  const handleDeletePostAsMod = async (postId) => {
    try {
      const res = await fetch(`${API}/api/community/posts/${postId}`, {
        method: 'DELETE', headers: getAuthHeaders(),
        body: JSON.stringify({ username }),
      });
      if (res.ok) {
        setPosts(prev => prev.filter(p => p.id !== postId));
        setGroups(prev => prev.map(g =>
          g.id === activeGroup?.id ? { ...g, postCount: Math.max(0, (g.postCount || 1) - 1) } : g
        ));
      }
    } catch (err) { console.error('[Groups] Mod delete error:', err); }
  };

  // ── Moderator: remove a member ────────────────────────────────────────────────
  const handleRemoveMember = async (targetUsername) => {
    if (!activeGroup) return;
    setRemovingMember(targetUsername);
    try {
      const res = await fetch(`${API}/api/community/groups/${activeGroup.id}/members/${targetUsername}`, {
        method: 'DELETE', headers: getAuthHeaders(),
        body: JSON.stringify({ username }),
      });
      if (res.ok) {
        setMembers(prev => prev.filter(m => m.username !== targetUsername));
        setActiveGroup(prev => ({ ...prev, memberCount: Math.max(0, (prev.memberCount || 1) - 1) }));
        setGroups(prev => prev.map(g =>
          g.id === activeGroup.id ? { ...g, memberCount: Math.max(0, (g.memberCount || 1) - 1) } : g
        ));
      }
    } catch (err) { console.error('[Groups] Remove member error:', err); }
    finally { setRemovingMember(null); }
  };

  // ── Creator: assign / revoke moderator ───────────────────────────────────────
  const handleAssignModerator = async (targetUsername, makeMod) => {
    if (!activeGroup) return;
    try {
      const res = await fetch(`${API}/api/community/groups/${activeGroup.id}/members/${targetUsername}/role`, {
        method: 'PATCH', headers: getAuthHeaders(),
        body: JSON.stringify({ username, role: makeMod ? 'moderator' : 'member' }),
      });
      if (res.ok) {
        setMembers(prev => prev.map(m =>
          m.username === targetUsername ? { ...m, isModerator: makeMod } : m
        ));
      }
    } catch (err) { console.error('[Groups] Assign mod error:', err); }
  };

  // ── Creator: transfer ownership ───────────────────────────────────────────────
  const handleTransferOwnership = async (targetUsername) => {
    if (!activeGroup) return;
    if (!window.confirm(`Transfer group ownership to ${targetUsername}? This cannot be undone.`)) return;
    try {
      const res = await fetch(`${API}/api/community/groups/${activeGroup.id}/transfer-ownership`, {
        method: 'POST', headers: getAuthHeaders(),
        body: JSON.stringify({ username, newOwner: targetUsername }),
      });
      if (res.ok) {
        setActiveGroup(prev => ({ ...prev, creatorUsername: targetUsername }));
        setGroups(prev => prev.map(g =>
          g.id === activeGroup.id ? { ...g, creatorUsername: targetUsername } : g
        ));
        setMembers(prev => prev.map(m => ({
          ...m,
          isCreator:   m.username === targetUsername,
          isModerator: m.username === targetUsername ? true : m.username === username ? false : m.isModerator,
        })));
      }
    } catch (err) { console.error('[Groups] Transfer ownership error:', err); }
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // ── SESSION LOGIC ─────────────────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════════════════════

  // Book a session
  const handleBookSession = async (sessionId) => {
    if (sessionId.startsWith('fallback-') || sessionId.startsWith('local-')) {
      alert('This session is not yet available for booking. Please refresh the page to load live sessions.');
      return;
    }
    try {
      const res = await fetch(
        `${API}/api/community/groups/${activeGroup.id}/sessions/${sessionId}/book`,
        { method: 'POST', headers: getAuthHeaders(), body: JSON.stringify({ username, displayName }) }
      );
      const data = await res.json();
      if (!res.ok) {
        console.error('[Sessions] Book error:', data.error);
        alert(data.error || 'Could not book this session. Please try again.');
        return;
      }
      setSessions(prev => prev.map(s => s.id === sessionId ? data.session : s));
      setMyBookings(prev => [...prev, sessionId]);
      setBookingConfirmedId(sessionId);
      setTimeout(() => setBookingConfirmedId(null), 4000);
    } catch (err) {
      console.error('[Sessions] Book error:', err);
      alert('Cannot reach the server. Please check your connection and try again.');
    }
  };

  // Cancel booking
  const handleCancelBooking = async (sessionId) => {
    if (sessionId.startsWith('fallback-') || sessionId.startsWith('local-')) {
      return;
    }
    try {
      const res = await fetch(
        `${API}/api/community/groups/${activeGroup.id}/sessions/${sessionId}/book`,
        { method: 'DELETE', headers: getAuthHeaders(), body: JSON.stringify({ username }) }
      );
      const data = await res.json();
      if (!res.ok) { console.error('[Sessions] Cancel error:', data.error); return; }
      setSessions(prev => prev.map(s => s.id === sessionId ? data.session : s));
      setMyBookings(prev => prev.filter(id => id !== sessionId));
    } catch (err) { console.error('[Sessions] Cancel error:', err); }
  };

  // Enter a live session — show role selection entry screen first.
  // Session object from backend is the single source of truth.
  const handleEnterSession = async (session) => {
    setSessionReactions({});
    setFloatingReactions([]);
    setSuggestionText('');
    setSuggestions([]);
    setLastSuggestionTime(0);
    setRoomRole(null);
    setShareInput('');
    setShares([]);
    setEntryAnimating(false);
    if ((session.id || '').startsWith('fallback-')) {
      setActiveSession(session);
      setGroupTab('entry');
      return;
    }
    try {
      const res = await fetch(
        `${API}/api/community/groups/${activeGroup.id}/sessions/${session.id}?username=${encodeURIComponent(username)}`,
        { headers: getAuthHeaders() }
      );
      if (res.ok) { const data = await res.json(); setActiveSession(data.session); }
      else { setActiveSession(session); }
    } catch { setActiveSession(session); }
    setGroupTab('entry');
  };

  // Choose role and enter the therapy room
  const handleChooseRole = (role) => {
    setRoomRole(role);
    setEntryAnimating(true);
    setTimeout(() => {
      setGroupTab('live');
      setEntryAnimating(false);
    }, 700);
  };

  // ── Live session polling ────────────────────────────────────────────────────
  // Poll the backend every 5 seconds while in the live room to sync messages,
  // reactions, speaker turns, and suggestions from other participants.
  useEffect(() => {
    if (groupTab !== 'live' || !activeSession || !activeGroup) return;

    const sessionId = activeSession.id;
    const groupId   = activeGroup.id;

    // Don't poll fallback/local sessions
    if ((sessionId || '').startsWith('fallback-') || (sessionId || '').startsWith('local-')) return;

    let cancelled = false;

    const poll = async () => {
      if (cancelled) return;
      try {
        const res = await fetch(
          `${API}/api/community/groups/${groupId}/sessions/${sessionId}?username=${encodeURIComponent(username)}`,
          { headers: getAuthHeaders() }
        );
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (!data.session || cancelled) return;

        const fresh = data.session;

        // Update activeSession with fresh backend data
        setActiveSession(prev => {
          if (!prev || prev.id !== sessionId) return prev;
          return {
            ...prev,
            messages:            fresh.messages            || prev.messages,
            speakers:            fresh.speakers            || prev.speakers,
            speakerCount:        fresh.speakerCount        ?? prev.speakerCount,
            currentSpeakerIndex: fresh.currentSpeakerIndex ?? prev.currentSpeakerIndex,
            turnStartTime:       fresh.turnStartTime       ?? prev.turnStartTime,
            turnDuration:        fresh.turnDuration        ?? prev.turnDuration,
            status:              fresh.status              || prev.status,
            isFull:              fresh.isFull              ?? prev.isFull,
            reactions:           fresh.reactions           || prev.reactions,
            hasReport:           fresh.hasReport           ?? prev.hasReport,
            report:              fresh.report              || prev.report,
          };
        });

        // Sync reaction counts from backend
        if (fresh.reactions) {
          setSessionReactions(prev => {
            const merged = { ...prev };
            for (const [key, val] of Object.entries(fresh.reactions)) {
              // Only update if backend has a higher count (don't undo optimistic local increments)
              if ((val || 0) > (merged[key] || 0)) {
                merged[key] = val;
              }
            }
            return merged;
          });
        }

        // If session ended (last speaker passed mic), update local state
        if (fresh.status === 'ended' && groupTab === 'live') {
          console.log('[Sessions] Session ended — detected via poll');
        }
      } catch (err) {
        // Non-critical — silently retry on next tick
        if (!cancelled) console.warn('[Sessions] Poll error (will retry):', err.message);
      }
    };

    // Poll immediately, then every 5 seconds
    poll();
    const intervalId = setInterval(poll, 5000);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupTab, activeSession?.id, activeGroup?.id]);

  // ── Pass the mic to the next speaker ─────────────────────────────────────────
  const handlePassMic = async () => {
    if (!activeSession || isPassingMic) return;
    setIsPassingMic(true);
    try {
      const res = await fetch(
        `${API}/api/community/groups/${activeGroup.id}/sessions/${activeSession.id}/pass-mic`,
        { method: 'POST', headers: getAuthHeaders(), body: JSON.stringify({ username }) }
      );
      if (res.ok) {
        const data = await res.json();
        setActiveSession(prev => ({ ...prev, ...data.session }));
        setMicPassedNotice(true);
        setTimeout(() => setMicPassedNotice(false), 3000);
      }
    } catch (err) { console.error('[Sessions] Pass mic error:', err); }
    finally { setIsPassingMic(false); }
  };

  // ── Audience member requests to join as speaker (if spots remain) ─────────────
  const handleJoinAsSpeaker = async () => {
    if (!activeSession || isJoiningAsSpeaker) return;
    setIsJoiningAsSpeaker(true);
    try {
      const res = await fetch(
        `${API}/api/community/groups/${activeGroup.id}/sessions/${activeSession.id}/book`,
        { method: 'POST', headers: getAuthHeaders(), body: JSON.stringify({ username, displayName, fromAudience: true }) }
      );
      const data = await res.json();
      if (res.ok) {
        setActiveSession(prev => ({ ...prev, ...data.session }));
        setRoomRole('speaker');
        setMyBookings(prev => [...prev, activeSession.id]);
      } else {
        console.error('[Sessions] Join as speaker error:', data.error);
      }
    } catch (err) { console.error('[Sessions] Join as speaker error:', err); }
    finally { setIsJoiningAsSpeaker(false); }
  };

  // ── StartingSoonCountdown — self-ticking countdown for "starting soon" cards ──
  const StartingSoonCountdown = React.memo(({ targetTime }) => {
    const [now, setNow] = useState(Date.now());
    useEffect(() => {
      const id = setInterval(() => setNow(Date.now()), 1000);
      return () => clearInterval(id);
    }, []);
    const diff = Math.max(0, targetTime - now);
    const mins = Math.floor(diff / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    return (
      <span style={{ fontFamily: '"Plus Jakarta Sans",monospace', fontWeight: 800, letterSpacing: '1.5px' }}>
        {mins}:{secs.toString().padStart(2, '0')}
      </span>
    );
  });

  const handleReaction = async (reactionKey) => {
    const speakers = activeSession?.speakers || [];
    const currentSpeaker = speakers[activeSession?.currentSpeakerIndex || 0] || null;
    if (currentSpeaker?.username === username) return;

    setSessionReactions(prev => ({ ...prev, [reactionKey]: (prev[reactionKey] || 0) + 1 }));
    const id = ++floatIdRef.current;
    const reaction = SESSION_REACTIONS.find(r => r.key === reactionKey);
    setFloatingReactions(prev => [...prev, { id, emoji: reaction?.emoji || '💚', x: 20 + Math.random() * 60 }]);
    setTimeout(() => { setFloatingReactions(prev => prev.filter(r => r.id !== id)); }, 1200);
    try {
      await fetch(`${API}/api/community/groups/${activeGroup.id}/sessions/${activeSession.id}/reactions`,
        { method: 'POST', headers: getAuthHeaders(), body: JSON.stringify({ username, reaction: reactionKey }) });
    } catch { /* non-critical */ }
  };

  const handleSendSuggestion = async () => {
    if (!suggestionText.trim() || suggestionText.length > MAX_SUGGESTION_LEN) return;
    const speakers = activeSession?.speakers || [];
    const currentSpeaker = speakers[activeSession?.currentSpeakerIndex || 0] || null;
    if (currentSpeaker?.username === username) return;
    if (Date.now() - lastSuggestionTime < SUGGESTION_COOLDOWN_MS) return;

    const text = suggestionText.trim();
    setSuggestions(prev => [...prev, { id: Date.now(), author: displayName, text, timestamp: new Date().toISOString() }]);
    setSuggestionText('');
    setLastSuggestionTime(Date.now());

    const messages = activeSession?.messages || [];
    const lastMsg = messages[messages.length - 1];
    // Only call the API if there is an active message to respond to.
    // If no messages exist yet the speaker hasn't started sharing — the
    // suggestion is stored locally but we skip the backend call.
    if (lastMsg && activeGroup) {
      try { await fetch(`${API}/api/community/groups/${activeGroup.id}/sessions/${activeSession.id}/messages/${lastMsg.id}/responses`,
        { method: 'POST', headers: getAuthHeaders(), body: JSON.stringify({ username, displayName, content: text }) });
      } catch { /* non-critical */ }
    }
  };

  // Share a similar experience (audience only)
  const handleShareSimilar = async () => {
    if (!shareInput.trim()) return;
    if (roomRole !== 'audience') return;
    const text = shareInput.trim();
    setShares(prev => [...prev, { id: Date.now(), author: displayName, text, timestamp: new Date().toISOString() }]);
    setShareInput('');

    const messages = activeSession?.messages || [];
    const lastMsg = messages[messages.length - 1];
    // Only call the API if there is an active message to respond to.
    if (lastMsg && activeGroup) {
      try { await fetch(`${API}/api/community/groups/${activeGroup.id}/sessions/${activeSession.id}/messages/${lastMsg.id}/responses`,
        { method: 'POST', headers: getAuthHeaders(), body: JSON.stringify({ username, displayName, content: '[Similar Experience] ' + text }) });
      } catch { /* non-critical */ }
    }
  };

  const handleLeaveSession = () => {
    setActiveSession(null);
    setGroupTab('sessions');
    setRoomRole(null);
    setShareInput('');
    setShares([]);
    // Fix: also reset reaction / suggestion state so it doesn't bleed
    // into the next session the user enters.
    setSessionReactions({});
    setFloatingReactions([]);
    setSuggestions([]);
    setSuggestionText('');
    setLastSuggestionTime(0);
    setSpeakerMessage('');
    setSpeakerMsgError('');
    setToggledReactions({});
  };

  // ── View session report ─────────────────────────────────────────────────────
  const handleViewReport = async (session) => {
    setReportSession(session);
    setReportData(null);
    setReportError('');
    setLoadingReport(true);
    setShowReport(true);

    // If report is already embedded in session object, use it directly
    if (session.report) {
      setReportData(session.report);
      setLoadingReport(false);
      return;
    }

    // Otherwise fetch from backend
    try {
      const res = await fetch(
        `${API}/api/community/groups/${activeGroup.id}/sessions/${session.id}/report?username=${encodeURIComponent(username)}`,
        { headers: getAuthHeaders() }
      );
      const data = await res.json();
      if (res.ok && data.report) {
        setReportData(data.report);
        // Cache it into the session object locally
        setSessions(prev => prev.map(s => s.id === session.id ? { ...s, report: data.report, hasReport: true } : s));
      } else {
        setReportError(data.error || 'Could not load report');
      }
    } catch (err) {
      setReportError('Cannot reach the server. Please try again.');
      console.error('[Sessions] Report fetch error:', err);
    } finally {
      setLoadingReport(false);
    }
  };

  // ── Post speaker message in live session ──────────────────────────────────────
  // Called when the booked speaker submits their share during a live session.
  // Wires to POST /api/community/groups/<id>/sessions/<id>/messages on the backend.
  const handlePostSpeakerMessage = async () => {
    const content = speakerMessage.trim();
    if (!content || isSendingMessage) return;
    if (content.length > MAX_POST_LEN) {
      setSpeakerMsgError(`Message is too long (max ${MAX_POST_LEN} characters).`);
      return;
    }
    if (!activeSession || !activeGroup) return;

    setIsSendingMessage(true);
    setSpeakerMsgError('');
    try {
      const res = await fetch(
        `${API}/api/community/groups/${activeGroup.id}/sessions/${activeSession.id}/messages`,
        {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ username, displayName, content }),
        }
      );
      const data = await res.json();
      if (res.status === 422) {
        setModAlert({ severity: data.severity, reason: data.reason, category: data.category });
        if (data.severity === 'high') setIsBanned(true);
        return;
      }
      if (!res.ok) {
        setSpeakerMsgError(data.error || `Could not send message (${res.status}).`);
        return;
      }
      // Append new message to session object (optimistic local update)
      setActiveSession(prev => ({
        ...prev,
        messages: [...(prev.messages || []), data.message],
      }));
      setSpeakerMessage('');
    } catch (err) {
      setSpeakerMsgError('Cannot reach the server.');
      console.error('[Sessions] Speaker message error:', err);
    } finally {
      setIsSendingMessage(false);
    }
  };
  const myGroups = groups.filter(g => g.isMember);

  // ── Creator: start session now ─────────────────────────────────────────────────
  const handleStartSessionNow = async (session) => {
    if (!activeGroup) return;
    // Optimistically flip status to 'live'
    setSessions(prev => prev.map(s => s.id === session.id ? { ...s, status: 'live' } : s));
    try {
      const res = await fetch(
        `${API}/api/community/groups/${activeGroup.id}/sessions/${session.id}`,
        { method: 'PATCH', headers: getAuthHeaders(),
          body: JSON.stringify({ username, status: 'live' }) }
      );
      if (res.ok) {
        const data = await res.json();
        if (data.session) setSessions(prev => prev.map(s => s.id === session.id ? data.session : s));
      }
    } catch (err) {
      console.error('[Sessions] Start-now error:', err);
    }
  };

  // ── Creator: end a live session and generate report ────────────────────────────
  const handleEndSession = async () => {
    if (!activeSession || !activeGroup) return;
    if (!window.confirm('End this session? A detailed report will be generated from everything discussed.')) return;

    try {
      const res = await fetch(
        `${API}/api/community/groups/${activeGroup.id}/sessions/${activeSession.id}`,
        { method: 'PATCH', headers: getAuthHeaders(),
          body: JSON.stringify({ username, status: 'ended' }) }
      );
      if (res.ok) {
        const data = await res.json();
        if (data.session) {
          setSessions(prev => prev.map(s => s.id === activeSession.id ? data.session : s));
          // Leave the live room
          handleLeaveSession();
          // Auto-open report if it was generated
          if (data.session.hasReport || data.session.report) {
            setTimeout(() => handleViewReport(data.session), 500);
          }
        }
      } else {
        const data = await res.json().catch(() => ({}));
        alert(data.error || 'Could not end session. Please try again.');
      }
    } catch (err) {
      console.error('[Sessions] End session error:', err);
      alert('Cannot reach the server. Please try again.');
    }
  };

  // ── Creator: update session timing / fields ────────────────────────────────────
  const handleUpdateSessionTiming = async (sessionId, updates) => {
    setSessions(prev => prev.map(s => s.id === sessionId ? { ...s, ...updates } : s));
    try {
      const res = await fetch(
        `${API}/api/community/groups/${activeGroup.id}/sessions/${sessionId}`,
        { method: 'PATCH', headers: getAuthHeaders(),
          body: JSON.stringify({ username, ...updates }) }
      );
      if (res.ok) {
        const data = await res.json();
        if (data.session) setSessions(prev => prev.map(s => s.id === sessionId ? data.session : s));
      }
    } catch (err) {
      console.error('[Sessions] Update timing error:', err);
    }
    setShowSessionManager(false);
    setEditingSession(null);
  };

  // ── Creator: delete a session ─────────────────────────────────────────────────
  const handleDeleteSession = async (sessionId) => {
    if (!activeGroup) return;
    if (!window.confirm('Delete this session? This cannot be undone.')) return;
    setSessions(prev => prev.filter(s => s.id !== sessionId));
    setMyBookings(prev => prev.filter(id => id !== sessionId));
    try {
      await fetch(
        `${API}/api/community/groups/${activeGroup.id}/sessions/${sessionId}`,
        { method: 'DELETE', headers: getAuthHeaders(), body: JSON.stringify({ username }) }
      );
    } catch (err) {
      console.error('[Sessions] Delete error:', err);
    }
  };

  // ── Creator: schedule a brand-new session ─────────────────────────────────────
  const handleScheduleSession = async (fields) => {
    if (!activeGroup) return;
    try {
      const res = await fetch(
        `${API}/api/community/groups/${activeGroup.id}/sessions`,
        { method: 'POST', headers: getAuthHeaders(),
          body: JSON.stringify({ username, ...fields }) }
      );
      const data = await res.json();
      if (res.ok && data.session) {
        setSessions(prev => [...prev, data.session]);
      } else {
        alert(data.error || 'Could not create session. Please try again.');
      }
    } catch (err) {
      console.error('[Sessions] Schedule error:', err);
      alert('Cannot reach the server. Please check your connection.');
    }
    setShowSessionManager(false);
  };

  const filteredGroups = (() => {
    let list = searchQuery.trim()
      ? groups.filter(g =>
          g.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (g.description || '').toLowerCase().includes(searchQuery.toLowerCase()))
      : groups;
    if (activeFilter === 'joined')  list = list.filter(g => g.isMember);
    if (activeFilter === 'popular') list = [...list].sort((a, b) => (b.memberCount || 0) - (a.memberCount || 0));
    if (selectedCategory) list = list.filter(g => g.category === selectedCategory || g.focusArea === selectedCategory);
    return list;
  })();

  const filteredMembers = memberSearch.trim()
    ? members.filter(m => (m.displayName || m.username || '').toLowerCase().includes(memberSearch.toLowerCase()))
    : members;

  const bookedSessions = sessions.filter(s => s.isSpeaker || myBookings.includes(s.id));

  // ═══════════════════════════════════════════════════════════════════════════
  // ── LEFT SIDEBAR: Members Panel (UNCHANGED) ────────────────────────────────
  // ═══════════════════════════════════════════════════════════════════════════
  const renderMembersSidebar = (g) => (
    <div className="sg-sidebar-left" style={{
      width: 230, flexShrink: 0, position: 'sticky', top: 82,
      maxHeight: 'calc(100vh - 100px)', display: 'flex', flexDirection: 'column',
      animation: 'cc-up .45s cubic-bezier(.22,1,.36,1) .06s both',
    }}>
      <div style={{
        background: '#FFFFFF',
        border: `1px solid ${g.color}22`,
        borderRadius: 20, overflow: 'hidden', display: 'flex', flexDirection: 'column',
        maxHeight: '100%',
        boxShadow: '0 8px 32px rgba(0,0,0,.15)',
        backdropFilter: 'blur(12px)',
      }}>
        {/* Header */}
        <div style={{
          padding: '16px 18px 12px', borderBottom: '1px solid rgba(255,255,255,.05)',
          flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{
                width: 28, height: 28, borderRadius: 8, fontSize: 13,
                background: `${g.color}18`, border: `1px solid ${g.color}33`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>👥</div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--hs-text)',
                  fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif' }}>Members</div>
                <div style={{ fontSize: 10, color: 'var(--hs-muted)' }}>
                  {loadingMembers ? '…' : (g.memberCount || members.length || 0).toLocaleString()} total
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#16A34A',
                animation: 'cc-pulse 2.5s infinite' }} />
              <span style={{ fontSize: 9, color: '#2ECC8E', fontWeight: 700 }}>Active</span>
            </div>
          </div>

          <div style={{ position: 'relative' }}>
            <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)',
              fontSize: 11, color: 'var(--hs-muted)', pointerEvents: 'none' }}>🔍</span>
            <input className="cc-input" type="text" value={memberSearch}
              onChange={e => setMemberSearch(e.target.value)}
              placeholder="Search members…"
              style={{
                width: '100%', padding: '7px 10px 7px 28px', boxSizing: 'border-box',
                background: 'rgba(0,0,0,.025)', border: '1.5px solid rgba(255,255,255,.08)',
                borderRadius: 10, color: 'var(--hs-text)', fontSize: 12,
                fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif', outline: 'none', transition: 'all .2s',
              }} />
          </div>
        </div>

        {/* Members list */}
        <div style={{ overflowY: 'auto', flex: 1, padding: '8px 0' }}>
          {loadingMembers ? (
            <div style={{ padding: '8px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[...Array(5)].map((_, i) => (
                <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'center',
                  animationDelay: `${i * 0.07}s` }}>
                  <div className="sg-skeleton" style={{ width: 32, height: 32, borderRadius: 10, flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <div className="sg-skeleton" style={{ height: 11, width: '70%', marginBottom: 5 }} />
                    <div className="sg-skeleton" style={{ height: 9, width: '45%' }} />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredMembers.length === 0 ? (
            <div style={{ padding: '24px 16px', textAlign: 'center' }}>
              <div style={{ fontSize: 24, marginBottom: 8 }}>🔍</div>
              <div style={{ fontSize: 11, color: 'var(--hs-muted)' }}>
                {memberSearch ? 'No members match your search' : 'No members yet'}
              </div>
            </div>
          ) : (
            filteredMembers.map((member, i) => {
              const isMe = member.username === username;
              const displayN = member.displayName || member.username || 'Unknown';
              return (
                <div key={member.username || i}
                  className="sg-member-row"
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '8px 16px', borderRadius: 12, margin: '1px 6px',
                    background: isMe ? `${g.color}08` : 'transparent',
                    animationDelay: `${i * 0.04}s`,
                  }}
                >
                  <Avatar name={displayN} size={32} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span style={{
                        fontSize: 12, fontWeight: 700, color: 'var(--hs-text)',
                        fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
                        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                        maxWidth: 100,
                      }}>{displayN}</span>
                      {isMe && (
                        <span style={{
                          fontSize: 8, fontWeight: 700, color: g.color,
                          background: `${g.color}14`, padding: '2px 6px', borderRadius: 50,
                          border: `1px solid ${g.color}28`, whiteSpace: 'nowrap',
                        }}>You</span>
                      )}
                      {member.isCreator && (
                        <span style={{
                          fontSize: 8, fontWeight: 800, color: '#D97706',
                          background: 'rgba(217,119,6,.12)', padding: '2px 6px', borderRadius: 50,
                          border: '1px solid rgba(217,119,6,.25)', whiteSpace: 'nowrap',
                        }}>👑 Creator</span>
                      )}
                      {member.isModerator && !member.isCreator && (
                        <span style={{
                          fontSize: 8, fontWeight: 800, color: '#2563EB',
                          background: 'rgba(61,158,255,.12)', padding: '2px 6px', borderRadius: 50,
                          border: '1px solid rgba(61,158,255,.25)', whiteSpace: 'nowrap',
                        }}>🛡️ Mod</span>
                      )}
                    </div>
                    {member.joinedAt && (
                      <div style={{ fontSize: 10, color: 'var(--hs-muted)', marginTop: 2 }}>
                        Joined {formatJoinDate(member.joinedAt)}
                      </div>
                    )}
                    {/* Creator controls on other members */}
                    {!isMe && !member.isCreator && activeGroup?.creatorUsername === username && (
                      <div style={{ display: 'flex', gap: 4, marginTop: 5, flexWrap: 'wrap' }}>
                        <button onClick={() => handleAssignModerator(member.username, !member.isModerator)}
                          style={{ fontSize: 9, padding: '2px 8px', borderRadius: 6, border: 'none', cursor: 'pointer',
                            background: member.isModerator ? 'rgba(217,119,6,.1)' : 'rgba(61,158,255,.1)',
                            color: member.isModerator ? '#D97706' : '#3B82F6',
                            fontWeight: 700, fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif', transition: 'all .15s' }}>
                          {member.isModerator ? '↓ Demote' : '🛡️ Mod'}
                        </button>
                        <button onClick={() => handleTransferOwnership(member.username)}
                          style={{ fontSize: 9, padding: '2px 8px', borderRadius: 6, border: 'none', cursor: 'pointer',
                            background: 'rgba(217,119,6,.08)', color: '#D97706',
                            fontWeight: 700, fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif', transition: 'all .15s' }}>
                          👑 Transfer
                        </button>
                        <button onClick={() => handleRemoveMember(member.username)}
                          disabled={removingMember === member.username}
                          style={{ fontSize: 9, padding: '2px 8px', borderRadius: 6, border: 'none', cursor: 'pointer',
                            background: 'rgba(239,68,68,.08)', color: '#DC2626',
                            fontWeight: 700, fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif', transition: 'all .15s',
                            opacity: removingMember === member.username ? 0.5 : 1 }}>
                          {removingMember === member.username ? '…' : '✕ Remove'}
                        </button>
                      </div>
                    )}
                    {/* Mod controls */}
                    {!isMe && !member.isCreator && activeGroup?.creatorUsername !== username &&
                      members.find(m => m.username === username)?.isModerator && (
                      <div style={{ marginTop: 5 }}>
                        <button onClick={() => handleRemoveMember(member.username)}
                          disabled={removingMember === member.username}
                          style={{ fontSize: 9, padding: '2px 8px', borderRadius: 6, border: 'none', cursor: 'pointer',
                            background: 'rgba(239,68,68,.08)', color: '#DC2626',
                            fontWeight: 700, fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif', transition: 'all .15s',
                            opacity: removingMember === member.username ? 0.5 : 1 }}>
                          {removingMember === member.username ? '…' : '✕ Remove'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer — member count chip */}
        {!loadingMembers && filteredMembers.length > 0 && (
          <div style={{ padding: '10px 16px', borderTop: '1px solid rgba(255,255,255,.06)',
            flexShrink: 0 }}>
            <div style={{ fontSize: 10, color: 'var(--hs-muted)', textAlign: 'center' }}>
              Showing {filteredMembers.length} of {members.length} member{members.length !== 1 ? 's' : ''}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // ── RIGHT SIDEBAR: Rules Panel (UNCHANGED) ─────────────────────────────────
  // ═══════════════════════════════════════════════════════════════════════════
  const renderRulesSidebar = (g) => (
    <div className="sg-sidebar-right" style={{
      width: 230, flexShrink: 0, position: 'sticky', top: 82,
      maxHeight: 'calc(100vh - 100px)', display: 'flex', flexDirection: 'column',
      animation: 'cc-up .45s cubic-bezier(.22,1,.36,1) .1s both',
    }}>
      <div style={{
        background: '#FFFFFF',
        border: `1px solid ${g.color}2e`,
        borderRadius: 20, overflow: 'hidden', display: 'flex', flexDirection: 'column',
        maxHeight: '100%',
      }}>
        <div style={{
          padding: '16px 18px 14px', borderBottom: '1px solid rgba(0,0,0,.08)',
          flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{
              width: 28, height: 28, borderRadius: 8, fontSize: 13,
              background: `${g.color}18`, border: `1px solid ${g.color}33`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>📋</div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--hs-text)',
                fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif' }}>Group Rules</div>
              <div style={{ fontSize: 10, color: 'var(--hs-muted)' }}>
                {(g.rules || []).length} rule{(g.rules || []).length !== 1 ? 's' : ''} · Please read
              </div>
            </div>
          </div>
        </div>

        <div style={{ overflowY: 'auto', flex: 1, padding: '12px 16px' }}>
          {(g.rules || []).length === 0 ? (
            <div style={{ padding: '16px 0', textAlign: 'center' }}>
              <div style={{ fontSize: 22, marginBottom: 8 }}>📭</div>
              <div style={{ fontSize: 11, color: 'var(--hs-muted)' }}>No rules set yet</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {(g.rules || []).map((rule, i) => (
                <div key={i} style={{
                  display: 'flex', gap: 10, alignItems: 'flex-start',
                  animation: `cc-fade .4s ease ${i * 0.06}s both`,
                }}>
                  <div style={{
                    width: 20, height: 20, borderRadius: 6, flexShrink: 0, marginTop: 1,
                    background: `${g.color}18`, border: `1px solid ${g.color}33`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 9, fontWeight: 800, color: g.color,
                  }}>{i + 1}</div>
                  <p style={{
                    fontSize: 12, color: 'var(--hs-mutedhi,#4A5166)',
                    lineHeight: 1.6, margin: 0, flex: 1,
                  }}>{rule}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{
          margin: '0 12px 12px', padding: '10px 12px', borderRadius: 12, flexShrink: 0,
          background: `${g.color}0c`, border: `1px solid ${g.color}22`,
        }}>
          <div style={{ fontSize: 10, color: g.color, fontWeight: 700, lineHeight: 1.5 }}>
            Violations may result in removal from this group. Be kind. 🌿
          </div>
        </div>
      </div>
    </div>
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // ── DISCOVER VIEW (UNCHANGED) ──────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════════════════════
  const renderDiscover = () => (
    <div style={{ maxWidth: 860, margin: '0 auto', padding: '32px 20px 80px' }}>

      {/* Hero banner */}
      <div style={{
        marginBottom: 32, padding: '30px 34px', borderRadius: 26,
        background: 'linear-gradient(135deg, rgba(46,204,142,.07) 0%, rgba(61,158,255,.05) 40%, rgba(139,92,246,.05) 100%)',
        border: '1px solid rgba(46,204,142,.12)',
        boxShadow: '0 8px 40px rgba(0,0,0,.15)',
        position: 'relative', overflow: 'hidden',
        animation: 'cc-up .45s cubic-bezier(.22,1,.36,1)',
      }}>
        <div style={{ position: 'absolute', top: -40, right: -40, width: 180, height: 180,
          borderRadius: '50%', background: 'radial-gradient(circle, rgba(46,204,142,.08) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: -30, left: 80, width: 120, height: 120,
          borderRadius: '50%', background: 'radial-gradient(circle, rgba(61,158,255,.07) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 10 }}>
            <div style={{ width: 44, height: 44, borderRadius: 14,
              background: 'linear-gradient(135deg, rgba(46,204,142,.2), rgba(61,158,255,.15))',
              border: '1px solid rgba(46,204,142,.3)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22,
              animation: 'sg-float 3s ease-in-out infinite' }}>🤝</div>
            <div>
              <h1 style={{ fontSize: 24, fontWeight: 600, color: 'var(--hs-text,#1C1E2A)',
                margin: 0, fontFamily: '"Fraunces",Georgia,serif', letterSpacing: '-.3px' }}>Support Groups</h1>
              <p style={{ fontSize: 12, color: 'var(--hs-muted)', margin: 0, marginTop: 2 }}>
                Find your community · Share your journey
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 20, marginTop: 16, flexWrap: 'wrap' }}>
            {[
              { label: 'Groups',  value: groups.length,  icon: '🏘️' },
              { label: 'Joined',  value: myGroups.length, icon: '✓', color: '#2ECC8E' },
              { label: 'Members', value: groups.reduce((s, g) => s + (g.memberCount || 0), 0).toLocaleString(), icon: '👥' },
            ].map(({ label, value, icon, color }) => (
              <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 14 }}>{icon}</span>
                <span style={{ fontSize: 15, fontWeight: 800, color: color || 'var(--hs-text)' }}>{value}</span>
                <span style={{ fontSize: 12, color: 'var(--hs-muted)' }}>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Search + Create */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20,
        animation: 'cc-up .5s cubic-bezier(.22,1,.36,1) .05s both' }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <span style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)',
            fontSize: 15, pointerEvents: 'none', color: 'var(--hs-muted)', zIndex: 1 }}>🔍</span>
          <input className="cc-input" type="text" value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search groups by name or topic…"
            style={{ width: '100%', padding: '12px 16px 12px 42px', boxSizing: 'border-box',
              background: 'rgba(0,0,0,.025)', border: '1.5px solid rgba(255,255,255,.09)',
              borderRadius: 14, color: 'var(--hs-text)', fontSize: 13,
              fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif', outline: 'none', transition: 'all .2s' }} />
        </div>
        <button className="cc-btn" onClick={() => setShowCreate(true)} style={{
          flexShrink: 0, display: 'flex', alignItems: 'center', gap: 7,
          padding: '12px 20px', borderRadius: 14, cursor: 'pointer',
          background: 'linear-gradient(135deg, rgba(46,204,142,.18), rgba(61,158,255,.12))',
          border: '1px solid rgba(46,204,142,.3)',
          color: '#2ECC8E', fontSize: 13, fontWeight: 800,
          fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif', whiteSpace: 'nowrap',
        }}>
          <span style={{ fontSize: 15 }}>✦</span> Create Group
        </button>
      </div>

      {/* Filter chips */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap',
        animation: 'cc-up .5s cubic-bezier(.22,1,.36,1) .08s both' }}>
        {[
          { key: 'all',     label: 'All Groups',  count: groups.length },
          { key: 'joined',  label: 'My Groups',   count: myGroups.length, icon: '✓' },
          { key: 'popular', label: 'Most Active', icon: '🔥' },
        ].map(({ key, label, count, icon }) => {
          const isActive = activeFilter === key;
          return (
            <button key={key} className="sg-chip" onClick={() => setActiveFilter(key)} style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '7px 16px', borderRadius: 50, border: 'none', cursor: 'pointer',
              background: isActive ? 'linear-gradient(135deg,rgba(46,204,142,.2),rgba(46,204,142,.12))' : 'rgba(0,0,0,.025)',
              border: isActive ? '1px solid rgba(46,204,142,.35)' : '1px solid rgba(255,255,255,.08)',
              color: isActive ? '#2ECC8E' : 'var(--hs-mutedhi)',
              fontSize: 12, fontWeight: isActive ? 800 : 600,
              fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif', transition: 'all .2s',
            }}>
              {icon && <span>{icon}</span>}
              {label}
              {count !== undefined && (
                <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 50,
                  background: isActive ? 'rgba(46,204,142,.2)' : 'rgba(0,0,0,.06)',
                  color: isActive ? '#2ECC8E' : 'var(--hs-muted)' }}>{count}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Category filter chips */}
      <div style={{ display: 'flex', gap: 7, marginBottom: 24, flexWrap: 'wrap',
        animation: 'cc-up .5s cubic-bezier(.22,1,.36,1) .1s both' }}>
        <button className="sg-chip" onClick={() => setSelectedCategory('')} style={{
          padding: '5px 14px', borderRadius: 50, border: 'none', cursor: 'pointer', fontSize: 11, fontWeight: 700,
          background: !selectedCategory ? 'rgba(46,204,142,.15)' : 'rgba(0,0,0,.025)',
          color: !selectedCategory ? '#2ECC8E' : 'var(--hs-muted)',
          outline: !selectedCategory ? '1px solid rgba(46,204,142,.3)' : '1px solid rgba(255,255,255,.07)',
          fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif', transition: 'all .2s',
        }}>All Topics</button>
        {GROUP_CATEGORIES.map(cat => (
          <button key={cat.key} className="sg-chip"
            onClick={() => setSelectedCategory(selectedCategory === cat.key ? '' : cat.key)} style={{
            display: 'flex', alignItems: 'center', gap: 5,
            padding: '5px 14px', borderRadius: 50, border: 'none', cursor: 'pointer', fontSize: 11, fontWeight: 700,
            background: selectedCategory === cat.key ? `${cat.color}18` : 'rgba(0,0,0,.025)',
            color: selectedCategory === cat.key ? cat.color : 'var(--hs-muted)',
            outline: selectedCategory === cat.key ? `1px solid ${cat.color}40` : '1px solid rgba(255,255,255,.07)',
            fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif', transition: 'all .2s',
          }}><span>{cat.emoji}</span>{cat.label}</button>
        ))}
      </div>

      {/* Quick access strip */}
      {myGroups.length > 0 && activeFilter !== 'joined' && (
        <div style={{ marginBottom: 30, animation: 'cc-up .5s cubic-bezier(.22,1,.36,1) .1s both' }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--hs-muted)',
            textTransform: 'uppercase', letterSpacing: '.8px', marginBottom: 12 }}>Quick Access</div>
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4,
            scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
            {myGroups.map(g => (
              <button key={g.id} className="sg-mychip" onClick={() => handleSelectGroup(g)} style={{
                flexShrink: 0, display: 'flex', alignItems: 'center', gap: 8,
                padding: '8px 16px', borderRadius: 50,
                background: `${g.color}12`, border: `1.5px solid ${g.color}3a`,
                color: g.color, fontSize: 12, fontWeight: 700, cursor: 'pointer',
                fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
              }}>
                <span style={{ fontSize: 14 }}>{g.emoji}</span>{g.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Join by invite code */}
      <div style={{ marginBottom: 30, padding: '18px 20px', borderRadius: 18,
        background: '#EFF6FF', border: '1px solid rgba(59,130,246,.18)',
        animation: 'cc-up .5s cubic-bezier(.22,1,.36,1) .12s both' }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#2563EB',
          textTransform: 'uppercase', letterSpacing: '.7px', marginBottom: 12,
          display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>🔗</span> Join by Invite Code
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input className="cc-input" type="text" value={inviteInput}
            onChange={e => { setInviteInput(e.target.value.toUpperCase()); setInviteError(''); }}
            onKeyDown={e => { if (e.key === 'Enter') handleJoinByCode(); }}
            placeholder="Paste invite code e.g. ABC123…" maxLength={10}
            style={{ flex: 1, padding: '10px 14px', background: 'rgba(0,0,0,.025)',
              border: `1.5px solid ${inviteError ? 'rgba(239,68,68,.5)' : 'rgba(61,158,255,.22)'}`,
              borderRadius: 11, color: 'var(--hs-text)', fontSize: 13,
              fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif', outline: 'none',
              letterSpacing: '2px', fontWeight: 700, transition: 'all .2s' }} />
          <button className="cc-btn" onClick={handleJoinByCode}
            disabled={!inviteInput.trim() || joiningByCode}
            style={{ padding: '10px 20px', borderRadius: 11, border: '1px solid rgba(61,158,255,.3)',
              cursor: 'pointer', background: 'rgba(61,158,255,.14)',
              color: '#2563EB', fontSize: 12, fontWeight: 800,
              fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
              display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
            {joiningByCode ? <><Spinner size={12} color="#3d9eff" /> Joining…</> : '→ Join'}
          </button>
        </div>
        {inviteError && (
          <div style={{ fontSize: 11, color: '#DC2626', marginTop: 8, display: 'flex', alignItems: 'center', gap: 5 }}>
            <span>⚠️</span> {inviteError}
          </div>
        )}
      </div>

      {/* Section label */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        marginBottom: 18, animation: 'cc-up .5s cubic-bezier(.22,1,.36,1) .14s both' }}>
        <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--hs-muted)', textTransform: 'uppercase', letterSpacing: '.8px' }}>
          {searchQuery.trim() ? `Results for "${searchQuery}"` : activeFilter === 'joined' ? 'Your Groups' : activeFilter === 'popular' ? 'Most Active' : 'All Support Groups'}
        </div>
        {!loadingGroups && (
          <div style={{ fontSize: 11, color: 'var(--hs-muted)' }}>
            {filteredGroups.length} group{filteredGroups.length !== 1 ? 's' : ''}
          </div>
        )}
      </div>

      {/* Group grid */}
      {loadingGroups ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(340px,1fr))', gap: 16 }}>
          {[...Array(6)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : filteredGroups.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '64px 24px',
          background: 'rgba(0,0,0,.02)', border: '1px solid rgba(255,255,255,.07)',
          borderRadius: 24, animation: 'cc-fade .4s ease' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>
            {searchQuery ? '🔍' : activeFilter === 'joined' ? '🌱' : '🫂'}
          </div>
          <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--hs-mutedhi)', marginBottom: 8,
            fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif' }}>
            {searchQuery ? 'No groups found' : activeFilter === 'joined' ? 'No groups joined yet' : 'No groups here'}
          </div>
          <div style={{ fontSize: 13, color: 'var(--hs-muted)', lineHeight: 1.65, maxWidth: 300, margin: '0 auto 24px' }}>
            {searchQuery ? `We couldn't find any groups matching "${searchQuery}". Try different keywords or create your own!`
              : activeFilter === 'joined' ? 'Join a group to connect with people who share your journey.'
              : 'Try a different filter or create the first group yourself.'}
          </div>
          {activeFilter === 'joined' ? (
            <button className="cc-btn" onClick={() => setActiveFilter('all')} style={{
              padding: '10px 24px', borderRadius: 12, border: 'none', cursor: 'pointer',
              background: 'linear-gradient(135deg,rgba(46,204,142,.18),rgba(46,204,142,.1))',
              border: '1px solid rgba(46,204,142,.3)', color: '#2ECC8E',
              fontSize: 13, fontWeight: 800, fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
            }}>Browse All Groups</button>
          ) : (
            <button className="cc-btn" onClick={() => setShowCreate(true)} style={{
              padding: '10px 24px', borderRadius: 12, border: 'none', cursor: 'pointer',
              background: 'linear-gradient(135deg,#00e5a0,#00c98b)',
              color: '#0D1117', fontSize: 13, fontWeight: 800, fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
            }}>✦ Create a Group</button>
          )}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(340px,1fr))', gap: 16 }}>
          {filteredGroups.map((g, i) => (
            <GroupCard key={g.id} group={g} index={i}
              onSelect={handleSelectGroup} onToggleMembership={handleToggleMembership} joiningId={joiningId} />
          ))}
        </div>
      )}
    </div>
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // ── SESSION-BASED CENTER CONTENT (NEW — replaces post feed) ───────────────
  // ═══════════════════════════════════════════════════════════════════════════

  const renderSessionCard = (session, idx) => {
    const isOffline = (session.id || '').startsWith('fallback-');
    const sDateStr  = session.dateStr || '';
    const startDt   = sDateStr ? new Date(sDateStr + 'T' + (session.startTime || '00:00') + ':00') : null;
    const endDt     = sDateStr && session.endTime ? new Date(sDateStr + 'T' + session.endTime + ':00') : null;
    const now       = new Date();
    // Session is "past" if explicitly ended/cancelled, OR if it has an endTime that has passed
    const isPast    = session.status === 'ended' || session.status === 'cancelled' || (endDt ? now > endDt : false);
    const isLive    = !isPast && (
      session.status === 'live' ||
      (startDt && endDt && now >= startDt && now <= endDt)
    );
    // "Starting soon" = begins within the next 12 minutes
    const msTillStart = startDt ? startDt - now : Infinity;
    const isStartingSoon = !isPast && !isLive && startDt &&
      msTillStart > 0 && msTillStart <= 12 * 60 * 1000;

    const isBooked      = !isOffline && !isPast && (session.isSpeaker || myBookings.includes(session.id));
    const justBooked    = bookingConfirmedId === session.id;
    const isFull        = session.isFull || false;
    const speakers      = session.speakers || [];
    const spotsFilled   = session.speakerCount || speakers.length;
    const maxSpots      = session.maxSpeakers || 5;
    const openSpots     = Math.max(0, maxSpots - spotsFilled);
    const gc            = activeGroup?.color || '#2ECC8E';

    // Find user's speaker position
    const myIndex = speakers.findIndex(s => s.username === username);

    // ═══════════════════════════════════════════════════════════════════════
    // ── STARTING SOON CARD ────────────────────────────────────────────────
    // ═══════════════════════════════════════════════════════════════════════
    if (isStartingSoon && isBooked) {
      return (
        <div key={session.id} className="sg-session-card" style={{
          background: 'linear-gradient(135deg, rgba(217,119,6,.05) 0%, rgba(234,179,8,.03) 50%, rgba(46,204,142,.02) 100%)',
          border: '1.5px solid rgba(217,119,6,.3)',
          borderRadius: 22, padding: 0, overflow: 'hidden',
          animationDelay: `${idx * 0.07}s`,
          boxShadow: '0 8px 32px rgba(217,119,6,.1), 0 2px 8px rgba(0,0,0,.06)',
        }}>
          {/* Top accent stripe */}
          <div style={{ height: 3, background: 'linear-gradient(90deg, #D97706, #EAB308, #D97706)' }} />

          <div style={{ padding: '22px 24px 20px' }}>
            {/* Status + Countdown */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#D97706',
                  animation: 'sg-breathe 1.5s ease-in-out infinite' }} />
                <span style={{ fontSize: 11, fontWeight: 800, color: '#D97706', textTransform: 'uppercase',
                  letterSpacing: '1px' }}>Starting Soon</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 14px',
                borderRadius: 50, background: 'rgba(217,119,6,.1)', border: '1px solid rgba(217,119,6,.25)',
                animation: 'sg-countdown-tick 1s ease-in-out infinite' }}>
                <span style={{ fontSize: 14 }}>⏱</span>
                <span style={{ fontSize: 18, color: '#D97706' }}>
                  <StartingSoonCountdown targetTime={startDt.getTime()} />
                </span>
              </div>
            </div>

            {/* Session time */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--hs-muted)', textTransform: 'uppercase',
                letterSpacing: '.5px', marginBottom: 3 }}>
                {formatSessionDate(session.dateStr)}
              </div>
              <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--hs-text)',
                fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif' }}>
                {formatSessionTime(session.startTime)}{session.endTime ? ` – ${formatSessionTime(session.endTime)}` : ' · Open-ended'}
              </div>
            </div>

            {/* Booked speakers list */}
            {speakers.length > 0 && (
              <div style={{ marginBottom: 16, padding: '14px 16px', borderRadius: 16,
                background: 'rgba(255,255,255,.7)', border: '1px solid rgba(217,119,6,.12)' }}>
                <div style={{ fontSize: 9, fontWeight: 700, color: 'var(--hs-muted)', textTransform: 'uppercase',
                  letterSpacing: '.7px', marginBottom: 10 }}>Booked Speakers</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {speakers.map((sp, i) => {
                    const isMe = sp.username === username;
                    return (
                      <div key={sp.username || i} style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        padding: '6px 10px', borderRadius: 10,
                        background: isMe ? 'rgba(217,119,6,.08)' : 'transparent',
                      }}>
                        <div style={{ width: 22, height: 22, borderRadius: 7,
                          background: isMe ? 'rgba(217,119,6,.15)' : 'rgba(0,0,0,.04)',
                          border: `1px solid ${isMe ? 'rgba(217,119,6,.3)' : 'rgba(0,0,0,.06)'}`,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 9, fontWeight: 800, color: isMe ? '#D97706' : 'var(--hs-muted)' }}>
                          {i + 1}
                        </div>
                        <Avatar name={sp.displayName || sp.username} size={28} />
                        <span style={{ fontSize: 12, fontWeight: isMe ? 800 : 600,
                          color: isMe ? '#92400E' : 'var(--hs-mutedhi)' }}>
                          {isMe ? `${sp.displayName || sp.username} (You)` : (sp.displayName || sp.username)}
                        </span>
                        {isMe && (
                          <span style={{ fontSize: 8, fontWeight: 800, color: '#D97706',
                            background: 'rgba(217,119,6,.12)', padding: '2px 8px', borderRadius: 50,
                            marginLeft: 'auto' }}>Speaker #{i + 1}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Your turn position */}
            {myIndex >= 0 && (
              <div style={{ padding: '12px 16px', borderRadius: 14,
                background: 'linear-gradient(135deg, rgba(217,119,6,.08), rgba(234,179,8,.05))',
                border: '1px solid rgba(217,119,6,.2)',
                display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14,
                animation: 'sg-confirm-in .4s cubic-bezier(.22,1,.36,1)' }}>
                <span style={{ fontSize: 20 }}>🎙️</span>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 800, color: '#92400E' }}>
                    You're speaker #{myIndex + 1}
                  </div>
                  <div style={{ fontSize: 10, color: '#B45309', lineHeight: 1.4 }}>
                    Get ready — the session starts shortly
                  </div>
                </div>
              </div>
            )}

            {/* Enter room button (for live-transitioning) */}
            <button className="cc-btn" onClick={() => handleEnterSession(session)} style={{
              width: '100%', padding: '13px', borderRadius: 14, border: 'none',
              background: 'linear-gradient(135deg, #D97706, #EAB308)',
              color: '#0D1117', fontSize: 13, fontWeight: 800, cursor: 'pointer',
              fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              boxShadow: '0 4px 20px rgba(217,119,6,.25)',
            }}>
              <span>⏱</span> Enter Waiting Room
            </button>
          </div>
        </div>
      );
    }

    // ═══════════════════════════════════════════════════════════════════════
    // ── UPCOMING / STANDARD SESSION CARD ──────────────────────────────────
    // ═══════════════════════════════════════════════════════════════════════
    return (
      <div key={session.id} className="sg-session-card" style={{
        background: isPast
          ? 'rgba(0,0,0,.015)'
          : isLive
          ? 'linear-gradient(135deg, rgba(46,204,142,.06) 0%, rgba(46,204,142,.015) 50%, rgba(139,92,246,.02) 100%)'
          : isStartingSoon
          ? 'rgba(217,119,6,.03)'
          : justBooked
          ? 'rgba(46,204,142,.04)'
          : 'rgba(0,0,0,.02)',
        border: `1px solid ${
          isPast       ? 'rgba(0,0,0,.04)'
          : isLive     ? 'rgba(46,204,142,.25)'
          : isBooked   ? gc + '33'
          : isStartingSoon ? 'rgba(217,119,6,.3)'
          : 'rgba(0,0,0,.05)'
        }`,
        borderRadius: 22, overflow: 'hidden',
        animationDelay: `${idx * 0.07}s`,
        opacity: isPast ? 0.55 : 1,
        boxShadow: isPast ? 'none'
          : isLive ? '0 0 40px rgba(46,204,142,.08)'
          : '0 4px 24px rgba(0,0,0,.07)',
      }}>
        {/* Top accent stripe */}
        {!isPast && (
          <div style={{ height: 3, background: isLive
            ? 'linear-gradient(90deg, #2ECC8E, #2ECC8Eaa, transparent)'
            : isStartingSoon
            ? 'linear-gradient(90deg, #D97706, #D9770666, transparent)'
            : isBooked
            ? `linear-gradient(90deg, ${gc}, ${gc}66, transparent)`
            : 'linear-gradient(90deg, rgba(0,0,0,.04), transparent)' }} />
        )}

        <div style={{ padding: '20px 22px' }}>
          {/* Status indicator */}
          {isPast ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
              <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--hs-muted)',
                textTransform: 'uppercase', letterSpacing: '.8px' }}>Session ended</span>
            </div>
          ) : isLive ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#2ECC8E',
                animation: 'sg-breathe 2s ease-in-out infinite' }} />
              <span style={{ fontSize: 10, fontWeight: 800, color: '#2ECC8E', textTransform: 'uppercase',
                letterSpacing: '.8px' }}>Live Now</span>
            </div>
          ) : isStartingSoon ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#D97706',
                animation: 'sg-breathe 2s ease-in-out infinite' }} />
              <span style={{ fontSize: 10, fontWeight: 700, color: '#D97706', textTransform: 'uppercase',
                letterSpacing: '.8px' }}>Starting soon</span>
            </div>
          ) : null}

          {/* Date & Time */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--hs-muted)', textTransform: 'uppercase',
                letterSpacing: '.5px', marginBottom: 3 }}>
                {formatSessionDate(session.dateStr)}
              </div>
              <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--hs-text)',
                fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif' }}>
                {formatSessionTime(session.startTime)}{session.endTime ? ` – ${formatSessionTime(session.endTime)}` : ' · Open-ended'}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 10px',
              borderRadius: 50, background: 'rgba(139,92,246,.07)', border: '1px solid rgba(139,92,246,.18)' }}>
              <span style={{ fontSize: 11 }}>🕊️</span>
              <span style={{ fontSize: 9, fontWeight: 700, color: '#7C3AED' }}>Safe Space</span>
            </div>
          </div>

          {/* Speaker spots visualization */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: 'var(--hs-muted)', textTransform: 'uppercase',
              letterSpacing: '.7px', marginBottom: 10 }}>Speaker Spots</div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              {[...Array(maxSpots)].map((_, i) => {
                const filled = i < spotsFilled;
                const isMySpot = filled && speakers[i]?.username === username;
                const justFilledSpot = justBooked && i === spotsFilled - 1;
                return (
                  <div key={i} style={{
                    flex: 1, height: 38, borderRadius: 12, position: 'relative',
                    background: filled
                      ? isMySpot ? `linear-gradient(135deg, ${gc}30, ${gc}18)` : `${gc}15`
                      : 'rgba(0,0,0,.03)',
                    border: `1.5px ${filled ? 'solid' : 'dashed'} ${filled ? (isMySpot ? gc : gc + '44') : 'rgba(0,0,0,.08)'}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'all .3s cubic-bezier(.34,1.56,.64,1)',
                    ...(justFilledSpot ? { animation: 'sg-spot-fill .5s cubic-bezier(.34,1.56,.64,1)' } : {}),
                  }}>
                    {filled ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Avatar name={speakers[i]?.displayName || speakers[i]?.username || '?'} size={22} />
                        {isMySpot && (
                          <span style={{ fontSize: 7, fontWeight: 800, color: gc }}>You</span>
                        )}
                      </div>
                    ) : (
                      <span style={{ fontSize: 10, color: 'rgba(0,0,0,.2)', fontWeight: 600 }}>Open</span>
                    )}
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
              <span style={{ fontSize: 11, fontWeight: 700,
                color: isFull ? '#EF4444' : 'var(--hs-mutedhi)' }}>
                {spotsFilled}/{maxSpots} speakers
              </span>
              {openSpots > 0 && !isPast && !isBooked && (
                <span style={{ fontSize: 10, fontWeight: 600, color: gc }}>
                  {openSpots} spot{openSpots > 1 ? 's' : ''} open
                </span>
              )}
              {isFull && !isBooked && (
                <span style={{ fontSize: 9, fontWeight: 800, color: '#DC2626',
                  background: 'rgba(239,68,68,.1)', padding: '2px 8px', borderRadius: 50,
                  border: '1px solid rgba(239,68,68,.25)' }}>Full</span>
              )}
            </div>
          </div>

          {/* Booking confirmation banner */}
          {justBooked && (
            <div style={{
              marginBottom: 14, padding: '12px 16px', borderRadius: 14,
              background: 'linear-gradient(135deg, rgba(92,131,116,.1), rgba(92,131,116,.05))',
              border: '1px solid rgba(92,131,116,.25)',
              display: 'flex', alignItems: 'center', gap: 10,
              animation: 'sg-confirm-in .4s cubic-bezier(.22,1,.36,1)',
            }}>
              <div style={{ width: 32, height: 32, borderRadius: 10,
                background: 'rgba(92,131,116,.15)', border: '1px solid rgba(92,131,116,.25)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15 }}>🕯️</div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#3D5247',
                  fontFamily: '"Fraunces",Georgia,serif' }}>Your spot is reserved</div>
                <div style={{ fontSize: 10, color: '#9B7D6A', lineHeight: 1.4, marginTop: 2 }}>
                  You're speaker #{myIndex + 1} in the circle — first come, first served.
                </div>
              </div>
            </div>
          )}

          {/* Action buttons */}
          {isPast ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ width: '100%', padding: '10px', borderRadius: 13, textAlign: 'center',
                background: 'rgba(0,0,0,.025)', border: '1px solid rgba(0,0,0,.05)',
                color: 'var(--hs-muted)', fontSize: 11, fontWeight: 600 }}>
                Session ended
              </div>
              {(session.hasReport || (session.messages || []).length > 0) && (
                <button className="cc-btn" onClick={() => handleViewReport(session)} style={{
                  width: '100%', padding: '11px', borderRadius: 13, border: 'none',
                  background: 'linear-gradient(135deg, rgba(92,131,116,.1), rgba(92,131,116,.05))',
                  border: '1px solid rgba(92,131,116,.2)',
                  color: '#5C8374', fontSize: 12, fontWeight: 700, cursor: 'pointer',
                  fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                  transition: 'all .2s',
                }}>
                  <span style={{ fontSize: 14 }}>📋</span>
                  {session.hasReport ? 'View Session Report' : 'Generate Report'}
                </button>
              )}
            </div>
          ) : isLive && isBooked ? (
            <button className="cc-btn" onClick={() => handleEnterSession(session)} style={{
              width: '100%', padding: '13px', borderRadius: 14, border: 'none',
              background: 'linear-gradient(135deg, #5C8374, #4A6B5E)',
              color: '#FAF7F2', fontSize: 13, fontWeight: 700, cursor: 'pointer',
              fontFamily: '"Fraunces",Georgia,serif',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              boxShadow: '0 6px 24px rgba(92,131,116,.3)',
              animation: 'sg-glow-pulse 3s ease-in-out infinite',
            }}>
              <span style={{ fontSize: 16 }}>🕯️</span> Enter the Circle
            </button>
          ) : isBooked ? (
            <div style={{ display: 'flex', gap: 8 }}>
              {isLive && (
                <button className="cc-btn" onClick={() => handleEnterSession(session)} style={{
                  flex: 2, padding: '12px', borderRadius: 13, border: 'none',
                  background: 'linear-gradient(135deg, #5C8374, #4A6B5E)',
                  color: '#FAF7F2', fontSize: 12, fontWeight: 700, cursor: 'pointer',
                  fontFamily: '"Fraunces",Georgia,serif',
                }}>Enter the Circle</button>
              )}
              <button className="cc-btn" onClick={() => handleCancelBooking(session.id)} style={{
                flex: 1, padding: '12px', borderRadius: 13,
                background: 'rgba(193,91,91,.06)', border: '1px solid rgba(193,91,91,.18)',
                color: '#8B4040', fontSize: 11, fontWeight: 700, cursor: 'pointer',
                fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
              }}>
                ✕ Cancel
              </button>
            </div>
          ) : isFull ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ width: '100%', padding: '12px', borderRadius: 13, textAlign: 'center',
                background: 'rgba(0,0,0,.02)', border: '1px solid rgba(0,0,0,.05)',
                color: 'var(--hs-muted)', fontSize: 12, fontWeight: 700 }}>
                Circle is full
              </div>
              {/* Audience join option even when speaker spots are full */}
              <button className="cc-btn" onClick={() => handleEnterSession(session)} style={{
                width: '100%', padding: '11px', borderRadius: 13, border: 'none',
                background: 'rgba(196,160,90,.08)', border: '1px solid rgba(196,160,90,.22)',
                color: '#7A5C2A', fontSize: 12, fontWeight: 700, cursor: 'pointer',
                fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              }}>
                <span>🌿</span> Hold space as listener
              </button>
            </div>
          ) : isOffline ? (
            <div style={{ width: '100%', padding: '12px', borderRadius: 13, textAlign: 'center',
              background: 'rgba(217,119,6,.06)', border: '1px solid rgba(217,119,6,.2)',
              color: '#B45309', fontSize: 11, fontWeight: 600, lineHeight: 1.45 }}>
              ⚠ Offline preview — refresh to book
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button className="cc-btn" onClick={() => handleBookSession(session.id)} style={{
                width: '100%', padding: '13px', borderRadius: 14, border: 'none',
                background: 'linear-gradient(135deg, #5C8374, #4A6B5E)',
                color: '#FAF7F2', fontSize: 13, fontWeight: 700, cursor: 'pointer',
                fontFamily: '"Fraunces",Georgia,serif',
                boxShadow: '0 4px 16px rgba(92,131,116,.3)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
              }}>
                <span>🌿</span> Reserve a spot in the circle
              </button>
              {/* Audience join option */}
              <button className="cc-btn" onClick={() => handleEnterSession(session)} style={{
                width: '100%', padding: '10px', borderRadius: 13, border: 'none',
                background: 'rgba(196,160,90,.07)', border: '1px solid rgba(196,160,90,.18)',
                color: '#7A5C2A', fontSize: 11, fontWeight: 700, cursor: 'pointer',
                fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              }}>
                <span>🌱</span> Or hold space as a listener
              </button>
            </div>
          )}

          {/* ── Creator controls ───────────────────────────────────────────── */}
          {activeGroup?.creatorUsername === username && !isOffline && (
            <div style={{
              marginTop: 16, paddingTop: 14,
              borderTop: '1px dashed rgba(0,0,0,.07)',
              display: 'flex', gap: 8, flexWrap: 'wrap',
            }}>
              {/* Edit Timing */}
              <button className="cc-btn" onClick={(e) => {
                e.stopPropagation();
                setEditingSession(session);
                setSessionManagerMode('edit');
                setShowSessionManager(true);
              }} style={{
                flex: 1, minWidth: 100,
                padding: '8px 10px', borderRadius: 11, border: 'none', cursor: 'pointer',
                background: `${gc}14`, color: gc,
                fontSize: 11, fontWeight: 700,
                fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
                transition: 'all .18s',
              }}>
                ✏️ Edit Timing
              </button>

              {/* Start Now — only for upcoming / not-yet-live sessions */}
              {!isPast && !isLive && (
                <button className="cc-btn" onClick={(e) => {
                  e.stopPropagation();
                  handleStartSessionNow(session);
                }} style={{
                  flex: 1, minWidth: 100,
                  padding: '8px 10px', borderRadius: 11, border: 'none', cursor: 'pointer',
                  background: 'linear-gradient(135deg, #00e5a0, #00c98b)',
                  color: '#0D1117', fontSize: 11, fontWeight: 800,
                  fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
                  boxShadow: '0 2px 12px rgba(46,204,142,.25)',
                }}>
                  ▶ Start Now
                </button>
              )}

              {/* Delete */}
              <button className="cc-btn" onClick={(e) => {
                e.stopPropagation();
                handleDeleteSession(session.id);
              }} style={{
                padding: '8px 12px', borderRadius: 11, border: 'none', cursor: 'pointer',
                background: 'rgba(239,68,68,.08)',
                color: '#DC2626', fontSize: 11, fontWeight: 700,
                fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'all .18s',
              }}>
                🗑️
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderUpcomingSessions = () => {
    // ── Loading spinner ──────────────────────────────────────────────────────
    if (loadingSessions && sessions.length === 0) {
      return (
        <div style={{ textAlign: 'center', padding: '48px 24px',
          background: '#FFFFFF', border: '1px solid rgba(0,0,0,.07)',
          borderRadius: 20, display: 'flex', flexDirection: 'column',
          alignItems: 'center', gap: 12, animation: 'cc-fade .5s ease' }}>
          <Spinner size={32} color={activeGroup?.color || '#2ECC8E'} />
          <div style={{ fontSize: 14, color: 'var(--hs-mutedhi)',
            fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif' }}>
            Loading sessions…
          </div>
        </div>
      );
    }

    // ── Truly empty (no sessions at all) ────────────────────────────────────
    if (sessions.length === 0) {
      return (
        <div style={{ textAlign: 'center', padding: '48px 24px', color: 'var(--hs-muted)',
          background: '#FFFFFF', border: '1px solid rgba(0,0,0,.07)',
          borderRadius: 20, animation: 'cc-fade .5s ease' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🧘</div>
          <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 8, color: 'var(--hs-mutedhi)',
            fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif' }}>No sessions available</div>
          <div style={{ fontSize: 13, lineHeight: 1.65, maxWidth: 280, margin: '0 auto 20px' }}>
            Sessions are seeded automatically. Try refreshing if none appear after a moment.
          </div>
          <button className="cc-btn"
            onClick={() => activeGroup && loadGroupSessions(activeGroup.id)}
            style={{ padding: '9px 22px', borderRadius: 12, border: 'none', cursor: 'pointer',
              background: `linear-gradient(135deg, ${activeGroup?.color || '#2ECC8E'}, ${activeGroup?.color || '#2ECC8E'}cc)`,
              color: '#0D1117', fontSize: 12, fontWeight: 700,
              fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif' }}>
            ↻ Retry
          </button>
        </div>
      );
    }

    // Sort sessions by date then by start time before grouping
    const sorted = [...sessions].sort((a, b) => {
      if (a.dateStr !== b.dateStr) return a.dateStr < b.dateStr ? -1 : 1;
      return (a.startTime || '') < (b.startTime || '') ? -1 : 1;
    });

    // Group by dateStr (stable unique key — avoids formatSessionDate label collisions)
    const byDate = {};
    const byDateLabel = {};
    sorted.forEach(s => {
      const key = s.dateStr || 'unknown';
      if (!byDate[key]) {
        byDate[key] = [];
        byDateLabel[key] = formatSessionDate(s.dateStr);
      }
      byDate[key].push(s);
    });

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* ── Offline reconnect banner ──────────────────────────────────────── */}
        {sessionsAreOffline && (
          <div style={{ padding: '12px 16px', borderRadius: 14,
            background: 'rgba(217,119,6,.06)', border: '1px solid rgba(217,119,6,.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
            animation: 'cc-fade .4s ease' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 18 }}>⚠</span>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#92400E',
                  fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif', marginBottom: 2 }}>
                  Showing offline previews
                </div>
                <div style={{ fontSize: 11, color: '#B45309', lineHeight: 1.4 }}>
                  These sessions are not bookable. Tap Reconnect to load live sessions.
                </div>
              </div>
            </div>
            <button className="cc-btn"
              onClick={() => activeGroup && loadGroupSessions(activeGroup.id)}
              style={{ flexShrink: 0, padding: '8px 16px', borderRadius: 10, border: 'none',
                cursor: 'pointer', background: '#D97706', color: '#FFFFFF',
                fontSize: 12, fontWeight: 700,
                fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
                whiteSpace: 'nowrap' }}>
              ↻ Reconnect
            </button>
          </div>
        )}

        {/* ── Creator: Schedule New Session button ─────────────────────────── */}
        {activeGroup?.creatorUsername === username && (
          <button className="cc-btn" onClick={() => {
            setEditingSession(null);
            setSessionManagerMode('schedule');
            setShowSessionManager(true);
          }} style={{
            width: '100%', padding: '12px 16px', borderRadius: 14,
            background: `linear-gradient(135deg, ${activeGroup?.color || '#2ECC8E'}18, ${activeGroup?.color || '#2ECC8E'}0c)`,
            border: `1.5px dashed ${activeGroup?.color || '#2ECC8E'}55`,
            color: activeGroup?.color || '#2ECC8E', cursor: 'pointer',
            fontSize: 13, fontWeight: 800,
            fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          }}>
            <span style={{ fontSize: 16 }}>+</span> Schedule New Session
          </button>
        )}
        {Object.entries(byDate).map(([dateKey, dateSessions]) => {
          const dateLabel = byDateLabel[dateKey] || dateKey;
          const pastCount = dateSessions.filter(s => {
            if (s.status === 'ended' || s.status === 'cancelled') return true;
            const endDt = s.endTime && s.dateStr ? new Date(s.dateStr + 'T' + s.endTime + ':00') : null;
            return endDt && new Date() > endDt;
          }).length;
          const upcomingCount = dateSessions.length - pastCount;
          return (
          <div key={dateKey}>
            <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--hs-muted)',
              textTransform: 'uppercase', letterSpacing: '.8px', marginBottom: 10,
              display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>📅</span> {dateLabel}
              <span style={{ fontSize: 9, padding: '2px 7px', borderRadius: 50,
                background: 'rgba(0,0,0,.05)', color: 'var(--hs-muted)' }}>
                {dateSessions.length} session{dateSessions.length !== 1 ? 's' : ''}
              </span>
              {pastCount > 0 && upcomingCount > 0 && (
                <span style={{ fontSize: 9, padding: '2px 7px', borderRadius: 50,
                  background: 'rgba(217,119,6,.08)', color: '#854F0B' }}>
                  {pastCount} ended
                </span>
              )}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {dateSessions.map((session, idx) => renderSessionCard(session, idx))}
            </div>
          </div>
          );
        })}
      </div>
    );
  };

    const renderMyBookings = () => {
    if (bookedSessions.length === 0) {
      return (
        <div style={{ textAlign: 'center', padding: '48px 24px', color: 'var(--hs-muted)',
          background: 'rgba(0,0,0,.02)', border: '1px solid rgba(255,255,255,.06)',
          borderRadius: 20, animation: 'cc-fade .5s ease' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🎫</div>
          <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 8, color: 'var(--hs-mutedhi)',
            fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif' }}>No bookings yet</div>
          <div style={{ fontSize: 13, lineHeight: 1.65, maxWidth: 280, margin: '0 auto 20px' }}>
            Book a session from the upcoming sessions tab to reserve your spot.
          </div>
          <button className="cc-btn" onClick={() => setGroupTab('sessions')} style={{
            padding: '10px 22px', borderRadius: 12, border: 'none', cursor: 'pointer',
            background: `linear-gradient(135deg, ${activeGroup?.color || '#2ECC8E'}33, ${activeGroup?.color || '#2ECC8E'}1a)`,
            border: `1px solid ${activeGroup?.color || '#2ECC8E'}44`,
            color: activeGroup?.color || '#2ECC8E',
            fontSize: 12, fontWeight: 800, fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
          }}>Browse Sessions</button>
        </div>
      );
    }

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {bookedSessions.map((session, idx) => renderSessionCard(session, idx))}
      </div>
    );
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // ── HOME TAB — Group message feed ──────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════════════════════
  const renderHome = () => {
    const g = activeGroup;
    const gc = g?.color || '#2ECC8E';

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14,
        animation: 'cc-up .42s cubic-bezier(.22,1,.36,1)' }}>

        {/* Compose box */}
        <div style={{
          background: '#FFFFFF', border: '1px solid rgba(0,0,0,.06)',
          borderRadius: 20, padding: '18px 20px', boxShadow: '0 2px 12px rgba(0,0,0,.04)',
        }}>
          <div style={{ display: 'flex', gap: 12 }}>
            <Avatar name={displayName} size={36} />
            <div style={{ flex: 1 }}>
              <textarea className="cc-textarea" value={newPost}
                onChange={e => setNewPost(e.target.value)}
                placeholder="Share something with the group…"
                maxLength={MAX_POST_LEN}
                style={{ width: '100%', minHeight: 60, padding: '10px 14px', boxSizing: 'border-box',
                  background: 'rgba(0,0,0,.02)', border: '1.5px solid rgba(0,0,0,.06)',
                  borderRadius: 14, color: 'var(--hs-text)', fontSize: 13, lineHeight: 1.6,
                  resize: 'none', fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif', outline: 'none',
                  transition: 'all .2s' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                <CharCounter count={newPost.length} max={MAX_POST_LEN} />
                <button className="cc-btn" onClick={handlePost}
                  disabled={!newPost.trim() || isPosting || isBanned}
                  style={{ padding: '8px 20px', borderRadius: 12, border: 'none', cursor: 'pointer',
                    background: newPost.trim() && !isPosting
                      ? `linear-gradient(135deg, ${gc}, ${gc}cc)` : 'rgba(0,0,0,.03)',
                    color: newPost.trim() && !isPosting ? '#0D1117' : 'var(--hs-muted)',
                    fontSize: 12, fontWeight: 800, fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
                    display: 'flex', alignItems: 'center', gap: 6,
                    boxShadow: newPost.trim() ? `0 3px 12px ${gc}33` : 'none' }}>
                  {isPosting ? <><Spinner size={12} color="#050c09" /> Posting…</> : '✨ Post'}
                </button>
              </div>
              {postError && (
                <div style={{ fontSize: 11, color: '#DC2626', marginTop: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span>⚠️</span> {postError}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Posts feed */}
        {loadingFeed ? (
          <div style={{ textAlign: 'center', padding: '40px 24px' }}>
            <Spinner size={28} color={gc} />
            <div style={{ fontSize: 12, color: 'var(--hs-muted)', marginTop: 12 }}>Loading messages…</div>
          </div>
        ) : posts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 24px',
            background: 'rgba(0,0,0,.02)', border: '1px solid rgba(0,0,0,.05)',
            borderRadius: 20, animation: 'cc-fade .4s ease' }}>
            <div style={{ fontSize: 36, marginBottom: 12 }}>💬</div>
            <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--hs-mutedhi)', marginBottom: 8,
              fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif' }}>No messages yet</div>
            <div style={{ fontSize: 13, color: 'var(--hs-muted)', lineHeight: 1.65, maxWidth: 280, margin: '0 auto' }}>
              Be the first to share something with the group. Say hi!
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {posts.map((post, i) => {
              const isHugged = (post.huggedBy || []).includes(username);
              const commentCount = (post.comments || []).length;
              const isThreadOpen = activeThread === post.id;
              return (
                <div key={post.id} className="cc-post" style={{
                  background: '#FFFFFF', border: '1px solid rgba(0,0,0,.06)',
                  borderRadius: 20, overflow: 'hidden',
                  boxShadow: '0 2px 12px rgba(0,0,0,.04)',
                  animationDelay: `${i * 0.04}s`,
                }}>
                  <div style={{ padding: '16px 20px' }}>
                    {/* Author row */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                      <Avatar name={post.authorName || post.username} size={34} />
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--hs-text)' }}>
                            {post.authorName || post.username}
                          </span>
                          {post.username === username && (
                            <span style={{ fontSize: 8, fontWeight: 700, color: gc,
                              background: `${gc}14`, padding: '2px 6px', borderRadius: 50 }}>You</span>
                          )}
                        </div>
                        <span style={{ fontSize: 10, color: 'var(--hs-muted)' }}>{formatTime(post.createdAt || post.timestamp)}</span>
                      </div>
                      {/* Mod delete */}
                      {(activeGroup?.creatorUsername === username ||
                        members.find(m => m.username === username)?.isModerator) && post.username !== username && (
                        <button onClick={() => handleDeletePostAsMod(post.id)} style={{
                          background: 'rgba(239,68,68,.06)', border: '1px solid rgba(239,68,68,.15)',
                          borderRadius: 8, padding: '4px 8px', cursor: 'pointer',
                          fontSize: 9, fontWeight: 700, color: '#DC2626',
                          fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
                        }}>✕ Remove</button>
                      )}
                    </div>

                    {/* Content */}
                    <p style={{ fontSize: 14, color: 'var(--hs-text)', lineHeight: 1.7, margin: '0 0 14px',
                      whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{post.content}</p>

                    {/* Actions row */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <button className="cc-btn" onClick={() => handleHug(post.id)} style={{
                        display: 'flex', alignItems: 'center', gap: 5,
                        padding: '6px 14px', borderRadius: 50, border: 'none', cursor: 'pointer',
                        background: isHugged ? `${gc}14` : 'rgba(0,0,0,.03)',
                        border: `1px solid ${isHugged ? `${gc}30` : 'rgba(0,0,0,.06)'}`,
                        color: isHugged ? gc : 'var(--hs-muted)',
                        fontSize: 11, fontWeight: 700, fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
                        transition: 'all .2s cubic-bezier(.34,1.56,.64,1)',
                      }}>
                        <span style={{ fontSize: 14 }}>🤗</span>
                        <span>{post.hugs || 0}</span>
                      </button>

                      <button className="cc-btn" onClick={() => setActiveThread(isThreadOpen ? null : post.id)} style={{
                        display: 'flex', alignItems: 'center', gap: 5,
                        padding: '6px 14px', borderRadius: 50, border: 'none', cursor: 'pointer',
                        background: isThreadOpen ? 'rgba(59,130,246,.08)' : 'rgba(0,0,0,.03)',
                        border: `1px solid ${isThreadOpen ? 'rgba(59,130,246,.2)' : 'rgba(0,0,0,.06)'}`,
                        color: isThreadOpen ? '#3B82F6' : 'var(--hs-muted)',
                        fontSize: 11, fontWeight: 700, fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
                        transition: 'all .2s',
                      }}>
                        <span style={{ fontSize: 13 }}>💬</span>
                        <span>{commentCount}</span>
                      </button>
                    </div>
                  </div>

                  {/* Comments thread */}
                  {isThreadOpen && (
                    <div style={{ borderTop: '1px solid rgba(0,0,0,.06)', padding: '12px 20px',
                      background: 'rgba(0,0,0,.01)' }}>
                      {(post.comments || []).length === 0 ? (
                        <div style={{ fontSize: 11, color: 'var(--hs-muted)', textAlign: 'center', padding: '8px 0' }}>
                          No replies yet. Be the first to respond.
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 12 }}>
                          {(post.comments || []).map((c, ci) => (
                            <div key={c.id || ci} className="cc-comment" style={{
                              display: 'flex', gap: 8, alignItems: 'flex-start',
                              animationDelay: `${ci * 0.04}s`,
                            }}>
                              <Avatar name={c.authorName || c.username} size={24} />
                              <div style={{ flex: 1 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--hs-mutedhi)' }}>
                                    {c.authorName || c.username}
                                  </span>
                                  <span style={{ fontSize: 9, color: 'var(--hs-muted)' }}>
                                    {formatTime(c.createdAt || c.timestamp)}
                                  </span>
                                </div>
                                <p style={{ fontSize: 12, color: 'var(--hs-text)', margin: 0, lineHeight: 1.6,
                                  whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{c.content}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      {/* Comment input */}
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <input className="cc-input" type="text"
                          value={getCommentInput(post.id)}
                          onChange={e => setCommentInput(post.id, e.target.value)}
                          onKeyDown={e => { if (e.key === 'Enter') handleComment(post.id); }}
                          placeholder="Write a reply…"
                          maxLength={MAX_COMMENT_LEN}
                          style={{ flex: 1, padding: '8px 12px',
                            background: '#FFFFFF', border: '1.5px solid rgba(0,0,0,.07)',
                            borderRadius: 12, color: 'var(--hs-text)', fontSize: 12,
                            fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif', outline: 'none' }} />
                        <button className="cc-btn" onClick={() => handleComment(post.id)}
                          disabled={!getCommentInput(post.id).trim() || isCommenting}
                          style={{ padding: '8px 14px', borderRadius: 10, border: 'none', cursor: 'pointer',
                            background: getCommentInput(post.id).trim() ? `${gc}18` : 'rgba(0,0,0,.03)',
                            border: `1px solid ${getCommentInput(post.id).trim() ? `${gc}30` : 'rgba(0,0,0,.06)'}`,
                            color: getCommentInput(post.id).trim() ? gc : 'var(--hs-muted)',
                            fontSize: 11, fontWeight: 800, fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif' }}>
                          {isCommenting ? '…' : 'Reply'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            {/* Load more */}
            {hasMore && (
              <button className="cc-btn" onClick={handleLoadMore} disabled={loadingMore} style={{
                width: '100%', padding: '12px', borderRadius: 14, border: 'none', cursor: 'pointer',
                background: 'rgba(0,0,0,.03)', border: '1px solid rgba(0,0,0,.06)',
                color: 'var(--hs-mutedhi)', fontSize: 12, fontWeight: 700,
                fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              }}>
                {loadingMore ? <><Spinner size={12} /> Loading…</> : '↓ Load more'}
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // ── STARTING SOON TAB — sessions about to start ────────────────────────────
  // ═══════════════════════════════════════════════════════════════════════════
  const renderStartingSoon = () => {
    const now = new Date();
    const startingSoonSessions = sessions.filter(s => {
      const sDateStr = s.dateStr || '';
      const startDt = sDateStr ? new Date(sDateStr + 'T' + (s.startTime || '00:00') + ':00') : null;
      if (!startDt) return false;
      if (s.status === 'ended' || s.status === 'cancelled') return false;
      if (s.status === 'live') return false;
      const endDt = s.endTime ? new Date(sDateStr + 'T' + s.endTime + ':00') : null;
      const isPast = endDt ? now > endDt : false;
      if (isPast) return false;
      const msTillStart = startDt - now;
      return msTillStart > 0 && msTillStart <= 30 * 60 * 1000;
    });

    if (startingSoonSessions.length === 0) {
      return (
        <div style={{ textAlign: 'center', padding: '56px 24px',
          background: 'rgba(0,0,0,.02)', border: '1px solid rgba(0,0,0,.05)',
          borderRadius: 20, animation: 'cc-fade .4s ease' }}>
          <div style={{ fontSize: 40, marginBottom: 14 }}>⏳</div>
          <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--hs-mutedhi)', marginBottom: 8,
            fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif' }}>No sessions starting soon</div>
          <div style={{ fontSize: 13, color: 'var(--hs-muted)', lineHeight: 1.65, maxWidth: 300, margin: '0 auto 20px' }}>
            Sessions will appear here when they're about to begin. Check the Upcoming tab to see what's scheduled.
          </div>
          <button className="cc-btn" onClick={() => setGroupTab('sessions')} style={{
            padding: '10px 22px', borderRadius: 12, border: 'none', cursor: 'pointer',
            background: `linear-gradient(135deg, ${activeGroup?.color || '#2ECC8E'}33, ${activeGroup?.color || '#2ECC8E'}1a)`,
            border: `1px solid ${activeGroup?.color || '#2ECC8E'}44`,
            color: activeGroup?.color || '#2ECC8E',
            fontSize: 12, fontWeight: 800, fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
          }}>View Upcoming Sessions</button>
        </div>
      );
    }

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12,
        animation: 'cc-up .42s cubic-bezier(.22,1,.36,1)' }}>
        <div style={{ padding: '12px 16px', borderRadius: 14,
          background: 'rgba(217,119,6,.05)', border: '1px solid rgba(217,119,6,.15)',
          display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#D97706',
            animation: 'sg-breathe 1.5s infinite' }} />
          <span style={{ fontSize: 12, fontWeight: 700, color: '#92400E' }}>
            {startingSoonSessions.length} session{startingSoonSessions.length > 1 ? 's' : ''} starting soon
          </span>
        </div>
        {startingSoonSessions.map((session, idx) => renderSessionCard(session, idx))}
      </div>
    );
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // ── LIVE NOW TAB — currently active sessions ───────────────────────────────
  // ═══════════════════════════════════════════════════════════════════════════
  const renderLiveNow = () => {
    const now = new Date();
    const liveSessions = sessions.filter(s => {
      if (s.status === 'ended' || s.status === 'cancelled') return false;
      if (s.status === 'live') return true;
      const sDateStr = s.dateStr || '';
      const startDt = sDateStr ? new Date(sDateStr + 'T' + (s.startTime || '00:00') + ':00') : null;
      const endDt   = s.endTime ? new Date(sDateStr + 'T' + s.endTime + ':00') : null;
      if (!startDt) return false;
      if (endDt && now > endDt) return false;
      return now >= startDt && (endDt ? now <= endDt : false);
    });

    if (liveSessions.length === 0) {
      return (
        <div style={{ textAlign: 'center', padding: '56px 24px',
          background: 'rgba(0,0,0,.02)', border: '1px solid rgba(0,0,0,.05)',
          borderRadius: 20, animation: 'cc-fade .4s ease' }}>
          <div style={{ fontSize: 40, marginBottom: 14 }}>🔴</div>
          <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--hs-mutedhi)', marginBottom: 8,
            fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif' }}>No live sessions right now</div>
          <div style={{ fontSize: 13, color: 'var(--hs-muted)', lineHeight: 1.65, maxWidth: 300, margin: '0 auto 20px' }}>
            There are no sessions in progress. Check Starting Soon or Upcoming to see what's next.
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="cc-btn" onClick={() => setGroupTab('starting')} style={{
              padding: '10px 18px', borderRadius: 12, border: 'none', cursor: 'pointer',
              background: 'rgba(217,119,6,.08)', border: '1px solid rgba(217,119,6,.2)',
              color: '#D97706', fontSize: 12, fontWeight: 800,
              fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
            }}>Starting Soon</button>
            <button className="cc-btn" onClick={() => setGroupTab('sessions')} style={{
              padding: '10px 18px', borderRadius: 12, border: 'none', cursor: 'pointer',
              background: `${activeGroup?.color || '#2ECC8E'}12`,
              border: `1px solid ${activeGroup?.color || '#2ECC8E'}30`,
              color: activeGroup?.color || '#2ECC8E', fontSize: 12, fontWeight: 800,
              fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
            }}>Upcoming</button>
          </div>
        </div>
      );
    }

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12,
        animation: 'cc-up .42s cubic-bezier(.22,1,.36,1)' }}>
        <div style={{ padding: '12px 16px', borderRadius: 14,
          background: 'rgba(46,204,142,.05)', border: '1px solid rgba(46,204,142,.15)',
          display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#EF4444',
            animation: 'cc-pulse 2s infinite' }} />
          <span style={{ fontSize: 12, fontWeight: 700, color: '#16A34A' }}>
            {liveSessions.length} session{liveSessions.length > 1 ? 's' : ''} live now
          </span>
        </div>
        {liveSessions.map((session, idx) => renderSessionCard(session, idx))}
      </div>
    );
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // ── ROOM ENTRY SCREEN — role selection before entering therapy room ────────
  // ═══════════════════════════════════════════════════════════════════════════
  const renderRoomEntry = () => {
    if (!activeSession) return null;
    const g = activeGroup;
    const speakers = activeSession.speakers || [];
    const maxSpots = activeSession.maxSpeakers || 5;
    const spotsFilled = speakers.length;
    const openSpots = Math.max(0, maxSpots - spotsFilled);
    const isPreBooked = speakers.some(s => s.username === username);
    const myQueuePos = isPreBooked ? speakers.findIndex(s => s.username === username) + 1 : null;

    return (
      <div style={{
        position: 'relative', minHeight: 520,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
        animation: entryAnimating ? 'sg-zoom-out .6s ease forwards' : 'sg-soft-in .5s cubic-bezier(.22,1,.36,1)',
      }}>
        {/* Warm ambient orbs */}
        {[0,1,2].map(i => (
          <div key={i} style={{
            position: 'absolute',
            width: 160 + i * 60, height: 160 + i * 60, borderRadius: '50%', opacity: .05 + i * .01,
            background: `radial-gradient(circle, ${i % 2 === 0 ? 'rgba(92,131,116,.4)' : 'rgba(196,160,90,.25)'} 0%, transparent 70%)`,
            top: `${10 + i * 22}%`, left: `${8 + i * 25}%`,
            animation: `sg-float-slow ${9 + i * 2}s ease-in-out ${i * .6}s infinite alternate`,
            pointerEvents: 'none',
          }} />
        ))}

        <div style={{ textAlign: 'center', maxWidth: 560, width: '100%', position: 'relative', zIndex: 1 }}>
          {/* Candle / session icon */}
          <div style={{ marginBottom: 28 }}>
            <div style={{ fontSize: 44, marginBottom: 16, animation: 'sg-float 4s ease-in-out infinite' }}>🕯️</div>
            <h2 style={{ fontSize: 26, fontWeight: 600, margin: '0 0 10px', letterSpacing: '-.3px',
              fontFamily: '"Fraunces",Georgia,serif', color: '#2D3A32' }}>
              Enter the Circle
            </h2>
            <p style={{ fontSize: 13, color: '#9B7D6A', lineHeight: 1.7, margin: '0 0 10px', maxWidth: 400, marginLeft: 'auto', marginRight: 'auto' }}>
              {g.name} — a safe, confidential space held in trust. You are welcome here, exactly as you are.
            </p>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 14px', borderRadius: 50,
              background: 'rgba(92,131,116,.08)', border: '1px solid rgba(92,131,116,.18)' }}>
              <span>🕊️</span>
              <span style={{ fontSize: 10, fontWeight: 700, color: '#5C8374' }}>Safe · Confidential · No judgement</span>
            </div>
          </div>

          {/* Pre-booked notice */}
          {isPreBooked && (
            <div style={{ marginBottom: 20, padding: '14px 20px', borderRadius: 16,
              background: 'rgba(92,131,116,.08)', border: '1px solid rgba(92,131,116,.2)',
              animation: 'sg-soft-in .4s ease', display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 36, height: 36, borderRadius: 11,
                background: 'rgba(92,131,116,.15)', border: '1px solid rgba(92,131,116,.25)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 16, fontWeight: 800, color: '#5C8374', flexShrink: 0 }}>{myQueuePos}</div>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#3D5247',
                  fontFamily: '"Fraunces",Georgia,serif' }}>You're pre-booked as speaker #{myQueuePos}</div>
                <div style={{ fontSize: 11, color: '#9B7D6A', marginTop: 2 }}>
                  Your place in the circle is reserved. Enter as a speaker to take your turn.
                </div>
              </div>
            </div>
          )}

          {/* Session spots overview */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
            {[...Array(maxSpots)].map((_, i) => (
              <div key={i} style={{
                width: 32, height: 32, borderRadius: '50%',
                background: i < spotsFilled ? 'rgba(92,131,116,.18)' : 'rgba(0,0,0,.04)',
                border: `1.5px ${i < spotsFilled ? 'solid rgba(92,131,116,.4)' : 'dashed rgba(0,0,0,.15)'}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 13, transition: 'all .2s',
              }}>
                {i < spotsFilled ? (
                  speakers[i]?.username === username ? '✨' : '🌿'
                ) : '○'}
              </div>
            ))}
          </div>
          <div style={{ fontSize: 10, color: '#9B7D6A', marginBottom: 28, letterSpacing: '.3px' }}>
            {spotsFilled}/{maxSpots} spots in the circle · {openSpots} open
          </div>

          {/* Two entry cards */}
          <div style={{ display: 'flex', gap: 14, marginBottom: 24 }}>
            {/* Enter as Speaker */}
            <div className="sg-entry-card" onClick={() => handleChooseRole('speaker')} style={{
              flex: 1, padding: '26px 18px', borderRadius: 22,
              background: 'linear-gradient(160deg, rgba(92,131,116,.09) 0%, rgba(92,131,116,.03) 100%)',
              border: '1.5px solid rgba(92,131,116,.22)',
              boxShadow: '0 6px 28px rgba(92,131,116,.1)',
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
            }}>
              <div style={{ width: 54, height: 54, borderRadius: 18, fontSize: 24,
                background: 'rgba(92,131,116,.12)', border: '1px solid rgba(92,131,116,.25)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 4px 16px rgba(92,131,116,.12)' }}>🫁</div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#3D5247', marginBottom: 6,
                  fontFamily: '"Fraunces",Georgia,serif' }}>
                  {isPreBooked ? 'Enter as Speaker' : 'Join the Circle'}
                </div>
                <div style={{ fontSize: 11, color: '#9B7D6A', lineHeight: 1.6 }}>
                  {isPreBooked
                    ? `You're #${myQueuePos} in the circle. Your turn will come.`
                    : openSpots > 0
                      ? `${openSpots} spot${openSpots > 1 ? 's' : ''} open — first come, first served.`
                      : 'All spots are filled. You can still enter to listen.'}
                </div>
              </div>
              <div style={{ fontSize: 9, fontWeight: 700, color: '#5C8374', background: 'rgba(92,131,116,.1)',
                padding: '4px 12px', borderRadius: 50, border: '1px solid rgba(92,131,116,.2)' }}>
                {isPreBooked ? `Position #${myQueuePos} reserved` : openSpots > 0 ? 'Speak when your turn comes' : 'Circle is full'}
              </div>
            </div>

            {/* Enter as Audience */}
            <div className="sg-entry-card" onClick={() => handleChooseRole('audience')} style={{
              flex: 1, padding: '26px 18px', borderRadius: 22,
              background: 'linear-gradient(160deg, rgba(196,160,90,.08) 0%, rgba(196,160,90,.02) 100%)',
              border: '1.5px solid rgba(196,160,90,.22)',
              boxShadow: '0 6px 28px rgba(196,160,90,.08)',
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
            }}>
              <div style={{ width: 54, height: 54, borderRadius: 18, fontSize: 24,
                background: 'rgba(196,160,90,.1)', border: '1px solid rgba(196,160,90,.25)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 4px 16px rgba(196,160,90,.1)' }}>🌿</div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#7A5C2A', marginBottom: 6,
                  fontFamily: '"Fraunces",Georgia,serif' }}>Hold Space</div>
                <div style={{ fontSize: 11, color: '#9B7D6A', lineHeight: 1.6 }}>
                  Listen with care, send warmth, reflect gently, and share a similar experience.
                  {openSpots > 0 && ' You can also join as a speaker from inside.'}
                </div>
              </div>
              <div style={{ fontSize: 9, fontWeight: 700, color: '#C4A05A', background: 'rgba(196,160,90,.1)',
                padding: '4px 12px', borderRadius: 50, border: '1px solid rgba(196,160,90,.2)' }}>
                Listen · Reflect · Support
              </div>
            </div>
          </div>

          <button className="cc-btn" onClick={() => { setGroupTab('sessions'); setActiveSession(null); }}
            style={{ background: 'none', border: 'none', color: '#9B7D6A', fontSize: 12, cursor: 'pointer',
              fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif', padding: '8px 16px', letterSpacing: '.2px' }}>
            ← Return to sessions
          </button>
        </div>
      </div>
    );
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // ── THERAPY ROOM UI — circle layout with speaker/audience roles ────────────
  // ═══════════════════════════════════════════════════════════════════════════
  const renderLiveSession = () => {
    if (!activeSession) return null;
    const g = activeGroup;
    const gc = g?.color || '#7C9E8E';
    const isAudience = roomRole === 'audience';

    // ── Derive everything from session object (single source of truth) ──
    const speakers = activeSession.speakers || activeSession.participants || [];
    const currentSpeakerIdx = activeSession.currentSpeakerIndex || 0;
    const currentSpeaker = speakers[currentSpeakerIdx] || null;
    const isMyTurn = currentSpeaker?.username === username;
    const myQueueIdx = speakers.findIndex(s => s.username === username);
    const myQueuePos = myQueueIdx + 1; // 1-based

    // Who is waiting (everyone except current speaker)
    const waitingQueue = speakers.filter((_, i) => i !== currentSpeakerIdx);

    // Open spots check for audience-to-speaker
    const maxSpots = activeSession.maxSpeakers || 5;
    const openSpots = Math.max(0, maxSpots - speakers.length);
    const canAudienceJoin = isAudience && openSpots > 0;

    const suggestionCooldownLeft = Math.max(0,
      SUGGESTION_COOLDOWN_MS - (Date.now() - lastSuggestionTime)
    );
    const isSuggestionOnCooldown = suggestionCooldownLeft > 0;
    const canSuggest = !isMyTurn && !isSuggestionOnCooldown;

    // Latest speaker message as quote
    const latestMessage = (activeSession.messages || []).length > 0
      ? activeSession.messages[activeSession.messages.length - 1]
      : null;

    // ── Merge reflections from backend + local state ────────────────────────
    // Backend stores suggestions/reflections as responses inside messages.
    // Extract ALL responses from all messages so everyone can see them.
    const allBackendResponses = (activeSession.messages || []).flatMap(msg =>
      (msg.responses || []).map(r => ({
        id:        r.id,
        author:    r.displayName || r.username || 'Anonymous',
        text:      (r.content || '').replace(/^\[Similar Experience\] /, ''),
        rawContent: r.content || '',
        timestamp: r.timestamp,
        fromBackend: true,
      }))
    );
    // Split into reflections vs similar experiences
    const backendReflections = allBackendResponses.filter(r => !r.rawContent.startsWith('[Similar Experience]'));
    const backendShares      = allBackendResponses.filter(r => r.rawContent.startsWith('[Similar Experience]'));

    // Merge reflections: backend + local suggestions (deduplicate by id)
    const reflectionIds = new Set(backendReflections.map(r => r.id));
    const localOnlySuggestions = suggestions.filter(s => !reflectionIds.has(s.id));
    const allReflections = [...backendReflections, ...localOnlySuggestions]
      .sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));

    // Merge shares: backend + local shares (deduplicate by id)
    const shareIds = new Set(backendShares.map(r => r.id));
    const localOnlyShares = shares.filter(s => !shareIds.has(s.id));
    const allShares = [...backendShares, ...localOnlyShares]
      .sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));

    // Therapy palette
    const SAGE    = '#5C8374';
    const SAGE_LT = '#E8F0ED';
    const AMBER   = '#C4A05A';
    const CREAM   = '#FAF7F2';
    const CLAY    = '#9B7D6A';

    const handleReactionToggle = (reactionKey) => {
      if (currentSpeaker?.username === username) return;
      const wasToggled = toggledReactions[reactionKey];
      setToggledReactions(prev => ({ ...prev, [reactionKey]: !wasToggled }));
      if (!wasToggled) {
        setSessionReactions(prev => ({ ...prev, [reactionKey]: (prev[reactionKey] || 0) + 1 }));
        const id = ++floatIdRef.current;
        const reaction = SESSION_REACTIONS.find(r => r.key === reactionKey);
        setFloatingReactions(prev => [...prev, { id, emoji: reaction?.emoji || '💚', x: 15 + Math.random() * 70 }]);
        setTimeout(() => { setFloatingReactions(prev => prev.filter(r => r.id !== id)); }, 1800);
        fetch(`${API}/api/community/groups/${activeGroup.id}/sessions/${activeSession.id}/reactions`,
          { method: 'POST', headers: getAuthHeaders(), body: JSON.stringify({ username, reaction: reactionKey }) }).catch(() => {});
      } else {
        setSessionReactions(prev => ({ ...prev, [reactionKey]: Math.max(0, (prev[reactionKey] || 1) - 1) }));
      }
    };

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18,
        animation: 'sg-room-in .5s cubic-bezier(.22,1,.36,1)', fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif' }}>

        {/* ── ROOM HEADER ── */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '10px 16px', borderRadius: 16,
          background: 'linear-gradient(135deg, #FAF7F2, #F0EAE0)',
          border: '1px solid rgba(92,131,116,.18)', boxShadow: '0 2px 12px rgba(0,0,0,.05)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 9, height: 9, borderRadius: '50%', background: '#C15B5B',
              animation: 'cc-pulse 2.5s infinite', boxShadow: '0 0 8px rgba(193,91,91,.4)' }} />
            <span style={{ fontSize: 11, fontWeight: 700, color: '#8B4040',
              fontFamily: '"Fraunces",Georgia,serif', letterSpacing: '.3px' }}>Live Circle</span>
            <span style={{ width: 1, height: 12, background: 'rgba(0,0,0,.1)' }} />
            <span style={{ fontSize: 10, color: '#9B7D6A' }}>{speakers.length} in the room</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {isMyTurn && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 12px', borderRadius: 50,
                background: 'rgba(92,131,116,.12)', border: '1px solid rgba(92,131,116,.25)' }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#5C8374', animation: 'sg-breathe 1.5s infinite' }} />
                <span style={{ fontSize: 10, fontWeight: 700, color: '#5C8374' }}>Your turn to speak</span>
              </div>
            )}
            <span style={{ fontSize: 10, fontWeight: 700, padding: '4px 11px', borderRadius: 50,
              background: isAudience ? 'rgba(196,160,90,.1)' : 'rgba(92,131,116,.1)',
              border: `1px solid ${isAudience ? 'rgba(196,160,90,.25)' : 'rgba(92,131,116,.25)'}`,
              color: isAudience ? '#C4A05A' : '#5C8374' }}>
              {isAudience ? '🌿 Listening' : '🫁 Speaker'}
            </span>
          </div>
        </div>

        {/* ── MIC PASSED NOTICE ── */}
        {micPassedNotice && (
          <div style={{ padding: '12px 18px', borderRadius: 14,
            background: 'linear-gradient(135deg, rgba(92,131,116,.1), rgba(92,131,116,.05))',
            border: '1px solid rgba(92,131,116,.25)',
            display: 'flex', alignItems: 'center', gap: 10,
            animation: 'sg-soft-in .3s cubic-bezier(.22,1,.36,1)' }}>
            <span style={{ fontSize: 20 }}>🎙️</span>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#5C8374', fontFamily: '"Fraunces",Georgia,serif' }}>
                You've passed the mic
              </div>
              <div style={{ fontSize: 11, color: '#9B7D6A', marginTop: 1 }}>
                Thank you for sharing. The next speaker will take it from here.
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
            ── THE CIRCLE — warm therapy room with candlelit feel ─────────
            ══════════════════════════════════════════════════════════════ */}
        <div style={{
          position: 'relative', width: '100%', paddingBottom: '58%',
          borderRadius: 28, overflow: 'hidden',
          background: 'radial-gradient(ellipse at 50% 30%, rgba(196,160,90,.08) 0%, rgba(92,131,116,.05) 40%, rgba(250,247,242,.95) 80%)',
          border: '1.5px solid rgba(92,131,116,.15)',
          boxShadow: 'inset 0 0 80px rgba(196,160,90,.06), 0 12px 40px rgba(0,0,0,.08)',
        }}>
          {/* Floating emoji reactions */}
          {floatingReactions.map(r => (
            <div key={r.id} style={{
              position: 'absolute', bottom: '15%', left: `${r.x}%`, fontSize: 26, zIndex: 20,
              animation: 'sg-emoji-float 1.8s ease-out forwards', pointerEvents: 'none',
            }}>{r.emoji}</div>
          ))}

          {/* Ambient warm glow center */}
          <div style={{ position: 'absolute', top: '30%', left: '50%', transform: 'translate(-50%,-50%)',
            width: 220, height: 220, borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(196,160,90,.07) 0%, transparent 70%)',
            animation: 'cc-pulse 5s ease-in-out infinite', pointerEvents: 'none' }} />

          {/* Candle glow bottom */}
          <div style={{ position: 'absolute', bottom: 0, left: '50%', transform: 'translateX(-50%)',
            width: 300, height: 80, borderRadius: '50%',
            background: 'radial-gradient(ellipse, rgba(196,160,90,.08) 0%, transparent 70%)',
            pointerEvents: 'none' }} />

          {/* ── Active Speaker — centered at top ── */}
          {currentSpeaker && (
            <div style={{ position: 'absolute', top: '8%', left: '50%', transform: 'translateX(-50%)',
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, zIndex: 10,
              animation: 'cc-fade .6s ease .1s both' }}>
              <div style={{ position: 'relative' }}>
                {/* Warm pulsing ring for speaker */}
                <div style={{ position: 'absolute', inset: -8, borderRadius: '50%',
                  border: '2px solid rgba(92,131,116,.35)',
                  animation: 'sg-speaker-glow 2.5s ease-in-out infinite',
                  boxShadow: '0 0 20px rgba(92,131,116,.15)' }} />
                <div style={{ position: 'absolute', inset: -16, borderRadius: '50%',
                  border: '1px solid rgba(196,160,90,.2)',
                  animation: 'sg-speaker-glow 3s ease-in-out .5s infinite' }} />
                <Avatar name={currentSpeaker.displayName || currentSpeaker.username} size={72} />
                {/* Sound wave bars */}
                <div style={{ position: 'absolute', bottom: -8, left: '50%', transform: 'translateX(-50%)',
                  display: 'flex', gap: 2, alignItems: 'flex-end', height: 14,
                  padding: '3px 8px', borderRadius: 8,
                  background: 'rgba(250,247,242,.9)', backdropFilter: 'blur(4px)',
                  boxShadow: '0 2px 8px rgba(0,0,0,.08)' }}>
                  {[0,1,2,3,4].map(i => (
                    <div key={i} style={{
                      width: 3, borderRadius: 3, height: '100%',
                      background: `linear-gradient(to top, #5C8374, #5C837488)`,
                      animation: `sg-wave .55s ease-in-out ${i * .1}s infinite`,
                    }} />
                  ))}
                </div>
              </div>
              <div style={{ textAlign: 'center', marginTop: 4 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#3D5247',
                  fontFamily: '"Fraunces",Georgia,serif' }}>
                  {currentSpeaker.username === username ? `${displayName} (You)` : (currentSpeaker.displayName || currentSpeaker.username)}
                </div>
                <div style={{ fontSize: 9, fontWeight: 700, color: '#5C8374', background: 'rgba(92,131,116,.12)',
                  padding: '2px 10px', borderRadius: 50, marginTop: 3, display: 'inline-block',
                  border: '1px solid rgba(92,131,116,.2)', letterSpacing: '.4px' }}>Speaking now</div>
              </div>
            </div>
          )}

          {/* ── Waiting speakers arc (seated in circle) ── */}
          {waitingQueue.map((p, i) => {
            const total = waitingQueue.length;
            const angle = total === 1 ? 0 : -50 + (100 / Math.max(total - 1, 1)) * i;
            const radius = 36;
            const cx = 50 + radius * Math.sin(angle * Math.PI / 180);
            const cy = 62 + radius * Math.cos(angle * Math.PI / 180) * 0.42;
            const isMe = p.username === username;
            const queuePos = speakers.indexOf(p) + 1;
            return (
              <div key={p.username} style={{
                position: 'absolute', left: `${cx}%`, top: `${cy}%`,
                transform: 'translate(-50%,-50%)',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
                animation: `cc-fade .5s ease ${.2 + i * .08}s both`, zIndex: 5,
              }}>
                <div style={{ position: 'relative' }}>
                  {isMe && (
                    <div style={{ position: 'absolute', inset: -4, borderRadius: '50%',
                      border: '1.5px solid rgba(92,131,116,.4)', animation: 'sg-ring-pulse 2s infinite' }} />
                  )}
                  <Avatar name={p.displayName || p.username} size={isMe ? 46 : 38} />
                  {/* Queue number badge */}
                  <div style={{ position: 'absolute', top: -6, right: -6,
                    width: 18, height: 18, borderRadius: '50%',
                    background: isMe ? '#5C8374' : 'rgba(155,125,106,.7)',
                    border: '2px solid rgba(250,247,242,.9)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 9, fontWeight: 800, color: '#fff' }}>{queuePos}</div>
                </div>
                <div style={{ fontSize: 9, fontWeight: 700,
                  color: isMe ? '#3D5247' : '#9B7D6A',
                  textAlign: 'center', maxWidth: 66, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  background: isMe ? 'rgba(92,131,116,.1)' : 'transparent',
                  padding: isMe ? '1px 6px' : 0, borderRadius: 6 }}>
                  {isMe ? 'You' : (p.displayName || p.username)}
                </div>
              </div>
            );
          })}

          {/* ── "No speakers yet" placeholder ── */}
          {speakers.length === 0 && (
            <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)',
              textAlign: 'center', pointerEvents: 'none' }}>
              <div style={{ fontSize: 32, marginBottom: 8, opacity: .4 }}>🪑</div>
              <div style={{ fontSize: 12, color: '#9B7D6A', opacity: .7, fontStyle: 'italic' }}>The circle is open</div>
            </div>
          )}

          {/* ── Candle icon bottom-center ── */}
          <div style={{ position: 'absolute', bottom: 12, left: '50%', transform: 'translateX(-50%)',
            display: 'flex', alignItems: 'center', gap: 6, padding: '6px 16px', borderRadius: 50,
            background: 'rgba(250,247,242,.88)', backdropFilter: 'blur(10px)',
            border: '1px solid rgba(196,160,90,.2)', zIndex: 15,
            boxShadow: '0 2px 12px rgba(0,0,0,.07)' }}>
            <span style={{ fontSize: 14, animation: 'sg-float 3s ease-in-out infinite' }}>🕯️</span>
            <span style={{ fontSize: 10, fontWeight: 600, color: '#9B7D6A', letterSpacing: '.3px' }}>
              {currentSpeaker ? `${(speakers.length)} in circle` : 'Waiting to begin'}
            </span>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════
            ── SPEAKER QUEUE — ordered waiting list ──────────────────────
            ══════════════════════════════════════════════════════════════ */}
        {speakers.length > 0 && (
          <div style={{ padding: '16px 20px', borderRadius: 20,
            background: 'linear-gradient(135deg, #FAF7F2, #F5F0E8)',
            border: '1px solid rgba(92,131,116,.14)',
            boxShadow: '0 2px 12px rgba(0,0,0,.04)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
              <span style={{ fontSize: 13 }}>🎙️</span>
              <span style={{ fontSize: 10, fontWeight: 800, color: '#5C8374',
                textTransform: 'uppercase', letterSpacing: '.8px',
                fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif' }}>Speaking Order</span>
              <span style={{ marginLeft: 'auto', fontSize: 10, color: '#9B7D6A',
                background: 'rgba(92,131,116,.08)', padding: '2px 8px', borderRadius: 50 }}>
                {speakers.length}/{activeSession.maxSpeakers || 5} spots filled
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {speakers.map((sp, i) => {
                const isCurrent = i === currentSpeakerIdx;
                const isUser = sp.username === username;
                return (
                  <div key={sp.username} style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '8px 12px', borderRadius: 12,
                    background: isCurrent ? 'rgba(92,131,116,.12)' : isUser ? 'rgba(196,160,90,.07)' : 'rgba(0,0,0,.02)',
                    border: `1px solid ${isCurrent ? 'rgba(92,131,116,.25)' : isUser ? 'rgba(196,160,90,.2)' : 'rgba(0,0,0,.04)'}`,
                    transition: 'all .2s',
                    animation: 'sg-member-in .28s cubic-bezier(.22,1,.36,1) both',
                  }}>
                    {/* Position number */}
                    <div style={{ width: 24, height: 24, borderRadius: '50%', flexShrink: 0,
                      background: isCurrent ? '#5C8374' : isUser ? '#C4A05A' : 'rgba(155,125,106,.2)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 10, fontWeight: 800,
                      color: isCurrent || isUser ? '#fff' : '#9B7D6A' }}>
                      {isCurrent ? '🎙' : i + 1}
                    </div>
                    <Avatar name={sp.displayName || sp.username} size={28} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: isCurrent ? '#3D5247' : '#4A5166' }}>
                        {sp.username === username ? `${displayName} (You)` : (sp.displayName || sp.username)}
                      </div>
                      <div style={{ fontSize: 10, color: '#9B7D6A', marginTop: 1 }}>
                        {isCurrent ? 'Speaking now' : `Queue position ${i + 1}`}
                      </div>
                    </div>
                    {isCurrent && (
                      <div style={{ display: 'flex', gap: 2, alignItems: 'flex-end', height: 12 }}>
                        {[0,1,2].map(k => (
                          <div key={k} style={{ width: 3, height: '100%', borderRadius: 3,
                            background: '#5C8374', animation: `sg-wave .5s ease-in-out ${k*.12}s infinite` }} />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Open spots indicator for audience */}
            {openSpots > 0 && (
              <div style={{ marginTop: 8, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {[...Array(openSpots)].map((_, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 5,
                    padding: '6px 12px', borderRadius: 10,
                    background: 'rgba(196,160,90,.06)', border: '1px dashed rgba(196,160,90,.35)',
                    fontSize: 10, color: '#C4A05A', fontWeight: 600 }}>
                    <span>🪑</span> Open spot
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
            ── PASS THE MIC — only visible to the current speaker ──────────
            ══════════════════════════════════════════════════════════════ */}
        {isMyTurn && !isAudience && (
          <div style={{ padding: '22px 24px', borderRadius: 22,
            background: 'linear-gradient(135deg, rgba(92,131,116,.1), rgba(92,131,116,.04))',
            border: '1.5px solid rgba(92,131,116,.25)',
            boxShadow: '0 4px 24px rgba(92,131,116,.1)',
            animation: 'sg-soft-in .4s cubic-bezier(.22,1,.36,1)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span style={{ fontSize: 18 }}>🎙️</span>
              <span style={{ fontSize: 15, fontWeight: 700, color: '#3D5247',
                fontFamily: '"Fraunces",Georgia,serif' }}>It's your turn</span>
            </div>
            <p style={{ fontSize: 12, color: '#9B7D6A', lineHeight: 1.65, margin: '0 0 16px', fontStyle: 'italic' }}>
              Take all the time you need. This circle is holding space for you. When you're ready to pass the mic, press the button below.
            </p>
            {/* Speaker message box */}
            <div style={{ marginBottom: 14 }}>
              <textarea className="cc-textarea" value={speakerMessage}
                onChange={e => setSpeakerMessage(e.target.value)}
                placeholder="Share what's on your heart today…"
                maxLength={MAX_POST_LEN}
                style={{ width: '100%', minHeight: 80, padding: '12px 16px', boxSizing: 'border-box',
                  background: 'rgba(250,247,242,.8)', border: '1.5px solid rgba(92,131,116,.18)',
                  borderRadius: 14, color: '#3D5247', fontSize: 13, lineHeight: 1.7,
                  resize: 'none', fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif', outline: 'none',
                  transition: 'all .2s' }} />
              {speakerMsgError && (
                <div style={{ fontSize: 11, color: '#C15B5B', marginTop: 5, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span>⚠️</span> {speakerMsgError}
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                <CharCounter count={speakerMessage.length} max={MAX_POST_LEN} />
                <button className="cc-btn" onClick={handlePostSpeakerMessage}
                  disabled={!speakerMessage.trim() || isSendingMessage}
                  style={{ padding: '8px 18px', borderRadius: 11, border: 'none', cursor: 'pointer',
                    background: speakerMessage.trim() ? 'rgba(92,131,116,.18)' : 'rgba(0,0,0,.025)',
                    border: speakerMessage.trim() ? '1px solid rgba(92,131,116,.3)' : '1px solid rgba(0,0,0,.05)',
                    color: speakerMessage.trim() ? '#3D5247' : '#9B7D6A',
                    fontSize: 12, fontWeight: 700, fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
                    display: 'flex', alignItems: 'center', gap: 6 }}>
                  {isSendingMessage ? <><Spinner size={11} color="#3D5247" /> Sharing…</> : '🌿 Share with circle'}
                </button>
              </div>
            </div>
            {/* Pass mic button — prominent */}
            <button className="cc-btn" onClick={handlePassMic} disabled={isPassingMic}
              style={{ width: '100%', padding: '14px', borderRadius: 16, border: 'none', cursor: 'pointer',
                background: isPassingMic
                  ? 'rgba(92,131,116,.1)'
                  : 'linear-gradient(135deg, #5C8374, #4A6B5E)',
                color: isPassingMic ? '#5C8374' : '#FAF7F2',
                fontSize: 14, fontWeight: 700, fontFamily: '"Fraunces",Georgia,serif',
                letterSpacing: '.2px',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                boxShadow: isPassingMic ? 'none' : '0 6px 24px rgba(92,131,116,.3)',
                transition: 'all .3s cubic-bezier(.22,1,.36,1)',
                border: isPassingMic ? '1.5px solid rgba(92,131,116,.25)' : 'none' }}>
              {isPassingMic
                ? <><Spinner size={14} color="#5C8374" /> Passing the mic…</>
                : <><span style={{ fontSize: 18 }}>🎙️</span> I'm done — pass the mic</>}
            </button>
            {waitingQueue.length > 0 && (
              <div style={{ textAlign: 'center', marginTop: 8, fontSize: 10, color: '#9B7D6A', fontStyle: 'italic' }}>
                Next: {waitingQueue[0].displayName || waitingQueue[0].username} is waiting to share
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
            ── AUDIENCE: JOIN AS SPEAKER if open spots ────────────────────
            ══════════════════════════════════════════════════════════════ */}
        {canAudienceJoin && (
          <div style={{ padding: '18px 22px', borderRadius: 20,
            background: 'linear-gradient(135deg, rgba(196,160,90,.07), rgba(196,160,90,.03))',
            border: '1.5px dashed rgba(196,160,90,.4)',
            animation: 'sg-soft-in .4s cubic-bezier(.22,1,.36,1)' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <div style={{ width: 42, height: 42, borderRadius: 14, flexShrink: 0,
                background: 'rgba(196,160,90,.12)', border: '1px solid rgba(196,160,90,.3)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>🙋</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#7A5C2A',
                  fontFamily: '"Fraunces",Georgia,serif', marginBottom: 4 }}>
                  Would you like to share?
                </div>
                <div style={{ fontSize: 11, color: '#9B7D6A', lineHeight: 1.6, marginBottom: 12 }}>
                  There {openSpots === 1 ? 'is' : 'are'} {openSpots} open spot{openSpots > 1 ? 's' : ''} in the speaking circle. Join to get a turn when yours comes.
                </div>
                <button className="cc-btn" onClick={handleJoinAsSpeaker} disabled={isJoiningAsSpeaker}
                  style={{ padding: '10px 22px', borderRadius: 12, border: 'none', cursor: 'pointer',
                    background: 'linear-gradient(135deg, #C4A05A, #A8853A)',
                    color: '#FAF7F2', fontSize: 12, fontWeight: 700, letterSpacing: '.2px',
                    fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
                    display: 'flex', alignItems: 'center', gap: 7,
                    boxShadow: '0 4px 16px rgba(196,160,90,.3)' }}>
                  {isJoiningAsSpeaker
                    ? <><Spinner size={12} color="#FAF7F2" /> Joining circle…</>
                    : <><span>🌿</span> Join the speaking circle</>}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
            ── WAITING SPEAKER — not my turn yet ─────────────────────────
            ══════════════════════════════════════════════════════════════ */}
        {!isMyTurn && !isAudience && myQueueIdx !== -1 && (
          <div style={{ padding: '16px 20px', borderRadius: 18,
            background: 'linear-gradient(135deg, rgba(196,160,90,.06), rgba(196,160,90,.02))',
            border: '1px solid rgba(196,160,90,.2)',
            display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 12, flexShrink: 0,
              background: 'rgba(196,160,90,.12)', border: '1px solid rgba(196,160,90,.25)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 16, fontWeight: 800, color: '#C4A05A' }}>{myQueuePos}</div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#7A5C2A', fontFamily: '"Fraunces",Georgia,serif' }}>
                You're #{myQueuePos} in the circle
              </div>
              <div style={{ fontSize: 11, color: '#9B7D6A', marginTop: 2 }}>
                {myQueuePos === 2
                  ? 'You\'re up next — take a breath, your turn is coming.'
                  : `${myQueuePos - 1} speaker${myQueuePos - 1 > 1 ? 's' : ''} ahead of you. Your turn will come.`}
              </div>
            </div>
          </div>
        )}

        {/* ── Speaker's current share shown as quote ── */}
        {latestMessage && (
          <div style={{
            padding: '20px 24px', borderRadius: 20,
            background: 'linear-gradient(135deg, rgba(92,131,116,.05), rgba(92,131,116,.02))',
            border: '1px solid rgba(92,131,116,.15)',
            position: 'relative', overflow: 'hidden',
            animation: 'sg-quote-in .4s cubic-bezier(.22,1,.36,1)',
          }}>
            <div style={{ position: 'absolute', top: 8, left: 12, fontSize: 44, color: 'rgba(92,131,116,.1)',
              fontFamily: 'Georgia,serif', lineHeight: 1, pointerEvents: 'none' }}>"</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, position: 'relative' }}>
              <Avatar name={latestMessage.displayName || latestMessage.username} size={26} />
              <span style={{ fontSize: 11, fontWeight: 700, color: '#5C8374',
                fontFamily: '"Fraunces",Georgia,serif' }}>
                {latestMessage.displayName || latestMessage.username}
              </span>
              <span style={{ fontSize: 9, color: '#9B7D6A' }}>{formatTime(latestMessage.timestamp)}</span>
            </div>
            <p style={{ fontSize: 14, color: '#3D5247', margin: 0, lineHeight: 1.75,
              paddingLeft: 6, fontStyle: 'italic', position: 'relative' }}>
              &ldquo;{latestMessage.content}&rdquo;
            </p>
          </div>
        )}

        {/* ── Waiting for speaker hint (audience, no messages yet) ── */}
        {isAudience && (activeSession.messages || []).length === 0 && speakers.length > 0 && (
          <div style={{
            padding: '14px 18px', borderRadius: 16,
            background: 'rgba(92,131,116,.04)', border: '1px solid rgba(92,131,116,.12)',
            fontSize: 12, color: '#9B7D6A', display: 'flex', alignItems: 'center', gap: 10,
            fontStyle: 'italic' }}>
            <span style={{ fontSize: 18 }}>🕊️</span>
            <span>Holding space in stillness… the first speaker will share when they're ready.</span>
          </div>
        )}

        {/* ── Reaction buttons ── */}
        <div style={{
          padding: '18px 22px', borderRadius: 20,
          background: '#FAF7F2', border: '1px solid rgba(92,131,116,.1)',
          boxShadow: '0 2px 12px rgba(0,0,0,.04)',
          opacity: isMyTurn && !isAudience ? 0.45 : 1,
          pointerEvents: isMyTurn && !isAudience ? 'none' : 'auto',
        }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: '#9B7D6A',
            textTransform: 'uppercase', letterSpacing: '.8px', marginBottom: 12,
            fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif' }}>
            Send warmth to the speaker
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {SESSION_REACTIONS.map(reaction => {
              const count = sessionReactions[reaction.key] || 0;
              const isToggled = toggledReactions[reaction.key];
              return (
                <button key={reaction.key} className="sg-react-btn"
                  onClick={() => handleReactionToggle(reaction.key)}
                  disabled={isMyTurn && !isAudience}
                  style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '9px 15px', borderRadius: 14, border: 'none', cursor: 'pointer',
                  background: isToggled ? 'rgba(92,131,116,.14)' : count > 0 ? 'rgba(92,131,116,.06)' : 'rgba(0,0,0,.02)',
                  border: `1.5px solid ${isToggled ? 'rgba(92,131,116,.35)' : count > 0 ? 'rgba(92,131,116,.15)' : 'rgba(0,0,0,.06)'}`,
                  boxShadow: isToggled ? '0 2px 12px rgba(92,131,116,.12)' : 'none',
                  color: isToggled ? '#3D5247' : count > 0 ? '#5C8374' : '#9B7D6A',
                  fontSize: 12, fontWeight: 700, fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
                  transition: 'all .2s cubic-bezier(.34,1.56,.64,1)',
                  transform: isToggled ? 'scale(1.02)' : 'scale(1)',
                }}>
                  <span style={{ fontSize: 18, transition: 'transform .2s',
                    transform: isToggled ? 'scale(1.15)' : 'scale(1)' }}>{reaction.emoji}</span>
                  {count > 0 && (
                    <span style={{ fontSize: 11, fontWeight: 800, padding: '1px 7px', borderRadius: 50,
                      background: isToggled ? 'rgba(92,131,116,.2)' : 'rgba(92,131,116,.1)',
                      color: '#5C8374', minWidth: 18, textAlign: 'center' }}>{count}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Gentle Suggestion input ── */}
        <div style={{
          padding: '18px 22px', borderRadius: 20,
          background: '#FAF7F2', border: '1px solid rgba(92,131,116,.1)',
          boxShadow: '0 2px 12px rgba(0,0,0,.04)',
          opacity: isMyTurn && !isAudience ? 0.45 : 1,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
            <span>🌱</span>
            <span style={{ fontSize: 10, fontWeight: 700, color: '#9B7D6A',
              textTransform: 'uppercase', letterSpacing: '.7px',
              fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif' }}>Gentle Reflection</span>
          </div>
          <div style={{ fontSize: 11, color: '#9B7D6A', marginBottom: 10, lineHeight: 1.6, fontStyle: 'italic' }}>
            {isMyTurn && !isAudience
              ? 'Reflections are for listeners. Focus on sharing your own truth.'
              : 'Offer a gentle reflection — not advice, just presence and care.'}
          </div>
          {(!isMyTurn || isAudience) && (
            <>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input className="cc-input" type="text"
                  value={suggestionText}
                  onChange={e => setSuggestionText(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleSendSuggestion(); }}
                  placeholder={isSuggestionOnCooldown
                    ? `Gently waiting… ${Math.ceil(suggestionCooldownLeft / 1000)}s`
                    : 'e.g. That takes real courage to share…'}
                  maxLength={MAX_SUGGESTION_LEN}
                  disabled={isSuggestionOnCooldown}
                  style={{ flex: 1, padding: '10px 14px',
                    background: 'rgba(250,247,242,.8)',
                    border: '1.5px solid rgba(92,131,116,.15)',
                    borderRadius: 14, color: '#3D5247', fontSize: 13,
                    fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif', outline: 'none', transition: 'all .2s',
                    opacity: isSuggestionOnCooldown ? 0.4 : 1,
                  }} />
                <button className="cc-btn" onClick={handleSendSuggestion}
                  disabled={!canSuggest || !suggestionText.trim()}
                  style={{ padding: '10px 18px', borderRadius: 14, border: 'none', cursor: canSuggest ? 'pointer' : 'default',
                    background: suggestionText.trim() && canSuggest
                      ? 'rgba(92,131,116,.18)' : 'rgba(0,0,0,.03)',
                    border: `1px solid ${suggestionText.trim() && canSuggest ? 'rgba(92,131,116,.3)' : 'rgba(0,0,0,.06)'}`,
                    color: suggestionText.trim() && canSuggest ? '#3D5247' : '#9B7D6A',
                    fontSize: 12, fontWeight: 700, flexShrink: 0,
                    fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif' }}>
                  Send
                </button>
              </div>
              {suggestionText.length > 0 && !isSuggestionOnCooldown && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
                  <CharCounter count={suggestionText.length} max={MAX_SUGGESTION_LEN} />
                </div>
              )}
            </>
          )}
          {allReflections.length > 0 && (
            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {allReflections.map((sg, i) => (
                <div key={sg.id} style={{
                  display: 'flex', gap: 8, alignItems: 'flex-start',
                  padding: '10px 12px', borderRadius: 12,
                  background: 'rgba(92,131,116,.04)', border: '1px solid rgba(92,131,116,.1)',
                  animation: `cc-in .3s cubic-bezier(.22,1,.36,1) ${i * 0.05}s both`,
                }}>
                  <Avatar name={sg.author} size={22} />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: '#5C8374' }}>{sg.author}</span>
                      <span style={{ fontSize: 9, color: '#9B7D6A' }}>{formatTime(sg.timestamp)}</span>
                    </div>
                    <p style={{ fontSize: 12, color: '#3D5247', margin: 0, lineHeight: 1.55, fontStyle: 'italic' }}>
                      🌿 &ldquo;{sg.text}&rdquo;
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Share Similar Experience — AUDIENCE ONLY */}
        {isAudience && (
          <div style={{
            padding: '18px 22px', borderRadius: 20,
            background: 'linear-gradient(135deg, rgba(196,160,90,.07), rgba(196,160,90,.03))',
            border: '1px solid rgba(196,160,90,.18)',
            boxShadow: '0 2px 12px rgba(0,0,0,.04)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
              <span>🫂</span>
              <span style={{ fontSize: 10, fontWeight: 700, color: '#C4A05A',
                textTransform: 'uppercase', letterSpacing: '.7px',
                fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif' }}>Share a Similar Experience</span>
            </div>
            <div style={{ fontSize: 11, color: '#9B7D6A', marginBottom: 10, fontStyle: 'italic', lineHeight: 1.6 }}>
              If you've walked a similar path, sharing can help the speaker feel less alone in their journey.
            </div>
            <textarea className="cc-textarea" value={shareInput}
              onChange={e => setShareInput(e.target.value)}
              placeholder="I've been through something similar…"
              style={{ width: '100%', minHeight: 60, padding: '10px 14px', boxSizing: 'border-box',
                background: 'rgba(250,247,242,.8)', border: '1.5px solid rgba(196,160,90,.18)',
                borderRadius: 14, color: '#3D5247', fontSize: 13, lineHeight: 1.65,
                resize: 'none', fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif', outline: 'none' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
              <button className="cc-btn" onClick={handleShareSimilar}
                disabled={!shareInput.trim()}
                style={{ padding: '9px 20px', borderRadius: 12, border: 'none', cursor: 'pointer',
                  background: shareInput.trim() ? 'rgba(196,160,90,.18)' : 'rgba(0,0,0,.018)',
                  border: `1px solid ${shareInput.trim() ? 'rgba(196,160,90,.3)' : 'rgba(0,0,0,.05)'}`,
                  color: shareInput.trim() ? '#7A5C2A' : '#9B7D6A',
                  fontSize: 12, fontWeight: 700, fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif' }}>
                🫂 Share
              </button>
            </div>
            {allShares.length > 0 && (
              <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {allShares.map((sh, i) => (
                  <div key={sh.id} style={{
                    display: 'flex', gap: 8, padding: '12px 14px', borderRadius: 14,
                    background: 'rgba(196,160,90,.06)', border: '1px solid rgba(196,160,90,.15)',
                    animation: `cc-in .3s cubic-bezier(.22,1,.36,1) ${i * .05}s both`,
                  }}>
                    <Avatar name={sh.author} size={24} />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: '#7A5C2A' }}>{sh.author}</span>
                        <span style={{ fontSize: 9, color: '#9B7D6A' }}>{formatTime(sh.timestamp)}</span>
                        <span style={{ fontSize: 8, fontWeight: 700, color: '#C4A05A', background: 'rgba(196,160,90,.12)',
                          padding: '1px 6px', borderRadius: 50 }}>Similar experience</span>
                      </div>
                      <p style={{ fontSize: 13, color: '#3D5247', margin: 0, lineHeight: 1.65 }}>{sh.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Creator: End Session button ── */}
        {activeGroup?.creatorUsername === username && (
          <button className="cc-btn" onClick={handleEndSession} style={{
            width: '100%', padding: '14px', borderRadius: 16,
            background: 'linear-gradient(135deg, rgba(193,91,91,.12), rgba(193,91,91,.06))',
            border: '1.5px solid rgba(193,91,91,.3)',
            color: '#8B4040', fontSize: 13, fontWeight: 700, cursor: 'pointer',
            fontFamily: '"Fraunces",Georgia,serif',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
            letterSpacing: '.2px',
          }}>
            <span style={{ fontSize: 16 }}>⏹</span> End Session & Generate Report
          </button>
        )}

        {/* ── Leave Room button ── */}
        <button className="cc-btn" onClick={handleLeaveSession} style={{
          width: '100%', padding: '13px', borderRadius: 16,
          background: 'rgba(193,91,91,.04)', border: '1px solid rgba(193,91,91,.15)',
          color: '#8B4040', fontSize: 12, fontWeight: 600, cursor: 'pointer',
          fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          letterSpacing: '.2px',
        }}>
          ← Leave the circle quietly
        </button>
      </div>
    );
  };


  // ═══════════════════════════════════════════════════════════════════════════
  // ── GROUP DETAIL VIEW (3-column layout — REDESIGNED CENTER COLUMN) ────────
  // ═══════════════════════════════════════════════════════════════════════════
  const renderGroup = () => {
    if (!activeGroup) return null;
    const g = activeGroup;

    return (
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '24px 16px 80px' }}>

        {/* ── GROUP HERO CARD (full width above columns — UNCHANGED) ── */}
        <div style={{
          background: '#FFFFFF',
          border: `1px solid ${g.color}30`,
          borderRadius: 24, overflow: 'hidden', marginBottom: 20,
          boxShadow: `0 8px 40px ${g.color}15, 0 2px 8px rgba(0,0,0,.2)`,
          backdropFilter: 'blur(12px)',
          animation: 'cc-up .42s cubic-bezier(.22,1,.36,1)',
        }}>
          <div style={{ height: 5, background: `linear-gradient(90deg, ${g.color}, ${g.color}77, transparent)` }} />
          <div style={{ padding: '22px 26px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 18 }}>
              <div style={{ width: 58, height: 58, borderRadius: 18, flexShrink: 0,
                background: `${g.color}1e`, border: `1.5px solid ${g.color}44`,
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28,
                boxShadow: `0 4px 20px ${g.color}22` }}>{g.emoji}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h2 style={{ fontSize: 21, fontWeight: 600, color: 'var(--hs-text)',
                  margin: '0 0 6px', fontFamily: '"Fraunces",Georgia,serif', letterSpacing: '-.2px' }}>
                  {g.name}
                </h2>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
                  <span style={{ fontSize: 11, color: 'var(--hs-muted)', display: 'flex', alignItems: 'center', gap: 5,
                    background: '#F0EDE6', padding: '4px 10px', borderRadius: 8 }}>
                    👥 <strong style={{ color: 'var(--hs-mutedhi)' }}>{(g.memberCount || 0).toLocaleString()}</strong> members
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--hs-muted)', display: 'flex', alignItems: 'center', gap: 5,
                    background: '#F0EDE6', padding: '4px 10px', borderRadius: 8 }}>
                    🧘 <strong style={{ color: 'var(--hs-mutedhi)' }}>{sessions.length}</strong> sessions
                  </span>
                  {g.focusArea && (
                    <span style={{ fontSize: 10, fontWeight: 700, color: g.color,
                      background: `${g.color}12`, padding: '4px 10px', borderRadius: 50,
                      border: `1px solid ${g.color}2e` }}>{g.focusArea}</span>
                  )}
                </div>
                <p style={{ fontSize: 14, color: 'var(--hs-mutedhi,#4A5166)',
                  lineHeight: 1.7, margin: 0 }}>{g.description}</p>
              </div>
              {/* Join/Leave — UNCHANGED */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6, flexShrink: 0 }}>
                <button className="cc-btn" onClick={() => handleToggleMembership(g)}
                  disabled={joiningId === g.id}
                  style={{ padding: '10px 22px', borderRadius: 13, border: 'none',
                    background: g.isMember ? 'rgba(239,68,68,.1)' : `linear-gradient(135deg,${g.color},${g.color}cc)`,
                    color: g.isMember ? '#EF4444' : '#0D1117',
                    fontSize: 12, fontWeight: 800, cursor: joiningId === g.id ? 'default' : 'pointer',
                    fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
                    display: 'flex', alignItems: 'center', gap: 6,
                    transition: 'all .28s cubic-bezier(.22,1,.36,1)',
                    ...(g.isMember ? { border: '1px solid rgba(239,68,68,.25)' } : { boxShadow: `0 4px 18px ${g.color}33` }) }}>
                  {g.isMember ? '✕ Leave' : '+ Join Group'}
                </button>
                {membershipError && (
                  <div style={{ fontSize: 10, color: '#DC2626', textAlign: 'right', maxWidth: 180,
                    lineHeight: 1.4, display: 'flex', alignItems: 'flex-start', gap: 4 }}>
                    <span>⚠️</span> {membershipError}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Invite code — full width — UNCHANGED */}
        {g.isMember && g.inviteCode && (
          <div style={{
            marginBottom: 20, padding: '14px 20px', borderRadius: 16,
            background: 'rgba(61,158,255,.04)', border: '1px solid rgba(61,158,255,.12)',
            boxShadow: '0 4px 20px rgba(0,0,0,.1), inset 0 1px 0 rgba(255,255,255,.03)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
            animation: 'cc-fade .4s ease',
          }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 10, fontWeight: 800, color: '#2563EB',
                textTransform: 'uppercase', letterSpacing: '.7px', marginBottom: 4,
                display: 'flex', alignItems: 'center', gap: 5 }}>
                <span>🔗</span> Invite Code
              </div>
              <div style={{ fontSize: 16, fontWeight: 800, letterSpacing: '4px',
                color: 'var(--hs-text)', fontFamily: 'monospace' }}>{g.inviteCode}</div>
              <div style={{ fontSize: 10, color: 'var(--hs-muted)', marginTop: 2 }}>
                Share this code so others can join directly
              </div>
            </div>
            <button className="cc-btn" onClick={() => handleCopyInvite(g)} style={{
              flexShrink: 0, padding: '9px 18px', borderRadius: 11,
              border: '1px solid rgba(61,158,255,.3)',
              background: copiedCode ? 'rgba(46,204,142,.15)' : 'rgba(61,158,255,.1)',
              color: copiedCode ? '#2ECC8E' : '#3B82F6',
              fontSize: 12, fontWeight: 700, cursor: 'pointer',
              fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif', transition: 'all .22s',
            }}>
              {copiedCode ? '✓ Copied!' : '📋 Copy'}
            </button>
          </div>
        )}

        {/* ── 3-COLUMN LAYOUT ── */}
        <div className="sg-group-layout" style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>

          {/* ── LEFT: Members Sidebar (UNCHANGED) ── */}
          {renderMembersSidebar(g)}

          {/* ── CENTER: Session-based content (NEW — replaces posts feed) ── */}
          <div className="sg-main-col" style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>

            {!g.isMember ? (
              /* Non-member locked gate — UNCHANGED */
              <div style={{
                textAlign: 'center', padding: '60px 32px',
                background: 'rgba(0,0,0,.02)',
                border: `1px solid ${g.color}2e`, borderRadius: 24,
                animation: 'cc-fade .4s ease', position: 'relative', overflow: 'hidden',
              }}>
                <div style={{ position: 'absolute', inset: 0, opacity: .4,
                  background: `radial-gradient(ellipse at 50% 60%, ${g.color}12 0%, transparent 65%)`,
                  pointerEvents: 'none' }} />
                <div style={{ position: 'relative', zIndex: 1 }}>
                  <div style={{ width: 72, height: 72, borderRadius: 22, margin: '0 auto 18px',
                    background: `${g.color}18`, border: `2px solid ${g.color}33`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32 }}>{g.emoji}</div>
                  <h3 style={{ fontSize: 18, fontWeight: 800, color: 'var(--hs-text)',
                    marginBottom: 10, fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif' }}>Members-only space</h3>
                  <p style={{ fontSize: 13, color: 'var(--hs-muted)', lineHeight: 1.7,
                    maxWidth: 300, margin: '0 auto 26px' }}>
                    Join this group to access support sessions, connect with others, and find your safe space.
                  </p>
                  <button className="cc-btn" onClick={() => handleToggleMembership(g)}
                    disabled={joiningId === g.id}
                    style={{ padding: '13px 36px', borderRadius: 14, border: 'none',
                      background: `linear-gradient(135deg,${g.color},${g.color}cc)`,
                      color: '#0D1117', fontSize: 14, fontWeight: 800,
                      cursor: joiningId === g.id ? 'default' : 'pointer',
                      fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
                      display: 'inline-flex', alignItems: 'center', gap: 9,
                      transition: 'all .28s cubic-bezier(.22,1,.36,1)',
                      boxShadow: `0 6px 24px ${g.color}44` }}>
                    <span style={{ fontSize: 16 }}>+</span> Join {g.name}
                  </button>
                </div>
              </div>
            ) : groupTab === 'entry' && activeSession ? (
              /* ── ROOM ENTRY SCREEN ── */
              renderRoomEntry()
            ) : groupTab === 'live' && activeSession ? (
              /* ── LIVE SESSION VIEW ── */
              renderLiveSession()
            ) : (
              <>
                {/* ── Tab Navigation (Home / Upcoming / Starting Soon / Live Now / My Bookings) ── */}
                {(() => {
                  const now = new Date();
                  const startingSoonCount = sessions.filter(s => {
                    if (s.status === 'ended' || s.status === 'cancelled' || s.status === 'live') return false;
                    const sDateStr = s.dateStr || '';
                    const startDt = sDateStr ? new Date(sDateStr + 'T' + (s.startTime || '00:00') + ':00') : null;
                    if (!startDt) return false;
                    const msTillStart = startDt - now;
                    return msTillStart > 0 && msTillStart <= 30 * 60 * 1000;
                  }).length;
                  const liveNowCount = sessions.filter(s => {
                    if (s.status === 'ended' || s.status === 'cancelled') return false;
                    if (s.status === 'live') return true;
                    const sDateStr = s.dateStr || '';
                    const startDt = sDateStr ? new Date(sDateStr + 'T' + (s.startTime || '00:00') + ':00') : null;
                    const endDt   = s.endTime ? new Date(sDateStr + 'T' + s.endTime + ':00') : null;
                    if (!startDt) return false;
                    if (endDt && now > endDt) return false;
                    return now >= startDt && (endDt ? now <= endDt : false);
                  }).length;

                  const tabs = [
                    { key: 'home',     label: 'Home',           icon: '🏠' },
                    { key: 'sessions', label: 'Upcoming',       icon: '📅', count: sessions.length },
                    { key: 'starting', label: 'Starting Soon',  icon: '⏱', count: startingSoonCount, highlight: startingSoonCount > 0 ? '#D97706' : null },
                    { key: 'livenow',  label: 'Live Now',       icon: '🔴', count: liveNowCount, highlight: liveNowCount > 0 ? '#EF4444' : null },
                    { key: 'bookings', label: 'My Bookings',    icon: '🎫', count: bookedSessions.length },
                  ];

                  return (
                    <div style={{
                      display: 'flex', gap: 3, padding: '4px',
                      background: 'rgba(0,0,0,.025)', border: '1px solid rgba(0,0,0,.05)',
                      borderRadius: 16,
                      animation: 'cc-up .42s cubic-bezier(.22,1,.36,1) .05s both',
                      overflowX: 'auto', WebkitOverflowScrolling: 'touch',
                    }}>
                      {tabs.map(tab => {
                        const isActive = groupTab === tab.key;
                        const pulseColor = tab.highlight;
                        return (
                          <button key={tab.key} onClick={() => setGroupTab(tab.key)} style={{
                            flex: '0 0 auto', padding: '9px 14px', borderRadius: 12,
                            border: isActive ? `1px solid ${pulseColor || g.color}33` : '1px solid transparent',
                            cursor: 'pointer',
                            background: isActive
                              ? `linear-gradient(135deg, ${pulseColor || g.color}22, ${pulseColor || g.color}0d)`
                              : 'transparent',
                            color: isActive ? (pulseColor || g.color) : 'var(--hs-muted)',
                            fontSize: 11, fontWeight: isActive ? 800 : 600,
                            fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
                            display: 'flex', alignItems: 'center', gap: 5,
                            transition: 'all .2s cubic-bezier(.34,1.56,.64,1)',
                            whiteSpace: 'nowrap',
                          }}>
                            {pulseColor && !isActive && tab.count > 0 ? (
                              <div style={{ width: 6, height: 6, borderRadius: '50%', background: pulseColor,
                                animation: 'sg-breathe 1.5s infinite', flexShrink: 0 }} />
                            ) : (
                              <span style={{ fontSize: 12 }}>{tab.icon}</span>
                            )}
                            {tab.label}
                            {tab.count !== undefined && (
                              <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 6px', borderRadius: 50,
                                background: isActive ? `${pulseColor || g.color}22` : 'rgba(0,0,0,.05)',
                                color: isActive ? (pulseColor || g.color) : 'var(--hs-muted)',
                                minWidth: 14, textAlign: 'center' }}>
                                {tab.count}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}

                {/* ── Emotional Safety Prompt (only for session-related tabs) ── */}
                {groupTab !== 'home' && (
                  <div style={{
                    padding: '14px 18px', borderRadius: 16,
                    background: 'linear-gradient(135deg, rgba(139,92,246,.06) 0%, rgba(46,204,142,.04) 50%, rgba(59,130,246,.04) 100%)',
                    border: '1px solid rgba(139,92,246,.14)',
                    display: 'flex', alignItems: 'center', gap: 12,
                    animation: 'cc-fade .5s ease .1s both',
                  }}>
                    <div style={{ width: 32, height: 32, borderRadius: 10, flexShrink: 0,
                      background: 'rgba(139,92,246,.1)', border: '1px solid rgba(139,92,246,.18)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>🕊️</div>
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#7C3AED', marginBottom: 2 }}>
                        Safe Space · Confidential · Supportive
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--hs-muted)', lineHeight: 1.5 }}>
                        Sessions are turn-based. One voice at a time. Listen deeply, respond gently.
                      </div>
                    </div>
                  </div>
                )}

                {/* ── Tab Content ── */}
                {groupTab === 'home' ? renderHome()
                  : groupTab === 'sessions' ? renderUpcomingSessions()
                  : groupTab === 'starting' ? renderStartingSoon()
                  : groupTab === 'livenow' ? renderLiveNow()
                  : renderMyBookings()}
              </>
            )}
          </div>

          {/* ── RIGHT: Rules Sidebar (UNCHANGED) ── */}
          {renderRulesSidebar(g)}

        </div>{/* end 3-column */}

        {/* ── MOBILE: bottom tab bar (visible ≤640px — UNCHANGED) ── */}
        <div className="sg-mobile-tab-bar">
          {[
            { key: 'members', icon: '👥', label: `Members`, count: g.memberCount || 0 },
            { key: 'rules',   icon: '📋', label: `Rules`,   count: (g.rules || []).length },
          ].map(({ key, icon, label, count }) => (
            <button key={key} onClick={() => setActiveSheet(key)}
              style={{
                flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                padding: '10px 0', borderRadius: 14, border: 'none', cursor: 'pointer',
                background: `${g.color}14`, border: `1px solid ${g.color}30`,
                color: g.color, fontSize: 13, fontWeight: 800,
                fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
              }}>
              <span>{icon}</span>
              {label}
              <span style={{ fontSize: 10, background: `${g.color}22`, padding: '2px 7px',
                borderRadius: 50, fontWeight: 700 }}>{count}</span>
            </button>
          ))}
        </div>

        {/* ── MOBILE: bottom sheet overlay (UNCHANGED) ── */}
        {activeSheet && (
          <>
            <div className="sg-sheet-overlay" onClick={() => setActiveSheet(null)} />
            <div className="sg-bottom-sheet">
              <div className="sg-sheet-handle" />
              {/* Sheet header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '16px 20px 12px', borderBottom: '1px solid rgba(255,255,255,.07)', flexShrink: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 32, height: 32, borderRadius: 10,
                    background: `${g.color}18`, border: `1px solid ${g.color}33`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15 }}>
                    {activeSheet === 'members' ? '👥' : '📋'}
                  </div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--hs-text)',
                      fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif' }}>
                      {activeSheet === 'members' ? 'Members' : 'Group Rules'}
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--hs-muted)' }}>
                      {activeSheet === 'members'
                        ? `${(g.memberCount || members.length || 0).toLocaleString()} total`
                        : `${(g.rules || []).length} rule${(g.rules || []).length !== 1 ? 's' : ''}`}
                    </div>
                  </div>
                </div>
                <button onClick={() => setActiveSheet(null)} style={{
                  background: 'rgba(0,0,0,.05)', border: '1px solid rgba(255,255,255,.1)',
                  borderRadius: 10, width: 32, height: 32, cursor: 'pointer',
                  color: 'var(--hs-muted)', fontSize: 16,
                  display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
              </div>

              {/* Sheet body */}
              <div className="sg-sheet-body">
                {activeSheet === 'members' ? (
                  <div style={{ padding: '8px 0' }}>
                    {/* Search bar */}
                    <div style={{ padding: '10px 16px 6px', position: 'relative' }}>
                      <span style={{ position: 'absolute', left: 28, top: '50%', transform: 'translateY(-25%)',
                        fontSize: 12, color: 'var(--hs-muted)', pointerEvents: 'none' }}>🔍</span>
                      <input className="cc-input" type="text" value={memberSearch}
                        onChange={e => setMemberSearch(e.target.value)}
                        placeholder="Search members…"
                        style={{ width: '100%', padding: '8px 12px 8px 32px', boxSizing: 'border-box',
                          background: 'rgba(0,0,0,.025)', border: '1.5px solid rgba(255,255,255,.09)',
                          borderRadius: 11, color: 'var(--hs-text)', fontSize: 13,
                          fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif', outline: 'none' }} />
                    </div>
                    {loadingMembers ? (
                      <div style={{ padding: '20px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {[...Array(6)].map((_, i) => (
                          <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                            <div className="sg-skeleton" style={{ width: 38, height: 38, borderRadius: 12, flexShrink: 0 }} />
                            <div style={{ flex: 1 }}>
                              <div className="sg-skeleton" style={{ height: 12, width: '55%', marginBottom: 6 }} />
                              <div className="sg-skeleton" style={{ height: 10, width: '35%' }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (filteredMembers.length === 0 ? (
                      <div style={{ padding: '36px 16px', textAlign: 'center', color: 'var(--hs-muted)', fontSize: 13 }}>
                        {memberSearch ? 'No members match your search' : 'No members yet'}
                      </div>
                    ) : (
                      filteredMembers.map((member, i) => {
                        const isMe    = member.username === username;
                        const displayN = member.displayName || member.username || 'Unknown';
                        return (
                          <div key={member.username || i} className="sg-member-row"
                            style={{ display: 'flex', alignItems: 'center', gap: 12,
                              padding: '10px 20px', background: isMe ? `${g.color}08` : 'transparent',
                              animationDelay: `${i * 0.03}s` }}>
                            <Avatar name={displayN} size={38} />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--hs-text)',
                                  fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
                                  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                                  maxWidth: 160 }}>{displayN}</span>
                                {isMe && (
                                  <span style={{ fontSize: 9, fontWeight: 800, color: g.color,
                                    background: `${g.color}18`, padding: '2px 7px', borderRadius: 50,
                                    border: `1px solid ${g.color}33` }}>You</span>
                                )}
                                {member.isCreator && (
                                  <span style={{ fontSize: 9, fontWeight: 800, color: '#D97706',
                                    background: 'rgba(217,119,6,.12)', padding: '2px 7px', borderRadius: 50,
                                    border: '1px solid rgba(217,119,6,.25)' }}>👑 Creator</span>
                                )}
                                {member.isModerator && !member.isCreator && (
                                  <span style={{ fontSize: 9, fontWeight: 800, color: '#2563EB',
                                    background: 'rgba(61,158,255,.12)', padding: '2px 7px', borderRadius: 50,
                                    border: '1px solid rgba(61,158,255,.25)' }}>🛡️ Mod</span>
                                )}
                              </div>
                              {member.joinedAt && (
                                <div style={{ fontSize: 11, color: 'var(--hs-muted)', marginTop: 2 }}>
                                  Joined {formatJoinDate(member.joinedAt)}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })
                    ))}
                  </div>
                ) : (
                  /* Rules sheet */
                  <div style={{ padding: '16px 20px' }}>
                    {(g.rules || []).length === 0 ? (
                      <div style={{ padding: '36px 0', textAlign: 'center', color: 'var(--hs-muted)', fontSize: 13 }}>
                        No rules set yet
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        {(g.rules || []).map((rule, i) => (
                          <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start',
                            animation: `cc-fade .4s ease ${i * 0.05}s both` }}>
                            <div style={{ width: 24, height: 24, borderRadius: 7, flexShrink: 0, marginTop: 1,
                              background: `${g.color}18`, border: `1px solid ${g.color}33`,
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              fontSize: 10, fontWeight: 800, color: g.color }}>{i + 1}</div>
                            <p style={{ fontSize: 14, color: 'var(--hs-mutedhi,#4A5166)',
                              lineHeight: 1.65, margin: 0 }}>{rule}</p>
                          </div>
                        ))}
                        <div style={{ marginTop: 8, padding: '12px 14px', borderRadius: 12,
                          background: `${g.color}0c`, border: `1px solid ${g.color}22` }}>
                          <div style={{ fontSize: 11, color: g.color, fontWeight: 600, lineHeight: 1.5 }}>
                            Violations may result in removal from this group. Be kind. 🌿
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    );
  };

  // ── Main render ───────────────────────────────────────────────────────────────
  return (
    <div style={{
      minHeight: '100vh', background: '#F5F2EC',
      fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
      color: 'var(--hs-text,#1C1E2A)',
    }}>
      {/* ── Top bar ── */}
      <div style={{
        position: 'sticky', top: 0, zIndex: 100,
        background: 'rgba(245,242,236,.96)', backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(0,0,0,.08)',
        padding: '0 24px', height: 60,
        boxShadow: '0 1px 0 rgba(0,0,0,.07), 0 4px 16px rgba(0,0,0,.05)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="cc-btn" onClick={view === 'group' ? (groupTab === 'live' ? handleLeaveSession : groupTab === 'entry' ? () => { setGroupTab('sessions'); setActiveSession(null); } : handleBack) : () => onNavigate('community')}
            style={{ background: 'rgba(0,0,0,.03)', border: '1px solid rgba(255,255,255,.09)',
              borderRadius: 10, cursor: 'pointer', color: 'var(--hs-mutedhi)',
              fontSize: 16, padding: '6px 10px', display: 'flex', alignItems: 'center' }}>←</button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {view === 'group' && activeGroup ? (
              <>
                <div style={{ width: 36, height: 36, borderRadius: 11, fontSize: 17,
                  background: `${activeGroup.color}1e`, border: `1px solid ${activeGroup.color}44`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{activeGroup.emoji}</div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 800, letterSpacing: '-.2px' }}>
                    {groupTab === 'live' && activeSession ? '● Live Session' : groupTab === 'entry' ? 'Joining Session…' : activeGroup.name}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--hs-muted)', textTransform: 'uppercase', letterSpacing: '.5px' }}>
                    {groupTab === 'live' && activeSession
                      ? `${(activeSession.speakers || []).length} in room · ${roomRole || 'speaker'}`
                      : groupTab === 'entry'
                      ? 'Choose how to join'
                      : `${(activeGroup.memberCount || 0).toLocaleString()} members`}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div style={{ width: 36, height: 36, borderRadius: 11,
                  background: 'linear-gradient(135deg,rgba(46,204,142,.18),rgba(139,92,246,.12))',
                  border: '1px solid rgba(46,204,142,.28)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17 }}>🤝</div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 800, letterSpacing: '-.2px' }}>Support Groups</div>
                  <div style={{ fontSize: 10, color: 'var(--hs-muted)', textTransform: 'uppercase', letterSpacing: '.5px' }}>
                    {groups.length} groups · {myGroups.length} joined
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {view === 'discover' && myGroups.length > 0 && (
            <div style={{ fontSize: 11, fontWeight: 700, color: '#2ECC8E',
              background: 'rgba(46,204,142,.08)', padding: '5px 12px',
              borderRadius: 50, border: '1px solid rgba(46,204,142,.2)',
              display: 'flex', alignItems: 'center', gap: 5 }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#2ECC8E',
                animation: 'cc-pulse 2s infinite' }} />
              {myGroups.length} joined
            </div>
          )}
          {view === 'discover' && (
            <button className="cc-btn" onClick={() => setShowCreate(true)} style={{
              background: 'rgba(46,204,142,.08)', border: '1px solid rgba(46,204,142,.2)',
              borderRadius: 10, padding: '6px 14px', cursor: 'pointer',
              color: '#2ECC8E', fontSize: 11, fontWeight: 800,
              fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
              display: 'flex', alignItems: 'center', gap: 5 }}>✦ New</button>
          )}
          {view === 'group' && activeGroup && (
            groupTab === 'live' && roomRole ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6,
                fontSize: 11, fontWeight: 700,
                color: roomRole === 'audience' ? '#7C3AED' : '#16A34A',
                background: roomRole === 'audience' ? 'rgba(139,92,246,.08)' : 'rgba(46,204,142,.08)',
                padding: '5px 12px', borderRadius: 50,
                border: `1px solid ${roomRole === 'audience' ? 'rgba(139,92,246,.2)' : 'rgba(46,204,142,.2)'}` }}>
                <span style={{ fontSize: 13 }}>{roomRole === 'audience' ? '👂' : '🎙️'}</span>
                {roomRole === 'audience' ? 'Audience' : 'Speaker'}
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6,
                fontSize: 11, fontWeight: 700,
                color: activeGroup.isMember ? '#2ECC8E' : 'var(--hs-muted)',
                background: activeGroup.isMember ? 'rgba(46,204,142,.08)' : 'rgba(0,0,0,.025)',
                padding: '5px 12px', borderRadius: 50,
                border: `1px solid ${activeGroup.isMember ? 'rgba(46,204,142,.2)' : 'rgba(0,0,0,.07)'}` }}>
                {activeGroup.isMember
                  ? <><div style={{ width: 6, height: 6, borderRadius: '50%', background: '#2ECC8E',
                      animation: 'cc-pulse 2s infinite' }} /> Member</>
                  : '🔒 Not joined'
                }
              </div>
            )
          )}
        </div>
      </div>

      {/* ── Content ── */}
      {view === 'discover' ? renderDiscover() : renderGroup()}

      {/* ── Moderation alert ── */}
      <ModerationAlert
        isOpen={!!modAlert} onClose={() => setModAlert(null)}
        severity={modAlert?.severity || 'medium'}
        reason={modAlert?.reason || ''}
        category={modAlert?.category || ''}
        isBanned={isBanned}
      />

      {/* ── Create Group modal ── */}
      {showCreate && (
        <CreateGroupModal username={username} onClose={() => setShowCreate(false)} onCreate={handleCreateGroup} />
      )}

      {/* ── Session Manager modal (creator only) ── */}
      {showSessionManager && (
        <SessionManagerModal
          mode={sessionManagerMode}
          session={editingSession}
          groupColor={activeGroup?.color}
          onClose={() => { setShowSessionManager(false); setEditingSession(null); }}
          onSave={(fields) => {
            if (sessionManagerMode === 'edit' && editingSession) {
              handleUpdateSessionTiming(editingSession.id, fields);
            } else {
              handleScheduleSession(fields);
            }
          }}
          onStartNow={handleStartSessionNow}
        />
      )}

      {/* ── Session Report Modal ── */}
      {showReport && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 950,
          background: 'rgba(28,30,42,.5)', backdropFilter: 'blur(12px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
          animation: 'sg-overlay-in .2s ease',
        }} onClick={() => setShowReport(false)}>
          <div onClick={e => e.stopPropagation()} style={{
            background: '#FAF7F2', border: '1px solid rgba(92,131,116,.2)',
            borderRadius: 28, maxWidth: 640, width: '100%',
            maxHeight: '90vh', overflowY: 'auto',
            boxShadow: '0 48px 120px rgba(0,0,0,.3), 0 0 0 1px rgba(92,131,116,.08)',
            animation: 'cc-up .35s cubic-bezier(.22,1,.36,1)',
          }}>
            {/* Header */}
            <div style={{ padding: '28px 30px 20px', borderBottom: '1px solid rgba(0,0,0,.06)',
              position: 'sticky', top: 0, background: '#FAF7F2', zIndex: 2, borderRadius: '28px 28px 0 0' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 14,
                      background: 'linear-gradient(135deg, rgba(92,131,116,.15), rgba(92,131,116,.08))',
                      border: '1px solid rgba(92,131,116,.2)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>📋</div>
                    <div>
                      <div style={{ fontSize: 10, fontWeight: 700, color: '#5C8374', textTransform: 'uppercase',
                        letterSpacing: '.8px' }}>Session Report</div>
                      {reportSession && (
                        <div style={{ fontSize: 11, color: '#9B7D6A', marginTop: 1 }}>
                          {formatSessionDate(reportSession.dateStr)} · {formatSessionTime(reportSession.startTime)}{reportSession.endTime ? ` – ${formatSessionTime(reportSession.endTime)}` : ' · Open-ended'}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <button onClick={() => setShowReport(false)} style={{
                  background: 'rgba(0,0,0,.04)', border: 'none', borderRadius: 10,
                  width: 34, height: 34, cursor: 'pointer', color: '#9B7D6A', fontSize: 16,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>✕</button>
              </div>
            </div>

            {/* Body */}
            <div style={{ padding: '24px 30px 32px' }}>
              {loadingReport ? (
                <div style={{ textAlign: 'center', padding: '48px 24px' }}>
                  <Spinner size={32} color="#5C8374" />
                  <div style={{ fontSize: 14, color: '#5C8374', marginTop: 16, fontWeight: 600,
                    fontFamily: '"Fraunces",Georgia,serif' }}>Generating session report…</div>
                  <div style={{ fontSize: 11, color: '#9B7D6A', marginTop: 6, lineHeight: 1.5 }}>
                    Our AI is analyzing the session transcript. This may take a moment.
                  </div>
                </div>
              ) : reportError ? (
                <div style={{ textAlign: 'center', padding: '40px 24px' }}>
                  <div style={{ fontSize: 36, marginBottom: 12 }}>⚠️</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#8B4040', marginBottom: 8 }}>{reportError}</div>
                  <button className="cc-btn" onClick={() => reportSession && handleViewReport(reportSession)} style={{
                    padding: '10px 22px', borderRadius: 12, border: 'none', cursor: 'pointer',
                    background: 'rgba(92,131,116,.1)', border: '1px solid rgba(92,131,116,.2)',
                    color: '#5C8374', fontSize: 12, fontWeight: 700,
                    fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif',
                  }}>↻ Try Again</button>
                </div>
              ) : reportData ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

                  {/* Title */}
                  <div>
                    <h2 style={{ fontSize: 22, fontWeight: 600, color: '#2D3B35', margin: '0 0 8px',
                      fontFamily: '"Fraunces",Georgia,serif', letterSpacing: '-.3px', lineHeight: 1.3 }}>
                      {reportData.title || 'Session Report'}
                    </h2>
                    {reportData.isAIGenerated && (
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px',
                        borderRadius: 50, background: 'rgba(92,131,116,.08)', border: '1px solid rgba(92,131,116,.15)',
                        fontSize: 9, fontWeight: 700, color: '#5C8374' }}>
                        ✨ AI-generated report
                      </div>
                    )}
                  </div>

                  {/* Summary */}
                  <div style={{ padding: '16px 20px', borderRadius: 18,
                    background: 'linear-gradient(135deg, rgba(92,131,116,.06), rgba(92,131,116,.02))',
                    border: '1px solid rgba(92,131,116,.12)' }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#5C8374', textTransform: 'uppercase',
                      letterSpacing: '.7px', marginBottom: 8 }}>Summary</div>
                    <p style={{ fontSize: 14, color: '#3D4F47', lineHeight: 1.75, margin: 0,
                      fontFamily: '"Plus Jakarta Sans","DM Sans",sans-serif' }}>
                      {reportData.summary}
                    </p>
                  </div>

                  {/* Emotional Tone */}
                  {reportData.emotionalTone && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 18px',
                      borderRadius: 14, background: 'rgba(196,160,90,.06)', border: '1px solid rgba(196,160,90,.15)' }}>
                      <span style={{ fontSize: 22 }}>🫧</span>
                      <div>
                        <div style={{ fontSize: 9, fontWeight: 700, color: '#9B7D6A', textTransform: 'uppercase',
                          letterSpacing: '.6px' }}>Emotional Tone</div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: '#7A5C2A', marginTop: 2 }}>
                          {reportData.emotionalTone}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Stats row */}
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    {[
                      { label: 'Speakers', value: reportData.speakerCount || 0, icon: '🎙️' },
                      { label: 'Messages', value: reportData.messageCount || 0, icon: '💬' },
                      { label: 'Reactions', value: reportData.totalReactions || 0, icon: '💚' },
                      { label: 'Duration', value: reportData.duration || '—', icon: '⏱' },
                    ].map(stat => (
                      <div key={stat.label} style={{ flex: 1, minWidth: 80, padding: '12px 14px',
                        borderRadius: 14, background: 'rgba(0,0,0,.02)', border: '1px solid rgba(0,0,0,.05)',
                        textAlign: 'center' }}>
                        <div style={{ fontSize: 18, marginBottom: 4 }}>{stat.icon}</div>
                        <div style={{ fontSize: 18, fontWeight: 800, color: '#2D3B35',
                          fontFamily: '"Fraunces",Georgia,serif' }}>{stat.value}</div>
                        <div style={{ fontSize: 9, color: '#9B7D6A', fontWeight: 600, textTransform: 'uppercase',
                          letterSpacing: '.5px' }}>{stat.label}</div>
                      </div>
                    ))}
                  </div>

                  {/* Minutes of Meeting */}
                  {reportData.minutesOfMeeting && reportData.minutesOfMeeting.length > 0 && (
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                        <div style={{ width: 28, height: 28, borderRadius: 9,
                          background: 'rgba(92,131,116,.1)', border: '1px solid rgba(92,131,116,.2)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>📝</div>
                        <span style={{ fontSize: 12, fontWeight: 700, color: '#3D4F47' }}>Minutes of Meeting</span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {reportData.minutesOfMeeting.map((item, i) => (
                          <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                            <div style={{ width: 22, height: 22, borderRadius: 7, flexShrink: 0, marginTop: 1,
                              background: 'rgba(92,131,116,.1)', border: '1px solid rgba(92,131,116,.18)',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              fontSize: 9, fontWeight: 800, color: '#5C8374' }}>{i + 1}</div>
                            <p style={{ fontSize: 13, color: '#4A5F55', lineHeight: 1.65, margin: 0 }}>{item}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Core Objectives */}
                  {reportData.coreObjectives && reportData.coreObjectives.length > 0 && (
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                        <div style={{ width: 28, height: 28, borderRadius: 9,
                          background: 'rgba(196,160,90,.1)', border: '1px solid rgba(196,160,90,.2)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>🎯</div>
                        <span style={{ fontSize: 12, fontWeight: 700, color: '#3D4F47' }}>Core Objectives</span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {reportData.coreObjectives.map((obj, i) => (
                          <div key={i} style={{ padding: '10px 14px', borderRadius: 12,
                            background: 'rgba(196,160,90,.05)', border: '1px solid rgba(196,160,90,.12)',
                            fontSize: 13, color: '#4A5F55', lineHeight: 1.6 }}>
                            {obj}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Topics & Themes */}
                  {reportData.topicsAndThemes && reportData.topicsAndThemes.length > 0 && (
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                        <div style={{ width: 28, height: 28, borderRadius: 9,
                          background: 'rgba(139,92,246,.08)', border: '1px solid rgba(139,92,246,.15)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>🧩</div>
                        <span style={{ fontSize: 12, fontWeight: 700, color: '#3D4F47' }}>Topics & Themes</span>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        {reportData.topicsAndThemes.map((theme, i) => (
                          <span key={i} style={{ padding: '7px 14px', borderRadius: 50,
                            background: 'rgba(139,92,246,.06)', border: '1px solid rgba(139,92,246,.15)',
                            fontSize: 12, fontWeight: 600, color: '#6B4BA6' }}>
                            {theme}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Key Insights */}
                  {reportData.keyInsights && reportData.keyInsights.length > 0 && (
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                        <div style={{ width: 28, height: 28, borderRadius: 9,
                          background: 'rgba(46,204,142,.08)', border: '1px solid rgba(46,204,142,.18)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>💡</div>
                        <span style={{ fontSize: 12, fontWeight: 700, color: '#3D4F47' }}>Key Insights</span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {reportData.keyInsights.map((insight, i) => (
                          <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start',
                            padding: '10px 14px', borderRadius: 12,
                            background: 'rgba(46,204,142,.04)', border: '1px solid rgba(46,204,142,.1)' }}>
                            <span style={{ fontSize: 14, flexShrink: 0, marginTop: 1 }}>✦</span>
                            <p style={{ fontSize: 13, color: '#3D5247', lineHeight: 1.6, margin: 0 }}>{insight}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Community Engagement */}
                  {reportData.communityEngagement && (
                    <div style={{ padding: '14px 18px', borderRadius: 14,
                      background: 'rgba(0,0,0,.02)', border: '1px solid rgba(0,0,0,.06)' }}>
                      <div style={{ fontSize: 10, fontWeight: 700, color: '#9B7D6A', textTransform: 'uppercase',
                        letterSpacing: '.6px', marginBottom: 6 }}>Community Engagement</div>
                      <p style={{ fontSize: 13, color: '#4A5F55', lineHeight: 1.6, margin: 0 }}>
                        {reportData.communityEngagement}
                      </p>
                    </div>
                  )}

                  {/* Recommendations */}
                  {reportData.recommendations && reportData.recommendations.length > 0 && (
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                        <div style={{ width: 28, height: 28, borderRadius: 9,
                          background: 'rgba(59,130,246,.08)', border: '1px solid rgba(59,130,246,.15)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>🌱</div>
                        <span style={{ fontSize: 12, fontWeight: 700, color: '#3D4F47' }}>Recommendations</span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {reportData.recommendations.map((rec, i) => (
                          <div key={i} style={{ padding: '10px 14px', borderRadius: 12,
                            background: 'rgba(59,130,246,.04)', border: '1px solid rgba(59,130,246,.1)',
                            fontSize: 13, color: '#3D4F47', lineHeight: 1.6 }}>
                            {rec}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Speakers list */}
                  {reportData.speakerNames && reportData.speakerNames.length > 0 && (
                    <div style={{ paddingTop: 12, borderTop: '1px solid rgba(0,0,0,.06)' }}>
                      <div style={{ fontSize: 10, fontWeight: 700, color: '#9B7D6A', textTransform: 'uppercase',
                        letterSpacing: '.6px', marginBottom: 8 }}>Participants</div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {reportData.speakerNames.map((name, i) => (
                          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6,
                            padding: '5px 12px', borderRadius: 50,
                            background: 'rgba(0,0,0,.03)', border: '1px solid rgba(0,0,0,.06)' }}>
                            <Avatar name={name} size={20} />
                            <span style={{ fontSize: 11, fontWeight: 600, color: '#4A5F55' }}>{name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Footer note */}
                  <div style={{ padding: '12px 16px', borderRadius: 12,
                    background: 'rgba(92,131,116,.04)', border: '1px solid rgba(92,131,116,.1)',
                    fontSize: 10, color: '#9B7D6A', lineHeight: 1.55, textAlign: 'center', fontStyle: 'italic' }}>
                    This report was {reportData.isAIGenerated ? 'generated by AI analysis' : 'compiled from session data'}
                    {reportData.generatedAt ? ` on ${new Date(reportData.generatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}` : ''}.
                    All participant names are anonymized. Content is confidential.
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SupportGroups;