import React, {
  useState, useEffect, useRef, useCallback, useContext, createContext, useMemo,
} from 'react';
import {
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Area, AreaChart,
} from 'recharts';
import { useTheme as useSharedTheme, useDesignTokens as useSharedTh } from './DesignSystem';

// ─── Constants ────────────────────────────────────────────────────────────────
const JOURNAL_SAVE_KEY  = 'hs_journal_last_saved';
const LAYOUT_STORE_KEY  = 'hs_bento_layout_v3';
const THEME_STORE_KEY   = 'hs_theme_pref';
const SIDEBAR_STORE_KEY = 'hs_sidebar_collapsed';
const WELL_SCORE_KEY    = 'hs_well_score_prev';   // persists last-session score for delta

// ─── Font injection — now handled by DesignSystem.js ───────────────────────────

// ─── Global CSS ───────────────────────────────────────────────────────────────
if (!document.head.querySelector('[data-hs5]')) {
  const s = document.createElement('style');
  s.dataset.hs5 = '1';
  s.textContent = `
    *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}

    /* ── Theme CSS variables — now defined in DesignSystem.js ── */

    /* ── Transitions ── */
    body { transition: background .35s ease, color .35s ease; }

    /* ── Keyframes ── */
    @keyframes hs5-up     { from{opacity:0;transform:translateY(26px) scale(.97)} to{opacity:1;transform:none} }
    @keyframes hs5-in     { from{opacity:0;transform:translateX(-16px)} to{opacity:1;transform:none} }
    @keyframes hs5-out    { from{opacity:1;transform:none} to{opacity:0;transform:translateX(24px) scale(.98)} }
    @keyframes hs5-modal  { from{opacity:0;transform:scale(.9) translateY(18px)} to{opacity:1;transform:none} }
    @keyframes hs5-ring   { from{stroke-dashoffset:283} }
    @keyframes hs5-glow   { 0%,100%{box-shadow:0 0 18px rgba(0,229,160,.22),0 0 50px rgba(0,229,160,.07)} 50%{box-shadow:0 0 36px rgba(0,229,160,.42),0 0 80px rgba(0,229,160,.14)} }
    @keyframes hs5-pulse  { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.5;transform:scale(1.2)} }
    @keyframes hs5-float  { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-7px)} }
    @keyframes hs5-ripple { 0%{transform:scale(0);opacity:.45} 100%{transform:scale(4.5);opacity:0} }
    @keyframes hs5-confetti{0%{transform:translateY(0)rotate(0);opacity:1}100%{transform:translateY(-150px)rotate(720deg);opacity:0}}
    @keyframes hs5-shimmer{ 0%{background-position:-400px 0} 100%{background-position:400px 0} }
    @keyframes hs5-slide-in  { from{opacity:0;transform:translateY(18px)} to{opacity:1;transform:none} }
    @keyframes hs5-sun-in { from{opacity:0;transform:rotate(-90deg) scale(.6)} to{opacity:1;transform:none} }
    @keyframes hs5-moon-in{ from{opacity:0;transform:rotate(90deg) scale(.6)} to{opacity:1;transform:none} }
    @keyframes hs5-haptic  { 0%{transform:scale(1)} 18%{transform:scale(.91) translateY(2px)} 45%{transform:scale(1.04) translateY(-1px)} 70%{transform:scale(.98)} 100%{transform:scale(1)} }
    @keyframes hs5-haptic-glow { 0%{box-shadow:0 0 0 0 rgba(0,229,160,.0)} 30%{box-shadow:0 0 0 6px rgba(0,229,160,.18)} 100%{box-shadow:0 0 0 0 rgba(0,229,160,.0)} }
    @keyframes hs5-mesh1   { 0%{transform:translate(0%,0%) scale(1)}   33%{transform:translate(8%,-6%) scale(1.1)}  66%{transform:translate(-5%,8%) scale(.95)} 100%{transform:translate(0%,0%) scale(1)} }
    @keyframes hs5-mesh2   { 0%{transform:translate(0%,0%) scale(1)}   33%{transform:translate(-9%,7%) scale(.92)} 66%{transform:translate(6%,-5%) scale(1.08)} 100%{transform:translate(0%,0%) scale(1)} }
    @keyframes hs5-mesh3   { 0%{transform:translate(0%,0%) scale(1)}   50%{transform:translate(5%,5%) scale(1.12)}  100%{transform:translate(0%,0%) scale(1)} }
    @keyframes hs5-spin    { to{transform:rotate(360deg)} }
    @keyframes hs5-spark   { from{stroke-dashoffset:1} to{stroke-dashoffset:0} }

    /* ── Haptic press ── */
    .hs5-haptic-press:active { animation: hs5-haptic .35s cubic-bezier(.34,1.56,.64,1) forwards !important; }
    .hs5-haptic-press { transition: transform .18s cubic-bezier(.34,1.56,.64,1), box-shadow .18s ease !important; }
    .hs5-haptic-press:hover { transform: translateY(-2px) scale(1.015) !important; }

    /* ── Card ── */
    .hs5-card{animation:hs5-up .6s cubic-bezier(.22,1,.36,1) both;transform-style:preserve-3d;
      transition:background .35s ease, border-color .35s ease, box-shadow .35s ease;}
    .hs5-card:nth-child(1){animation-delay:.05s}.hs5-card:nth-child(2){animation-delay:.11s}
    .hs5-card:nth-child(3){animation-delay:.17s}.hs5-card:nth-child(4){animation-delay:.23s}
    .hs5-card:nth-child(5){animation-delay:.29s}.hs5-card:nth-child(6){animation-delay:.35s}
    .hs5-card:nth-child(7){animation-delay:.41s}.hs5-card:nth-child(8){animation-delay:.47s}

    /* ── Drag-drop ── */
    .hs5-dragging    { opacity:.45; transform:scale(.97) rotate(1deg)!important; cursor:grabbing!important; }
    .hs5-drag-over   { outline:2px dashed var(--hs-accent)!important; outline-offset:3px; background:rgba(0,229,160,.06)!important; }
    .hs5-drag-handle { cursor:grab; opacity:.4; transition:opacity .15s; }
    .hs5-drag-handle:hover { opacity:1; }

    /* ── Mood buttons ── */
    .hs5-mood{transition:transform .24s cubic-bezier(.34,1.56,.64,1),box-shadow .24s ease!important;}
    .hs5-mood:hover{transform:translateY(-10px) scale(1.1) rotateX(-8deg)!important;}
    .hs5-mood:active{transform:scale(.92) rotateX(5deg)!important;}

    /* ── Nav ── */
    .hs5-nav{transition:all .18s ease;position:relative;}
    .hs5-nav::before{content:'';position:absolute;left:0;top:50%;transform:translateY(-50%);width:3px;height:0;background:var(--hs-accent);border-radius:0 3px 3px 0;transition:height .22s cubic-bezier(.34,1.56,.64,1);}
    .hs5-nav:hover::before,.hs5-nav.active::before{height:58%;}
    .hs5-nav:hover{background:rgba(128,128,128,.1)!important;transform:translateX(3px);}
    .hs5-nav.active{background:rgba(0,229,160,.12)!important;color:var(--hs-accent)!important;}

    /* ── Buttons ── */
    .hs5-btn{transition:all .2s cubic-bezier(.34,1.56,.64,1);position:relative;overflow:hidden;}
    .hs5-btn:hover{transform:translateY(-3px) scale(1.02);}
    .hs5-btn:active{transform:scale(.95);}

    /* ── Day orbs ── */
    .hs5-day{cursor:pointer;}
    .hs5-orb{transition:transform .26s cubic-bezier(.34,1.56,.64,1),box-shadow .26s;}
    .hs5-day:hover .hs5-orb{transform:scale(1.22) translateY(-5px);}

    /* ── Skeleton ── */
    .hs5-skel{
      background:linear-gradient(90deg,var(--hs-shimmer1) 25%,var(--hs-shimmer2) 50%,var(--hs-shimmer1) 75%);
      background-size:800px 100%;
      animation:hs5-shimmer 1.6s ease-in-out infinite;
      border-radius:10px;
    }

    /* ── Topic chips ── */
    .hs5-topic{transition:all .16s ease;}
    .hs5-topic:hover{transform:translateY(-2px) scale(1.05);}

    /* ── Page exit ── */
    .hs5-page-exit{animation:hs5-out .28s cubic-bezier(.4,0,1,1) forwards;}

    ::-webkit-scrollbar{width:3px;}
    ::-webkit-scrollbar-thumb{background:rgba(0,229,160,.2);border-radius:3px;}
  `;
  document.head.appendChild(s);
}

// ─── Theme context ────────────────────────────────────────────────────────────
// ThemeCtx — now provided by DesignSystem.js
const ThemeCtx = useSharedTheme; // backward compat alias
const useTheme = useSharedTheme;

// ─── Token getter (reactive to theme) ────────────────────────────────────────
const useTh = () => {
  const { isDark } = useTheme();
  return useMemo(() => ({
    bg:       'var(--hs-bg)',
    sidebar:  'var(--hs-sidebar)',
    card:     'var(--hs-card)',
    border:   'var(--hs-border)',
    text:     'var(--hs-text)',
    muted:    'var(--hs-muted)',
    mutedHi:  'var(--hs-mutedhi)',
    accent:   'var(--hs-accent)',
    accentDk: 'var(--hs-accentdk)',
    blue:     'var(--hs-blue)',
    rose:     'var(--hs-rose)',
    gold:     'var(--hs-gold)',
    violet:   'var(--hs-violet)',
    teal:     'var(--hs-teal)',
    tipBg:    'var(--hs-tip-bg)',
    modalBg:  'var(--hs-modal-bg)',
    overlay:  'var(--hs-overlay)',
    topbar:   'var(--hs-topbar)',
    // Raw resolved values for canvas / SVG that can't use CSS vars
    accentRaw:  isDark ? '#00e5a0' : '#009e6d',
    blueRaw:    isDark ? '#3d9eff' : '#1a7fd4',
    roseRaw:    isDark ? '#ff6b8a' : '#d63060',
    goldRaw:    isDark ? '#ffd060' : '#b87d00',
    violetRaw:  isDark ? '#b16fff' : '#7c3fc4',
    tealRaw:    isDark ? '#00d4e0' : '#0099a8',
    textRaw:    isDark ? '#e8f2ec' : '#0f2018',
    mutedRaw:   isDark ? 'rgba(232,242,236,.42)' : 'rgba(15,32,24,.44)',
    isDark,
    body:    '"Cabinet Grotesk","Segoe UI",sans-serif',
    display: '"Zodiak","Cabinet Grotesk",serif',
    mono:    '"JetBrains Mono",monospace',
  }), [isDark]);
};

// ─── Ripple ───────────────────────────────────────────────────────────────────
const useRipple = () => useCallback((e) => {
  const btn = e.currentTarget;
  const r = document.createElement('span');
  const rect = btn.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height) * 2;
  Object.assign(r.style, {
    position:'absolute', borderRadius:'50%', pointerEvents:'none', zIndex:999,
    width:size+'px', height:size+'px',
    left:(e.clientX-rect.left-size/2)+'px', top:(e.clientY-rect.top-size/2)+'px',
    background:'rgba(255,255,255,.18)',
    animation:'hs5-ripple .6s ease-out forwards',
  });
  btn.appendChild(r);
  setTimeout(() => r.remove(), 650);
}, []);

// ─── Confetti ─────────────────────────────────────────────────────────────────
const confettiBurst = (x, y, colors) => {
  for (let i = 0; i < 20; i++) {
    const el = document.createElement('div');
    const angle = (i / 20) * 360;
    const dist  = 55 + Math.random() * 75;
    const tx    = Math.cos(angle * Math.PI / 180) * dist;
    const ty    = Math.sin(angle * Math.PI / 180) * dist - 60;
    Object.assign(el.style, {
      position:'fixed', left:x+'px', top:y+'px', width:'7px', height:'7px',
      borderRadius: Math.random()>.5?'50%':'2px',
      background: colors[i % colors.length], pointerEvents:'none', zIndex:9999,
      transition: `transform ${.5+Math.random()*.4}s cubic-bezier(.2,.8,.4,1), opacity ${.4+Math.random()*.4}s ease`,
    });
    document.body.appendChild(el);
    requestAnimationFrame(() => {
      el.style.transform = `translate(${tx}px,${ty}px) rotate(720deg)`;
      el.style.opacity = '0';
    });
    setTimeout(() => el.remove(), 1100);
  }
};

// ─── Particle Canvas ──────────────────────────────────────────────────────────
const ParticleCanvas = () => {
  const ref = useRef(null);
  const { isDark } = useTheme();
  useEffect(() => {
    const cv = ref.current, ctx = cv.getContext('2d');
    let W = cv.width = window.innerWidth, H = cv.height = window.innerHeight;
    const pts = Array.from({length:40}, () => ({
      x:Math.random()*W, y:Math.random()*H,
      r:Math.random()*1.3+.3, dx:(Math.random()-.5)*.2, dy:(Math.random()-.5)*.2,
      o:Math.random()*.22+.03,
    }));
    let raf;
    const col = isDark ? '0,229,160' : '0,158,109';
    const draw = () => {
      ctx.clearRect(0,0,W,H);
      pts.forEach(p => {
        p.x+=p.dx; p.y+=p.dy;
        if(p.x<0)p.x=W; if(p.x>W)p.x=0; if(p.y<0)p.y=H; if(p.y>H)p.y=0;
        ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
        ctx.fillStyle=`rgba(${col},${p.o})`; ctx.fill();
      });
      pts.forEach((a,i) => pts.slice(i+1).forEach(b => {
        const d = Math.hypot(a.x-b.x, a.y-b.y);
        if(d<80){ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=`rgba(${col},${.04*(1-d/80)})`;ctx.lineWidth=.5;ctx.stroke();}
      }));
      raf = requestAnimationFrame(draw);
    };
    draw();
    const resize=()=>{W=cv.width=window.innerWidth;H=cv.height=window.innerHeight;};
    window.addEventListener('resize',resize);
    return()=>{cancelAnimationFrame(raf);window.removeEventListener('resize',resize);};
  }, [isDark]);
  return <canvas ref={ref} style={{position:'fixed',inset:0,pointerEvents:'none',zIndex:0,opacity:isDark?1:.45}}/>;
};

// ─── Animated Gradient Mesh Background ───────────────────────────────────────
const GradientMesh = () => {
  const ref = useRef(null);
  const { isDark } = useTheme();

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv.getContext('2d');
    let W = cv.width  = window.innerWidth;
    let H = cv.height = window.innerHeight;
    let raf;
    let t = 0;

    // 6 mesh points — each has a color, base position and orbit params
    const pts = isDark ? [
      { cx:.15, cy:.18, r:580, col:[0,229,160],    a:.07,  ox:.10, oy:.08, spd:.00038, ph:0      },
      { cx:.80, cy:.12, r:500, col:[61,158,255],   a:.055, ox:.08, oy:.12, spd:.00045, ph:1.3    },
      { cx:.50, cy:.60, r:550, col:[177,111,255],  a:.045, ox:.12, oy:.07, spd:.00032, ph:2.7    },
      { cx:.05, cy:.78, r:480, col:[0,212,224],    a:.04,  ox:.09, oy:.10, spd:.00041, ph:0.8    },
      { cx:.88, cy:.82, r:520, col:[255,107,138],  a:.035, ox:.07, oy:.09, spd:.00036, ph:4.2    },
      { cx:.40, cy:.10, r:420, col:[255,208,96],   a:.03,  ox:.11, oy:.06, spd:.00050, ph:5.1    },
    ] : [
      { cx:.15, cy:.18, r:580, col:[0,158,109],    a:.055, ox:.10, oy:.08, spd:.00038, ph:0      },
      { cx:.80, cy:.12, r:500, col:[26,127,212],   a:.045, ox:.08, oy:.12, spd:.00045, ph:1.3    },
      { cx:.50, cy:.60, r:550, col:[124,63,196],   a:.035, ox:.12, oy:.07, spd:.00032, ph:2.7    },
      { cx:.05, cy:.78, r:480, col:[0,153,168],    a:.03,  ox:.09, oy:.10, spd:.00041, ph:0.8    },
      { cx:.88, cy:.82, r:520, col:[214,48,96],    a:.025, ox:.07, oy:.09, spd:.00036, ph:4.2    },
      { cx:.40, cy:.10, r:420, col:[184,125,0],    a:.022, ox:.11, oy:.06, spd:.00050, ph:5.1    },
    ];

    const draw = () => {
      t++;
      ctx.clearRect(0, 0, W, H);
      pts.forEach(p => {
        const ang = t * p.spd + p.ph;
        const px  = (p.cx + Math.sin(ang) * p.ox) * W;
        const py  = (p.cy + Math.cos(ang * .7) * p.oy) * H;
        const gr  = ctx.createRadialGradient(px, py, 0, px, py, p.r);
        const [r,g,b] = p.col;
        gr.addColorStop(0,   `rgba(${r},${g},${b},${p.a})`);
        gr.addColorStop(.5,  `rgba(${r},${g},${b},${p.a * .4})`);
        gr.addColorStop(1,   `rgba(${r},${g},${b},0)`);
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.ellipse(px, py, p.r, p.r * .75, ang * .2, 0, Math.PI * 2);
        ctx.fill();
      });
      raf = requestAnimationFrame(draw);
    };
    draw();

    const resize = () => { W = cv.width = window.innerWidth; H = cv.height = window.innerHeight; };
    window.addEventListener('resize', resize);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, [isDark]);

  return (
    <>
      <canvas ref={ref} style={{position:'fixed',inset:0,pointerEvents:'none',zIndex:0,opacity:isDark?1:.65}}/>
      {/* Noise texture overlay */}
      <svg style={{position:'fixed',inset:0,width:'100%',height:'100%',pointerEvents:'none',zIndex:0,opacity:isDark?.032:.018}}>
        <filter id="nm"><feTurbulence type="fractalNoise" baseFrequency=".72" numOctaves="4" stitchTiles="stitch"/></filter>
        <rect width="100%" height="100%" filter="url(#nm)"/>
      </svg>
    </>
  );
};

// ─── Theme Toggle Button ──────────────────────────────────────────────────────
const ThemeToggle = ({ collapsed }) => {
  const { isDark, toggle } = useTheme();
  const th = useTh();
  return (
    <button onClick={toggle} title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      style={{
        display:'flex', alignItems:'center', gap:collapsed?0:10, padding: collapsed?'10px':'10px 14px',
        borderRadius:12, background:'transparent', border:`1px solid ${th.border}`,
        cursor:'pointer', width:'100%', justifyContent: collapsed ? 'center' : 'flex-start',
        transition:'all .2s ease', color: th.text, fontFamily: th.body,
      }}>
      <span key={isDark?'sun':'moon'} style={{fontSize:16, animation: isDark?'hs5-sun-in .3s ease':'hs5-moon-in .3s ease', display:'block'}}>
        {isDark ? '☀️' : '🌙'}
      </span>
      {!collapsed && <span style={{fontSize:13, fontWeight:600, color: th.mutedHi}}>{isDark ? 'Light mode' : 'Dark mode'}</span>}
    </button>
  );
};

// ─── 3D Glow Card ─────────────────────────────────────────────────────────────
const GlowCard = ({ children, style={}, className='', intensity=9, onClick, glow, isDragging, isDragOver }) => {
  const ref  = useRef(null);
  const raf  = useRef(null);
  const { isDark } = useTheme();
  const onMove = useCallback((e) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width  - .5;
    const y = (e.clientY - rect.top)  / rect.height - .5;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      if (!ref.current) return;
      const hx=(x+.5)*100, hy=(y+.5)*100;
      const lo = isDark ? '255,255,255' : '0,0,0';
      ref.current.style.transform  = `perspective(1000px) rotateY(${x*intensity}deg) rotateX(${-y*intensity}deg) translateZ(8px)`;
      ref.current.style.transition = 'transform .07s linear';
      ref.current.style.background = `radial-gradient(ellipse at ${hx}% ${hy}%, rgba(${lo},${isDark?.085:.05}) 0%, rgba(${lo},${isDark?.03:.015}) 55%, transparent 100%)`;
      if (glow) ref.current.style.boxShadow = `0 24px 60px rgba(0,0,0,.3), 0 0 30px ${glow}`;
    });
  }, [intensity, glow, isDark]);
  const onLeave = useCallback(() => {
    if (!ref.current) return;
    ref.current.style.transition = 'transform .6s cubic-bezier(.4,0,.2,1), background .4s, box-shadow .4s';
    ref.current.style.transform  = 'none';
    ref.current.style.background = 'var(--hs-card)';
    ref.current.style.boxShadow  = '0 4px 24px rgba(0,0,0,.18)';
  }, []);
  return (
    <div ref={ref} className={`hs5-card ${className} ${isDragging?'hs5-dragging':''} ${isDragOver?'hs5-drag-over':''}`}
      onMouseMove={onMove} onMouseLeave={onLeave} onClick={onClick}
      style={{
        background:'var(--hs-card)', border:'1px solid var(--hs-border)', borderRadius:20,
        overflow:'hidden', position:'relative', cursor:onClick?'pointer':'default',
        boxShadow:'0 4px 24px rgba(0,0,0,.18)', transformStyle:'preserve-3d', ...style,
      }}>
      <div style={{position:'absolute',top:0,left:'8%',right:'8%',height:1,
        background:`linear-gradient(90deg,transparent,rgba(${isDark?'255,255,255':'0,0,0'},.12),transparent)`,
        pointerEvents:'none',zIndex:10}}/>
      {children}
    </div>
  );
};

// ─── Skeleton Card ────────────────────────────────────────────────────────────
const SKEL_WIDTHS = [62, 78, 91, 68, 85, 73, 95, 80];
const SkeletonCard = ({ height = 180, lines = 3 }) => (
  <div style={{background:'var(--hs-card)',border:'1px solid var(--hs-border)',borderRadius:20,padding:'24px',overflow:'hidden',boxShadow:'0 4px 24px rgba(0,0,0,.1)'}}>
    <div className="hs5-skel" style={{height:16,width:'55%',marginBottom:20}}/>
    <div className="hs5-skel" style={{height:10,width:'80%',marginBottom:10}}/>
    {Array.from({length:lines-1}).map((_,i)=>(
      <div key={i} className="hs5-skel" style={{height:10,width:`${SKEL_WIDTHS[i % SKEL_WIDTHS.length]}%`,marginBottom:10}}/>
    ))}
    <div className="hs5-skel" style={{height:height-80,marginTop:16,borderRadius:12}}/>
  </div>
);

const SkeletonStats = () => (
  <div style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:14,marginBottom:26}}>
    {Array.from({length:5}).map((_,i)=>(
      <div key={i} style={{background:'var(--hs-card)',border:'1px solid var(--hs-border)',borderRadius:20,padding:'18px 20px'}}>
        <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:14}}>
          <div className="hs5-skel" style={{width:40,height:40,borderRadius:11}}/>
          <div className="hs5-skel" style={{width:36,height:36,borderRadius:'50%'}}/>
        </div>
        <div className="hs5-skel" style={{height:26,width:'55%',marginBottom:8}}/>
        <div className="hs5-skel" style={{height:10,width:'70%'}}/>
      </div>
    ))}
  </div>
);

// ─── Slot Counter ─────────────────────────────────────────────────────────────
const SlotCounter = ({ value, suffix='', decimals=0 }) => {
  const [cur, setCur] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    const target = parseFloat(value)||0, start = prev.current;
    prev.current = target;
    let t0 = null;
    const step = t => {
      if(!t0) t0=t;
      const p=Math.min((t-t0)/1100,1), e=1-Math.pow(1-p,4);
      setCur(+(start+(target-start)*e).toFixed(decimals));
      if(p<1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [value, decimals]);
  return <span>{decimals>0?cur.toFixed(decimals):Math.round(cur)}{suffix}</span>;
};

// ─── Live Clock ───────────────────────────────────────────────────────────────
const LiveClock = () => {
  const [t, setT] = useState(new Date());
  const th = useTh();
  useEffect(() => { const id=setInterval(()=>setT(new Date()),1000); return()=>clearInterval(id); }, []);
  const h=String(t.getHours()).padStart(2,'0'), m=String(t.getMinutes()).padStart(2,'0'), s=String(t.getSeconds()).padStart(2,'0');
  return (
    <div style={{fontFamily:th.mono,lineHeight:1,userSelect:'none'}}>
      <span style={{fontSize:20,fontWeight:500,color:th.text,letterSpacing:'.04em'}}>{h}:{m}</span>
      <span style={{fontSize:12,color:th.muted,marginLeft:3}}>{s}</span>
    </div>
  );
};

// ─── Wellness Ring ────────────────────────────────────────────────────────────
const WellnessRing = ({ score, baselineLow, baselineHigh }) => {
  const th = useTh();
  const r=44, circ=2*Math.PI*r, offset=circ*(1-score/100);
  const col = score>=70?th.accentRaw:score>=40?th.goldRaw:th.roseRaw;

  // Baseline band arc — rendered behind the score arc as a wider, translucent track
  let baselineArc = null;
  if (baselineLow != null && baselineHigh != null) {
    const loOff  = circ * (1 - Math.min(baselineHigh,100) / 100);
    const hiOff  = circ * (1 - Math.max(baselineLow, 0)  / 100);
    const arcLen = hiOff - loOff;
    baselineArc = (
      <circle cx="54" cy="54" r={r} fill="none"
        stroke={th.isDark?'rgba(255,255,255,.13)':'rgba(0,0,0,.1)'} strokeWidth="13"
        strokeDasharray={`${arcLen} ${circ-arcLen}`}
        strokeDashoffset={loOff}
        strokeLinecap="butt"
        transform="rotate(-90 54 54)"
        style={{transition:'stroke-dashoffset 1.4s ease'}}
      />
    );
  }

  return (
    <div style={{position:'relative',width:116,height:116,flexShrink:0}}>
      <div style={{position:'absolute',inset:-12,borderRadius:'50%',background:`radial-gradient(circle,${col}1a,transparent 70%)`,animation:'hs5-float 4s ease-in-out infinite'}}/>
      <svg width="116" height="116" viewBox="0 0 108 108" style={{position:'relative',zIndex:1}}>
        <defs>
          <filter id="wglow"><feGaussianBlur stdDeviation="3.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
          <linearGradient id="wgrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={col}/><stop offset="100%" stopColor={col} stopOpacity=".5"/>
          </linearGradient>
        </defs>
        {/* Outer track */}
        <circle cx="54" cy="54" r={r} fill="none" stroke={th.isDark?'rgba(255,255,255,.05)':'rgba(0,0,0,.07)'} strokeWidth="9"/>
        {/* Baseline band — sits behind score arc */}
        {baselineArc}
        {/* Score arc */}
        <circle cx="54" cy="54" r={r} fill="none" stroke="url(#wgrad)" strokeWidth="9"
          strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round" transform="rotate(-90 54 54)" filter="url(#wglow)"
          style={{transition:'stroke-dashoffset 1.8s cubic-bezier(.4,0,.2,1)',animation:'hs5-ring 1.8s ease both'}}/>
        <text x="54" y="48" textAnchor="middle" fill={th.textRaw} fontSize="21" fontWeight="700" fontFamily="Cabinet Grotesk">{score}</text>
        <text x="54" y="62" textAnchor="middle" fill={th.mutedRaw} fontSize="9" fontFamily="Cabinet Grotesk" letterSpacing="1.5">/ 100</text>
      </svg>
    </div>
  );
};

// ─── Mini Ring ────────────────────────────────────────────────────────────────
const MiniRing = ({ pct, color }) => {
  const th = useTh();
  const r=14, circ=2*Math.PI*r;
  return (
    <svg width="36" height="36" viewBox="0 0 36 36" style={{flexShrink:0}}>
      <circle cx="18" cy="18" r={r} fill="none" stroke={th.isDark?'rgba(255,255,255,.06)':'rgba(0,0,0,.08)'} strokeWidth="3.5"/>
      <circle cx="18" cy="18" r={r} fill="none" stroke={color} strokeWidth="3.5"
        strokeDasharray={circ} strokeDashoffset={circ*(1-pct/100)} strokeLinecap="round" transform="rotate(-90 18 18)"
        style={{transition:'stroke-dashoffset 1.2s cubic-bezier(.4,0,.2,1)'}}/>
    </svg>
  );
};

// ─── Haptic feedback hook ─────────────────────────────────────────────────────
const useHaptic = () => useCallback((e, strength = 'medium') => {
  // 1. Visual: inject a quick scale-crush keyframe on the element
  const el = e?.currentTarget;
  if (el) {
    el.style.animation = 'none';
    // Force reflow
    void el.offsetHeight;
    el.style.animation = 'hs5-haptic .35s cubic-bezier(.34,1.56,.64,1) forwards';
    setTimeout(() => { if (el) el.style.animation = ''; }, 380);

    // 2. Ring flash
    const ring = document.createElement('div');
    const rect = el.getBoundingClientRect();
    Object.assign(ring.style, {
      position: 'fixed',
      left: rect.left + 'px', top: rect.top + 'px',
      width: rect.width + 'px', height: rect.height + 'px',
      borderRadius: getComputedStyle(el).borderRadius || '12px',
      border: '2px solid rgba(0,229,160,.55)',
      pointerEvents: 'none', zIndex: 9998,
      animation: 'hs5-haptic-glow .5s ease-out forwards',
    });
    document.body.appendChild(ring);
    setTimeout(() => ring.remove(), 520);
  }

  // 3. Device vibration (mobile)
  if (navigator.vibrate) {
    const patterns = { light: [8], medium: [15], heavy: [20, 10, 20] };
    navigator.vibrate(patterns[strength] || [15]);
  }
}, []);

// ─── Sparkline ────────────────────────────────────────────────────────────────
const Sparkline = ({ data = [], color = '#00e5a0', height = 32, width = 80 }) => {
  if (!data || data.length < 2) return (
    <div style={{height,width,display:'flex',alignItems:'center',justifyContent:'center'}}>
      <span style={{fontSize:9,color:'rgba(255,255,255,.18)',fontStyle:'italic'}}>no data</span>
    </div>
  );
  const vals  = data.map(v => parseFloat(v) || 0);
  const min   = Math.min(...vals);
  const max   = Math.max(...vals);
  const range = max - min || 1;
  const pad   = 3;
  const W = width, H = height;
  const pts = vals.map((v, i) => ({
    x: pad + (i / (vals.length - 1)) * (W - pad * 2),
    y: H - pad - ((v - min) / range) * (H - pad * 2),
  }));
  // Smooth bezier
  const linePts = pts.map(p => `${p.x},${p.y}`).join(' L ');
  const d     = `M ${linePts}`;
  const fillD = `M ${pts[0].x},${H} L ${linePts} L ${pts[pts.length-1].x},${H} Z`;
  const trend = vals[vals.length - 1] - vals[0];
  const last  = pts[pts.length - 1];
  const gradId = `sg${Math.abs(color.split('').reduce((a,c)=>a+c.charCodeAt(0),0))}`;

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{overflow:'visible',flexShrink:0,display:'block'}}>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor={color} stopOpacity=".28"/>
          <stop offset="100%" stopColor={color} stopOpacity="0"/>
        </linearGradient>
        <filter id="sdot5"><feGaussianBlur stdDeviation="1.8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      {/* Fill */}
      <path d={fillD} fill={`url(#${gradId})`}/>
      {/* Line — pathLength trick for reliable dash animation */}
      <path d={d} fill="none" stroke={color} strokeWidth="1.8"
        strokeLinecap="round" strokeLinejoin="round"
        pathLength="1" strokeDasharray="1" strokeDashoffset="1"
        style={{animation:'hs5-spark 1.1s cubic-bezier(.4,0,.2,1) .1s forwards'}}/>
      {/* Dots on each data point */}
      {pts.map((p,i) => i===pts.length-1 ? null : (
        <circle key={i} cx={p.x} cy={p.y} r="1.5" fill={color} opacity=".45"/>
      ))}
      {/* Glowing end dot */}
      <circle cx={last.x} cy={last.y} r="3" fill={color} filter="url(#sdot5)"/>
      {/* Trend badge */}
      <text x={W-1} y={9} textAnchor="end" fontSize="9" fontWeight="800"
        fill={trend > 0.5 ? color : trend < -0.5 ? '#ff6b8a' : 'rgba(200,200,200,.35)'}>
        {trend > 0.5 ? '↑' : trend < -0.5 ? '↓' : '–'}
      </text>
    </svg>
  );
};


const SH = ({ title, sub, action, dragHandle }) => {
  const th = useTh();
  return (
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:20,flexWrap:'wrap',gap:10}}>
      <div style={{display:'flex',alignItems:'flex-start',gap:10}}>
        {dragHandle}
        <div>
          <h2 style={{fontSize:16,fontWeight:800,color:th.text,margin:0,fontFamily:th.body,letterSpacing:'-.2px'}}>{title}</h2>
          {sub&&<p style={{fontSize:12,color:th.muted,marginTop:4}}>{sub}</p>}
        </div>
      </div>
      {action}
    </div>
  );
};

// ─── Section Row divider ──────────────────────────────────────────────────────
const SectionRow = ({ icon, title, sub, action }) => {
  const th = useTh();
  return (
    <div style={{
      gridColumn:'1/-1',
      display:'flex',alignItems:'center',justifyContent:'space-between',
      padding:'10px 0 4px',
      marginTop:10,
    }}>
      <div style={{display:'flex',alignItems:'center',gap:10}}>
        <div style={{width:28,height:28,borderRadius:8,background:`rgba(0,229,160,.12)`,border:`1px solid rgba(0,229,160,.2)`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:13,flexShrink:0}}>
          {icon}
        </div>
        <div>
          <span style={{fontSize:13,fontWeight:800,color:th.text,letterSpacing:'-.1px',fontFamily:th.body}}>{title}</span>
          {sub && <span style={{fontSize:11,color:th.muted,marginLeft:8}}>{sub}</span>}
        </div>
      </div>
      <div style={{flex:1,height:1,background:`linear-gradient(90deg,${th.border},transparent)`,margin:'0 18px'}}/>
      {action && <div style={{flexShrink:0}}>{action}</div>}
    </div>
  );
};

// ─── Chart Tooltip ────────────────────────────────────────────────────────────
const DarkTip = ({ active, payload, fmt }) => {
  const th = useTh();
  if (!active||!payload?.length) return null;
  return (
    <div style={{background:th.tipBg,border:`1px solid ${th.border}`,borderRadius:12,padding:'9px 14px',backdropFilter:'blur(16px)',fontFamily:th.body}}>
      {payload.map((p,i)=><div key={i} style={{fontSize:13,color:th.text,fontWeight:600}}>{fmt?fmt(p.value,p.name):p.value}</div>)}
    </div>
  );
};

// ─── Collapsible Sidebar ──────────────────────────────────────────────────────
const Sidebar = ({ active, onNavigate, onLogout, username, streak, onStartTour, onShowProfile }) => {
  const th     = useTh();
  const ripple = useRipple();
  const [collapsed, setCollapsed] = useState(() => {
    try { return JSON.parse(localStorage.getItem(SIDEBAR_STORE_KEY)) ?? false; } catch { return false; }
  });

  const toggleCollapse = () => setCollapsed(c => {
    const next = !c;
    try { localStorage.setItem(SIDEBAR_STORE_KEY, JSON.stringify(next)); } catch {}
    return next;
  });

  const W = collapsed ? 64 : 220;

  const nav = [
    { id:'dashboard',  icon:'◈', label:'Dashboard'  },
    { id:'chatbot',    icon:'◎', label:'Talk'       },
    { id:'journal',    icon:'◉', label:'Journal'    },
    { id:'helpzone',   icon:'◍', label:'HelpZone'   },
    { id:'community',  icon:'◬', label:'Community', badge:'NEW' },  // ← NEW
    { id: 'peerconnect', icon: '💬', label: 'PeerConnect' },
    { id: 'therapist',  icon: '🩺', label: 'Therapist', badge: 'NEW' },
  ];

  return (
    <aside style={{
      width: W, flexShrink:0, background: th.sidebar,
      borderRight:`1px solid ${th.border}`,
      display:'flex', flexDirection:'column', height:'100vh', position:'sticky', top:0,
      zIndex:200, backdropFilter:'blur(20px)',
      transition:'width .32s cubic-bezier(.4,0,.2,1)',
      overflow:'hidden',
    }}>
      {/* Logo + collapse toggle */}
      <div style={{padding: collapsed?'20px 0':'24px 18px 20px', borderBottom:`1px solid ${th.border}`, display:'flex', alignItems:'center', justifyContent: collapsed?'center':'space-between', gap:10, minHeight:72}}>
        {!collapsed && (
          <div style={{display:'flex',alignItems:'center',gap:11,overflow:'hidden'}}>
            <div style={{width:36,height:36,borderRadius:10,background:`linear-gradient(135deg,${th.accent},${th.accentDk})`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:17,flexShrink:0,boxShadow:`0 4px 14px rgba(0,229,160,.28)`,animation:'hs5-glow 3s ease-in-out infinite'}}>🌿</div>
            <div style={{overflow:'hidden'}}>
              <div style={{fontSize:14,fontWeight:800,color:th.text,fontFamily:th.body,letterSpacing:'-.2px',whiteSpace:'nowrap'}}>HealthSphere</div>
              <div style={{fontSize:9,color:th.muted,letterSpacing:'.6px',textTransform:'uppercase'}}>Wellness</div>
            </div>
          </div>
        )}
        {collapsed && <div style={{width:32,height:32,borderRadius:9,background:`linear-gradient(135deg,${th.accent},${th.accentDk})`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:15}}>🌿</div>}
        <button onClick={toggleCollapse} title={collapsed?'Expand':'Collapse'}
          style={{width:26,height:26,borderRadius:7,background:'rgba(128,128,128,.12)',border:`1px solid ${th.border}`,cursor:'pointer',color:th.muted,fontSize:12,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,transition:'all .18s'}}>
          {collapsed ? '›' : '‹'}
        </button>
      </div>

      {/* Nav items */}
      <nav style={{flex:1,padding:'12px 8px',display:'flex',flexDirection:'column',gap:3}}>
        {nav.map(n => (
          <button key={n.id} className={`hs5-nav hs5-btn ${active===n.id?'active':''}`}
            onClick={e=>{ripple(e);onNavigate(n.id);}}
            style={{display:'flex',alignItems:'center',gap: collapsed?0:12,
              padding: collapsed?'12px 0':'11px 13px', justifyContent: collapsed?'center':'flex-start',
              border:'none', borderRadius:11, cursor:'pointer', width:'100%', textAlign:'left',
              background:'transparent', color: active===n.id?th.accent:th.mutedHi,
              fontSize:13, fontWeight:600, fontFamily:th.body, '--accent': th.accentRaw,
              transition:'all .18s ease',
            }}>
            <span style={{fontSize:17, flexShrink:0}}>{n.icon}</span>
            {!collapsed && <span style={{whiteSpace:'nowrap',overflow:'hidden'}}>{n.label}</span>}
            {!collapsed && n.badge && <span style={{marginLeft:'auto',padding:'2px 7px',background:`rgba(0,229,160,.15)`,color:th.accent,fontSize:9,fontWeight:700,borderRadius:50,border:`1px solid rgba(0,229,160,.3)`,flexShrink:0}}>{n.badge}</span>}
          </button>
        ))}
      </nav>

      {/* Streak */}
      {streak>0&&(
        <div style={{margin:`0 ${collapsed?6:10}px 10px`,padding: collapsed?'10px 0':'11px 13px',background:'rgba(232,120,58,.1)',borderRadius:13,border:'1px solid rgba(232,120,58,.2)',display:'flex',alignItems:'center',gap: collapsed?0:10,justifyContent:collapsed?'center':'flex-start'}}>
          <span style={{fontSize:20,animation:'hs5-float 2.5s ease-in-out infinite',flexShrink:0}}>🔥</span>
          {!collapsed&&<div><div style={{fontSize:17,fontWeight:800,color:'#e8783a',fontFamily:th.body,lineHeight:1}}>{streak}</div><div style={{fontSize:9,color:'rgba(232,120,58,.65)',textTransform:'uppercase',letterSpacing:'.5px',marginTop:1}}>Day Streak</div></div>}
        </div>
      )}

      {/* Tour button */}
      <div style={{padding:`4px ${collapsed?8:12}px`}}>
        <button onClick={onStartTour} title="Take a tour"
          style={{display:'flex',alignItems:'center',gap:collapsed?0:10,padding:collapsed?'10px':'10px 14px',borderRadius:12,background:'transparent',border:`1px solid ${th.border}`,cursor:'pointer',width:'100%',justifyContent:collapsed?'center':'flex-start',transition:'all .2s ease',color:th.text,fontFamily:th.body}}>
          <span style={{fontSize:16,display:'block'}}>🗺️</span>
          {!collapsed&&<span style={{fontSize:13,fontWeight:600,color:th.mutedHi}}>Take a Tour</span>}
        </button>
      </div>

      {/* Theme toggle */}
      <div style={{padding:`4px ${collapsed?8:12}px`}}>
        <ThemeToggle collapsed={collapsed}/>
      </div>

      {/* User */}
      <div style={{padding:`12px ${collapsed?8:14}px`,borderTop:`1px solid ${th.border}`}}>
        <div style={{display:'flex',alignItems:'center',gap:collapsed?0:10,justifyContent:collapsed?'center':'flex-start'}}>
          <button onClick={onShowProfile} title="View profile"
            style={{width:34,height:34,borderRadius:10,background:`linear-gradient(135deg,${th.accent}44,${th.blue}44)`,border:`1px solid ${th.accent}50`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:14,fontWeight:800,color:th.accent,flexShrink:0,fontFamily:th.body,cursor:'pointer',padding:0,transition:'all .2s ease'}}>
            {username?.[0]?.toUpperCase()||'U'}
          </button>
          {!collapsed&&<>
            <button onClick={onShowProfile} title="View profile"
              style={{flex:1,minWidth:0,background:'none',border:'none',cursor:'pointer',textAlign:'left',padding:0}}>
              <div style={{fontSize:12,fontWeight:700,color:th.text,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',fontFamily:th.body}}>{username}</div>
              <div style={{fontSize:10,color:th.accent,fontWeight:600}}>View profile →</div>
            </button>
            <button onClick={onLogout} title="Sign out"
              style={{width:26,height:26,borderRadius:7,background:'rgba(128,128,128,.1)',border:`1px solid ${th.border}`,cursor:'pointer',color:th.muted,fontSize:11,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>↩</button>
          </>}
        </div>
      </div>
    </aside>
  );
};

// ─── Drag Handle icon ─────────────────────────────────────────────────────────
const DragHandle = ({ editMode }) => {
  if (!editMode) return null;
  return (
    <div className="hs5-drag-handle" title="Drag to reorder"
      style={{marginTop:3,fontSize:14,color:'var(--hs-muted)',userSelect:'none',flexShrink:0}}>⠿</div>
  );
};

// ─── DEFAULT LAYOUT ───────────────────────────────────────────────────────────
const DEFAULT_LEFT  = ['mood-checkin','week-journey','sentiment-trends'];
const DEFAULT_RIGHT = ['wellness','helpzone','week-comparison','mood-balance','top-themes','recent-reflections','quick-actions'];

// ════════════════════════════════════════════════════════════════════════════
const Dashboard = ({ username, onNavigate, onLogout, refreshTrigger }) => {
  const th = useTh();

  // ── Core state ─────────────────────────────────────────────────────────────
  const [selectedMood,    setSelectedMood]    = useState(null);
  const [moodData,        setMoodData]        = useState([]);
  const [stats,           setStats]           = useState({avgMood:0,chatSessions:0,daysTracked:0,journalEntries:0,todayMood:null,sentimentDistribution:{positive:0,negative:0,neutral:0}});
  const [recentJournals,  setRecentJournals]  = useState([]);
  const [report,          setReport]          = useState(null);
  const [showReport,      setShowReport]      = useState(false);
  const [reportType,      setReportType]      = useState('weekly');
  const [greeting,        setGreeting]        = useState('');
  const [downloading,     setDownloading]     = useState(false);
  const [activeTab,       setActiveTab]       = useState('overview');
  const [journalAna,      setJournalAna]      = useState(null);
  const [streak,          setStreak]          = useState(0);
  const [weekComp,        setWeekComp]        = useState(null);
  const [wellTab,         setWellTab]         = useState('overview');
  const [showWellModal,   setShowWellModal]   = useState(false);
  const [hovDay,          setHovDay]          = useState(null);
  const [toast,           setToast]           = useState(null);
  const [isLoading,       setIsLoading]       = useState(true);
  const [isLoaded,        setIsLoaded]        = useState(false);
  const [isExiting,       setIsExiting]       = useState(false);
  const [editMode,        setEditMode]        = useState(false);
  const [sparklines,      setSparklines]      = useState({ entries:[], tracked:[], chats:[], positive:[], wellness:[] });
  const [showWeekDetail,  setShowWeekDetail]  = useState(false);
  const [weekDetail,      setWeekDetail]      = useState(null);
  const [weekDetailLoading, setWeekDetailLoading] = useState(false);
  const [themesPeriod,    setThemesPeriod]    = useState('week');
  const [themesData,      setThemesData]      = useState(null);
  const [themesLoading,   setThemesLoading]   = useState(false);
  const [wellnessData,    setWellnessData]    = useState(null);   // from /api/wellness
  const [wellnessLoading, setWellnessLoading] = useState(false);

  // ── Shareable report link state ─────────────────────────────────────────────
  const [shareLoading,    setShareLoading]    = useState(false);
  const [shareData,       setShareData]       = useState(null);   // { share_url, expires_at, token }
  const [showShareModal,  setShowShareModal]  = useState(false);

  // ── Onboarding tour state ───────────────────────────────────────────────────
  const ONBOARDING_KEY = 'hs5_onboarding_done';
  const [showOnboarding,  setShowOnboarding]  = useState(() => {
    try { return !localStorage.getItem(ONBOARDING_KEY); } catch { return true; }
  });
  const [onboardStep, setOnboardStep] = useState(0);
  const [tourRect,    setTourRect]    = useState(null);

  // ── Layout state (drag-and-drop) ───────────────────────────────────────────
  const [leftOrder,  setLeftOrder]  = useState(() => { try { return JSON.parse(localStorage.getItem(LAYOUT_STORE_KEY))?.left  || DEFAULT_LEFT;  } catch { return DEFAULT_LEFT;  }});
  const [rightOrder, setRightOrder] = useState(() => { try { return JSON.parse(localStorage.getItem(LAYOUT_STORE_KEY))?.right || DEFAULT_RIGHT; } catch { return DEFAULT_RIGHT; }});

  const saveLayout = (left, right) => {
    try { localStorage.setItem(LAYOUT_STORE_KEY, JSON.stringify({left,right})); } catch {}
  };

  // ── Drag state ─────────────────────────────────────────────────────────────
  const dragItem = useRef(null);  // { col:'left'|'right', index:number }
  const dragOver = useRef(null);  // { col:'left'|'right', index:number }
  const [dragState, setDragState] = useState({ dragging:null, over:null }); // {col,idx}

  const handleDragStart = (col, idx) => {
    dragItem.current = { col, idx };
    setDragState(s => ({ ...s, dragging:{ col, idx } }));
  };
  const handleDragOver = (e, col, idx) => {
    e.preventDefault();
    if (!dragItem.current) return;
    dragOver.current = { col, idx };
    setDragState(s => ({ ...s, over:{ col, idx } }));
  };
  const handleDrop = (col) => {
    if (!dragItem.current || !dragOver.current) { setDragState({ dragging:null, over:null }); return; }
    const from = dragItem.current, to = dragOver.current;
    if (from.col === to.col && from.idx === to.idx) { setDragState({ dragging:null, over:null }); return; }

    const reorder = (arr, fi, ti) => {
      const n = [...arr]; const [item] = n.splice(fi, 1); n.splice(ti, 0, item); return n;
    };
    const move = (srcArr, dstArr, fi, ti) => {
      const s=[...srcArr], d=[...dstArr]; const [item]=s.splice(fi,1); d.splice(ti,0,item); return [s,d];
    };

    if (from.col === to.col) {
      if (from.col === 'left')  { const n=reorder(leftOrder,from.idx,to.idx);  setLeftOrder(n);  saveLayout(n,rightOrder); }
      else                      { const n=reorder(rightOrder,from.idx,to.idx); setRightOrder(n); saveLayout(leftOrder,n);  }
    } else {
      if (from.col==='left') { const [l,r]=move(leftOrder,rightOrder,from.idx,to.idx);  setLeftOrder(l);  setRightOrder(r); saveLayout(l,r); }
      else                   { const [r,l]=move(rightOrder,leftOrder,from.idx,to.idx); setRightOrder(r); setLeftOrder(l);  saveLayout(l,r); }
    }
    dragItem.current=null; dragOver.current=null;
    setDragState({ dragging:null, over:null });
  };
  const handleDragEnd = () => { dragItem.current=null; dragOver.current=null; setDragState({ dragging:null, over:null }); };

  const API      = 'http://localhost:5000';
  const fetching = useRef(false);
  const saveRef  = useRef(null);
  const loadRef  = useRef(null);
  const ripple   = useRipple();
  const haptic   = useHaptic();

  // ── Smooth page transition ──────────────────────────────────────────────────
  const navigate = useCallback((page) => {
    setIsExiting(true);
    setTimeout(() => onNavigate(page), 290);
  }, [onNavigate]);

  const moods = [
    {emoji:'😊',label:'Joyful',    value:5,color:th.accentRaw, glow:'rgba(0,229,160,.5)'},
    {emoji:'😌',label:'Peaceful',  value:4,color:th.blueRaw,   glow:'rgba(61,158,255,.5)'},
    {emoji:'😐',label:'Neutral',   value:3,color:th.goldRaw,   glow:'rgba(255,208,96,.5)'},
    {emoji:'😔',label:'Low',       value:2,color:th.tealRaw,   glow:'rgba(0,212,224,.45)'},
    {emoji:'😢',label:'Struggling',value:1,color:th.roseRaw,   glow:'rgba(255,107,138,.5)'},
  ];

  // ── Data loaders ────────────────────────────────────────────────────────────
  const loadJA = async()=>{try{const r=await fetch(`${API}/api/journal/analytics/${username}?days=7`);if(r.ok)setJournalAna(await r.json());}catch{}};
  const loadWC = async()=>{try{const r=await fetch(`${API}/api/journal/week-comparison/${username}`);if(r.ok)setWeekComp(await r.json());}catch{}};

  // ── Themes loader — called on mount (week) and whenever period pill changes ──
  const loadThemes = useCallback(async(period='week')=>{
    setThemesLoading(true);
    try{
      const r=await fetch(`${API}/api/journal/themes/${username}?period=${period}`);
      if(r.ok) setThemesData(await r.json());
    }catch{}
    finally{setThemesLoading(false);}
  },[username]); // eslint-disable-line

  const loadWellness = useCallback(async()=>{
    setWellnessLoading(true);
    try{
      const r=await fetch(`${API}/api/wellness/${username}`);
      if(r.ok) setWellnessData(await r.json());
    }catch{}
    finally{setWellnessLoading(false);}
  },[username]); // eslint-disable-line
  const loadWeekDetail = async()=>{
    setWeekDetailLoading(true);
    try{const r=await fetch(`${API}/api/journal/week-comparison-detail/${username}`);if(r.ok){setWeekDetail(await r.json());setShowWeekDetail(true);}}
    catch{}finally{setWeekDetailLoading(false);}
  };
  const loadMood = async()=>{
    try{
      const[mR,jR]=await Promise.all([fetch(`${API}/api/mood/${username}?days=30`),fetch(`${API}/api/journal/analytics/${username}?days=7`)]);
      const mDB=mR.ok?await mR.json():[],jA=jR.ok?await jR.json():null;
      const jMap={};if(jA?.daily_data)jA.daily_data.forEach(d=>{if(d.dateStr)jMap[d.dateStr]=d;});
      const L7=[];
      for(let i=6;i>=0;i--){
        const d=new Date();d.setDate(d.getDate()-i);const ds=d.toISOString().split('T')[0];
        const man=mDB.find(x=>x.date===ds);let mv=man?.value||null,ml=man?.label||null,inf=false;
        if(!man){const jd=jMap[ds];if(jd&&jd.total>0){const{positive:p=0,negative:n=0}=jd;mv=p>0&&p>=n?4:n>0&&n>p?2:3;inf=true;}}
        L7.push({date:d.toLocaleDateString('en-US',{weekday:'short'}),fullDate:d.toLocaleDateString('en-US',{month:'short',day:'numeric'}),mood:mv,label:ml,dateStr:ds,isInferred:inf});
      }
      setMoodData(L7);
    }catch{}
  };
  const loadStats = async()=>{try{const r=await fetch(`${API}/api/stats/${username}`);if(r.ok){const d=await r.json();setStats({avgMood:d.average_mood||0,chatSessions:d.chat_sessions||0,daysTracked:d.moods_logged||0,journalEntries:d.journal_entries||0,todayMood:d.today_mood,sentimentDistribution:d.sentiment_distribution||{}});}}catch{}};
  const loadJournals = async()=>{try{const r=await fetch(`${API}/api/journal/${username}`);if(r.ok){const j=await r.json();setRecentJournals(j.slice(0,3));const days=new Set(j.map(x=>(x.timestamp||'').split('T')[0]).filter(Boolean));let c=0,d=new Date();while(true){const ds=d.toISOString().split('T')[0];if(days.has(ds)){c++;d.setDate(d.getDate()-1);}else break;}setStreak(c);}}catch{}};

  const loadAll = async()=>{
    if(fetching.current)return; fetching.current=true;
    try{
      await Promise.all([loadMood(),loadStats(),loadJournals(),loadJA(),loadWC(),loadThemes('week'),loadWellness()]);
      // Build 7-day sparkline history from journal analytics
      try {
        const r = await fetch(`${API}/api/journal/analytics/${username}?days=7`);
        if (r.ok) {
          const ja = await r.json();
          const daily = ja.daily_data || [];
          const last7 = Array.from({length:7},(_,i)=>{
            const d=new Date(); d.setDate(d.getDate()-(6-i));
            const ds=d.toISOString().split('T')[0];
            return daily.find(x=>x.dateStr===ds)||{dateStr:ds,total:0,positive:0,negative:0,neutral:0};
          });
          const entriesArr = last7.map(d=>d.total||0);
          const posRatios  = last7.map(d=>{ const t=(d.positive||0)+(d.negative||0)+(d.neutral||0); return t>0?Math.round((d.positive/t)*100):0; });
          // wellness approximation per day
          const wellArr = last7.map(d=>{ const t=(d.positive||0)+(d.negative||0)+(d.neutral||0); const pr=t>0?Math.round((d.positive/t)*100):0; const moodPts=(d.mood||0)/5*40; const sentPts=pr*0.4; const engPts=Math.min(10,(d.total||0)*2); return Math.min(100,Math.round(moodPts+sentPts+engPts)); });
          setSparklines({ entries:entriesArr, tracked:entriesArr.map(v=>v>0?1:0).map((_,i,a)=>a.slice(0,i+1).filter(Boolean).length), chats:[0,0,0,0,0,0,0], positive:posRatios, wellness:wellArr });
        }
      } catch {}
    }
    finally{fetching.current=false; setIsLoading(false);}
  };
  loadRef.current=loadAll;

  useEffect(()=>{
    const h=new Date().getHours();
    setGreeting(h<12?'Good morning':h<17?'Good afternoon':'Good evening');
    saveRef.current=localStorage.getItem(JOURNAL_SAVE_KEY);
    setIsLoading(true);
    loadRef.current();
    const t=setTimeout(()=>setIsLoaded(true),1500);
    return()=>clearTimeout(t);
  },[username,refreshTrigger]); // eslint-disable-line

  useEffect(()=>{
    const onSave=()=>{saveRef.current=localStorage.getItem(JOURNAL_SAVE_KEY);loadRef.current();};
    const onFocus=()=>{const s=localStorage.getItem(JOURNAL_SAVE_KEY);if(s!==saveRef.current){saveRef.current=s;loadRef.current();}};
    window.addEventListener('journalSaved',onSave);document.addEventListener('visibilitychange',onFocus);window.addEventListener('focus',onFocus);
    return()=>{window.removeEventListener('journalSaved',onSave);document.removeEventListener('visibilitychange',onFocus);window.removeEventListener('focus',onFocus);};
  },[]); // eslint-disable-line

  const showToast=(msg,type='success')=>{ setToast({msg,type}); setTimeout(()=>setToast(null),3200); };

  const loadReport=async(type,date=null)=>{try{let u=`${API}/api/reports/${type}/${username}`;if(type==='daily'&&date)u+=`?date=${date}`;const r=await fetch(u);if(r.ok){setReport(await r.json());setReportType(type);setShowReport(true);setActiveTab('overview');}}catch{}};
  const dlReport=async(type,date=null)=>{setDownloading(true);try{let u=`${API}/api/reports/download/${type}/${username}`;if(type==='daily'&&date)u+=`?date=${date}`;const r=await fetch(u);if(r.ok){const b=await r.blob();const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`mindspace_${type}_${username}_${new Date().toISOString().split('T')[0]}.pdf`;a.click();URL.revokeObjectURL(a.href);}}catch{}setDownloading(false);};

  // ── Shareable therapist report link ───────────────────────────────────────────
  const shareReport = async (type, date = null) => {
    setShareLoading(true);
    try {
      const body = { username, report_type: type };
      if (type === 'daily' && date) body.date = date;
      body.expires_hours = 48;
      const r = await fetch(`${API}/api/reports/share`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (r.ok) {
        const d = await r.json();
        setShareData(d);
        setShowShareModal(true);
      } else {
        showToast('Failed to generate link', 'error');
      }
    } catch (err) {
      console.error('Share error:', err);
      showToast('Failed to generate link', 'error');
    }
    setShareLoading(false);
  };

  const copyShareLink = () => {
    if (shareData?.share_url) {
      navigator.clipboard.writeText(shareData.share_url).then(() => {
        showToast('Link copied to clipboard! 🔗');
      }).catch(() => {
        // Fallback for older browsers
        const ta = document.createElement('textarea');
        ta.value = shareData.share_url;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        showToast('Link copied! 🔗');
      });
    }
  };

  const dismissOnboarding = () => {
    setShowOnboarding(false);
    setTourRect(null);
    setOnboardStep(0);
    try { localStorage.setItem(ONBOARDING_KEY, '1'); } catch {}
  };

  const startTour = () => {
    try { localStorage.removeItem(ONBOARDING_KEY); } catch {}
    setOnboardStep(0);
    setTourRect(null);
    setShowOnboarding(true);
  };

  // ── Onboarding: measure + scroll to the targeted card on each step change ──
  const TOUR_TARGETS = [null, 'mood-checkin', 'wellness', 'week-journey', 'reports', 'quick-actions', null];
  useEffect(() => {
    if (!showOnboarding || !isLoaded) return;
    const target = TOUR_TARGETS[onboardStep];
    if (!target) { setTourRect(null); return; }

    const el = document.querySelector(`[data-tour="${target}"]`);
    if (!el) { setTourRect(null); return; }

    // Scroll the target into the center of the viewport
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });

    const measure = () => {
      const r = el.getBoundingClientRect();
      setTourRect({ top: r.top, left: r.left, width: r.width, height: r.height });
    };

    // First measurement after scroll settles
    const t1 = setTimeout(measure, 420);
    // Safety re-measure
    const t2 = setTimeout(measure, 800);

    // Keep position updated on scroll / resize
    const onMove = () => {
      const r = el.getBoundingClientRect();
      setTourRect({ top: r.top, left: r.left, width: r.width, height: r.height });
    };
    window.addEventListener('scroll', onMove, true);
    window.addEventListener('resize', onMove);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener('scroll', onMove, true);
      window.removeEventListener('resize', onMove);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onboardStep, showOnboarding, isLoaded]);

  const handleMoodClick=async(mood,e)=>{
    ripple(e);
    haptic(e, 'heavy');
    const rect=e.currentTarget.getBoundingClientRect();
    confettiBurst(rect.left+rect.width/2,rect.top+rect.height/2,[th.accentRaw,th.blueRaw,th.goldRaw,th.roseRaw,th.violetRaw]);
    setSelectedMood(mood);
    try{await fetch(`${API}/api/mood`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username,mood_value:mood.value,mood_label:mood.label})});await loadAll();}catch{}
    showToast(`Logged as ${mood.label} 💚`);
    setTimeout(()=>setSelectedMood(null),3500);
  };

  // ── Helpers ─────────────────────────────────────────────────────────────────
  const moodEmoji=v=>!v?'○':v>=5?'😊':v>=4?'😌':v>=3?'😐':v>=2?'😔':'😢';
  const moodLabel=v=>!v?'Not tracked':v>=5?'Joyful':v>=4?'Peaceful':v>=3?'Neutral':v>=2?'Low':'Struggling';
  const moodColor=v=>!v?'rgba(128,128,128,.12)':v>=5?th.accentRaw:v>=4?th.blueRaw:v>=3?th.goldRaw:v>=2?th.tealRaw:th.roseRaw;
  const sentEmoji=s=>s==='positive'?'🌱':s==='negative'?'🌧️':'🌤️';
  const riskColor=l=>({low:th.accentRaw,moderate:th.goldRaw,high:th.roseRaw})[l]||th.accentRaw;
  const sevColor=s=>({critical:th.roseRaw,high:'#f06060',moderate:th.goldRaw,mild:th.accentRaw})[s]||th.mutedRaw;

  const pieData   = Object.entries(stats.sentimentDistribution).filter(([,v])=>v>0).map(([n,v])=>({name:n.charAt(0).toUpperCase()+n.slice(1),value:v,color:{positive:th.accentRaw,neutral:th.goldRaw,negative:th.roseRaw}[n]||th.goldRaw}));
  const totSent   = (stats.sentimentDistribution.positive||0)+(stats.sentimentDistribution.negative||0)+(stats.sentimentDistribution.neutral||0);
  const posRatio  = totSent>0?Math.round(((stats.sentimentDistribution.positive||0)/totSent)*100):0;
  // ── Wellness dimensions — use new API data when available, legacy formula as fallback ──────────
  // Legacy sub-computations (used only when wellnessData is null)
  const _wMood  = stats.avgMood > 0 ? (stats.avgMood - 1) / 4 : 0;
  const _wSent  = totSent > 0 ? (stats.sentimentDistribution.positive || 0) / totSent : 0;
  const _wCons  = Math.min(7, streak) / 7;
  const _wExpr  = Math.min(1, Math.min(stats.journalEntries, 15) / 15);
  const _trendHasData = weekComp?.has_comparison;
  const _wTrend = _trendHasData
    ? (weekComp.deltas?.mood_dir==='up' ? 1 : weekComp.deltas?.mood_dir==='down' ? 0.2 : 0.6)
    : 0;

  const wellDim = wellnessData?.dimensions
    ? wellnessData.dimensions.map(d => ({
        key:    d.key,
        label:  d.label,
        icon:   d.icon,
        col:    d.col,
        score:  d.pts,
        max:    d.max,
        desc:   d.desc,
        locked: d.locked,
        unlock: d.unlock,
        tip:    d.desc,
        action: d.locked ? { label:'Keep journaling →', page:'journal' } : null,
      }))
    : [
        { key:'mood',        label:'Mood Quality',    icon:'😊', score:Math.round(_wMood*20),  max:20, col:'#00e5a0', desc:`Avg ${stats.avgMood.toFixed(1)}/5`,            locked:false, tip:'Log your mood each morning to build self-awareness.', action:null },
        { key:'sentiment',   label:'Positive Outlook',icon:'🌱', score:Math.round(_wSent*20),  max:20, col:'#3d9eff', desc:`${posRatio}% positive entries`,                 locked:false, tip:"Write about small wins or things you're grateful for.", action:{label:'Write now →',page:'journal'} },
        { key:'consistency', label:'Daily Streak',    icon:'🔥', score:Math.round(_wCons*20),  max:20, col:'#ffb347', desc:`${streak} day streak`,                          locked:false, tip:'Journal 3 days in a row to start building momentum.', action:{label:'Open journal →',page:'journal'} },
        { key:'expression',  label:'Self-Expression', icon:'✍️', score:Math.round(_wExpr*20),  max:20, col:'#b16fff', desc:`${stats.journalEntries} journal entries`,       locked:false, tip:'Each entry strengthens your self-awareness.', action:{label:'Write now →',page:'journal'} },
        { key:'trend',       label:'Weekly Trend',    icon:'📈', score:Math.round(_wTrend*20), max:20, col:'#ff6b8a', desc:_trendHasData?(weekComp.deltas?.mood_dir==='up'?'Improving ↗':weekComp.deltas?.mood_dir==='down'?'Declining ↘':'Stable →'):'Locked', locked:!_trendHasData, tip:!_trendHasData?'Journal for 2 weeks to unlock.':'Keep logging moods.', action:!_trendHasData?{label:'Keep journaling →',page:'journal'}:null },
      ];

  const wellScore = wellnessData?.wellbeing_index ?? Math.min(100, wellDim.reduce((s,d)=>s+d.score,0));

  // Score delta (persisted across sessions in localStorage)
  const wellScorePrev  = (()=>{ try { const v=localStorage.getItem(WELL_SCORE_KEY); return v!=null?parseInt(v,10):null; } catch { return null; } })();
  const wellScoreDelta = wellScorePrev != null ? wellScore - wellScorePrev : null;
  try { localStorage.setItem(WELL_SCORE_KEY, String(wellScore)); } catch {}

  const wellGrade = wellScore>=85?{g:'Excellent',col:'#00e5a0',bg:'rgba(0,229,160,.12)',emoji:'🌟'}
                  : wellScore>=70?{g:'Good',     col:'#3d9eff',bg:'rgba(61,158,255,.12)',emoji:'😊'}
                  : wellScore>=50?{g:'Fair',     col:'#ffb347',bg:'rgba(255,208,96,.12)',emoji:'🌱'}
                  : wellScore>=30?{g:'Low',      col:'#ff6b8a',bg:'rgba(255,107,138,.12)',emoji:'💙'}
                  :               {g:'Critical', col:'#ff4466',bg:'rgba(255,68,102,.12)', emoji:'🤍'};

  const affirms   = ["You're doing better than you think","Every step forward matters","Be gentle with yourself today","You are worthy of peace","Progress, not perfection"];
  const todayAff  = affirms[new Date().getDate()%affirms.length];
  const todayStr  = new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});

  // ── Draggable card wrapper ──────────────────────────────────────────────────
  // ── Card render map ─────────────────────────────────────────────────────────
  const renderCard = (id, col, idx) => {
    const drag = <DragHandle editMode={editMode}/>;

    switch(id) {

      case 'mood-checkin': return (
        <GlowCard key={id} intensity={5} glow={`rgba(0,229,160,.1)`}>
          <div style={{padding:'26px 28px'}}>
            <SH title="How are you feeling?" sub="Take a moment — your check-in only takes a second" dragHandle={drag}
              action={(stats.todayMood?.value||selectedMood)&&(
                <div style={{padding:'6px 14px',borderRadius:50,fontSize:12,fontWeight:700,background:`${moodColor(selectedMood?.value||stats.todayMood?.value)}22`,color:moodColor(selectedMood?.value||stats.todayMood?.value),border:`1px solid ${moodColor(selectedMood?.value||stats.todayMood?.value)}44`,whiteSpace:'nowrap'}}>
                  {moodEmoji(selectedMood?.value||stats.todayMood?.value)} {moodLabel(selectedMood?.value||stats.todayMood?.value)}
                </div>
              )}/>
            <div style={{display:'flex',justifyContent:'center',gap:10,flexWrap:'wrap'}}>
              {moods.map((m,i)=>{
                const active=selectedMood?.value===m.value||stats.todayMood?.value===m.value;
                return (
                  <button key={i} className="hs5-mood hs5-btn hs5-haptic-press" onClick={e=>handleMoodClick(m,e)}
                    style={{display:'flex',flexDirection:'column',alignItems:'center',gap:9,padding:'18px 14px',borderRadius:19,cursor:'pointer',border:'none',minWidth:84,
                      background:active?`linear-gradient(145deg,${m.glow.replace('.5','.18')},rgba(128,128,128,.04))`:'rgba(128,128,128,.06)',
                      outline:active?`2px solid ${m.color}55`:`1px solid ${th.border}`,
                      boxShadow:active?`0 14px 40px ${m.glow},inset 0 1px 0 rgba(255,255,255,.1)`:'none',position:'relative',overflow:'hidden'}}>
                    <span style={{fontSize:34,lineHeight:1,filter:active?`drop-shadow(0 0 10px ${m.glow})`:'none',transition:'filter .2s'}}>{m.emoji}</span>
                    <span style={{fontSize:10,fontWeight:700,letterSpacing:'.6px',textTransform:'uppercase',color:active?m.color:th.muted,fontFamily:th.body}}>{m.label}</span>
                  </button>
                );
              })}
            </div>
            {selectedMood&&(
              <div style={{marginTop:20,padding:'12px 17px',background:`rgba(0,229,160,.1)`,borderRadius:13,border:`1px solid rgba(0,229,160,.22)`,display:'flex',alignItems:'center',gap:11,animation:'hs5-slide-in .3s ease'}}>
                <div style={{width:22,height:22,background:`linear-gradient(135deg,${th.accent},${th.accentDk})`,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',color:'#050c09',fontSize:11,fontWeight:800,flexShrink:0}}>✓</div>
                <span style={{fontSize:13,color:th.mutedHi}}>Logged as <strong style={{color:th.accent}}>{selectedMood.label.toLowerCase()}</strong> — that's okay 💚</span>
              </div>
            )}
          </div>
        </GlowCard>
      );

      case 'week-journey': return (
        <GlowCard key={id} intensity={5}>
          <div style={{padding:'26px 28px'}}>
            <SH title="Your week's journey" sub="Tap any day for a detailed report" dragHandle={drag}
              action={<div style={{display:'flex',gap:7}}>
                {[['Today',()=>loadReport('daily',new Date().toISOString().split('T')[0])],['Week',()=>loadReport('weekly')],['Month',()=>loadReport('monthly')]].map(([l,fn],i)=>(
                  <button key={i} className="hs5-btn hs5-haptic-press" onClick={e=>{ripple(e);haptic(e,'light');fn();}}
                    style={{padding:'7px 14px',borderRadius:50,fontSize:11,fontWeight:700,cursor:'pointer',overflow:'hidden',position:'relative',
                      border:`1px solid ${i===0?th.accent:th.border}`,
                      background:i===0?`linear-gradient(135deg,${th.accent},${th.accentDk})`:'rgba(128,128,128,.07)',
                      color:i===0?'#050c09':th.mutedHi,fontFamily:th.body}}>
                    {l}
                  </button>
                ))}
              </div>}/>
            <div style={{display:'flex',justifyContent:'space-between',gap:4,marginBottom:24}}>
              {moodData.map((day,i)=>{
                const today=day.dateStr===new Date().toISOString().split('T')[0];
                const col=moodColor(day.mood);
                return (
                  <div key={i} className="hs5-day" style={{display:'flex',flexDirection:'column',alignItems:'center',gap:5,flex:1,position:'relative'}}
                    onClick={()=>{if(day.dateStr)loadReport('daily',day.dateStr);}}
                    onMouseEnter={()=>setHovDay(i)} onMouseLeave={()=>setHovDay(null)}>
                    {hovDay===i&&day.mood&&(
                      <div style={{position:'absolute',top:-42,left:'50%',transform:'translateX(-50%)',background:th.tipBg,border:`1px solid ${th.border}`,color:th.text,fontSize:11,fontWeight:600,padding:'5px 10px',borderRadius:9,whiteSpace:'nowrap',pointerEvents:'none',zIndex:30,backdropFilter:'blur(12px)',animation:'hs5-in .15s ease',fontFamily:th.body}}>
                        {moodEmoji(day.mood)} {moodLabel(day.mood)}
                      </div>
                    )}
                    <div className="hs5-orb" style={{width:50,height:50,borderRadius:'50%',
                      background:day.mood?`radial-gradient(circle at 32% 28%,${col}cc,${col}77)`:'rgba(128,128,128,.1)',
                      boxShadow:day.mood?`0 5px 22px ${col}50,0 0 0 1px ${col}35,inset 0 1px 0 rgba(255,255,255,.25)`:undefined,
                      display:'flex',alignItems:'center',justifyContent:'center',
                      border:today?`2.5px solid ${th.accent}`:day.isInferred?`2px dashed ${col}65`:`1px solid ${th.border}`}}>
                      <span style={{fontSize:21}}>{moodEmoji(day.mood)}</span>
                    </div>
                    <span style={{fontSize:11,fontWeight:700,color:today?th.accent:th.muted}}>{day.date}</span>
                    <span style={{fontSize:9,color:th.muted,opacity:.6}}>{day.fullDate}</span>
                  </div>
                );
              })}
            </div>
            <div style={{height:100}}>
              <ResponsiveContainer>
                <AreaChart data={moodData}>
                  <defs><linearGradient id="ag1" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={th.accentRaw} stopOpacity={.2}/><stop offset="95%" stopColor={th.accentRaw} stopOpacity={0}/></linearGradient></defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={th.isDark?'rgba(255,255,255,.04)':'rgba(0,0,0,.06)'} vertical={false}/>
                  <XAxis dataKey="date" tick={{fontSize:10,fill:th.mutedRaw,fontFamily:th.body}} axisLine={false} tickLine={false}/>
                  <YAxis domain={[0,5]} ticks={[1,2,3,4,5]} tick={{fontSize:9,fill:th.mutedRaw}} axisLine={false} tickLine={false} width={16}/>
                  <Tooltip content={<DarkTip fmt={v=>v?`${moodEmoji(v)} ${moodLabel(v)}`:'Not logged'}/>}/>
                  <Area type="monotone" dataKey="mood" stroke={th.accentRaw} strokeWidth={2.5} fill="url(#ag1)" connectNulls dot={{r:4,fill:th.accentRaw,strokeWidth:0,filter:`drop-shadow(0 0 5px ${th.accentRaw})`}}/>
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </GlowCard>
      );

      case 'sentiment-trends': return journalAna&&journalAna.total_entries>0 ? (
        <GlowCard key={id} intensity={5}>
          <div style={{padding:'26px 28px'}}>
            <SH title="Sentiment trends" sub="How your journal entries felt — past 7 days" dragHandle={drag}
              action={<div style={{display:'flex',gap:18}}>{[[th.accentRaw,journalAna.sentiment_distribution?.positive,'🌱','Pos'],[th.goldRaw,journalAna.sentiment_distribution?.neutral,'🌤️','Neu'],[th.roseRaw,journalAna.sentiment_distribution?.negative,'🌧️','Low']].map(([c,v,e,l],i)=>(
                <div key={i} style={{textAlign:'center'}}><div style={{fontSize:14}}>{e}</div><div style={{fontWeight:800,fontSize:16,color:c,fontFamily:th.body}}>{v||0}</div><div style={{fontSize:9,color:th.muted,textTransform:'uppercase',letterSpacing:'.4px'}}>{l}</div></div>
              ))}</div>}/>
            <div style={{height:140}}>
              <ResponsiveContainer>
                <AreaChart data={journalAna.daily_data}>
                  <defs>
                    <linearGradient id="ag2" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={th.accentRaw} stopOpacity={.2}/><stop offset="95%" stopColor={th.accentRaw} stopOpacity={0}/></linearGradient>
                    <linearGradient id="ag3" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={th.roseRaw} stopOpacity={.17}/><stop offset="95%" stopColor={th.roseRaw} stopOpacity={0}/></linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={th.isDark?'rgba(255,255,255,.04)':'rgba(0,0,0,.06)'} vertical={false}/>
                  <XAxis dataKey="date" tick={{fontSize:10,fill:th.mutedRaw,fontFamily:th.body}} axisLine={false} tickLine={false}/>
                  <YAxis tick={{fontSize:9,fill:th.mutedRaw}} axisLine={false} tickLine={false} width={16}/>
                  <Tooltip content={<DarkTip fmt={(v,n)=>`${n==='positive'?'🌱':n==='negative'?'🌧️':'🌤️'} ${v}`}/>}/>
                  <Area type="monotone" dataKey="positive" stroke={th.accentRaw} strokeWidth={2} fill="url(#ag2)"/>
                  <Area type="monotone" dataKey="neutral" stroke={th.goldRaw} strokeWidth={1.5} fill={th.isDark?'rgba(255,208,96,.07)':'rgba(180,140,0,.07)'}/>
                  <Area type="monotone" dataKey="negative" stroke={th.roseRaw} strokeWidth={2} fill="url(#ag3)"/>
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </GlowCard>
      ) : null;

      case 'wellness': return (
        <GlowCard key={id} intensity={7} glow={`${wellGrade.col}22`} onClick={()=>setShowWellModal(true)}
          style={{background:`linear-gradient(145deg,${wellGrade.bg},rgba(0,0,0,.01))`,border:`1px solid ${wellGrade.col}33`,boxShadow:`0 8px 36px ${wellGrade.col}14`,cursor:'pointer'}}>
          <div style={{padding:'20px 22px'}}>

            {/* ── Row 1: drag + ring + title stack ── */}
            <div style={{display:'flex',alignItems:'flex-start',gap:13,marginBottom:13}}>
              {drag}
              <WellnessRing
                score={wellScore}
                baselineLow={wellnessData?.baseline?.low}
                baselineHigh={wellnessData?.baseline?.high}/>
              <div style={{flex:1,minWidth:0}}>

                {/* Title + badges */}
                <div style={{display:'flex',alignItems:'center',flexWrap:'wrap',gap:5,marginBottom:4}}>
                  <h2 style={{fontSize:14,fontWeight:800,color:th.text,margin:0,fontFamily:th.body,letterSpacing:'-.2px'}}>Wellbeing Index</h2>
                  <span style={{fontSize:10,padding:'2px 8px',borderRadius:50,background:wellGrade.bg,color:wellGrade.col,fontWeight:800,border:`1px solid ${wellGrade.col}44`,flexShrink:0}}>
                    {wellGrade.emoji} {wellGrade.g}
                  </span>
                  {wellScoreDelta != null && wellScoreDelta !== 0 && (
                    <span style={{fontSize:9,padding:'2px 7px',borderRadius:50,fontWeight:800,flexShrink:0,
                      background:wellScoreDelta>0?'rgba(0,229,160,.12)':'rgba(255,107,138,.12)',
                      color:wellScoreDelta>0?th.accentRaw:th.roseRaw,
                      border:`1px solid ${wellScoreDelta>0?th.accentRaw:th.roseRaw}33`}}>
                      {wellScoreDelta>0?'↑':'↓'} {Math.abs(wellScoreDelta)}
                    </span>
                  )}
                </div>

                {/* Today's emotional weather */}
                {wellnessData?.today_weather ? (
                  <p style={{margin:'0 0 8px',fontSize:11,color:th.mutedHi,lineHeight:1.5,fontStyle:'italic'}}>
                    {wellnessData.today_weather}
                  </p>
                ) : (
                  <p style={{margin:'0 0 8px',fontSize:11,color:th.muted,lineHeight:1.5}}>
                    {todayAff}
                  </p>
                )}

                {/* Dimension bars */}
                <div style={{display:'flex',flexDirection:'column',gap:4}}>
                  {wellDim.map(d=>(
                    <div key={d.key} style={{display:'flex',alignItems:'center',gap:5}}>
                      <span style={{fontSize:9,flexShrink:0,width:14,textAlign:'center',lineHeight:1}}>{d.icon}</span>
                      <span style={{fontSize:8,fontWeight:600,color:d.locked?th.muted:th.mutedHi,flexShrink:0,width:80,letterSpacing:'.1px',fontFamily:th.body,opacity:d.locked?.5:1,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{d.label}</span>
                      <div style={{flex:1,height:3,borderRadius:2,background:'rgba(128,128,128,.1)',overflow:'hidden'}}>
                        {d.locked
                          ? <div style={{height:'100%',width:'100%',background:`repeating-linear-gradient(90deg,rgba(128,128,128,.12) 0px,rgba(128,128,128,.12) 5px,transparent 5px,transparent 9px)`,borderRadius:2}}/>
                          : <div style={{height:'100%',width:`${(d.score/d.max)*100}%`,background:d.col,borderRadius:2,transition:'width 1.3s cubic-bezier(.4,0,.2,1)'}}/>
                        }
                      </div>
                      <span style={{fontSize:8,fontWeight:700,color:d.locked?th.muted:d.col,flexShrink:0,width:26,textAlign:'right'}}>
                        {d.locked ? '🔒' : `${d.score}/${d.max}`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* ── Footer: baseline context + CTA ── */}
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,paddingTop:10,borderTop:`1px solid ${th.border}`}}>
              {wellnessData?.baseline?.available ? (
                <span style={{
                  fontSize:9,fontWeight:700,padding:'2px 9px',borderRadius:50,flexShrink:0,
                  background: wellnessData.baseline.context==='above_norm'?'rgba(0,229,160,.1)':wellnessData.baseline.context==='below_norm'?'rgba(255,107,138,.1)':'rgba(128,128,128,.08)',
                  color:      wellnessData.baseline.context==='above_norm'?th.accentRaw:wellnessData.baseline.context==='below_norm'?th.roseRaw:th.mutedHi,
                  border:`1px solid ${wellnessData.baseline.context==='above_norm'?th.accentRaw:wellnessData.baseline.context==='below_norm'?th.roseRaw:th.border}22`,
                }}>
                  {wellnessData.baseline.context==='above_norm'?'↑ Above your range':wellnessData.baseline.context==='below_norm'?'↓ Below your range':'≈ Within your range'}
                </span>
              ) : (
                <span style={{fontSize:9,color:th.muted}}>
                  {wellnessLoading ? 'Loading…' : 'Open for full analysis'}
                </span>
              )}
              <div style={{display:'flex',alignItems:'center',gap:5,fontSize:11,fontWeight:700,color:wellGrade.col,flexShrink:0}}>
                <span>Full analysis</span><span>↗</span>
              </div>
            </div>

          </div>
        </GlowCard>
      );

      case 'helpzone': return (
        <GlowCard key={id} intensity={8} onClick={()=>navigate('helpzone')} glow='rgba(177,111,255,.1)'
          style={{background:'linear-gradient(135deg,rgba(92,79,199,.18),rgba(177,111,255,.1))',border:`1px solid rgba(177,111,255,.25)`,cursor:'pointer'}}>
          <div style={{padding:'18px 22px',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <div style={{display:'flex',alignItems:'center',gap:13}}>
              {drag}
              <span style={{fontSize:34,filter:'drop-shadow(0 0 14px rgba(177,111,255,.6))',animation:'hs5-float 3.5s ease-in-out infinite'}}>🌈</span>
              <div>
                <h3 style={{margin:0,fontSize:15,fontWeight:800,color:th.isDark?'#e8deff':'#4a1e8a',fontFamily:th.body}}>HelpZone</h3>
                <p style={{margin:'3px 0 0',fontSize:12,color:th.isDark?'rgba(232,222,255,.5)':'rgba(74,30,138,.5)'}}>Breathing · Meditation · Sounds</p>
              </div>
            </div>
            <div style={{width:30,height:30,borderRadius:'50%',background:'rgba(177,111,255,.15)',border:'1px solid rgba(177,111,255,.25)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:15,color:th.isDark?'rgba(232,222,255,.6)':'#7c3fc4'}}>→</div>
          </div>
        </GlowCard>
      );

      case 'week-comparison': return weekComp ? (
        <GlowCard key={id} intensity={6}>
          <div style={{padding:'22px 24px'}}>
            <SH title="Week vs Last Week" sub={weekComp.has_comparison?'14-day performance trend':'Keep journaling to unlock'} dragHandle={drag}
              action={
                <button className="hs5-btn" onClick={e=>{ripple(e);loadWeekDetail();}}
                  disabled={weekDetailLoading}
                  style={{padding:'7px 16px',borderRadius:50,fontSize:11,fontWeight:700,cursor:'pointer',
                    border:`1px solid ${th.accent}`,position:'relative',overflow:'hidden',
                    background:`linear-gradient(135deg,${th.accent},${th.accentDk})`,
                    color:'#050c09',fontFamily:th.body,display:'flex',alignItems:'center',gap:6,
                    opacity:weekDetailLoading?.7:1}}>
                  {weekDetailLoading?<><span style={{width:10,height:10,border:'2px solid rgba(5,12,9,.3)',borderTop:'2px solid #050c09',borderRadius:'50%',animation:'hs5-spin 0.8s linear infinite',display:'inline-block'}}/>Loading…</>:<>📊 Full Report</>}
                </button>
              }/>
            {weekComp.has_comparison?(()=>{
              const d=weekComp.deltas,cur=weekComp.current;
              const dC={up:th.accentRaw,down:th.roseRaw,same:th.goldRaw};
              const dA={up:'↗',down:'↘',same:'→'};
              const dB={up:'rgba(0,229,160,.07)',down:'rgba(255,107,138,.07)',same:'rgba(255,208,96,.07)'};
              const trendInfo = cur.intra_week_trend === 'improving'
                ? {icon:'📈',label:'Improving this week',col:th.accentRaw,bg:'rgba(0,229,160,.1)'}
                : cur.intra_week_trend === 'declining'
                ? {icon:'📉',label:'Declining this week', col:th.roseRaw, bg:'rgba(255,107,138,.1)'}
                : {icon:'〰️',label:'Stable this week',   col:th.goldRaw, bg:'rgba(255,208,96,.1)'};
              return <>
                <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:10,marginBottom:12}}>
                  {[{l:'Avg Mood',i:'😊',c:cur.avg_mood!=null?`${cur.avg_mood.toFixed(1)}/5`:'—',d:d.mood!=null?(d.mood>0?`+${d.mood.toFixed(1)}`:d.mood.toFixed(1)):null,dir:d.mood_dir},
                    {l:'Entries',i:'📝',c:cur.entries,d:d.entries!=null?(d.entries>0?`+${d.entries}`:String(d.entries)):null,dir:d.entries_dir},
                    {l:'Positive',i:'🌱',c:`${cur.positive_pct}%`,d:d.positive_pct!=null?(d.positive_pct>0?`+${d.positive_pct}%`:`${d.positive_pct}%`):null,dir:d.positive_pct_dir},
                  ].map((m,i)=>(
                    <div key={i} style={{padding:'13px 10px',borderRadius:14,background:m.dir?dB[m.dir]:'rgba(128,128,128,.04)',border:`1px solid ${th.border}`,textAlign:'center'}}>
                      <div style={{fontSize:17,marginBottom:5}}>{m.i}</div>
                      <div style={{fontSize:17,fontWeight:800,color:th.text,fontFamily:th.body,lineHeight:1}}>{m.c}</div>
                      <div style={{fontSize:10,color:th.muted,margin:'4px 0 8px',textTransform:'uppercase',letterSpacing:'.4px'}}>{m.l}</div>
                      {m.d!=null?<div style={{display:'inline-flex',alignItems:'center',gap:3,padding:'3px 9px',borderRadius:50,background:'rgba(128,128,128,.1)',fontSize:11,fontWeight:700,color:m.dir?dC[m.dir]:th.muted}}>{dA[m.dir||'same']} {m.d}</div>
                      :<div style={{fontSize:10,color:th.muted,opacity:.5}}>no prev data</div>}
                    </div>
                  ))}
                </div>
                {/* Intra-week trend badge */}
                <div style={{display:'flex',alignItems:'center',gap:8,padding:'8px 12px',borderRadius:10,background:trendInfo.bg,border:`1px solid ${trendInfo.col}22`}}>
                  <span style={{fontSize:13}}>{trendInfo.icon}</span>
                  <span style={{fontSize:11,fontWeight:700,color:trendInfo.col}}>{trendInfo.label}</span>
                </div>
              </>;
            })():(
              <div>
                <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:10,marginBottom:12}}>
                  {[{i:'😊',l:'Avg Mood',v:weekComp.current?.avg_mood!=null?`${weekComp.current.avg_mood.toFixed(1)}/5`:'—'},{i:'📝',l:'Entries',v:weekComp.current?.entries??0},{i:'🌱',l:'Positive',v:`${weekComp.current?.positive_pct??0}%`}].map((m,i)=>(
                    <div key={i} style={{padding:'13px 10px',borderRadius:14,background:'rgba(128,128,128,.05)',border:`1px solid ${th.border}`,textAlign:'center'}}>
                      <div style={{fontSize:17,marginBottom:5}}>{m.i}</div>
                      <div style={{fontSize:17,fontWeight:800,color:th.text,fontFamily:th.body}}>{m.v}</div>
                      <div style={{fontSize:10,color:th.muted,marginTop:4,textTransform:'uppercase',letterSpacing:'.4px'}}>{m.l}</div>
                    </div>
                  ))}
                </div>
                <div style={{display:'flex',alignItems:'center',gap:8,padding:'9px 13px',borderRadius:10,background:'rgba(255,208,96,.08)',border:'1px solid rgba(255,208,96,.2)'}}>
                  <span style={{fontSize:13}}>🌱</span>
                  <span style={{fontSize:11,color:th.goldRaw,fontWeight:600}}>No previous week data yet — comparisons unlock after your second week of journaling</span>
                </div>
              </div>
            )}
          </div>
        </GlowCard>
      ) : null;

      case 'mood-balance': return pieData.length>0 ? (
        <GlowCard key={id} intensity={6}>
          <div style={{padding:'22px 24px'}}>
            <SH title="Mood balance" dragHandle={drag}/>
            <div style={{display:'flex',alignItems:'center',gap:16}}>
              <div style={{width:108,height:108,flexShrink:0}}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={26} outerRadius={50} dataKey="value" paddingAngle={4}>
                      {pieData.map((e,i)=><Cell key={i} fill={e.color} style={{filter:`drop-shadow(0 0 6px ${e.color}65)`}}/>)}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={{flex:1}}>
                {pieData.map((p,i)=>(
                  <div key={i} style={{display:'flex',alignItems:'center',gap:8,marginBottom:9}}>
                    <div style={{width:8,height:8,borderRadius:'50%',background:p.color,flexShrink:0,boxShadow:`0 0 8px ${p.color}`}}/>
                    <span style={{flex:1,fontSize:13,color:th.muted}}>{p.name}</span>
                    <span style={{fontSize:16,fontWeight:800,color:th.text,fontFamily:th.body}}>{p.value}</span>
                  </div>
                ))}
                {totSent>0&&<div style={{marginTop:8,padding:'5px 10px',background:'rgba(0,229,160,.09)',borderRadius:10,fontSize:12,color:th.accent,fontWeight:700,border:`1px solid rgba(0,229,160,.2)`}}>{posRatio}% positive</div>}
              </div>
            </div>
          </div>
        </GlowCard>
      ) : null;

      case 'top-themes': return (
        <GlowCard key={id} intensity={6}>
          <div style={{padding:'22px 24px'}}>

            {/* ── Header: title + period pill selector ── */}
            <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:18,flexWrap:'wrap',gap:10}}>
              <div style={{display:'flex',alignItems:'flex-start',gap:10}}>
                {drag}
                <div>
                  <h2 style={{fontSize:16,fontWeight:800,color:th.text,margin:0,fontFamily:th.body,letterSpacing:'-.2px'}}>
                    {themesPeriod==='day' ? "Today's themes" : themesPeriod==='month' ? "This month's themes" : "This week's themes"}
                  </h2>
                  {themesData?.label && (
                    <p style={{fontSize:11,color:th.muted,margin:'4px 0 0',fontFamily:th.mono}}>
                      {themesData.label}
                      {themesData.total_entries > 0 && (
                        <span style={{marginLeft:6,padding:'1px 7px',borderRadius:50,background:'rgba(128,128,128,.08)',border:`1px solid ${th.border}`,fontSize:10}}>
                          {themesData.total_entries} {themesData.total_entries===1?'entry':'entries'}
                        </span>
                      )}
                    </p>
                  )}
                </div>
              </div>

              {/* Period pill selector */}
              <div style={{display:'flex',gap:3,background:'rgba(128,128,128,.07)',borderRadius:10,padding:3,border:`1px solid ${th.border}`,flexShrink:0}}>
                {[['day','Day'],['week','Week'],['month','Month']].map(([p,lbl])=>(
                  <button key={p}
                    onClick={()=>{
                      setThemesPeriod(p);
                      loadThemes(p);
                    }}
                    style={{
                      padding:'5px 12px',borderRadius:8,border:'none',cursor:'pointer',
                      fontSize:11,fontWeight:700,fontFamily:th.body,
                      transition:'all .18s',
                      background: themesPeriod===p
                        ? (th.isDark?'rgba(0,229,160,.18)':'rgba(0,158,109,.15)')
                        : 'transparent',
                      color: themesPeriod===p ? th.accentRaw : th.muted,
                      boxShadow: themesPeriod===p ? `0 2px 8px ${th.accentRaw}20` : 'none',
                    }}>
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            {/* ── Content ── */}
            {themesLoading ? (
              /* Loading skeleton */
              <div style={{display:'flex',flexWrap:'wrap',gap:8}}>
                {[88,110,72,96,80].map((w,i)=>(
                  <div key={i} className="hs5-skel" style={{height:32,width:w,borderRadius:50}}/>
                ))}
              </div>
            ) : !themesData?.has_data ? (
              /* Empty state */
              <div style={{textAlign:'center',padding:'28px 16px'}}>
                <div style={{fontSize:32,marginBottom:10}}>
                  {themesPeriod==='day' ? '🌅' : themesPeriod==='month' ? '📅' : '🗓️'}
                </div>
                <div style={{fontSize:13,fontWeight:700,color:th.mutedHi,marginBottom:5}}>
                  No themes {themesPeriod==='day'?'today':themesPeriod==='month'?'this month':'this week'} yet
                </div>
                <div style={{fontSize:11,color:th.muted,lineHeight:1.6}}>
                  Write a journal entry and your themes will appear here.
                </div>
              </div>
            ) : (
              /* Theme chips */
              <div style={{display:'flex',flexWrap:'wrap',gap:8}}>
                {(themesData.topics||[]).map((t,i)=>{
                  const pal=[
                    {bg:`rgba(0,229,160,.1)`,  col:th.accentRaw},
                    {bg:`rgba(61,158,255,.1)`, col:th.blueRaw},
                    {bg:`rgba(255,107,138,.1)`,col:th.roseRaw},
                    {bg:`rgba(255,208,96,.1)`, col:th.goldRaw},
                    {bg:`rgba(0,212,224,.1)`,  col:th.tealRaw},
                    {bg:`rgba(177,111,255,.1)`,col:th.violetRaw},
                  ];
                  const c=pal[i%pal.length];
                  /* Bar width: proportional to top count */
                  const maxCount = themesData.topics[0]?.count || 1;
                  const barPct   = Math.round((t.count/maxCount)*100);
                  return (
                    <div key={i} className="hs5-topic"
                      title={`${t.display} — mentioned ${t.count} time${t.count!==1?'s':''}`}
                      style={{
                        padding:'7px 14px',borderRadius:50,
                        fontSize:12,fontWeight:700,
                        background:c.bg,color:c.col,
                        border:`1px solid ${c.col}30`,
                        boxShadow:`0 2px 10px ${c.col}20`,
                        position:'relative',overflow:'hidden',
                        cursor:'default',
                      }}>
                      {/* Subtle fill bar behind chip showing relative frequency */}
                      <div style={{
                        position:'absolute',left:0,top:0,bottom:0,
                        width:`${barPct}%`,
                        background:`${c.col}10`,
                        borderRadius:50,
                        pointerEvents:'none',
                      }}/>
                      <span style={{position:'relative'}}>
                        {t.icon} {t.display}
                      </span>
                      <span style={{opacity:.45,marginLeft:5,position:'relative'}}>×{t.count}</span>
                    </div>
                  );
                })}
              </div>
            )}

          </div>
        </GlowCard>
      );

      case 'recent-reflections': return recentJournals.length>0 ? (
        <GlowCard key={id} intensity={5}>
          <div style={{padding:'22px 24px'}}>
            <SH title="Recent reflections" dragHandle={drag}
              action={<button className="hs5-btn" onClick={()=>navigate('journal')} style={{fontSize:12,fontWeight:700,color:th.accent,background:'none',border:'none',cursor:'pointer',fontFamily:th.body,padding:'4px 8px',borderRadius:8,position:'relative',overflow:'hidden'}}>View all →</button>}/>
            <div style={{display:'flex',flexDirection:'column',gap:10}}>
              {recentJournals.map((j,i)=>{
                const sc={positive:th.accentRaw,negative:th.roseRaw,neutral:th.goldRaw}[j.sentiment]||th.goldRaw;
                return (
                  <div key={i} style={{padding:'12px 14px',background:'rgba(128,128,128,.06)',borderRadius:14,border:`1px solid ${th.border}`,transition:'all .18s'}}>
                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
                      <span style={{fontSize:11,fontWeight:600,color:th.muted,fontFamily:th.mono}}>{new Date(j.timestamp).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})}</span>
                      <span style={{padding:'3px 9px',borderRadius:50,fontSize:11,fontWeight:700,background:`${sc}15`,color:sc,border:`1px solid ${sc}28`}}>{sentEmoji(j.sentiment)} {j.sentiment}</span>
                    </div>
                    <p style={{margin:0,fontSize:13,color:th.mutedHi,lineHeight:1.6}}>{(j.content||j.entry||'').slice(0,80)}…</p>
                    {j.insight&&<div style={{marginTop:7,fontSize:11,color:th.muted,fontStyle:'italic'}}>💭 {j.insight.slice(0,55)}…</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </GlowCard>
      ) : null;

      case 'quick-actions': return (
        <div key={id} style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
          {[
            {icon:'✍️',lbl:'Write',sub:'Open journal',col:th.accentRaw,glow:'rgba(0,229,160,.18)',brd:'rgba(0,229,160,.28)',page:'journal'},
            {icon:'💭',lbl:'Talk',sub:'AI companion',col:th.blueRaw,glow:'rgba(61,158,255,.18)',brd:'rgba(61,158,255,.28)',page:'chatbot'},
          ].map((b,i)=>(
            <button key={i} className="hs5-btn hs5-haptic-press" onClick={e=>{ripple(e);haptic(e,'medium');navigate(b.page);}}
              style={{display:'flex',flexDirection:'column',alignItems:'center',gap:7,padding:'22px 14px',border:`1px solid ${b.brd}`,borderRadius:19,cursor:'pointer',background:`linear-gradient(145deg,${b.glow},rgba(128,128,128,.04))`,fontFamily:th.body,position:'relative',overflow:'hidden',boxShadow:`0 6px 28px ${b.glow}`}}>
              <span style={{fontSize:30,filter:`drop-shadow(0 0 10px ${b.glow})`}}>{b.icon}</span>
              <span style={{fontSize:14,fontWeight:800,color:b.col}}>{b.lbl}</span>
              <span style={{fontSize:11,color:th.muted}}>{b.sub}</span>
            </button>
          ))}
        </div>
      );

      default: return null;
    }
  };

  // ── Wellness Modal ───────────────────────────────────────────────────────────
  const WellnessModal = () => {
    if (!showWellModal) return null;
    const wd          = wellnessData;
    const isCritical  = wellScore < 30;
    const dims        = wd?.dimensions || wellDim;
    const baseline    = wd?.baseline;
    const patterns    = wd?.patterns  || [];
    const heatmap     = wd?.heatmap   || [];
    const marginal    = wd?.marginal_gains || [];

    // ── Heatmap cell colour ───────────────────────────────────────────────
    const heatCol = (cell) => {
      if (!cell.mood && !cell.has_entry) return th.isDark?'rgba(255,255,255,.04)':'rgba(0,0,0,.06)';
      if (cell.mood) {
        const m = cell.mood;
        if (m >= 4.5) return th.accentRaw;
        if (m >= 3.5) return th.blueRaw;
        if (m >= 2.5) return th.goldRaw;
        if (m >= 1.5) return th.tealRaw;
        return th.roseRaw;
      }
      const sc = {positive:th.accentRaw,neutral:th.goldRaw,negative:th.roseRaw,crisis:'#ff4466'};
      return sc[cell.sentiment] || th.isDark?'rgba(255,255,255,.12)':'rgba(0,0,0,.12)';
    };

    // ── 7-day sparkline data for History tab ─────────────────────────────
    const histData = sparklines.wellness.map((v,i)=>{
      const d=new Date(); d.setDate(d.getDate()-(6-i));
      return { day:d.toLocaleDateString('en-US',{weekday:'short'}), score:v||0, positive:sparklines.positive[i]||0, entries:sparklines.entries[i]||0 };
    });
    const histHasData = histData.some(d=>d.score>0);

    return (
      <div style={{position:'fixed',inset:0,background:th.overlay,backdropFilter:'blur(18px)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:2500,padding:24}}
        onClick={()=>setShowWellModal(false)}>
        <div style={{background:th.modalBg,border:`1px solid ${isCritical?'rgba(255,68,102,.5)':wellGrade.col+'44'}`,borderRadius:24,width:'100%',maxWidth:640,maxHeight:'92vh',overflow:'hidden',display:'flex',flexDirection:'column',boxShadow:`0 32px 80px rgba(0,0,0,.6), 0 0 60px ${wellGrade.col}18`,animation:'hs5-modal .35s cubic-bezier(.22,1,.36,1)'}}
          onClick={e=>e.stopPropagation()}>

          {/* ── Modal Header ── */}
          <div style={{padding:'22px 24px 18px',borderBottom:`1px solid ${th.border}`,background:`linear-gradient(135deg,${wellGrade.bg},transparent)`,flexShrink:0}}>
            <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',gap:12}}>
              <div style={{display:'flex',alignItems:'center',gap:14,flex:1,minWidth:0}}>
                <WellnessRing score={wellScore} baselineLow={baseline?.low} baselineHigh={baseline?.high}/>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{display:'flex',alignItems:'center',flexWrap:'wrap',gap:6,marginBottom:5}}>
                    <h2 style={{fontSize:18,fontWeight:800,color:th.text,margin:0,fontFamily:th.body}}>Wellbeing Index</h2>
                    <span style={{fontSize:11,padding:'3px 10px',borderRadius:50,background:wellGrade.bg,color:wellGrade.col,fontWeight:800,border:`1px solid ${wellGrade.col}55`,flexShrink:0}}>
                      {wellGrade.emoji} {wellGrade.g}
                    </span>
                    {wellScoreDelta != null && (
                      <span style={{fontSize:11,padding:'3px 10px',borderRadius:50,fontWeight:800,flexShrink:0,
                        background:wellScoreDelta>0?'rgba(0,229,160,.14)':wellScoreDelta<0?'rgba(255,107,138,.14)':'rgba(128,128,128,.1)',
                        color:wellScoreDelta>0?th.accentRaw:wellScoreDelta<0?th.roseRaw:th.muted,
                        border:`1px solid ${wellScoreDelta>0?th.accentRaw:wellScoreDelta<0?th.roseRaw:th.border}33`}}>
                        {wellScoreDelta>0?`↑ +${wellScoreDelta} pts`:wellScoreDelta<0?`↓ ${wellScoreDelta} pts`:'→ unchanged'}
                      </span>
                    )}
                  </div>
                  {/* Baseline context line */}
                  {baseline?.available ? (
                    <p style={{margin:0,fontSize:12,color:th.mutedHi,lineHeight:1.5}}>
                      <span style={{fontWeight:700,color: baseline.context==='above_norm'?th.accentRaw:baseline.context==='below_norm'?th.roseRaw:th.mutedHi}}>
                        {baseline.context==='above_norm'?'↑ ':baseline.context==='below_norm'?'↓ ':'≈ '}
                      </span>
                      {baseline.label}{' '}
                      <span style={{color:th.muted,fontSize:11}}>(your range: {baseline.low}–{baseline.high})</span>
                    </p>
                  ) : (
                    <p style={{margin:0,fontSize:12,color:th.muted,lineHeight:1.5}}>
                      {isCritical?'We\'re here with you — small steps forward still count 🤍':wellScore>=70?'Making great progress — keep the momentum 🌟':wellScore>=50?'Building healthy habits — stay consistent 🌱':'Every step forward counts 💚'}
                    </p>
                  )}
                </div>
              </div>
              <button onClick={()=>setShowWellModal(false)} style={{width:32,height:32,borderRadius:'50%',border:`1px solid ${th.border}`,background:'rgba(128,128,128,.08)',color:th.muted,fontSize:16,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>✕</button>
            </div>
          </div>

          {/* ── Tabs ── */}
          <div style={{display:'flex',gap:0,borderBottom:`1px solid ${th.border}`,flexShrink:0}}>
            {[['overview','📊 Breakdown'],['patterns','🔍 Patterns'],['history','📅 30 Days'],['support','💙 Support']].map(([t,lbl])=>(
              <button key={t} onClick={()=>setWellTab(t)}
                style={{flex:1,padding:'11px 6px',fontSize:11,fontWeight:700,cursor:'pointer',border:'none',
                  borderBottom:`2px solid ${wellTab===t?wellGrade.col:'transparent'}`,
                  background:'transparent',color:wellTab===t?wellGrade.col:th.muted,fontFamily:th.body,transition:'all .18s',
                  position:'relative'}}>
                {lbl}
                {/* Indicator dot on Support tab when critical */}
                {t==='support' && isCritical && (
                  <span style={{position:'absolute',top:8,right:14,width:6,height:6,borderRadius:'50%',background:'#ff4466'}}/>
                )}
              </button>
            ))}
          </div>

          {/* ── Tab Content ── */}
          <div style={{padding:'22px 24px',overflowY:'auto',flex:1}}>

            {/* ══ OVERVIEW / BREAKDOWN ══ */}
            {wellTab==='overview' && (<>
              {/* 3-stat strip */}
              <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:10,marginBottom:18}}>
                {[
                  {l:'Total Score', v:`${wellScore}/100`, col:wellGrade.col},
                  {l:'Streak',      v:`🔥 ${streak}d`,   col:'#ffb347'},
                  {l:'7-day mood',  v:wellnessData?.dimensions?.[0]?.desc?.replace(' this week','')??`${stats.avgMood.toFixed(1)}/5`, col:'#00e5a0'},
                ].map((s,i)=>(
                  <div key={i} style={{padding:'12px',borderRadius:13,background:'rgba(128,128,128,.05)',border:`1px solid ${th.border}`,textAlign:'center'}}>
                    <div style={{fontSize:15,fontWeight:800,color:s.col,fontFamily:th.body}}>{s.v}</div>
                    <div style={{fontSize:10,color:th.muted,textTransform:'uppercase',letterSpacing:'.5px',marginTop:3}}>{s.l}</div>
                  </div>
                ))}
              </div>

              {/* Dimension breakdown cards */}
              <div style={{display:'flex',flexDirection:'column',gap:10,marginBottom:16}}>
                {dims.map(d=>(
                  <div key={d.key} style={{padding:'14px 16px',borderRadius:14,background:d.locked?'rgba(128,128,128,.04)':`${d.col}08`,border:`1px solid ${d.locked?th.border:d.col+'22'}`,opacity:d.locked?.65:1}}>
                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:6}}>
                      <div>
                        <span style={{fontSize:13,fontWeight:700,color:d.locked?th.muted:th.text}}>{d.icon} {d.label}</span>
                        <span style={{fontSize:11,color:th.muted,marginLeft:8}}>{d.desc}</span>
                      </div>
                      <span style={{fontSize:13,fontWeight:800,color:d.locked?th.muted:d.col,minWidth:40,textAlign:'right',flexShrink:0}}>
                        {d.locked?'🔒':`${d.score}/${d.max}`}
                      </span>
                    </div>
                    <div style={{height:6,borderRadius:3,background:'rgba(128,128,128,.1)',overflow:'hidden',marginBottom: d.locked?6:0}}>
                      {d.locked
                        ? <div style={{height:'100%',width:'100%',background:`repeating-linear-gradient(90deg,rgba(128,128,128,.1) 0,rgba(128,128,128,.1) 7px,transparent 7px,transparent 12px)`}}/>
                        : <div style={{height:'100%',width:`${(d.score/d.max)*100}%`,background:`linear-gradient(90deg,${d.col},${d.col}bb)`,borderRadius:3,transition:'width 1.4s cubic-bezier(.4,0,.2,1)'}}/>
                      }
                    </div>
                    {d.locked && d.unlock && (
                      <div style={{marginTop:4,fontSize:11,color:th.muted,fontStyle:'italic'}}>{d.unlock}</div>
                    )}
                  </div>
                ))}
              </div>

              {/* Marginal gain hints */}
              {marginal.length > 0 && (
                <div style={{padding:'14px 16px',borderRadius:14,background:`${wellGrade.col}08`,border:`1px solid ${wellGrade.col}22`}}>
                  <div style={{fontSize:11,fontWeight:800,textTransform:'uppercase',letterSpacing:'.6px',color:wellGrade.col,marginBottom:10}}>⚡ Quick wins</div>
                  <div style={{display:'flex',flexDirection:'column',gap:7}}>
                    {marginal.map((g,i)=>(
                      <div key={i} style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:10}}>
                        <span style={{fontSize:12,color:th.mutedHi,lineHeight:1.5,flex:1}}>{g.action}</span>
                        <span style={{fontSize:11,fontWeight:800,color:wellGrade.col,flexShrink:0,padding:'2px 9px',borderRadius:50,background:`${wellGrade.col}15`,border:`1px solid ${wellGrade.col}30`}}>+{g.gain} pts</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Score composition bar */}
              <div style={{marginTop:12,padding:'12px 14px',borderRadius:12,background:'rgba(128,128,128,.04)',border:`1px solid ${th.border}`}}>
                <div style={{display:'flex',justifyContent:'space-between',marginBottom:7}}>
                  <span style={{fontSize:11,fontWeight:700,color:th.mutedHi}}>Score composition</span>
                  <span style={{fontSize:13,fontWeight:800,color:wellGrade.col}}>{wellScore}/100</span>
                </div>
                <div style={{height:9,borderRadius:5,overflow:'hidden',display:'flex',gap:1}}>
                  {dims.map(d=>(
                    <div key={d.key} style={{height:'100%',width:`${(d.score/100)*100}%`,background:d.col,transition:'width 1.4s ease'}}/>
                  ))}
                </div>
                <div style={{display:'flex',gap:10,marginTop:7,flexWrap:'wrap'}}>
                  {dims.map(d=>(
                    <div key={d.key} style={{display:'flex',alignItems:'center',gap:4}}>
                      <div style={{width:7,height:7,borderRadius:2,background:d.locked?'rgba(128,128,128,.3)':d.col}}/>
                      <span style={{fontSize:9,color:d.locked?th.muted:th.mutedHi}}>{d.label}{d.locked?' 🔒':` ${d.score}pt`}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>)}

            {/* ══ PATTERNS ══ */}
            {wellTab==='patterns' && (<>
              <p style={{margin:'0 0 16px',fontSize:12,color:th.muted,lineHeight:1.6}}>
                Personalised observations drawn from your mood logs and journal entries over the last 7 days.
              </p>

              {patterns.length === 0 ? (
                <div style={{textAlign:'center',padding:'40px 20px'}}>
                  <div style={{fontSize:36,marginBottom:12}}>🌱</div>
                  <div style={{fontSize:14,fontWeight:700,color:th.mutedHi,marginBottom:6}}>No patterns yet</div>
                  <div style={{fontSize:12,color:th.muted}}>Log your mood and write journal entries for a few days — personalised insights will appear here.</div>
                </div>
              ) : (
                <div style={{display:'flex',flexDirection:'column',gap:12}}>
                  {patterns.map((p,i)=>(
                    <div key={i} style={{padding:'16px 18px',borderRadius:16,background:`${p.col}0e`,border:`1px solid ${p.col}2a`}}>
                      <div style={{display:'flex',alignItems:'flex-start',gap:11,marginBottom:10}}>
                        <span style={{fontSize:22,flexShrink:0,lineHeight:1}}>{p.icon}</span>
                        <div style={{flex:1}}>
                          <div style={{fontSize:13,fontWeight:800,color:p.col,marginBottom:4,lineHeight:1.4}}>{p.observation}</div>
                          <div style={{fontSize:12,color:th.mutedHi,lineHeight:1.7}}>{p.meaning}</div>
                        </div>
                      </div>
                      <div style={{display:'flex',alignItems:'flex-start',gap:8,padding:'10px 12px',borderRadius:10,background:`${p.col}12`,border:`1px solid ${p.col}22`}}>
                        <span style={{fontSize:11,color:p.col,flexShrink:0,fontWeight:800,letterSpacing:'.3px',textTransform:'uppercase'}}>Try →</span>
                        <span style={{fontSize:12,color:th.text,lineHeight:1.6}}>{p.action}</span>
                      </div>
                      {(p.type==='topic' || p.type==='trajectory') && (
                        <button onClick={()=>{setShowWellModal(false);navigate('journal');}}
                          style={{marginTop:10,padding:'6px 14px',borderRadius:50,background:`${p.col}15`,border:`1px solid ${p.col}30`,color:p.col,fontSize:11,fontWeight:700,cursor:'pointer',fontFamily:th.body,transition:'all .15s'}}
                          onMouseEnter={e=>e.currentTarget.style.background=`${p.col}28`}
                          onMouseLeave={e=>e.currentTarget.style.background=`${p.col}15`}>
                          Open Journal →
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Today's weather detail */}
              {wd?.today_weather && (
                <div style={{marginTop:16,padding:'13px 16px',borderRadius:14,background:'rgba(128,128,128,.04)',border:`1px solid ${th.border}`,display:'flex',alignItems:'center',gap:10}}>
                  <span style={{fontSize:18,flexShrink:0}}>
                    {wd.today_mood>=4?'🌤️':wd.today_mood>=3?'🌤️':wd.today_mood?'🌧️':wd.today_has_entry?'✍️':'○'}
                  </span>
                  <div>
                    <div style={{fontSize:11,fontWeight:800,color:th.mutedHi,marginBottom:2,textTransform:'uppercase',letterSpacing:'.5px'}}>Today</div>
                    <div style={{fontSize:12,color:th.text,lineHeight:1.5}}>{wd.today_weather}</div>
                  </div>
                </div>
              )}
            </>)}

            {/* ══ 30-DAY HISTORY ══ */}
            {wellTab==='history' && (<>
              <p style={{margin:'0 0 14px',fontSize:12,color:th.muted,lineHeight:1.6}}>
                Your mood over the last 30 days. Each cell is one day — coloured by mood level. Grey = no log.
              </p>

              {/* Mood heatmap */}
              {heatmap.length > 0 ? (
                <>
                  <div style={{padding:'16px',borderRadius:16,background:'rgba(128,128,128,.04)',border:`1px solid ${th.border}`,marginBottom:16}}>
                    <div style={{fontSize:11,fontWeight:800,textTransform:'uppercase',letterSpacing:'.6px',color:th.mutedHi,marginBottom:12}}>🗓️ 30-Day Mood Heatmap</div>
                    <div style={{display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:4}}>
                      {heatmap.map((cell,i)=>{
                        const col = heatCol(cell);
                        const d   = new Date(cell.date+'T00:00:00');
                        const lbl = d.toLocaleDateString('en-US',{month:'short',day:'numeric'});
                        return (
                          <div key={i} title={`${lbl}: ${cell.mood?`Mood ${cell.mood}`:cell.has_entry?'Entry only':'No log'}`}
                            style={{aspectRatio:'1',borderRadius:5,background:col,
                              boxShadow: cell.mood||cell.has_entry?`0 0 0 1px ${col}44`:'none',
                              transition:'transform .1s',cursor:'default',
                              border:`1px solid ${th.isDark?'rgba(255,255,255,.05)':'rgba(0,0,0,.06)'}`,
                            }}
                            onMouseEnter={e=>e.currentTarget.style.transform='scale(1.25)'}
                            onMouseLeave={e=>e.currentTarget.style.transform='none'}/>
                        );
                      })}
                    </div>

                    {/* Legend */}
                    <div style={{display:'flex',gap:10,marginTop:12,flexWrap:'wrap',alignItems:'center'}}>
                      {[['😊',th.accentRaw,'Joyful'],['😌',th.blueRaw,'Peaceful'],['😐',th.goldRaw,'Neutral'],['😔',th.tealRaw,'Low'],['😢',th.roseRaw,'Struggling']].map(([e,c,l])=>(
                        <div key={l} style={{display:'flex',alignItems:'center',gap:4}}>
                          <div style={{width:10,height:10,borderRadius:3,background:c}}/>
                          <span style={{fontSize:9,color:th.mutedHi}}>{e} {l}</span>
                        </div>
                      ))}
                      <div style={{display:'flex',alignItems:'center',gap:4}}>
                        <div style={{width:10,height:10,borderRadius:3,background:th.isDark?'rgba(255,255,255,.05)':'rgba(0,0,0,.07)',border:`1px solid ${th.border}`}}/>
                        <span style={{fontSize:9,color:th.muted}}>No log</span>
                      </div>
                    </div>
                  </div>

                  {/* 7-day sparklines */}
                  {histHasData && (<>
                    <div style={{padding:'14px',borderRadius:16,background:'rgba(128,128,128,.04)',border:`1px solid ${th.border}`,marginBottom:12}}>
                      <div style={{fontSize:11,fontWeight:800,textTransform:'uppercase',letterSpacing:'.6px',color:wellGrade.col,marginBottom:10}}>⭐ Wellbeing trend — last 7 days</div>
                      <div style={{height:110}}>
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={histData} margin={{top:4,right:4,left:-20,bottom:0}}>
                            <defs>
                              <linearGradient id="wh1" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%"  stopColor={wellGrade.col} stopOpacity={.2}/>
                                <stop offset="95%" stopColor={wellGrade.col} stopOpacity={0}/>
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke={th.isDark?'rgba(255,255,255,.04)':'rgba(0,0,0,.06)'} vertical={false}/>
                            <XAxis dataKey="day" tick={{fontSize:9,fill:th.mutedRaw,fontFamily:th.body}} axisLine={false} tickLine={false}/>
                            <YAxis domain={[0,100]} tick={{fontSize:8,fill:th.mutedRaw}} axisLine={false} tickLine={false} width={24}/>
                            <Tooltip content={<DarkTip fmt={v=>`${v} pts`}/>}/>
                            <Area type="monotone" dataKey="score" stroke={wellGrade.col} strokeWidth={2.5} fill="url(#wh1)"
                              dot={{r:4,fill:wellGrade.col,strokeWidth:0,filter:`drop-shadow(0 0 4px ${wellGrade.col})`}}/>
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div style={{padding:'14px',borderRadius:16,background:'rgba(128,128,128,.04)',border:`1px solid ${th.border}`}}>
                      <div style={{fontSize:11,fontWeight:800,textTransform:'uppercase',letterSpacing:'.6px',color:th.violetRaw,marginBottom:10}}>✍️ Journal entries — last 7 days</div>
                      <div style={{display:'flex',gap:6,alignItems:'flex-end',height:56}}>
                        {histData.map((d,i)=>{
                          const maxE=Math.max(...histData.map(x=>x.entries),1);
                          const h=d.entries>0?Math.max(8,Math.round((d.entries/maxE)*48)):4;
                          return (
                            <div key={i} style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center',gap:3}}>
                              <span style={{fontSize:7,color:d.entries>0?th.violetRaw:th.muted,fontWeight:700}}>{d.entries||''}</span>
                              <div style={{width:'100%',height:h,borderRadius:3,background:d.entries>0?`linear-gradient(180deg,${th.violetRaw},${th.violetRaw}88)`:'rgba(128,128,128,.1)',boxShadow:d.entries>0?`0 0 8px ${th.violetRaw}40`:'none',transition:'height .8s ease'}}/>
                              <span style={{fontSize:7,color:th.muted}}>{d.day}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </>)}
                </>
              ) : (
                <div style={{textAlign:'center',padding:'40px 20px',color:th.muted}}>
                  <div style={{fontSize:36,marginBottom:12}}>📅</div>
                  <div style={{fontSize:14,fontWeight:700,color:th.mutedHi,marginBottom:6}}>No history yet</div>
                  <div style={{fontSize:12}}>Log your mood daily to build your 30-day heatmap.</div>
                </div>
              )}
            </>)}

            {/* ══ SUPPORT ══ */}
            {wellTab==='support' && (<>
              {isCritical && (
                <div style={{marginBottom:18,padding:'18px 20px',borderRadius:16,background:'rgba(255,68,102,.08)',border:'1px solid rgba(255,68,102,.28)'}}>
                  <div style={{display:'flex',alignItems:'flex-start',gap:12,marginBottom:14}}>
                    <span style={{fontSize:24,flexShrink:0}}>🤍</span>
                    <div>
                      <div style={{fontSize:14,fontWeight:800,color:'#ff4466',marginBottom:6,fontFamily:th.body}}>You don't have to navigate this alone</div>
                      <div style={{fontSize:12,color:th.mutedHi,lineHeight:1.75}}>
                        Your wellbeing score is low right now — and that's okay. Scores are a guide, not a judgement.
                        What matters is that you're here. Be gentle with yourself.
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Crisis resources */}
              <div style={{marginBottom:18,padding:'14px 16px',borderRadius:14,background:'rgba(128,128,128,.04)',border:`1px solid ${th.border}`}}>
                <div style={{fontSize:11,fontWeight:800,textTransform:'uppercase',letterSpacing:'.6px',color:th.mutedHi,marginBottom:12}}>Crisis resources — always available</div>
                {[
                  {label:'988 Suicide & Crisis Lifeline', sub:'Call or text 988 — free, confidential, 24/7', col:'#ff6b8a'},
                  {label:'Crisis Text Line',              sub:'Text HOME to 741741',                          col:'#ff8c42'},
                  {label:'International Association for Suicide Prevention', sub:'https://www.iasp.info/resources/Crisis_Centres/', col:th.blueRaw},
                ].map((r,i)=>(
                  <div key={i} style={{padding:'11px 14px',borderRadius:12,background:`${r.col}0e`,border:`1px solid ${r.col}25`,marginBottom:8}}>
                    <div style={{fontSize:12,fontWeight:700,color:r.col}}>{r.label}</div>
                    <div style={{fontSize:11,color:th.muted,marginTop:2}}>{r.sub}</div>
                  </div>
                ))}
              </div>

              {/* In-app support */}
              <div style={{padding:'14px 16px',borderRadius:14,background:'rgba(128,128,128,.04)',border:`1px solid ${th.border}`,marginBottom:16}}>
                <div style={{fontSize:11,fontWeight:800,textTransform:'uppercase',letterSpacing:'.6px',color:th.mutedHi,marginBottom:12}}>In-app tools</div>
                <div style={{display:'flex',flexDirection:'column',gap:9}}>
                  {[
                    {icon:'💬',label:'Talk to the AI companion',sub:'Sometimes writing it out helps — no judgement',page:'chatbot',col:th.blueRaw},
                    {icon:'🌈',label:'HelpZone',               sub:'Breathing, meditation and calming sounds',page:'helpzone',col:th.violetRaw},
                    {icon:'📝',label:'Write a journal entry',  sub:'Even a single sentence names what\'s happening',page:'journal', col:th.accentRaw},
                  ].map((r,i)=>(
                    <div key={i} onClick={()=>{setShowWellModal(false);navigate(r.page);}}
                      style={{padding:'11px 14px',borderRadius:12,cursor:'pointer',background:`${r.col}0e`,border:`1px solid ${r.col}25`,display:'flex',alignItems:'center',gap:12,transition:'transform .15s'}}
                      onMouseEnter={e=>e.currentTarget.style.transform='translateY(-1px)'}
                      onMouseLeave={e=>e.currentTarget.style.transform='none'}>
                      <span style={{fontSize:20,flexShrink:0}}>{r.icon}</span>
                      <div style={{flex:1}}>
                        <div style={{fontSize:12,fontWeight:700,color:r.col}}>{r.label}</div>
                        <div style={{fontSize:11,color:th.muted,marginTop:2}}>{r.sub}</div>
                      </div>
                      <span style={{fontSize:14,color:r.col,flexShrink:0}}>→</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Affirmation */}
              <div style={{padding:'13px 16px',borderRadius:13,background:`${wellGrade.col}08`,border:`1px solid ${wellGrade.col}20`,textAlign:'center'}}>
                <div style={{fontSize:13,fontStyle:'italic',color:th.text,lineHeight:1.7,marginBottom:4}}>"{todayAff}"</div>
                <div style={{fontSize:10,color:th.muted}}>{todayStr}</div>
              </div>
            </>)}

          </div>
        </div>
      </div>
    );
  };
  // ── Report Modal ────────────────────────────────────────────────────────────
  const Modal = () => {
    if(!showReport||!report) return null;

    const analysis   = report.mental_health_analysis  || {};
    const clinical   = report.clinical_summary         || {};
    const monthly_cs = report.monthly_clinical_summary || {};
    const daily      = report.daily_analyses            || [];
    const narratives = report.daily_narratives          || [];
    const isWeekly   = reportType==='weekly'  && daily.length>0;
    const isMonthly  = reportType==='monthly' && daily.length>0;
    const hasTabs    = isWeekly || isMonthly;

    // Build a date-keyed lookup for narratives
    const narrByDate = {};
    narratives.forEach(n=>{ if(n.date) narrByDate[n.date]=n; });

    // Tone → colour helpers
    const toneColor = t=>{
      if(t==='crisis')   return '#ff4444';
      if(t==='negative') return th.roseRaw||'#ff6b8a';
      if(t==='positive') return th.accentRaw||'#00e5a0';
      if(t==='mixed')    return th.goldRaw||'#ffd060';
      return th.mutedRaw||'#888';
    };
    const toneBg = t=>{
      if(t==='crisis')   return 'rgba(255,68,68,.10)';
      if(t==='negative') return 'rgba(255,107,138,.08)';
      if(t==='positive') return 'rgba(0,229,160,.08)';
      if(t==='mixed')    return 'rgba(255,208,96,.08)';
      return 'rgba(128,128,128,.05)';
    };
    const toneBorder = t=>{
      if(t==='crisis')   return 'rgba(255,68,68,.30)';
      if(t==='negative') return 'rgba(255,107,138,.22)';
      if(t==='positive') return 'rgba(0,229,160,.22)';
      if(t==='mixed')    return 'rgba(255,208,96,.22)';
      return th.border;
    };

    // ── Shared: stats strip
    const StatsStrip = ()=>(
      <div style={{display:'flex',gap:12,marginBottom:20,padding:'13px',background:'rgba(128,128,128,.05)',borderRadius:15,border:`1px solid ${th.border}`,flexWrap:'wrap'}}>
        {[[moodEmoji(report.summary?.average_mood||report.summary?.mood_value),report.summary?.average_mood||report.summary?.mood_value||'—',reportType==='daily'?'Mood':'Avg Mood'],
          ['📝',report.summary?.total_entries||0,'Entries'],
          ...(reportType!=='daily'?[['🌱',report.summary?.days_tracked||0,'Active Days']]:[]),
          ...(report.engagement?[['⚡',report.engagement.score,'Engagement']]:[]),
          ...(report.summary?.consistency_percent!=null?[['📅',`${report.summary.consistency_percent}%`,'Consistency']]:[]),
        ].map(([e,v,l],i)=>(
          <div key={i} style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center',gap:4,minWidth:70}}>
            <span style={{fontSize:24}}>{e}</span>
            <span style={{fontSize:19,fontWeight:800,color:th.text,fontFamily:th.body,lineHeight:1}}>{v}</span>
            <span style={{fontSize:10,color:th.muted,textTransform:'uppercase',letterSpacing:'.5px'}}>{l}</span>
          </div>
        ))}
      </div>
    );

    // ── Shared: overview tab (mental health analysis + insights + recs)
    const OverviewTab = ()=>(
      <>
        {analysis.risk_level&&(
          <div style={{marginBottom:14,padding:15,background:'rgba(128,128,128,.05)',borderRadius:14,border:`1px solid ${th.border}`}}>
            <h3 style={{fontSize:14,fontWeight:700,color:th.text,fontFamily:th.body,margin:'0 0 11px'}}>🧠 Mental Health Analysis</h3>
            <span style={{display:'inline-block',padding:'3px 11px',borderRadius:50,background:`${riskColor(analysis.risk_level)}18`,border:`1px solid ${riskColor(analysis.risk_level)}40`,fontSize:12,fontWeight:700,color:riskColor(analysis.risk_level),marginBottom:10}}>
              Risk: {analysis.risk_level?.toUpperCase()}
            </span>
            {analysis.primary_concerns?.map((c,i)=><div key={i} style={{fontSize:13,color:th.muted,marginBottom:5}}>• {c}</div>)}
            {analysis.positive_factors?.map((f,i)=><div key={i} style={{fontSize:13,color:th.accent,marginBottom:5}}>• {f}</div>)}
          </div>
        )}
        {report.insights?.length>0&&(
          <div style={{marginBottom:14,padding:15,background:'rgba(128,128,128,.05)',borderRadius:14,border:`1px solid ${th.border}`}}>
            <h3 style={{fontSize:14,fontWeight:700,color:th.text,fontFamily:th.body,margin:'0 0 11px'}}>✨ Insights</h3>
            {report.insights.map((ins,i)=>(
              <div key={i} style={{fontSize:13,color:th.mutedHi,padding:'9px 12px',background:`rgba(0,229,160,.06)`,borderRadius:10,marginBottom:7,lineHeight:1.65,borderLeft:`2px solid ${th.accent}45`}}>{ins}</div>
            ))}
          </div>
        )}
        {report.recommendations?.length>0&&(
          <div style={{marginBottom:14,padding:15,background:'rgba(128,128,128,.05)',borderRadius:14,border:`1px solid ${th.border}`}}>
            <h3 style={{fontSize:14,fontWeight:700,color:th.text,fontFamily:th.body,margin:'0 0 11px'}}>💚 Recommendations</h3>
            {report.recommendations.map((rec,i)=>(
              <div key={i} style={{padding:'12px 14px',background:'rgba(128,128,128,.05)',borderRadius:11,marginBottom:9,border:`1px solid ${th.border}`}}>
                <strong style={{color:th.accent,fontSize:13,fontFamily:th.body}}>{rec.title||rec}</strong>
                {rec.description&&<p style={{margin:'5px 0 0',fontSize:13,color:th.muted,lineHeight:1.6}}>{rec.description}</p>}
              </div>
            ))}
          </div>
        )}
      </>
    );

    // ── Day-by-Day card — rich narrative version
    const DayCard = ({day, narr, showAll})=>{
      const [expanded, setExpanded] = React.useState(showAll||false);
      const tone = narr?.emotional_tone||'neutral';
      const tc   = toneColor(tone);
      const tbg  = toneBg(tone);
      const tbdr = toneBorder(tone);
      const sev  = day.severity_level;
      const hasCrisis = narr?.crisis_detected;

      return (
        <div style={{borderRadius:14,marginBottom:12,overflow:'hidden',border:`1px solid ${tbdr}`,background:tbg,transition:'box-shadow .2s'}}>
          {/* Header */}
          <div
            onClick={()=>setExpanded(e=>!e)}
            style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'11px 16px',cursor:'pointer',
              background:hasCrisis?'rgba(255,68,68,.15)':'rgba(128,128,128,.05)',
              borderBottom:expanded?`1px solid ${tbdr}`:'none',userSelect:'none'}}>
            <div style={{display:'flex',alignItems:'center',gap:10}}>
              <span style={{fontSize:16}}>{narr?.mood_value?moodEmoji(narr.mood_value):'📅'}</span>
              <span style={{fontWeight:700,color:th.text,fontSize:13,fontFamily:th.body}}>{day.formatted_date}</span>
              {hasCrisis&&<span style={{padding:'2px 8px',borderRadius:50,fontSize:9,fontWeight:800,background:'rgba(255,68,68,.2)',color:'#ff4444',letterSpacing:'.5px'}}>⚠ CRISIS</span>}
            </div>
            <div style={{display:'flex',alignItems:'center',gap:8}}>
              {sev&&sev!=='none'&&(
                <span style={{padding:'3px 10px',borderRadius:50,fontSize:10,fontWeight:700,background:`${sevColor(sev)}18`,color:sevColor(sev)}}>{sev.toUpperCase()}</span>
              )}
              {day.has_data&&narr?.mood_value&&(
                <span style={{fontSize:11,color:tc,fontWeight:600}}>{narr.mood_value}/5</span>
              )}
              <span style={{fontSize:10,color:th.muted,fontWeight:600}}>{expanded?'▲':'▼'}</span>
            </div>
          </div>

          {/* Collapsed preview — 1-line summary */}
          {!expanded&&day.has_data&&narr?.primary_concern&&(
            <div style={{padding:'9px 16px',fontSize:12,color:th.mutedHi,lineHeight:1.5,borderBottom:`1px solid ${tbdr}`}}>
              {narr.primary_concern.length>120?narr.primary_concern.slice(0,120)+'…':narr.primary_concern}
            </div>
          )}
          {!expanded&&!day.has_data&&(
            <div style={{padding:'9px 16px',fontSize:12,color:th.muted,fontStyle:'italic'}}>No activity recorded this day</div>
          )}

          {/* Expanded full view */}
          {expanded&&(
            <div style={{padding:'14px 16px',display:'flex',flexDirection:'column',gap:13}}>
              {!day.has_data
                ? <p style={{margin:0,fontSize:13,color:th.muted,fontStyle:'italic'}}>No journal entries or mood check-in were recorded for this day.</p>
                : (<>
                  {/* ── The narrative paragraph */}
                  {narr?.narrative&&(
                    <div style={{padding:'13px 15px',background:'rgba(128,128,128,.06)',borderRadius:11,border:`1px solid ${tbdr}`}}>
                      <div style={{fontSize:10,fontWeight:800,textTransform:'uppercase',letterSpacing:'.6px',color:tc,marginBottom:7}}>
                        📖 What happened today
                      </div>
                      <p style={{margin:0,fontSize:13,color:th.mutedHi,lineHeight:1.82}}>{narr.narrative}</p>
                    </div>
                  )}

                  {/* ── Specific context tags */}
                  {narr?.specific_contexts?.length>0&&(
                    <div>
                      <div style={{fontSize:10,fontWeight:800,textTransform:'uppercase',letterSpacing:'.6px',color:th.muted,marginBottom:7}}>🎯 Specific concerns mentioned</div>
                      <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
                        {narr.specific_contexts.map((ctx,ci)=>(
                          <span key={ci} style={{padding:'5px 11px',borderRadius:50,background:`${tc}14`,border:`1px solid ${tc}28`,fontSize:11,color:tc,fontWeight:500,lineHeight:1.3}}>{ctx}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* ── Emotions detected */}
                  {narr?.emotions_detected?.length>0&&(
                    <div>
                      <div style={{fontSize:10,fontWeight:800,textTransform:'uppercase',letterSpacing:'.6px',color:th.muted,marginBottom:7}}>💭 Emotions detected</div>
                      <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
                        {narr.emotions_detected.map((em,ei)=>(
                          <span key={ei} style={{padding:'4px 10px',borderRadius:50,background:'rgba(128,128,128,.1)',border:`1px solid ${th.border}`,fontSize:11,color:th.mutedHi,fontWeight:600}}>{em}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* ── Key observations bullets */}
                  {narr?.key_observations?.length>0&&(
                    <div>
                      <div style={{fontSize:10,fontWeight:800,textTransform:'uppercase',letterSpacing:'.6px',color:th.muted,marginBottom:7}}>📋 Key observations</div>
                      <div style={{display:'flex',flexDirection:'column',gap:4}}>
                        {narr.key_observations.map((obs,oi)=>(
                          <div key={oi} style={{fontSize:12,color:th.mutedHi,padding:'4px 0',display:'flex',gap:8,alignItems:'flex-start'}}>
                            <span style={{color:tc,flexShrink:0,marginTop:1}}>•</span>{obs}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* ── Stressors from daily_analyses */}
                  {day.stressors_identified?.length>0&&(
                    <div>
                      <div style={{fontSize:10,fontWeight:800,textTransform:'uppercase',letterSpacing:'.6px',color:th.muted,marginBottom:7}}>⚡ Identified stressors</div>
                      <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
                        {day.stressors_identified.map((s,si)=>(
                          <span key={si} style={{padding:'4px 10px',borderRadius:50,background:'rgba(255,208,96,.1)',border:'1px solid rgba(255,208,96,.25)',fontSize:11,color:th.goldRaw||'#ffd060',fontWeight:500}}>{s.category}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* ── Therapist note */}
                  {narr?.therapist_note&&(
                    <div style={{padding:'11px 14px',borderRadius:11,
                      background:hasCrisis?'rgba(255,68,68,.10)':'rgba(61,158,255,.07)',
                      border:hasCrisis?'1px solid rgba(255,68,68,.30)':'1px solid rgba(61,158,255,.20)'}}>
                      <div style={{fontSize:10,fontWeight:800,textTransform:'uppercase',letterSpacing:'.6px',
                        color:hasCrisis?'#ff4444':'#3d9eff',marginBottom:6}}>
                        {hasCrisis?'⚠ Clinical Alert':'🩺 Therapist Note'}
                      </div>
                      <p style={{margin:0,fontSize:12,color:th.mutedHi,lineHeight:1.75,fontStyle:'italic'}}>{narr.therapist_note}</p>
                    </div>
                  )}
                </>)
              }
            </div>
          )}
        </div>
      );
    };

    // ── Day by Day tab (weekly)
    const DailyTab = ()=>(
      <div>
        {daily.length===0
          ? <p style={{color:th.muted,fontSize:13,textAlign:'center',marginTop:30}}>No day-by-day data available.</p>
          : daily.map((day,idx)=>{
              const narr = narrByDate[day.date] || narratives[idx] || {};
              return <DayCard key={idx} day={day} narr={narr} showAll={false}/>;
            })
        }
      </div>
    );

    // ── Monthly Day by Day tab — grouped by week
    const MonthlyDailyTab = ()=>{
      const weeks = [];
      for(let i=0;i<daily.length;i+=7){
        weeks.push(daily.slice(i,i+7));
      }
      return(
        <div>
          {weeks.map((wk,wi)=>(
            <div key={wi} style={{marginBottom:20}}>
              <div style={{padding:'7px 14px',background:'rgba(0,229,160,.08)',border:`1px solid rgba(0,229,160,.20)`,borderRadius:10,marginBottom:10}}>
                <span style={{fontSize:11,fontWeight:800,textTransform:'uppercase',letterSpacing:'.6px',color:th.accent}}>
                  Week {wi+1} — {wk[0]?.formatted_date||''} to {wk[wk.length-1]?.formatted_date||''}
                </span>
              </div>
              {wk.map((day,idx)=>{
                const narr = narrByDate[day.date] || narratives[wi*7+idx] || {};
                return <DayCard key={idx} day={day} narr={narr} showAll={false}/>;
              })}
            </div>
          ))}
        </div>
      );
    };

    // ── Clinical tab (weekly)
    const ClinicalTab = ()=>(
      <div>
        {clinical.overview&&(
          <div style={{padding:'14px 16px',background:'rgba(128,128,128,.06)',borderRadius:13,marginBottom:14,border:`1px solid ${th.border}`}}>
            <div style={{fontSize:10,fontWeight:800,textTransform:'uppercase',letterSpacing:'.6px',color:th.muted,marginBottom:8}}>📋 Clinical Overview</div>
            <p style={{margin:0,fontSize:13,color:th.mutedHi,lineHeight:1.8}}>{clinical.overview}</p>
          </div>
        )}
        {clinical.mood_trajectory&&(
          <div style={{padding:'13px 15px',background:'rgba(0,229,160,.06)',borderRadius:13,marginBottom:14,border:'1px solid rgba(0,229,160,.15)'}}>
            <div style={{fontSize:10,fontWeight:800,textTransform:'uppercase',letterSpacing:'.6px',color:th.accent,marginBottom:7}}>📈 Mood Trajectory</div>
            <p style={{margin:0,fontSize:13,color:th.mutedHi,lineHeight:1.75}}>{clinical.mood_trajectory}</p>
          </div>
        )}
        {clinical.risk_assessment&&(
          <div style={{padding:'13px 15px',background:'rgba(255,107,138,.06)',borderRadius:13,marginBottom:14,border:'1px solid rgba(255,107,138,.18)'}}>
            <div style={{fontSize:10,fontWeight:800,textTransform:'uppercase',letterSpacing:'.6px',color:th.roseRaw||'#ff6b8a',marginBottom:7}}>⚠ Risk Assessment</div>
            <p style={{margin:0,fontSize:13,color:th.mutedHi,lineHeight:1.75}}>{clinical.risk_assessment}</p>
          </div>
        )}
        {clinical.primary_concerns?.length>0&&(
          <div style={{padding:'13px 15px',background:'rgba(128,128,128,.05)',borderRadius:13,marginBottom:14,border:`1px solid ${th.border}`}}>
            <div style={{fontSize:10,fontWeight:800,textTransform:'uppercase',letterSpacing:'.6px',color:th.muted,marginBottom:10}}>🔴 Primary Concerns</div>
            {clinical.primary_concerns.map((c,i)=>(
              <div key={i} style={{padding:'9px 12px',borderRadius:9,background:'rgba(255,107,138,.06)',border:'1px solid rgba(255,107,138,.15)',marginBottom:7}}>
                <div style={{fontSize:13,fontWeight:700,color:th.text}}>{c.concern}</div>
                <div style={{fontSize:11,color:th.muted,marginTop:3}}>{c.frequency} · Severity: <span style={{color:sevColor(c.severity),fontWeight:700}}>{c.severity?.toUpperCase()}</span></div>
                {c.note&&<div style={{fontSize:11,color:th.muted,marginTop:2,fontStyle:'italic'}}>{c.note}</div>}
              </div>
            ))}
          </div>
        )}
        {clinical.recurring_patterns?.length>0&&(
          <div style={{padding:'13px 15px',background:'rgba(128,128,128,.05)',borderRadius:13,marginBottom:14,border:`1px solid ${th.border}`}}>
            <div style={{fontSize:10,fontWeight:800,textTransform:'uppercase',letterSpacing:'.6px',color:th.muted,marginBottom:9}}>🔁 Recurring Patterns</div>
            {clinical.recurring_patterns.map((p,i)=>(
              <div key={i} style={{fontSize:13,color:th.mutedHi,marginBottom:6,paddingLeft:10,borderLeft:`2px solid ${th.accent}40`}}>
                <span style={{fontWeight:600}}>{p.pattern}</span> — <span style={{color:th.muted}}>{p.frequency}</span>
              </div>
            ))}
          </div>
        )}
        {clinical.positive_observations?.length>0&&(
          <div style={{padding:'13px 15px',background:'rgba(0,229,160,.05)',borderRadius:13,marginBottom:14,border:'1px solid rgba(0,229,160,.15)'}}>
            <div style={{fontSize:10,fontWeight:800,textTransform:'uppercase',letterSpacing:'.6px',color:th.accent,marginBottom:9}}>✅ Positive Observations</div>
            {clinical.positive_observations.map((p,i)=>(
              <div key={i} style={{fontSize:13,color:th.mutedHi,marginBottom:5}}>✓ {p}</div>
            ))}
          </div>
        )}
        {clinical.clinical_recommendations?.length>0&&(
          <div style={{padding:'13px 15px',background:'rgba(128,128,128,.05)',borderRadius:13,marginBottom:14,border:`1px solid ${th.border}`}}>
            <div style={{fontSize:10,fontWeight:800,textTransform:'uppercase',letterSpacing:'.6px',color:th.muted,marginBottom:9}}>💡 Clinical Recommendations</div>
            {clinical.clinical_recommendations.map((r,i)=>(
              <div key={i} style={{fontSize:13,color:th.mutedHi,marginBottom:6,padding:'7px 11px',background:'rgba(128,128,128,.06)',borderRadius:8}}>• {r}</div>
            ))}
          </div>
        )}
        {clinical.areas_to_explore?.length>0&&(
          <div style={{padding:'13px 15px',background:'rgba(61,158,255,.05)',borderRadius:13,marginBottom:14,border:'1px solid rgba(61,158,255,.15)'}}>
            <div style={{fontSize:10,fontWeight:800,textTransform:'uppercase',letterSpacing:'.6px',color:'#3d9eff',marginBottom:9}}>🔍 Areas to Explore in Session</div>
            {clinical.areas_to_explore.map((a,i)=>(
              <div key={i} style={{fontSize:13,color:th.mutedHi,marginBottom:6}}>• {a}</div>
            ))}
          </div>
        )}
        {!clinical.overview&&!clinical.risk_assessment&&(
          <p style={{color:th.muted,fontSize:13,textAlign:'center',marginTop:30}}>Clinical summary data not available for this period.</p>
        )}
      </div>
    );

    // ── Monthly Clinical tab
    const MonthlyClinicalTab = ()=>(
      <div>
        {monthly_cs.overview_narrative&&(
          <div style={{padding:'14px 16px',background:'rgba(128,128,128,.06)',borderRadius:13,marginBottom:14,border:`1px solid ${th.border}`}}>
            <div style={{fontSize:10,fontWeight:800,textTransform:'uppercase',letterSpacing:'.6px',color:th.muted,marginBottom:8}}>📋 Monthly Clinical Overview</div>
            <p style={{margin:0,fontSize:13,color:th.mutedHi,lineHeight:1.85}}>{monthly_cs.overview_narrative}</p>
          </div>
        )}
        {(monthly_cs.crisis_days_count>0||monthly_cs.high_days_count>0)&&(
          <div style={{padding:'13px 15px',background:'rgba(255,107,138,.07)',borderRadius:13,marginBottom:14,border:'1px solid rgba(255,107,138,.22)'}}>
            <div style={{fontSize:10,fontWeight:800,textTransform:'uppercase',letterSpacing:'.6px',color:th.roseRaw||'#ff6b8a',marginBottom:9}}>⚠ Elevated Distress Days</div>
            {monthly_cs.crisis_days_count>0&&<div style={{fontSize:13,color:th.mutedHi,marginBottom:5}}>🔴 Crisis-level days: <strong style={{color:'#ff4444'}}>{monthly_cs.crisis_days_count}</strong></div>}
            {monthly_cs.high_days_count>0&&<div style={{fontSize:13,color:th.mutedHi,marginBottom:5}}>🟠 High-severity days: <strong style={{color:th.goldRaw||'#ffd060'}}>{monthly_cs.high_days_count}</strong></div>}
            {monthly_cs.positive_days_count>0&&<div style={{fontSize:13,color:th.mutedHi}}>🟢 Predominantly positive days: <strong style={{color:th.accent}}>{monthly_cs.positive_days_count}</strong></div>}
          </div>
        )}
        {monthly_cs.top_emotions?.length>0&&(
          <div style={{padding:'13px 15px',background:'rgba(128,128,128,.05)',borderRadius:13,marginBottom:14,border:`1px solid ${th.border}`}}>
            <div style={{fontSize:10,fontWeight:800,textTransform:'uppercase',letterSpacing:'.6px',color:th.muted,marginBottom:9}}>💭 Most Frequent Emotions (Month)</div>
            {monthly_cs.top_emotions.map(([em,cnt],i)=>(
              <div key={i} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'7px 11px',background:'rgba(128,128,128,.06)',borderRadius:8,marginBottom:6}}>
                <span style={{fontSize:13,color:th.mutedHi,fontWeight:600}}>{em}</span>
                <span style={{fontSize:11,color:th.muted}}>detected {cnt} time{cnt!==1?'s':''}</span>
              </div>
            ))}
          </div>
        )}
        {monthly_cs.top_stressors?.length>0&&(
          <div style={{padding:'13px 15px',background:'rgba(255,208,96,.05)',borderRadius:13,marginBottom:14,border:'1px solid rgba(255,208,96,.15)'}}>
            <div style={{fontSize:10,fontWeight:800,textTransform:'uppercase',letterSpacing:'.6px',color:th.goldRaw||'#ffd060',marginBottom:9}}>⚡ Primary Recurring Stressors</div>
            {monthly_cs.top_stressors.map(([st,cnt],i)=>(
              <div key={i} style={{fontSize:13,color:th.mutedHi,marginBottom:6,paddingLeft:10,borderLeft:`2px solid ${th.goldRaw||'#ffd060'}50`}}>
                <span style={{fontWeight:600}}>{st}</span> <span style={{color:th.muted,fontSize:11}}>({cnt} occurrences)</span>
              </div>
            ))}
          </div>
        )}
        {monthly_cs.recommendations?.length>0&&(
          <div style={{padding:'13px 15px',background:'rgba(128,128,128,.05)',borderRadius:13,marginBottom:14,border:`1px solid ${th.border}`}}>
            <div style={{fontSize:10,fontWeight:800,textTransform:'uppercase',letterSpacing:'.6px',color:th.muted,marginBottom:9}}>💡 Clinical Recommendations</div>
            {monthly_cs.recommendations.map((r,i)=>(
              <div key={i} style={{fontSize:13,color:th.mutedHi,marginBottom:7,padding:'8px 12px',background:'rgba(128,128,128,.06)',borderRadius:8}}>• {r}</div>
            ))}
          </div>
        )}
        {!monthly_cs.overview_narrative&&(
          <p style={{color:th.muted,fontSize:13,textAlign:'center',marginTop:30}}>Monthly clinical summary not available.</p>
        )}
      </div>
    );

    // ── Tab definitions
    const weeklyTabs  = [['overview','Overview'],['daily','Day by Day'],['clinical','Clinical']];
    const monthlyTabs = [['overview','Overview'],['daily','Day by Day'],['clinical','Monthly Clinical']];

    return (
      <div style={{position:'fixed',inset:0,background:th.overlay,backdropFilter:'blur(18px)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:2000,padding:24}} onClick={()=>setShowReport(false)}>
        <div style={{background:th.modalBg,border:`1px solid rgba(0,229,160,.28)`,borderRadius:22,width:'100%',maxWidth:720,maxHeight:'92vh',overflow:'hidden',display:'flex',flexDirection:'column',boxShadow:`0 32px 80px rgba(0,0,0,.6)`,animation:'hs5-modal .35s cubic-bezier(.22,1,.36,1)'}} onClick={e=>e.stopPropagation()}>

          {/* ── Header */}
          <div style={{padding:'20px 26px 16px',background:'linear-gradient(135deg,rgba(0,229,160,.09),rgba(61,158,255,.05))',borderBottom:`1px solid ${th.border}`,flexShrink:0}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
              <div>
                <h2 style={{fontSize:19,fontWeight:800,color:th.text,fontFamily:th.body,margin:0}}>
                  {reportType==='daily'?report.formatted_date||'Daily Report':reportType==='weekly'?'Weekly Report':'Monthly Overview'}
                </h2>
                <p style={{fontSize:12,color:th.muted,marginTop:3}}>
                  {reportType==='daily'?'A snapshot of your day':reportType==='weekly'?'Mental health analysis':'A reflection of your journey'}
                </p>
              </div>
              <div style={{display:'flex',gap:10,alignItems:'center'}}>
                <button className="hs5-btn" onClick={()=>shareReport(reportType,reportType==='daily'?report.date:null)} disabled={shareLoading}
                  title="Generate a secure, time-limited link to share this report with your therapist"
                  style={{padding:'7px 16px',background:'rgba(61,158,255,.12)',border:`1px solid rgba(61,158,255,.3)`,borderRadius:50,color:th.blueRaw||'#3d9eff',fontSize:12,fontWeight:700,cursor:'pointer',fontFamily:th.body,position:'relative',overflow:'hidden',whiteSpace:'nowrap'}}>
                  {shareLoading?'⏳':'🔗 Share'}
                </button>
                <button className="hs5-btn" onClick={()=>dlReport(reportType,reportType==='daily'?report.date:null)} disabled={downloading}
                  style={{padding:'7px 16px',background:`linear-gradient(135deg,${th.accent},${th.accentDk})`,border:'none',borderRadius:50,color:'#050c09',fontSize:12,fontWeight:700,cursor:'pointer',fontFamily:th.body,position:'relative',overflow:'hidden'}}>
                  {downloading?'⏳':'📥 PDF'}
                </button>
                <button onClick={()=>setShowReport(false)} style={{width:32,height:32,borderRadius:'50%',background:'rgba(128,128,128,.1)',border:`1px solid ${th.border}`,color:th.text,fontSize:15,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center'}}>✕</button>
              </div>
            </div>
          </div>

          {/* ── Tab bar (weekly & monthly) */}
          {hasTabs&&(
            <div style={{display:'flex',background:'rgba(128,128,128,.04)',borderBottom:`1px solid ${th.border}`,flexShrink:0}}>
              {(isWeekly?weeklyTabs:monthlyTabs).map(([id,lbl])=>(
                <button key={id} onClick={()=>setActiveTab(id)}
                  style={{flex:1,padding:'11px',background:'none',border:'none',fontSize:13,fontWeight:600,fontFamily:th.body,
                    color:activeTab===id?th.accent:th.muted,cursor:'pointer',
                    borderBottom:activeTab===id?`2px solid ${th.accent}`:'2px solid transparent',transition:'all .15s'}}>
                  {lbl}
                </button>
              ))}
            </div>
          )}

          {/* ── Scrollable body */}
          <div style={{overflowY:'auto',padding:'20px 26px',flex:1}}>
            <StatsStrip/>

            {/* Overview tab — all report types */}
            {(!hasTabs||activeTab==='overview')&&<OverviewTab/>}

            {/* Day by Day tab */}
            {hasTabs&&activeTab==='daily'&&(isWeekly?<DailyTab/>:<MonthlyDailyTab/>)}

            {/* Clinical tab */}
            {hasTabs&&activeTab==='clinical'&&(isWeekly?<ClinicalTab/>:<MonthlyClinicalTab/>)}

            {/* Daily report extra */}
            {reportType==='daily'&&report.daily_insight&&(
              <div style={{background:'rgba(128,128,128,.05)',borderRadius:13,padding:15,marginBottom:11,border:`1px solid ${th.border}`}}>
                <p style={{fontSize:13,color:th.muted,lineHeight:1.8,margin:0}}>{report.daily_insight}</p>
              </div>
            )}

            <button className="hs5-btn" onClick={()=>dlReport(reportType,reportType==='daily'?report.date:null)} disabled={downloading}
              style={{width:'100%',padding:14,background:`linear-gradient(135deg,${th.accent},${th.accentDk})`,border:'none',borderRadius:13,color:'#050c09',fontSize:14,fontWeight:800,cursor:'pointer',fontFamily:th.body,marginTop:8,position:'relative',overflow:'hidden'}}>
              {downloading?'⏳ Generating…':'📥 Download Full PDF Report'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  // ── Week Comparison Detail Modal ────────────────────────────────────────────
  const WeekCompareDetailModal = () => {
    const [tab, setTab] = useState('overview');
    if (!showWeekDetail || !weekDetail) return null;
    const D = weekDetail;
    const m = D.metrics;
    const S = D.summary;

    const dirColor = { improving: th.accentRaw, declining: th.roseRaw, stable: th.goldRaw };
    const dirBg    = { improving: 'rgba(0,229,160,.08)', declining: 'rgba(255,107,138,.08)', stable: 'rgba(255,208,96,.08)' };
    const dirIcon  = { improving: '↗', declining: '↘', stable: '→' };
    const dc       = dirColor[S.overall_direction] || th.mutedRaw;
    const db       = dirBg[S.overall_direction]    || 'transparent';

    const riskColor = { low: th.accentRaw, moderate: th.goldRaw, high: th.roseRaw };
    const sC = (d) => d === 'up' ? th.accentRaw : d === 'down' ? th.roseRaw : th.goldRaw;
    const sA = (d) => d === 'up' ? '↑' : d === 'down' ? '↓' : '→';

    const emotionIcon = { Sadness:'😢', Anxiety:'😰', Anger:'😠', Loneliness:'😔', Stress:'😫', Hopelessness:'🌑', Guilt:'😞', Fear:'😨' };
    const topicIcon   = { work:'💼', anxiety:'😰', sadness:'😢', relationships:'❤️', health:'🏥', finances:'💰', tired:'😴', overwhelmed:'🌊', crisis:'🆘' };
    const statusColor = { new:'rgba(255,107,138,.15)', resolved:'rgba(0,229,160,.12)', worsened:'rgba(255,107,138,.1)', improved:'rgba(0,229,160,.08)', increased:'rgba(255,107,138,.1)', decreased:'rgba(0,229,160,.08)', stable:'rgba(128,128,128,.07)' };
    const statusLabel = { new:'NEW', resolved:'RESOLVED', worsened:'↑ WORSE', improved:'↓ BETTER', increased:'↑', decreased:'↓', stable:'–' };
    const statusCol   = { new:th.roseRaw, resolved:th.accentRaw, worsened:th.roseRaw, improved:th.accentRaw, increased:th.roseRaw, decreased:th.accentRaw, stable:th.mutedRaw };

    // ── Reusable sub-components ──
    const SecTitle = ({icon, label}) => (
      <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:16,paddingBottom:10,borderBottom:`1px solid ${th.border}`}}>
        <span style={{fontSize:16}}>{icon}</span>
        <h3 style={{margin:0,fontSize:13,fontWeight:800,color:th.mutedHi,textTransform:'uppercase',letterSpacing:'.8px',fontFamily:th.body}}>{label}</h3>
      </div>
    );

    const MetricTile = ({label, curVal, prvVal, delta, dir, icon, suffix=''}) => (
      <div style={{padding:'16px',borderRadius:16,background:'rgba(128,128,128,.05)',border:`1px solid ${th.border}`,textAlign:'center'}}>
        <div style={{fontSize:20,marginBottom:8}}>{icon}</div>
        <div style={{display:'flex',justifyContent:'center',gap:10,alignItems:'flex-end',marginBottom:6}}>
          <div style={{textAlign:'center'}}>
            <div style={{fontSize:9,color:th.muted,textTransform:'uppercase',letterSpacing:'.5px',marginBottom:3}}>Last Week</div>
            <div style={{fontSize:17,fontWeight:700,color:th.muted,fontFamily:th.body}}>{prvVal ?? '—'}{suffix}</div>
          </div>
          <div style={{fontSize:18,color:th.muted,marginBottom:4}}>→</div>
          <div style={{textAlign:'center'}}>
            <div style={{fontSize:9,color:th.mutedHi,textTransform:'uppercase',letterSpacing:'.5px',marginBottom:3}}>This Week</div>
            <div style={{fontSize:22,fontWeight:800,color:th.text,fontFamily:th.body}}>{curVal ?? '—'}{suffix}</div>
          </div>
        </div>
        <div style={{fontSize:10,color:th.muted,textTransform:'uppercase',letterSpacing:'.5px',marginBottom:8}}>{label}</div>
        {delta != null && (
          <div style={{display:'inline-flex',alignItems:'center',gap:4,padding:'3px 10px',borderRadius:50,background:`${sC(dir)}18`,border:`1px solid ${sC(dir)}30`,fontSize:11,fontWeight:800,color:sC(dir)}}>
            {sA(dir)} {delta > 0 ? '+' : ''}{delta}
          </div>
        )}
      </div>
    );

    const WeekCol = ({label, date, children}) => (
      <div style={{flex:1,minWidth:0}}>
        <div style={{padding:'8px 14px',background:'rgba(128,128,128,.06)',borderRadius:'10px 10px 0 0',borderBottom:`1px solid ${th.border}`,marginBottom:14}}>
          <div style={{fontSize:10,fontWeight:800,textTransform:'uppercase',letterSpacing:'.7px',color:th.muted}}>{label}</div>
          <div style={{fontSize:11,color:th.mutedHi,marginTop:2}}>{date}</div>
        </div>
        <div style={{display:'flex',flexDirection:'column',gap:8}}>{children}</div>
      </div>
    );

    const Chip = ({label, color, bg, icon}) => (
      <div style={{display:'inline-flex',alignItems:'center',gap:5,padding:'5px 10px',borderRadius:50,background:bg||'rgba(128,128,128,.08)',border:`1px solid ${color}30`,fontSize:11,fontWeight:600,color:color}}>
        {icon && <span>{icon}</span>}{label}
      </div>
    );

    const tabs = [
      {id:'overview', label:'Overview'},
      {id:'emotions', label:'Emotions'},
      {id:'topics',   label:'Topics & Themes'},
      {id:'clinical', label:'Clinical Analysis'},
      {id:'daily',    label:'Day-by-Day'},
    ];

    return (
      <div style={{position:'fixed',inset:0,background:th.overlay,backdropFilter:'blur(20px)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:3000,padding:'20px'}}
        onClick={()=>setShowWeekDetail(false)}>
        <div style={{background:th.modalBg,border:`1px solid ${th.border}`,borderRadius:24,width:'100%',maxWidth:860,maxHeight:'92vh',overflow:'hidden',display:'flex',flexDirection:'column',boxShadow:`0 40px 100px rgba(0,0,0,.65)`,animation:'hs5-modal .35s cubic-bezier(.22,1,.36,1)'}}
          onClick={e=>e.stopPropagation()}>

          {/* ── Modal Header ── */}
          <div style={{padding:'22px 28px 18px',background:`linear-gradient(135deg,${db},rgba(128,128,128,.04))`,borderBottom:`1px solid ${th.border}`,flexShrink:0}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:16}}>
              <div style={{flex:1}}>
                <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:4}}>
                  <div style={{padding:'4px 12px',borderRadius:50,background:`${dc}15`,border:`1px solid ${dc}30`,fontSize:11,fontWeight:800,color:dc,letterSpacing:'.4px',display:'flex',alignItems:'center',gap:5}}>
                    <span>{dirIcon[S.overall_direction]}</span>{S.direction_label}
                  </div>
                  {!D.has_comparison && (
                    <div style={{padding:'3px 10px',borderRadius:50,background:'rgba(255,208,96,.12)',border:'1px solid rgba(255,208,96,.3)',fontSize:10,color:th.goldRaw,fontWeight:700}}>
                      ⓘ Limited comparison data
                    </div>
                  )}
                </div>
                <h2 style={{margin:'0 0 5px',fontSize:20,fontWeight:800,color:th.text,fontFamily:th.body,letterSpacing:'-.3px'}}>
                  Two-Week Mental Health Comparison
                </h2>
                <p style={{margin:0,fontSize:12,color:th.muted,lineHeight:1.6}}>
                  {D.period.previous.start} – {D.period.previous.end}
                  &nbsp;&nbsp;vs&nbsp;&nbsp;
                  {D.period.current.start} – {D.period.current.end}
                </p>
              </div>
              <button onClick={()=>setShowWeekDetail(false)}
                style={{width:34,height:34,borderRadius:'50%',background:'rgba(128,128,128,.12)',border:`1px solid ${th.border}`,color:th.mutedHi,fontSize:16,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>✕</button>
            </div>
          </div>

          {/* ── Tab Bar ── */}
          <div style={{display:'flex',borderBottom:`1px solid ${th.border}`,background:'rgba(128,128,128,.03)',flexShrink:0,overflowX:'auto'}}>
            {tabs.map(t=>(
              <button key={t.id} onClick={()=>setTab(t.id)}
                style={{flex:1,padding:'12px 8px',background:'none',border:'none',fontSize:12,fontWeight:700,fontFamily:th.body,
                  color:tab===t.id?th.accent:th.muted,cursor:'pointer',borderBottom:tab===t.id?`2px solid ${th.accent}`:'2px solid transparent',
                  transition:'all .15s',whiteSpace:'nowrap',minWidth:80}}>
                {t.label}
              </button>
            ))}
          </div>

          {/* ── Scrollable Content ── */}
          <div style={{overflowY:'auto',flex:1,padding:'24px 28px'}}>

            {/* ══ OVERVIEW TAB ══════════════════════════════════════════════════ */}
            {tab==='overview' && (<>

              {/* Headline narrative */}
              {S.clinical_narrative && (
                <div style={{padding:'16px 20px',borderRadius:16,background:db,border:`1px solid ${dc}22`,marginBottom:22}}>
                  <div style={{fontSize:10,fontWeight:800,textTransform:'uppercase',letterSpacing:'.7px',color:dc,marginBottom:8}}>
                    {dirIcon[S.overall_direction]} Clinical Narrative
                  </div>
                  <p style={{margin:0,fontSize:13,color:th.mutedHi,lineHeight:1.75}}>{S.clinical_narrative}</p>
                </div>
              )}

              {/* 5 Metric Tiles */}
              <SecTitle icon="📊" label="Key Metrics Comparison"/>
              <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:12,marginBottom:24}}>
                <MetricTile label="Avg Mood" icon="😊"
                  curVal={m.current.avg_mood?.toFixed(1)} prvVal={m.previous.avg_mood?.toFixed(1)}
                  delta={m.deltas.mood.value?.toFixed(1)} dir={m.deltas.mood.dir} suffix="/5"/>
                <MetricTile label="Journal Entries" icon="📝"
                  curVal={m.current.entries} prvVal={m.previous.entries}
                  delta={m.deltas.entries.value} dir={m.deltas.entries.dir}/>
                <MetricTile label="Positive %" icon="🌱"
                  curVal={m.current.positive_pct} prvVal={m.previous.positive_pct}
                  delta={m.deltas.positive_pct.value} dir={m.deltas.positive_pct.dir} suffix="%"/>
                <MetricTile label="Active Days" icon="📅"
                  curVal={m.current.days_active} prvVal={m.previous.days_active}
                  delta={m.deltas.days_active.value} dir={m.deltas.days_active.dir}/>
                <MetricTile label="Mood Check-ins" icon="🎯"
                  curVal={m.current.mood_days} prvVal={m.previous.mood_days}
                  delta={m.deltas.mood_days.value} dir={m.deltas.mood_days.dir}/>
                <MetricTile label="Gratitude Entries" icon="🙏"
                  curVal={m.current.gratitude_entries} prvVal={m.previous.gratitude_entries}
                  delta={m.current.gratitude_entries - m.previous.gratitude_entries}
                  dir={m.current.gratitude_entries > m.previous.gratitude_entries ? 'up' : m.current.gratitude_entries < m.previous.gratitude_entries ? 'down' : 'same'}/>
              </div>

              {/* Sentiment Distribution Side-by-side */}
              <SecTitle icon="💬" label="Sentiment Distribution"/>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16,marginBottom:24}}>
                {[{label:'Last Week', data:m.previous},{label:'This Week', data:m.current}].map((wk,wi)=>{
                  const total = (wk.data.sentiment_counts?.positive||0) + (wk.data.sentiment_counts?.negative||0) + (wk.data.sentiment_counts?.neutral||0);
                  return (
                    <div key={wi} style={{padding:'16px',borderRadius:16,background:'rgba(128,128,128,.05)',border:`1px solid ${th.border}`}}>
                      <div style={{fontSize:11,fontWeight:800,color:wi===1?th.accent:th.muted,textTransform:'uppercase',letterSpacing:'.6px',marginBottom:14}}>{wk.label}</div>
                      {[['Positive','positive',th.accentRaw],['Neutral','neutral',th.goldRaw],['Negative / Crisis','negative',th.roseRaw]].map(([name,key,col])=>{
                        const val = wk.data.sentiment_counts?.[key] || 0;
                        const pct = total > 0 ? Math.round((val/total)*100) : 0;
                        return (
                          <div key={key} style={{marginBottom:10}}>
                            <div style={{display:'flex',justifyContent:'space-between',fontSize:11,color:th.muted,marginBottom:4}}>
                              <span style={{color:col,fontWeight:700}}>{name}</span>
                              <span style={{fontWeight:800,color:th.text}}>{val} <span style={{color:th.muted,fontWeight:400}}>({pct}%)</span></span>
                            </div>
                            <div style={{height:6,borderRadius:50,background:'rgba(128,128,128,.12)'}}>
                              <div style={{height:'100%',borderRadius:50,background:col,width:`${pct}%`,transition:'width 1s ease',boxShadow:`0 0 8px ${col}55`}}/>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>

              {/* Risk Assessment */}
              <SecTitle icon="🛡️" label="Risk Assessment"/>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:24}}>
                {[{label:'Last Week',risk:D.risk.previous_level,note:D.risk.previous_assessment,traj:D.clinical.prv_mood_trajectory},
                  {label:'This Week',risk:D.risk.current_level, note:D.risk.current_assessment, traj:D.clinical.cur_mood_trajectory}].map((wk,i)=>(
                  <div key={i} style={{padding:'16px',borderRadius:16,background:'rgba(128,128,128,.05)',border:`1px solid ${riskColor[wk.risk]||th.accentRaw}28`}}>
                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:10}}>
                      <span style={{fontSize:11,color:th.muted,fontWeight:700,textTransform:'uppercase',letterSpacing:'.5px'}}>{wk.label}</span>
                      <span style={{padding:'3px 10px',borderRadius:50,fontSize:10,fontWeight:800,textTransform:'uppercase',letterSpacing:'.5px',
                        background:`${riskColor[wk.risk]||th.accentRaw}15`,color:riskColor[wk.risk]||th.accentRaw}}>
                        {wk.risk} RISK
                      </span>
                    </div>
                    {wk.note && <p style={{margin:'0 0 8px',fontSize:12,color:th.muted,lineHeight:1.65}}>{wk.note}</p>}
                    {wk.traj && <p style={{margin:0,fontSize:11,color:th.mutedHi,fontStyle:'italic',lineHeight:1.6}}>📈 {wk.traj}</p>}
                  </div>
                ))}
              </div>

              {/* Key Positives + Concerns */}
              {(D.clinical.key_positives?.length > 0 || D.clinical.key_concerns?.length > 0) && (
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16,marginBottom:24}}>
                  {D.clinical.key_positives?.length > 0 && (
                    <div style={{padding:'16px 18px',borderRadius:16,background:'rgba(0,229,160,.06)',border:'1px solid rgba(0,229,160,.2)'}}>
                      <div style={{fontSize:11,fontWeight:800,textTransform:'uppercase',letterSpacing:'.7px',color:th.accentRaw,marginBottom:12}}>✦ Positive Developments</div>
                      {D.clinical.key_positives.map((p,i)=>(
                        <div key={i} style={{display:'flex',gap:8,alignItems:'flex-start',marginBottom:7}}>
                          <span style={{color:th.accentRaw,fontSize:11,marginTop:2,flexShrink:0}}>✓</span>
                          <span style={{fontSize:12,color:th.mutedHi,lineHeight:1.5}}>{p}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {D.clinical.key_concerns?.length > 0 && (
                    <div style={{padding:'16px 18px',borderRadius:16,background:'rgba(255,107,138,.06)',border:'1px solid rgba(255,107,138,.2)'}}>
                      <div style={{fontSize:11,fontWeight:800,textTransform:'uppercase',letterSpacing:'.7px',color:th.roseRaw,marginBottom:12}}>⚠ Areas of Concern</div>
                      {D.clinical.key_concerns.map((c,i)=>(
                        <div key={i} style={{display:'flex',gap:8,alignItems:'flex-start',marginBottom:7}}>
                          <span style={{color:th.roseRaw,fontSize:11,marginTop:2,flexShrink:0}}>!</span>
                          <span style={{fontSize:12,color:th.mutedHi,lineHeight:1.5}}>{c}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Engagement */}
              <SecTitle icon="⚡" label="Engagement & Consistency"/>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:8}}>
                {[{label:'Last Week',e:D.engagement.previous},{label:'This Week',e:D.engagement.current}].map((wk,i)=>(
                  <div key={i} style={{padding:'14px 16px',borderRadius:14,background:'rgba(128,128,128,.05)',border:`1px solid ${th.border}`}}>
                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:10}}>
                      <span style={{fontSize:11,color:th.muted,fontWeight:700,textTransform:'uppercase',letterSpacing:'.5px'}}>{wk.label}</span>
                      {wk.e?.level && <span style={{fontSize:10,fontWeight:800,color:th.accentRaw,padding:'2px 8px',background:'rgba(0,229,160,.1)',borderRadius:50}}>{wk.e.level}</span>}
                    </div>
                    {wk.e?.score != null && (
                      <div style={{marginBottom:8}}>
                        <div style={{display:'flex',justifyContent:'space-between',marginBottom:4}}>
                          <span style={{fontSize:11,color:th.muted}}>Engagement Score</span>
                          <span style={{fontSize:13,fontWeight:800,color:th.text,fontFamily:th.body}}>{wk.e.score}/10</span>
                        </div>
                        <div style={{height:5,borderRadius:50,background:'rgba(128,128,128,.12)'}}>
                          <div style={{height:'100%',borderRadius:50,background:th.accentRaw,width:`${wk.e.score*10}%`,transition:'width 1s ease'}}/>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>)}

            {/* ══ EMOTIONS TAB ══════════════════════════════════════════════════ */}
            {tab==='emotions' && (<>

              {/* Summary bar */}
              {(D.emotions.new_this_week?.length > 0 || D.emotions.resolved?.length > 0 || D.emotions.worsened?.length > 0 || D.emotions.improved?.length > 0) && (
                <div style={{display:'flex',flexWrap:'wrap',gap:8,padding:'14px 16px',borderRadius:14,background:'rgba(128,128,128,.05)',border:`1px solid ${th.border}`,marginBottom:20}}>
                  {D.emotions.new_this_week?.map(e=><Chip key={e} label={`NEW: ${e}`} color={th.roseRaw} bg="rgba(255,107,138,.1)" icon="⚠"/>)}
                  {D.emotions.resolved?.map(e=><Chip key={e} label={`RESOLVED: ${e}`} color={th.accentRaw} bg="rgba(0,229,160,.1)" icon="✓"/>)}
                  {D.emotions.worsened?.map(e=><Chip key={e} label={`WORSENED: ${e}`} color={th.roseRaw} bg="rgba(255,107,138,.08)"/>)}
                  {D.emotions.improved?.map(e=><Chip key={e} label={`IMPROVED: ${e}`} color={th.accentRaw} bg="rgba(0,229,160,.08)"/>)}
                </div>
              )}

              {/* Side-by-side emotion counts */}
              <SecTitle icon="🧠" label="Emotions Detected — Both Weeks"/>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16,marginBottom:24}}>
                {[{label:'Last Week',emo:D.emotions.previous},{label:'This Week',emo:D.emotions.current}].map((wk,wi)=>{
                  const entries = Object.entries(wk.emo||{}).sort((a,b)=>b[1]-a[1]);
                  const maxVal  = entries[0]?.[1] || 1;
                  return (
                    <div key={wi} style={{padding:'16px',borderRadius:16,background:'rgba(128,128,128,.05)',border:`1px solid ${th.border}`}}>
                      <div style={{fontSize:11,fontWeight:800,color:wi===1?th.accent:th.muted,textTransform:'uppercase',letterSpacing:'.6px',marginBottom:14}}>{wk.label}</div>
                      {entries.length === 0 && <p style={{fontSize:12,color:th.muted,fontStyle:'italic'}}>No emotional indicators detected</p>}
                      {entries.map(([name,val])=>{
                        const pct = Math.round((val/maxVal)*100);
                        const col = name==='Anxiety'?th.goldRaw:name==='Sadness'?th.blueRaw:name==='Anger'?th.roseRaw:name==='Stress'?th.violetRaw:name==='Hopelessness'?th.roseRaw:name==='Loneliness'?th.tealRaw:th.mutedRaw;
                        return (
                          <div key={name} style={{marginBottom:12}}>
                            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:4}}>
                              <div style={{display:'flex',alignItems:'center',gap:6}}>
                                <span style={{fontSize:14}}>{emotionIcon[name]||'💭'}</span>
                                <span style={{fontSize:12,fontWeight:700,color:th.text}}>{name}</span>
                              </div>
                              <span style={{fontSize:11,fontWeight:800,color:col}}>{val} indicator{val!==1?'s':''}</span>
                            </div>
                            <div style={{height:5,borderRadius:50,background:'rgba(128,128,128,.1)'}}>
                              <div style={{height:'100%',borderRadius:50,background:col,width:`${pct}%`,transition:'width 1s ease',boxShadow:`0 0 6px ${col}55`}}/>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>

              {/* Change table */}
              {D.emotions.changes?.length > 0 && (
                <>
                  <SecTitle icon="🔄" label="Week-over-Week Emotional Change"/>
                  <div style={{display:'flex',flexDirection:'column',gap:8,marginBottom:8}}>
                    {D.emotions.changes.map((e,i)=>(
                      <div key={i} style={{display:'flex',alignItems:'center',gap:12,padding:'11px 14px',borderRadius:13,background:statusColor[e.status]||'rgba(128,128,128,.05)',border:`1px solid ${statusCol[e.status]||th.border}25`}}>
                        <span style={{fontSize:18,flexShrink:0}}>{emotionIcon[e.emotion]||'💭'}</span>
                        <div style={{flex:1}}>
                          <div style={{fontSize:13,fontWeight:700,color:th.text}}>{e.emotion}</div>
                          <div style={{fontSize:11,color:th.muted,marginTop:2}}>
                            Last week: {e.previous} · This week: {e.current}
                          </div>
                        </div>
                        <div style={{padding:'3px 10px',borderRadius:50,background:`${statusCol[e.status]||th.mutedRaw}15`,border:`1px solid ${statusCol[e.status]||th.mutedRaw}25`,fontSize:10,fontWeight:800,color:statusCol[e.status]||th.mutedRaw,letterSpacing:'.5px',flexShrink:0,whiteSpace:'nowrap'}}>
                          {statusLabel[e.status]||e.status.toUpperCase()}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </>)}

            {/* ══ TOPICS TAB ════════════════════════════════════════════════════ */}
            {tab==='topics' && (<>

              {(D.topics.new_this_week?.length > 0 || D.topics.resolved?.length > 0) && (
                <div style={{display:'flex',flexWrap:'wrap',gap:8,padding:'14px 16px',borderRadius:14,background:'rgba(128,128,128,.05)',border:`1px solid ${th.border}`,marginBottom:20}}>
                  {D.topics.new_this_week?.map(t=><Chip key={t} label={`NEW: ${t}`} color={th.roseRaw} bg="rgba(255,107,138,.1)" icon={topicIcon[t]||'🏷️'}/>)}
                  {D.topics.resolved?.map(t=><Chip key={t} label={`RESOLVED: ${t}`} color={th.accentRaw} bg="rgba(0,229,160,.1)" icon={topicIcon[t]||'🏷️'}/>)}
                </div>
              )}

              <SecTitle icon="🗂️" label="Topics & Themes Discussed — Both Weeks"/>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16,marginBottom:24}}>
                {[{label:'Last Week',data:D.topics.previous},{label:'This Week',data:D.topics.current}].map((wk,wi)=>{
                  const maxV = wk.data?.[0]?.[1] || 1;
                  const pal  = [th.accentRaw,th.blueRaw,th.violetRaw,th.goldRaw,th.tealRaw,th.roseRaw];
                  return (
                    <div key={wi} style={{padding:'16px',borderRadius:16,background:'rgba(128,128,128,.05)',border:`1px solid ${th.border}`}}>
                      <div style={{fontSize:11,fontWeight:800,color:wi===1?th.accent:th.muted,textTransform:'uppercase',letterSpacing:'.6px',marginBottom:14}}>{wk.label}</div>
                      {!wk.data?.length && <p style={{fontSize:12,color:th.muted,fontStyle:'italic'}}>No themes detected</p>}
                      {wk.data?.map(([tp,cnt],i)=>{
                        const col = pal[i%pal.length];
                        const pct = Math.round((cnt/maxV)*100);
                        return (
                          <div key={tp} style={{marginBottom:12}}>
                            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:4}}>
                              <div style={{display:'flex',alignItems:'center',gap:6}}>
                                <span style={{fontSize:14}}>{topicIcon[tp]||'🏷️'}</span>
                                <span style={{fontSize:12,fontWeight:700,color:th.text,textTransform:'capitalize'}}>{tp}</span>
                              </div>
                              <span style={{fontSize:11,fontWeight:800,color:col}}>{cnt}×</span>
                            </div>
                            <div style={{height:5,borderRadius:50,background:'rgba(128,128,128,.1)'}}>
                              <div style={{height:'100%',borderRadius:50,background:col,width:`${pct}%`,transition:'width 1s ease'}}/>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>

              {/* Change rows */}
              {D.topics.changes?.length > 0 && (
                <>
                  <SecTitle icon="🔄" label="Topic Changes Week-over-Week"/>
                  <div style={{display:'flex',flexDirection:'column',gap:8,marginBottom:8}}>
                    {D.topics.changes.map((t,i)=>(
                      <div key={i} style={{display:'flex',alignItems:'center',gap:12,padding:'11px 14px',borderRadius:13,background:statusColor[t.status]||'rgba(128,128,128,.05)',border:`1px solid ${statusCol[t.status]||th.border}22`}}>
                        <span style={{fontSize:18,flexShrink:0}}>{topicIcon[t.topic]||'🏷️'}</span>
                        <div style={{flex:1}}>
                          <div style={{fontSize:13,fontWeight:700,color:th.text,textTransform:'capitalize'}}>{t.topic}</div>
                          <div style={{fontSize:11,color:th.muted,marginTop:2}}>Last week: {t.previous}× · This week: {t.current}×</div>
                        </div>
                        <div style={{padding:'3px 10px',borderRadius:50,background:`${statusCol[t.status]||th.mutedRaw}15`,border:`1px solid ${statusCol[t.status]||th.mutedRaw}25`,fontSize:10,fontWeight:800,color:statusCol[t.status]||th.mutedRaw,flexShrink:0,whiteSpace:'nowrap'}}>
                          {statusLabel[t.status]||t.status.toUpperCase()}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* Stressors */}
              {(D.stressors.current?.length > 0 || D.stressors.previous?.length > 0) && (
                <>
                  <SecTitle icon="⚡" label="Identified Stressors — Both Weeks" />
                  <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16,marginBottom:8}}>
                    {[{label:'Last Week',data:D.stressors.previous},{label:'This Week',data:D.stressors.current}].map((wk,wi)=>(
                      <div key={wi} style={{padding:'16px',borderRadius:16,background:'rgba(128,128,128,.05)',border:`1px solid ${th.border}`}}>
                        <div style={{fontSize:11,fontWeight:800,color:wi===1?th.accent:th.muted,textTransform:'uppercase',letterSpacing:'.6px',marginBottom:12}}>{wk.label}</div>
                        {!wk.data?.length && <p style={{fontSize:12,color:th.muted,fontStyle:'italic'}}>No stressors identified</p>}
                        {wk.data?.map(([cat,cnt],i)=>(
                          <div key={i} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'8px 10px',borderRadius:10,background:'rgba(128,128,128,.06)',marginBottom:6}}>
                            <span style={{fontSize:11,color:th.mutedHi,lineHeight:1.4}}>{cat}</span>
                            <span style={{fontSize:11,fontWeight:800,color:th.roseRaw,flexShrink:0,marginLeft:8}}>{cnt}×</span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </>)}

            {/* ══ CLINICAL ANALYSIS TAB ══════════════════════════════════════════ */}
            {tab==='clinical' && (<>

              {/* Conditions detected */}
              <SecTitle icon="🔬" label="Condition Indicators Detected"/>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16,marginBottom:22}}>
                {[{label:'Last Week',conds:D.conditions.previous},{label:'This Week',conds:D.conditions.current}].map((wk,wi)=>(
                  <div key={wi} style={{padding:'16px',borderRadius:16,background:'rgba(128,128,128,.05)',border:`1px solid ${th.border}`}}>
                    <div style={{fontSize:11,fontWeight:800,color:wi===1?th.accent:th.muted,textTransform:'uppercase',letterSpacing:'.6px',marginBottom:12}}>{wk.label}</div>
                    {!wk.conds?.length && (
                      <div style={{display:'flex',alignItems:'center',gap:8,fontSize:12,color:th.accentRaw}}>
                        <span>✓</span> No clinical indicators detected
                      </div>
                    )}
                    {wk.conds?.map((c,i)=>(
                      <div key={i} style={{padding:'10px 12px',borderRadius:11,background:`rgba(255,107,138,.07)`,border:'1px solid rgba(255,107,138,.18)',marginBottom:8}}>
                        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:4}}>
                          <span style={{fontSize:12,fontWeight:800,color:th.roseRaw}}>{c.name}</span>
                          <span style={{fontSize:10,fontWeight:700,padding:'2px 8px',borderRadius:50,background:`rgba(255,107,138,.12)`,color:th.roseRaw,textTransform:'uppercase'}}>{c.severity}</span>
                        </div>
                        <p style={{margin:0,fontSize:11,color:th.muted}}>{c.description}</p>
                        <p style={{margin:'4px 0 0',fontSize:10,color:th.mutedHi,opacity:.7}}>{c.indicator_count} indicator keyword{c.indicator_count!==1?'s':''} found</p>
                      </div>
                    ))}
                  </div>
                ))}
              </div>

              {/* Conditions status changes */}
              {(D.conditions.new_this_week?.length > 0 || D.conditions.resolved?.length > 0 || D.conditions.ongoing?.length > 0) && (
                <div style={{padding:'16px 18px',borderRadius:14,background:'rgba(128,128,128,.05)',border:`1px solid ${th.border}`,marginBottom:22}}>
                  <div style={{fontSize:11,fontWeight:800,textTransform:'uppercase',letterSpacing:'.7px',color:th.mutedHi,marginBottom:12}}>Condition Status Summary</div>
                  <div style={{display:'flex',flexWrap:'wrap',gap:8}}>
                    {D.conditions.new_this_week?.map(c=><Chip key={c} label={`New: ${c}`} color={th.roseRaw} bg="rgba(255,107,138,.1)" icon="⚠"/>)}
                    {D.conditions.resolved?.map(c=><Chip key={c} label={`Resolved: ${c}`} color={th.accentRaw} bg="rgba(0,229,160,.1)" icon="✓"/>)}
                    {D.conditions.ongoing?.map(c=><Chip key={c} label={`Ongoing: ${c}`} color={th.goldRaw} bg="rgba(255,208,96,.1)" icon="↻"/>)}
                  </div>
                </div>
              )}

              {/* Behavioral patterns */}
              {(D.behavioral.current?.length > 0 || D.behavioral.previous?.length > 0) && (
                <>
                  <SecTitle icon="👁️" label="Behavioral Observations"/>
                  <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16,marginBottom:22}}>
                    {[{label:'Last Week',data:D.behavioral.previous},{label:'This Week',data:D.behavioral.current}].map((wk,wi)=>(
                      <div key={wi} style={{padding:'16px',borderRadius:16,background:'rgba(128,128,128,.05)',border:`1px solid ${th.border}`}}>
                        <div style={{fontSize:11,fontWeight:800,color:wi===1?th.accent:th.muted,textTransform:'uppercase',letterSpacing:'.6px',marginBottom:12}}>{wk.label}</div>
                        {!wk.data?.length && <p style={{fontSize:12,color:th.muted,fontStyle:'italic'}}>No behavioral observations recorded</p>}
                        {wk.data?.map((b,i)=>(
                          <div key={i} style={{display:'flex',gap:8,alignItems:'flex-start',padding:'8px 10px',borderRadius:10,background:'rgba(128,128,128,.06)',marginBottom:6}}>
                            <span style={{color:th.accentRaw,fontSize:11,marginTop:2,flexShrink:0}}>•</span>
                            <div>
                              <span style={{fontSize:12,color:th.mutedHi}}>{b.observation}</span>
                              <span style={{fontSize:10,color:th.muted,marginLeft:8}}>({b.frequency}×)</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* Recurring patterns */}
              {D.clinical.recurring_patterns?.length > 0 && (
                <>
                  <SecTitle icon="🔁" label="Recurring Patterns This Week"/>
                  <div style={{display:'flex',flexDirection:'column',gap:8,marginBottom:22}}>
                    {D.clinical.recurring_patterns.map((p,i)=>(
                      <div key={i} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'11px 14px',borderRadius:13,background:'rgba(128,128,128,.05)',border:`1px solid ${th.border}`}}>
                        <span style={{fontSize:12,color:th.mutedHi}}>{p.pattern}</span>
                        <span style={{fontSize:11,fontWeight:700,color:th.muted,flexShrink:0,marginLeft:12}}>{p.frequency}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* Days severity breakdown */}
              <SecTitle icon="📆" label="Daily Severity Breakdown"/>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16,marginBottom:22}}>
                {[{label:'Last Week',sv:D.severity.previous},{label:'This Week',sv:D.severity.current}].map((wk,wi)=>{
                  const svC = {critical:th.roseRaw,high:'#f06060',moderate:th.goldRaw,mild:th.accentRaw,none:th.muted};
                  return (
                    <div key={wi} style={{padding:'16px',borderRadius:16,background:'rgba(128,128,128,.05)',border:`1px solid ${th.border}`}}>
                      <div style={{fontSize:11,fontWeight:800,color:wi===1?th.accent:th.muted,textTransform:'uppercase',letterSpacing:'.6px',marginBottom:12}}>{wk.label}</div>
                      {['critical','high','moderate','mild','none'].map(lv=>{
                        const cnt = wk.sv?.[lv]||0;
                        if (!cnt) return null;
                        return (
                          <div key={lv} style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:7}}>
                            <div style={{display:'flex',alignItems:'center',gap:7}}>
                              <div style={{width:8,height:8,borderRadius:'50%',background:svC[lv],boxShadow:`0 0 6px ${svC[lv]}88`}}/>
                              <span style={{fontSize:12,color:th.mutedHi,textTransform:'capitalize'}}>{lv}</span>
                            </div>
                            <span style={{fontSize:12,fontWeight:800,color:svC[lv]}}>{cnt} day{cnt!==1?'s':''}</span>
                          </div>
                        );
                      })}
                      <div style={{marginTop:10,paddingTop:10,borderTop:`1px solid ${th.border}`,display:'flex',justifyContent:'space-between'}}>
                        <span style={{fontSize:11,color:th.muted}}>Days needing attention</span>
                        <span style={{fontSize:12,fontWeight:800,color:wi===1?th.roseRaw:th.muted}}>
                          {wi===1?D.severity.days_needing_attention.current:D.severity.days_needing_attention.previous}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Clinical recommendations */}
              {D.clinical.recommendations?.length > 0 && (
                <>
                  <SecTitle icon="💡" label="Clinical Recommendations"/>
                  <div style={{display:'flex',flexDirection:'column',gap:9,marginBottom:8}}>
                    {D.clinical.recommendations.map((r,i)=>(
                      <div key={i} style={{display:'flex',gap:10,alignItems:'flex-start',padding:'12px 14px',borderRadius:13,background:'rgba(0,229,160,.05)',border:'1px solid rgba(0,229,160,.15)'}}>
                        <span style={{color:th.accentRaw,fontWeight:800,fontSize:13,flexShrink:0,marginTop:1}}>{i+1}.</span>
                        <span style={{fontSize:12,color:th.mutedHi,lineHeight:1.6}}>{r}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </>)}

            {/* ══ DAY-BY-DAY TAB ════════════════════════════════════════════════ */}
            {tab==='daily' && (() => {
              const moodValColors = {5:th.accentRaw,4:th.blueRaw,3:th.goldRaw,2:th.tealRaw,1:th.roseRaw};
              const sevColors     = {critical:th.roseRaw,high:'#f06060',moderate:th.goldRaw,mild:th.accentRaw,none:th.muted};
              const moodEmojis    = {5:'😊',4:'😌',3:'😐',2:'😔',1:'😢'};

              const DayCard = ({day, isCurrentWeek}) => {
                if (!day) return null;
                const moodCol  = day.mood ? (moodValColors[day.mood.value] || th.muted) : null;
                const sevCol   = sevColors[day.severity_level] || th.muted;
                const moodVal  = day.mood?.value ?? 0;
                const positiveMoodTypes = ['Low Mood','Negative Affect','Depressed Mood','Depression'];
                // Suppress attention flag if mood is 4-5 and all concerns are mood-contradicting
                const nonContradictingConcerns = moodVal >= 4
                  ? (day.detected_concerns || []).filter(c => !positiveMoodTypes.some(t => c.type?.toLowerCase().includes(t.toLowerCase())))
                  : (day.detected_concerns || []);
                const needsAttn = day.requires_attention && (moodVal < 4 || nonContradictingConcerns.length > 0);
                return (
                  <div style={{
                    padding:'13px 14px', borderRadius:14, marginBottom:0,
                    background: needsAttn ? 'rgba(255,107,138,.05)' : day.has_data ? 'rgba(128,128,128,.04)' : 'transparent',
                    border:`1px solid ${needsAttn ? 'rgba(255,107,138,.22)' : day.has_data ? th.border : 'transparent'}`,
                    transition:'border-color .2s',
                  }}>
                    {/* ── Day header row ── */}
                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
                      <span style={{fontSize:12,fontWeight:800,color:isCurrentWeek?th.accent:th.mutedHi}}>{day.formatted_date}</span>
                      <div style={{display:'flex',gap:5,alignItems:'center',flexWrap:'wrap',justifyContent:'flex-end'}}>
                        {needsAttn && (
                          <span style={{fontSize:9,padding:'2px 7px',borderRadius:50,background:'rgba(255,107,138,.15)',color:th.roseRaw,fontWeight:800,textTransform:'uppercase',whiteSpace:'nowrap'}}>⚠ Attention</span>
                        )}
                        {day.severity_level && day.severity_level !== 'none' && (
                          <span style={{fontSize:9,padding:'2px 7px',borderRadius:50,background:`${sevCol}18`,color:sevCol,fontWeight:800,textTransform:'uppercase',border:`1px solid ${sevCol}30`,whiteSpace:'nowrap'}}>
                            {day.severity_level}
                          </span>
                        )}
                      </div>
                    </div>

                    {!day.has_data ? (
                      <p style={{margin:0,fontSize:11,color:th.muted,fontStyle:'italic',opacity:.6}}>No activity logged</p>
                    ) : (<>
                      {/* ── Mood + Entry count ── */}
                      <div style={{display:'flex',gap:6,flexWrap:'wrap',marginBottom:8,alignItems:'center'}}>
                        {day.mood ? (
                          <div style={{display:'inline-flex',alignItems:'center',gap:5,padding:'3px 9px',borderRadius:50,background:`${moodCol}16`,border:`1px solid ${moodCol}28`,fontSize:11,fontWeight:700,color:moodCol}}>
                            <span>{moodEmojis[day.mood.value]||'🔘'}</span>
                            <span>{day.mood.value}/5</span>
                            <span style={{fontWeight:500,opacity:.75}}>· {day.mood.level}</span>
                          </div>
                        ) : (
                          <div style={{padding:'3px 9px',borderRadius:50,background:'rgba(128,128,128,.08)',fontSize:11,color:th.muted,fontStyle:'italic'}}>No mood</div>
                        )}
                        {day.entry_count > 0 && (
                          <div style={{padding:'3px 9px',borderRadius:50,background:'rgba(128,128,128,.08)',border:`1px solid ${th.border}`,fontSize:11,color:th.muted}}>
                            📝 {day.entry_count}
                          </div>
                        )}
                      </div>

                      {/* ── Emotional indicators ── */}
                      {day.emotional_indicators?.length > 0 && (
                        <div style={{display:'flex',flexWrap:'wrap',gap:4,marginBottom:7}}>
                          {day.emotional_indicators.slice(0,3).map((em,ei)=>{
                            const isPos = moodVal >= 4;
                            return (
                            <span key={ei} style={{fontSize:10,padding:'2px 7px',borderRadius:50,
                              background: isPos ? 'rgba(0,229,160,.1)' : 'rgba(177,111,255,.1)',
                              border: isPos ? '1px solid rgba(0,229,160,.22)' : '1px solid rgba(177,111,255,.18)',
                              color: isPos ? th.accent : th.violet, fontWeight:600}}>
                              {em.emotion} <span style={{opacity:.6}}>· {em.intensity}</span>
                            </span>
                          );})}
                        </div>
                      )}

                      {/* ── Detected concerns ── */}
                      {day.detected_concerns?.length > 0 && (() => {
                        // Filter out mood-contradicting concerns when mood is Good (4) or Positive (5)
                        const moodVal = day.mood?.value ?? 0;
                        const positiveMoodTypes = ['Low Mood','Negative Affect','Depressed Mood','Depression'];
                        const filteredConcerns = moodVal >= 4
                          ? day.detected_concerns.filter(c => !positiveMoodTypes.some(t => c.type?.toLowerCase().includes(t.toLowerCase())))
                          : day.detected_concerns;
                        return filteredConcerns.length > 0 ? (
                        <div style={{display:'flex',flexDirection:'column',gap:4}}>
                          {filteredConcerns.slice(0,2).map((c,ci)=>(
                            <div key={ci} style={{fontSize:10,color:th.muted,paddingLeft:9,borderLeft:`2px solid rgba(255,107,138,.35)`,lineHeight:1.5}}>
                              <span style={{fontWeight:700,color:th.roseRaw}}>{c.type}</span>
                              {c.observation ? <span style={{color:th.mutedHi}}> · {c.observation}</span> : null}
                            </div>
                          ))}
                        </div>
                        ) : null;
                      })()}

                      {/* ── Stressors identified (fallback if no non-contradicting concerns) ── */}
                      {!nonContradictingConcerns.length && day.stressors_identified?.length > 0 && (
                        <div style={{display:'flex',flexWrap:'wrap',gap:4}}>
                          {day.stressors_identified.slice(0,2).map((s,si)=>(
                            <span key={si} style={{fontSize:10,padding:'2px 7px',borderRadius:50,background:'rgba(255,208,96,.1)',border:'1px solid rgba(255,208,96,.2)',color:th.goldRaw,fontWeight:600}}>
                              ⚡ {s.category}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* ── Positive day banner (mood 4-5, no real concerns) ── */}
                      {moodVal >= 4 && !day.emotional_indicators?.length && !nonContradictingConcerns.length && !day.stressors_identified?.length && (
                        <div style={{display:'flex',alignItems:'center',gap:6,padding:'5px 10px',borderRadius:8,background:'rgba(0,229,160,.08)',border:'1px solid rgba(0,229,160,.18)'}}>
                          <span style={{fontSize:12}}>✨</span>
                          <span style={{fontSize:10,color:th.accent,fontWeight:700}}>No concerns detected — positive day</span>
                        </div>
                      )}

                      {/* ── No signals at all (neutral/low mood days) ── */}
                      {moodVal < 4 && !day.emotional_indicators?.length && !day.detected_concerns?.length && !day.stressors_identified?.length && (
                        <p style={{margin:0,fontSize:10,color:th.muted,fontStyle:'italic',opacity:.7}}>No significant indicators detected</p>
                      )}
                    </>)}
                  </div>
                );
              };

              const prevDays = D.daily_analyses?.previous || [];
              const curDays  = D.daily_analyses?.current  || [];
              const hasDays  = prevDays.length > 0 || curDays.length > 0;

              if (!hasDays) return (
                <div style={{textAlign:'center',padding:'40px 20px',color:th.muted}}>
                  <div style={{fontSize:36,marginBottom:12}}>📅</div>
                  <div style={{fontSize:14,fontWeight:700,color:th.mutedHi,marginBottom:6}}>Day-by-day data loading…</div>
                  <div style={{fontSize:12}}>Detailed daily analysis will appear here once backend data is available.</div>
                </div>
              );

              return (
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14}}>
                  {[
                    {label:'Last Week', days:prevDays, period:D.period.previous, isCurrentWeek:false},
                    {label:'This Week', days:curDays,  period:D.period.current,  isCurrentWeek:true},
                  ].map((wk,wi)=>(
                    <WeekCol key={wi} label={wk.label} date={`${wk.period.start} – ${wk.period.end}`}>
                      {!wk.days.length ? (
                        <div style={{textAlign:'center',padding:'20px',color:th.muted,fontSize:12,fontStyle:'italic'}}>No data for this period</div>
                      ) : (
                        <div style={{display:'flex',flexDirection:'column',gap:9}}>
                          {wk.days.map((day,di)=>(
                            <DayCard key={di} day={day} isCurrentWeek={wk.isCurrentWeek}/>
                          ))}
                        </div>
                      )}
                    </WeekCol>
                  ))}
                </div>
              );
            })()}

            {/* Crisis footer — always shown */}
            <div style={{marginTop:24,padding:'12px 18px',borderRadius:13,background:'rgba(255,107,138,.06)',border:'1px solid rgba(255,107,138,.18)',display:'flex',alignItems:'center',gap:10,fontSize:12,color:th.roseRaw}}>
              <span style={{fontSize:16,flexShrink:0}}>🤍</span>
              <span>Need immediate support? <strong>988</strong> Suicide & Crisis Lifeline · Text <strong>HOME</strong> to <strong>741741</strong></span>
            </div>

          </div>
        </div>
      </div>
    );
  };

  // ════════════════════════════════════════════════════════════════════════════
  return (
    <div style={{display:'flex',minHeight:'100vh',background:th.bg,fontFamily:th.body,color:th.text,transition:'background .35s ease,color .35s ease'}}>
      <ParticleCanvas/>
      <GradientMesh/>
      <Sidebar active="dashboard" onNavigate={navigate} onLogout={onLogout} username={username} streak={streak} onStartTour={startTour} onShowProfile={() => navigate('profile')}/>

      <main style={{flex:1,display:'flex',flexDirection:'column',minWidth:0,position:'relative',zIndex:1,
        opacity:isLoaded?1:0, transform:isLoaded?'none':'translateY(20px)',
        transition:'opacity .65s ease, transform .65s ease',
        ...(isExiting?{animation:'hs5-out .28s cubic-bezier(.4,0,1,1) forwards'}:{}),
      }}>

        {/* ── TOP BAR ─────────────────────────────────────────────────────── */}
        <div style={{padding:'16px 28px 14px',borderBottom:`1px solid ${th.border}`,background:th.topbar,backdropFilter:'blur(20px)',display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:12,position:'sticky',top:0,zIndex:100}}>
          <div>
            <div style={{display:'flex',alignItems:'center',gap:9,marginBottom:2}}>
              <h1 style={{fontSize:20,fontWeight:800,color:th.text,margin:0,letterSpacing:'-.3px'}}>
                {greeting}, <span style={{color:th.accent,fontFamily:th.display,fontStyle:'italic',fontWeight:400}}>{username}</span>
              </h1>
              <div style={{display:'flex',alignItems:'center',gap:4,padding:'3px 9px',background:'rgba(0,229,160,.1)',borderRadius:50,border:'1px solid rgba(0,229,160,.2)'}}>
                <div style={{width:5,height:5,borderRadius:'50%',background:th.accent,animation:'hs5-pulse 2s ease-in-out infinite'}}/>
                <span style={{fontSize:9,color:th.accent,fontWeight:700,letterSpacing:'.5px'}}>LIVE</span>
              </div>
            </div>
            <p style={{fontSize:11,color:th.muted,margin:0}}>{todayAff} · {todayStr}</p>
          </div>
          <div style={{display:'flex',alignItems:'center',gap:10}}>
            <LiveClock/>
            {/* Edit layout toggle */}
            <button
              className="hs5-btn hs5-haptic-press"
              onClick={e=>{ripple(e);haptic(e,'light');setEditMode(m=>!m);}}
              title={editMode?'Exit layout editing':'Rearrange cards'}
              style={{
                padding:'7px 13px',borderRadius:50,fontSize:11,fontWeight:700,
                cursor:'pointer',border:`1px solid ${editMode?th.accentRaw:th.border}`,
                background: editMode
                  ? `linear-gradient(135deg,${th.accent},${th.accentDk})`
                  : 'rgba(128,128,128,.07)',
                color: editMode?'#050c09':th.mutedHi,
                fontFamily:th.body,transition:'all .18s',position:'relative',overflow:'hidden',
              }}>
              {editMode?'✓ Save Layout':'⠿ Edit Layout'}
            </button>
            {/* Report buttons — grouped in a pill */}
            <div data-tour="reports" style={{display:'flex',gap:0,background:'rgba(128,128,128,.07)',border:`1px solid ${th.border}`,borderRadius:50,padding:3,overflow:'hidden'}}>
              {[['Today',()=>loadReport('daily',new Date().toISOString().split('T')[0]),true],['Week',()=>loadReport('weekly'),false],['Month',()=>loadReport('monthly'),false]].map(([l,fn,active],i)=>(
                <button key={i} className="hs5-btn hs5-haptic-press" onClick={e=>{ripple(e);haptic(e,'light');fn();}}
                  style={{padding:'7px 14px',borderRadius:50,fontSize:11,fontWeight:700,cursor:'pointer',overflow:'hidden',position:'relative',border:'none',
                    background:active?`linear-gradient(135deg,${th.accent},${th.accentDk})`:'transparent',
                    color:active?'#050c09':th.mutedHi,fontFamily:th.body,transition:'all .18s'}}>
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div style={{flex:1,padding:'22px 28px 50px',overflowY:'auto'}}>

          {/* ── STATS STRIP ───────────────────────────────────────────────── */}
          {isLoading ? <SkeletonStats/> : (
            <div style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:12,marginBottom:28}}>
              {[
                {icon:'📝',raw:stats.journalEntries,max:100,lbl:'Total Entries',col:th.mutedHi,ring:th.isDark?'rgba(232,242,236,.3)':'rgba(15,32,24,.3)', spark:sparklines.entries, sparkCol:th.isDark?'rgba(232,242,236,.5)':'rgba(15,32,24,.4)'},
                {icon:'🌱',raw:stats.daysTracked,   max:30, lbl:'Days Tracked', col:th.accentRaw, ring:th.accentRaw, spark:sparklines.entries.map(v=>v>0?1:0), sparkCol:th.accentRaw},
                {icon:'💭',raw:stats.chatSessions,  max:50, lbl:'AI Chats',     col:th.blueRaw,   ring:th.blueRaw,   spark:sparklines.chats, sparkCol:th.blueRaw},
                {icon:'📊',raw:posRatio,            max:100,lbl:'Positive Rate',col:th.accentRaw, ring:th.accentRaw, spark:sparklines.positive, sparkCol:th.accentRaw, suffix:'%'},
                {icon:'⭐',raw:wellScore,           max:100,lbl:'Wellness',     col:th.goldRaw,   ring:th.goldRaw,   spark:sparklines.wellness, sparkCol:th.goldRaw},
              ].map((s,i)=>(
                <GlowCard key={i} className="hs5-stat" intensity={6} style={{padding:'14px 16px'}}>
                  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:10}}>
                    <div style={{width:34,height:34,borderRadius:9,background:`${s.ring}15`,border:`1px solid ${s.ring}20`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:15,flexShrink:0}}>{s.icon}</div>
                    <MiniRing pct={Math.min(100,Math.round((s.raw/(s.max||100))*100))} color={s.ring}/>
                  </div>
                  <div style={{fontSize:22,fontWeight:800,color:s.col,lineHeight:1,fontFamily:th.body}}>
                    <SlotCounter value={s.raw} suffix={s.suffix||''}/>
                  </div>
                  <div style={{fontSize:9,color:th.muted,marginTop:4,marginBottom:8,textTransform:'uppercase',letterSpacing:'.6px'}}>{s.lbl}</div>
                  <div style={{borderTop:`1px solid ${th.border}`,paddingTop:8}}>
                    <Sparkline data={s.spark} color={s.sparkCol} height={26} width={110}/>
                  </div>
                </GlowCard>
              ))}
            </div>
          )}

          {/* ── STRUCTURED GRID ──────────────────────────────────────────── */}
          {isLoading ? (
            <div style={{display:'grid',gridTemplateColumns:'1.4fr 1fr',gap:20}}>
              {/* skeleton section: today */}
              <div style={{gridColumn:'1/-1',height:32,borderRadius:8}} className="hs5-skel"/>
              <SkeletonCard height={220} lines={3}/>
              <SkeletonCard height={220} lines={3}/>
              {/* skeleton section: week */}
              <div style={{gridColumn:'1/-1',height:32,borderRadius:8,marginTop:6}} className="hs5-skel"/>
              <div style={{gridColumn:'1/-1'}}><SkeletonCard height={160} lines={3}/></div>
              <SkeletonCard height={190} lines={4}/>
              <SkeletonCard height={160} lines={2}/>
              {/* skeleton section: performance */}
              <div style={{gridColumn:'1/-1',height:32,borderRadius:8,marginTop:6}} className="hs5-skel"/>
              <SkeletonCard height={180} lines={4}/>
              <SkeletonCard height={140} lines={3}/>
              {/* skeleton section: space */}
              <div style={{gridColumn:'1/-1',height:32,borderRadius:8,marginTop:6}} className="hs5-skel"/>
              <SkeletonCard height={200} lines={4}/>
              <div style={{display:'flex',flexDirection:'column',gap:14}}>
                <SkeletonCard height={90} lines={1}/>
                <SkeletonCard height={90} lines={1}/>
              </div>
            </div>
          ) : (
            <div style={{display:'grid',gridTemplateColumns:'1.4fr 1fr',gap:20,alignItems:'start'}}>

              {/* ════════════════════════════════════════════════════════════
                  SECTION 1 · TODAY'S CHECK-IN
                  ════════════════════════════════════════════════════════════ */}
              <SectionRow icon="🌅" title="Today's Check-in" sub="Log how you're feeling and see your wellness at a glance"/>

              {/* Mood check-in — left */}
              <div data-tour="mood-checkin">
              {renderCard('mood-checkin','left',0)}
              </div>

              {/* Wellness score — right */}
              <div data-tour="wellness">
              {renderCard('wellness','right',0)}
              </div>

              {/* ════════════════════════════════════════════════════════════
                  SECTION 2 · YOUR WEEK
                  ════════════════════════════════════════════════════════════ */}
              <SectionRow icon="🗓️" title="Your Week" sub="7-day mood journey and sentiment patterns"/>

              {/* Week journey — full width */}
              <div data-tour="week-journey" style={{gridColumn:'1/-1'}}>
                {renderCard('week-journey','left',1)}
              </div>

              {/* Sentiment trends — left */}
              {renderCard('sentiment-trends','left',2)}

              {/* Mood balance pie — right */}
              {renderCard('mood-balance','right',3) || (
                <GlowCard intensity={4}>
                  <div style={{padding:'22px 24px',textAlign:'center',color:'var(--hs-muted)',fontSize:12}}>
                    <div style={{fontSize:28,marginBottom:8}}>🌤️</div>
                    Log journal entries to see your mood balance
                  </div>
                </GlowCard>
              )}

              {/* ════════════════════════════════════════════════════════════
                  SECTION 3 · PERFORMANCE & INSIGHTS
                  ════════════════════════════════════════════════════════════ */}
              <SectionRow icon="📈" title="Performance & Insights" sub="Week-over-week trends and topics you're exploring"/>

              {/* Week comparison — left */}
              {renderCard('week-comparison','right',1) || (
                <GlowCard intensity={4}>
                  <div style={{padding:'22px 24px',textAlign:'center',color:'var(--hs-muted)',fontSize:12}}>
                    <div style={{fontSize:28,marginBottom:8}}>📊</div>
                    Journal for 2 weeks to unlock week comparison
                  </div>
                </GlowCard>
              )}

              {/* Top themes — right */}
              {renderCard('top-themes','right',4)}

              {/* ════════════════════════════════════════════════════════════
                  SECTION 4 · YOUR SPACE
                  ════════════════════════════════════════════════════════════ */}
              <SectionRow icon="✨" title="Your Space" sub="Recent reflections, resources and quick access"/>

              {/* Recent reflections — left */}
              {renderCard('recent-reflections','right',5) || (
                <GlowCard intensity={4}>
                  <div style={{padding:'22px 24px',textAlign:'center',color:'var(--hs-muted)',fontSize:12}}>
                    <div style={{fontSize:28,marginBottom:8}}>📓</div>
                    Your recent journal entries will appear here
                  </div>
                </GlowCard>
              )}

              {/* Right column: Quick Actions + HelpZone stacked */}
              <div data-tour="quick-actions" style={{display:'flex',flexDirection:'column',gap:16}}>
                {renderCard('quick-actions','right',6)}
                {renderCard('helpzone','right',2)}
              </div>

            </div>
          )}

          {/* FOOTER */}
          <footer style={{marginTop:42,textAlign:'center'}}>
            <div style={{display:'inline-block',padding:'12px 26px',background:'rgba(128,128,128,.07)',borderRadius:50,fontSize:12,color:th.muted,border:`1px solid ${th.border}`,backdropFilter:'blur(16px)'}}>
              🤍 Need immediate support? &nbsp;<strong style={{color:th.mutedHi}}>988</strong> Suicide & Crisis Lifeline &nbsp;·&nbsp; Text <strong style={{color:th.mutedHi}}>HOME</strong> to <strong style={{color:th.mutedHi}}>741741</strong>
            </div>
          </footer>
        </div>
      </main>

      {/* Toast */}
      {toast&&(
        <div style={{position:'fixed',bottom:30,right:30,zIndex:9999,
          background:toast.type==='success'?`rgba(0,229,160,.12)`:'rgba(255,107,138,.12)',
          border:`1px solid ${toast.type==='success'?th.accent:th.rose}44`,
          borderRadius:14,padding:'13px 20px',color:toast.type==='success'?th.accent:th.rose,
          fontSize:14,fontWeight:700,fontFamily:th.body,backdropFilter:'blur(16px)',
          boxShadow:'0 8px 32px rgba(0,0,0,.35)',animation:'hs5-in .3s ease'}}>
          {toast.msg}
        </div>
      )}

      {/* Edit mode hint */}
      {editMode&&(
        <div style={{position:'fixed',bottom:30,left:'50%',transform:'translateX(-50%)',zIndex:9998,
          padding:'11px 22px',background:th.isDark?'rgba(5,12,9,.92)':'rgba(242,247,244,.92)',
          border:`1px solid ${th.accent}44`,borderRadius:50,fontSize:13,fontWeight:600,
          color:th.accent,backdropFilter:'blur(16px)',boxShadow:`0 8px 32px rgba(0,229,160,.15)`,
          animation:'hs5-slide-in .3s ease', display:'flex', alignItems:'center', gap:10}}>
          <span style={{fontSize:16}}>⠿</span> Drag cards to rearrange — click <strong>"Save Layout"</strong> when done
        </div>
      )}

      <WellnessModal/>
      <Modal/>
      <WeekCompareDetailModal/>

      {/* ── Share Link Modal ──────────────────────────────────────────────── */}
      {showShareModal && shareData && (
        <div style={{position:'fixed',inset:0,background:th.overlay,backdropFilter:'blur(18px)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:3500,padding:24}}
          onClick={()=>{setShowShareModal(false);setShareData(null);}}>
          <div style={{background:th.modalBg,border:`1px solid rgba(61,158,255,.35)`,borderRadius:22,width:'100%',maxWidth:480,overflow:'hidden',boxShadow:`0 32px 80px rgba(0,0,0,.6), 0 0 60px rgba(61,158,255,.12)`,animation:'hs5-modal .35s cubic-bezier(.22,1,.36,1)'}}
            onClick={e=>e.stopPropagation()}>

            {/* Header */}
            <div style={{padding:'22px 26px 18px',background:'linear-gradient(135deg,rgba(61,158,255,.09),rgba(0,229,160,.05))',borderBottom:`1px solid ${th.border}`}}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                <div>
                  <h2 style={{fontSize:18,fontWeight:800,color:th.text,fontFamily:th.body,margin:0}}>🔗 Share with Therapist</h2>
                  <p style={{fontSize:12,color:th.muted,marginTop:4}}>Secure, time-limited link to your {shareData.report_type} report</p>
                </div>
                <button onClick={()=>{setShowShareModal(false);setShareData(null);}} style={{width:32,height:32,borderRadius:'50%',background:'rgba(128,128,128,.1)',border:`1px solid ${th.border}`,color:th.text,fontSize:15,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center'}}>✕</button>
              </div>
            </div>

            {/* Content */}
            <div style={{padding:'22px 26px 26px'}}>
              {/* Link display */}
              <div style={{display:'flex',gap:8,marginBottom:18}}>
                <div style={{flex:1,padding:'12px 14px',background:'rgba(128,128,128,.06)',borderRadius:12,border:`1px solid ${th.border}`,fontSize:12,color:th.mutedHi,fontFamily:th.mono||'monospace',wordBreak:'break-all',lineHeight:1.6,overflow:'hidden',maxHeight:60}}>
                  {shareData.share_url}
                </div>
                <button className="hs5-btn hs5-haptic-press" onClick={copyShareLink}
                  style={{padding:'12px 18px',background:`linear-gradient(135deg,${th.accent},${th.accentDk})`,border:'none',borderRadius:12,color:'#050c09',fontSize:12,fontWeight:800,cursor:'pointer',fontFamily:th.body,whiteSpace:'nowrap',flexShrink:0}}>
                  📋 Copy
                </button>
              </div>

              {/* Info cards */}
              <div style={{display:'flex',flexDirection:'column',gap:10}}>
                <div style={{display:'flex',alignItems:'center',gap:12,padding:'12px 14px',background:'rgba(61,158,255,.06)',borderRadius:12,border:'1px solid rgba(61,158,255,.18)'}}>
                  <span style={{fontSize:18,flexShrink:0}}>⏱️</span>
                  <div>
                    <div style={{fontSize:12,fontWeight:700,color:th.blueRaw||'#3d9eff'}}>Expires in {shareData.expires_in_hours} hours</div>
                    <div style={{fontSize:11,color:th.muted,marginTop:2}}>
                      {new Date(shareData.expires_at).toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}
                    </div>
                  </div>
                </div>

                <div style={{display:'flex',alignItems:'center',gap:12,padding:'12px 14px',background:'rgba(0,229,160,.06)',borderRadius:12,border:'1px solid rgba(0,229,160,.18)'}}>
                  <span style={{fontSize:18,flexShrink:0}}>🔒</span>
                  <div>
                    <div style={{fontSize:12,fontWeight:700,color:th.accent}}>No login required</div>
                    <div style={{fontSize:11,color:th.muted,marginTop:2}}>Anyone with the link can view the report until it expires</div>
                  </div>
                </div>

                <div style={{display:'flex',alignItems:'center',gap:12,padding:'12px 14px',background:'rgba(177,111,255,.06)',borderRadius:12,border:'1px solid rgba(177,111,255,.18)'}}>
                  <span style={{fontSize:18,flexShrink:0}}>🩺</span>
                  <div>
                    <div style={{fontSize:12,fontWeight:700,color:th.violet||'#b16fff'}}>Designed for therapists</div>
                    <div style={{fontSize:11,color:th.muted,marginTop:2}}>Includes clinical analysis, mood data, and sentiment trends</div>
                  </div>
                </div>
              </div>

              {/* Action hint */}
              <div style={{marginTop:18,textAlign:'center'}}>
                <p style={{fontSize:11,color:th.muted,margin:0}}>
                  Tip: Send this link via email or message to your therapist before your next session.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Onboarding Tour — spotlight-based ─────────────────────────── */}
      {showOnboarding && isLoaded && !isLoading && (() => {
        const steps = [
          {
            title: 'Welcome to HealthSphere! 🌿',
            desc:  'This is your personal mental health dashboard. Let me show you around — it only takes a moment.',
            icon:  '👋',
            target: null,
          },
          {
            title: 'Log Your Mood',
            desc:  'Start each day by checking in with how you feel. Tap an emoji to log your mood — it takes just one second.',
            icon:  '😊',
            target: 'mood-checkin',
          },
          {
            title: 'Your Wellness Score',
            desc:  'This ring shows your overall wellbeing (0–100) based on mood, journaling consistency, emotional stability, and weekly trends. Click it for a detailed breakdown.',
            icon:  '⭐',
            target: 'wellness',
          },
          {
            title: 'Your Week at a Glance',
            desc:  'See your 7-day mood journey as colored orbs. Tap any day to get a detailed report. Use the Today/Week/Month buttons for full reports.',
            icon:  '🗓️',
            target: 'week-journey',
          },
          {
            title: 'Detailed Reports',
            desc:  'Generate daily, weekly, or monthly reports with clinical-grade analysis. Download as PDF or share a secure link with your therapist.',
            icon:  '📊',
            target: 'reports',
          },
          {
            title: 'Write & Talk',
            desc:  'Use the Journal to write about your thoughts, or Talk to Alex — your AI companion who listens without judgment. Both are accessible from the sidebar.',
            icon:  '💬',
            target: 'quick-actions',
          },
          {
            title: "You're all set! 🎉",
            desc:  'Start by logging your mood for today. The more you journal and check in, the more personalized your insights become. You\'ve got this! 💚',
            icon:  '🚀',
            target: null,
          },
        ];

        const step    = steps[onboardStep] || steps[0];
        const isFirst = onboardStep === 0;
        const isLast  = onboardStep === steps.length - 1;
        const progress = ((onboardStep + 1) / steps.length) * 100;
        const hasTarget = !!step.target && !!tourRect;
        const pad = 10;

        // Tooltip position: place it below the spotlight if target is in the top half, above if bottom
        const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
        const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
        const tooltipW = Math.min(390, vw - 32);
        const tooltipBelow = hasTarget && (tourRect.top + tourRect.height / 2) < vh * 0.55;

        let tooltipStyle;
        if (hasTarget) {
          // Horizontally: try to align with the spotlight center, clamped to viewport
          const idealLeft = tourRect.left + tourRect.width / 2 - tooltipW / 2;
          const clampedLeft = Math.max(16, Math.min(idealLeft, vw - tooltipW - 16));
          tooltipStyle = {
            position: 'fixed',
            left: clampedLeft,
            width: tooltipW,
            zIndex: 5010,
            ...(tooltipBelow
              ? { top: Math.min(tourRect.top + tourRect.height + pad + 18, vh - 280) }
              : { bottom: Math.max(vh - tourRect.top + pad + 18, 20) }
            ),
          };
        } else {
          tooltipStyle = {
            position: 'fixed',
            top: '50%', left: '50%',
            transform: 'translate(-50%,-50%)',
            width: tooltipW,
            zIndex: 5010,
          };
        }

        // Arrow pointing from tooltip toward the spotlight
        const arrowUp = hasTarget && tooltipBelow;
        const arrowDown = hasTarget && !tooltipBelow;
        const arrowLeft = hasTarget ? Math.max(30, Math.min(tourRect.left + tourRect.width / 2 - (tooltipStyle.left || 0), tooltipW - 30)) : tooltipW / 2;

        return (
          <div style={{position:'fixed',inset:0,zIndex:5000}} onKeyDown={e=>{
            if (e.key==='Escape') dismissOnboarding();
            if (e.key==='ArrowRight' && !isLast) setOnboardStep(s=>s+1);
            if (e.key==='ArrowLeft'  && !isFirst) setOnboardStep(s=>s-1);
          }} tabIndex={0} ref={el=>el&&el.focus()}>

            {/* ── Full dim overlay (click to skip) ── */}
            {!hasTarget && (
              <div style={{position:'absolute',inset:0,background:'rgba(0,0,0,.72)',backdropFilter:'blur(6px)',transition:'opacity .35s'}} onClick={dismissOnboarding}/>
            )}

            {/* ── Spotlight cutout: box-shadow trick dims everything EXCEPT the target ── */}
            {hasTarget && (
              <>
                {/* Clickable dim area behind everything */}
                <div style={{position:'fixed',inset:0,zIndex:5000}} onClick={dismissOnboarding}/>

                {/* The spotlight "hole" — this div is placed exactly over the target, 
                    and its enormous box-shadow covers the rest of the screen */}
                <div style={{
                  position:'fixed',
                  top:    tourRect.top - pad,
                  left:   tourRect.left - pad,
                  width:  tourRect.width + pad * 2,
                  height: tourRect.height + pad * 2,
                  borderRadius: 18,
                  boxShadow: '0 0 0 9999px rgba(0,0,0,.72)',
                  zIndex: 5001,
                  pointerEvents: 'none',
                  transition: 'top .45s cubic-bezier(.4,0,.2,1), left .45s cubic-bezier(.4,0,.2,1), width .45s cubic-bezier(.4,0,.2,1), height .45s cubic-bezier(.4,0,.2,1)',
                }}/>

                {/* Animated glow ring around the spotlight */}
                <div style={{
                  position:'fixed',
                  top:    tourRect.top - pad - 2,
                  left:   tourRect.left - pad - 2,
                  width:  tourRect.width + pad * 2 + 4,
                  height: tourRect.height + pad * 2 + 4,
                  borderRadius: 20,
                  border: `2px solid ${th.accentRaw}`,
                  boxShadow: `0 0 24px ${th.accentRaw}55, 0 0 60px ${th.accentRaw}22, inset 0 0 24px ${th.accentRaw}11`,
                  zIndex: 5002,
                  pointerEvents: 'none',
                  transition: 'top .45s cubic-bezier(.4,0,.2,1), left .45s cubic-bezier(.4,0,.2,1), width .45s cubic-bezier(.4,0,.2,1), height .45s cubic-bezier(.4,0,.2,1)',
                  animation: 'hs5-pulse 2s ease-in-out infinite',
                }}/>
              </>
            )}

            {/* ── Tooltip card ── */}
            <div style={{
              ...tooltipStyle,
              background: th.modalBg,
              border: `1px solid ${th.accentRaw}44`,
              borderRadius: 20,
              overflow: 'visible',
              boxShadow: `0 24px 64px rgba(0,0,0,.55), 0 0 40px ${th.accentRaw}15`,
              animation: 'hs5-modal .35s cubic-bezier(.22,1,.36,1)',
            }}>

              {/* Arrow pointing at spotlight */}
              {arrowUp && (
                <div style={{
                  position:'absolute', top: -8, left: arrowLeft - 8,
                  width: 16, height: 16,
                  background: th.modalBg,
                  border: `1px solid ${th.accentRaw}44`,
                  borderRight: 'none', borderBottom: 'none',
                  transform: 'rotate(45deg)',
                  zIndex: -1,
                }}/>
              )}
              {arrowDown && (
                <div style={{
                  position:'absolute', bottom: -8, left: arrowLeft - 8,
                  width: 16, height: 16,
                  background: th.modalBg,
                  border: `1px solid ${th.accentRaw}44`,
                  borderLeft: 'none', borderTop: 'none',
                  transform: 'rotate(45deg)',
                  zIndex: -1,
                }}/>
              )}

              {/* Progress bar */}
              <div style={{height:3,background:'rgba(128,128,128,.1)',borderRadius:'20px 20px 0 0',overflow:'hidden'}}>
                <div style={{height:'100%',background:`linear-gradient(90deg,${th.accent},${th.accentDk||th.accent})`,width:`${progress}%`,borderRadius:3,transition:'width .4s ease'}}/>
              </div>

              {/* Step counter */}
              <div style={{padding:'14px 22px 0',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                <span style={{fontSize:10,fontWeight:700,color:th.accentRaw,textTransform:'uppercase',letterSpacing:'.6px'}}>
                  Step {onboardStep + 1} of {steps.length}
                </span>
                {hasTarget && (
                  <span style={{fontSize:10,fontWeight:600,color:th.muted,padding:'2px 8px',borderRadius:50,background:'rgba(128,128,128,.1)',border:`1px solid ${th.border}`}}>
                    👆 Look at the highlighted card
                  </span>
                )}
              </div>

              {/* Content */}
              <div style={{padding:'12px 22px 16px',textAlign: hasTarget ? 'left' : 'center'}}>
                <div style={{fontSize: hasTarget ? 32 : 48, marginBottom: hasTarget ? 10 : 16, ...(hasTarget ? {} : {animation:'hs5-float 2.5s ease-in-out infinite'})}}>{step.icon}</div>
                <h3 style={{fontSize:17,fontWeight:800,color:th.text,fontFamily:th.body,margin:'0 0 8px',letterSpacing:'-.2px'}}>{step.title}</h3>
                <p style={{fontSize:13,color:th.mutedHi,lineHeight:1.75,margin:0}}>{step.desc}</p>
              </div>

              {/* Step indicator dots */}
              <div style={{display:'flex',justifyContent:'center',gap:6,marginBottom:14}}>
                {steps.map((_,i) => (
                  <div key={i} onClick={()=>setOnboardStep(i)} style={{
                    width: i === onboardStep ? 22 : 7, height:7, borderRadius:50, cursor:'pointer',
                    background: i === onboardStep ? th.accent : i < onboardStep ? `${th.accentRaw}55` : 'rgba(128,128,128,.2)',
                    transition:'all .3s ease',
                  }}/>
                ))}
              </div>

              {/* Buttons */}
              <div style={{padding:'0 22px 18px',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                <button onClick={dismissOnboarding}
                  style={{padding:'8px 16px',borderRadius:50,border:`1px solid ${th.border}`,background:'transparent',color:th.muted,fontSize:12,fontWeight:600,cursor:'pointer',fontFamily:th.body}}>
                  {isLast ? 'Close' : 'Skip tour'}
                </button>
                <div style={{display:'flex',gap:8}}>
                  {!isFirst && (
                    <button onClick={()=>setOnboardStep(s=>s-1)}
                      style={{padding:'8px 14px',borderRadius:50,border:`1px solid ${th.border}`,background:'rgba(128,128,128,.07)',color:th.mutedHi,fontSize:12,fontWeight:700,cursor:'pointer',fontFamily:th.body}}>
                      ← Back
                    </button>
                  )}
                  {!isLast ? (
                    <button onClick={()=>setOnboardStep(s=>s+1)}
                      style={{padding:'8px 18px',borderRadius:50,border:'none',background:`linear-gradient(135deg,${th.accent},${th.accentDk||th.accent})`,color:'#050c09',fontSize:12,fontWeight:800,cursor:'pointer',fontFamily:th.body,boxShadow:`0 6px 24px rgba(0,229,160,.25)`}}>
                      Next →
                    </button>
                  ) : (
                    <button onClick={dismissOnboarding}
                      style={{padding:'8px 20px',borderRadius:50,border:'none',background:`linear-gradient(135deg,${th.accent},${th.accentDk||th.accent})`,color:'#050c09',fontSize:12,fontWeight:800,cursor:'pointer',fontFamily:th.body,boxShadow:`0 6px 24px rgba(0,229,160,.25)`}}>
                      Get Started! 🚀
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default Dashboard;