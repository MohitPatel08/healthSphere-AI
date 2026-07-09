import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import './App.css';
import { ThemeProvider } from './DesignSystem';
import Dashboard from './Dashboard';
import Journaling from './Journaling';
import MentalHealthChatbot from './MentalHealthChatbot';
import HelpZone from './HelpZone';
import ProfilePage from './Profilepage';
import CommunityCircle from './CommunityCircle';
import PeerConnect from './PeerConnect';
import TherapistConnect from './TherapistConnect';
import SessionRoom from './SessionRoom';
import AdminPortal from './AdminPortal';

// ══════════════════════════════════════════════════════════════════════════════
// 1. NEURAL NETWORK CANVAS — Enhanced brain-like constellation + fireflies
// ══════════════════════════════════════════════════════════════════════════════
const NeuralCanvas = () => {
  const canvasRef = useRef(null);
  const mouse = useRef({ x: -999, y: -999 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf, W, H;

    const resize = () => { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);
    const handleMouse = (e) => { mouse.current = { x: e.clientX, y: e.clientY }; };
    window.addEventListener('mousemove', handleMouse);

    const N = 100;
    const colors = ['0,229,160', '61,158,255', '177,111,255'];
    const nodes = Array.from({ length: N }, () => ({
      x: Math.random() * 3000 - 500, y: Math.random() * 2000 - 200,
      vx: (Math.random() - 0.5) * 0.22, vy: (Math.random() - 0.5) * 0.22,
      r: Math.random() * 2.2 + 0.6, pulse: Math.random() * Math.PI * 2,
      col: Math.random() < 0.5 ? 0 : Math.random() < 0.75 ? 1 : 2,
    }));

    // Firefly particles — occasional bright flashes
    const fireflies = Array.from({ length: 18 }, () => ({
      x: Math.random() * 2500, y: Math.random() * 1500,
      phase: Math.random() * Math.PI * 2,
      speed: 0.008 + Math.random() * 0.015,
      drift: { x: (Math.random() - 0.5) * 0.4, y: (Math.random() - 0.5) * 0.4 },
      col: colors[Math.floor(Math.random() * 3)],
    }));

    const draw = (time) => {
      ctx.clearRect(0, 0, W, H);
      const mx = mouse.current.x, my = mouse.current.y;

      // Synaptic connections
      for (let i = 0; i < N; i++) {
        for (let j = i + 1; j < N; j++) {
          const dx = nodes[i].x - nodes[j].x, dy = nodes[i].y - nodes[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 155) {
            const pulseA = (1 - dist / 155) * 0.1 * (0.6 + 0.4 * Math.sin(time * 0.001 + i * 0.3));
            const grad = ctx.createLinearGradient(nodes[i].x, nodes[i].y, nodes[j].x, nodes[j].y);
            grad.addColorStop(0, `rgba(${colors[nodes[i].col]},${pulseA})`);
            grad.addColorStop(1, `rgba(${colors[nodes[j].col]},${pulseA})`);
            ctx.strokeStyle = grad;
            ctx.lineWidth = 0.6;
            ctx.beginPath(); ctx.moveTo(nodes[i].x, nodes[i].y); ctx.lineTo(nodes[j].x, nodes[j].y); ctx.stroke();
          }
        }
      }

      // Mouse attraction glow ring
      if (mx > 0 && my > 0) {
        const grd = ctx.createRadialGradient(mx, my, 0, mx, my, 100);
        grd.addColorStop(0, 'rgba(0,229,160,0.03)');
        grd.addColorStop(1, 'rgba(0,229,160,0)');
        ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(mx, my, 100, 0, Math.PI * 2); ctx.fill();
      }

      // Draw nodes
      for (const n of nodes) {
        n.pulse += 0.02; n.x += n.vx; n.y += n.vy;
        if (n.x < -50 || n.x > W + 50) n.vx *= -1;
        if (n.y < -50 || n.y > H + 50) n.vy *= -1;
        const mdx = n.x - mx, mdy = n.y - my, mDist = Math.sqrt(mdx * mdx + mdy * mdy);
        if (mDist < 130 && mDist > 0) { n.vx += (mdx / mDist) * 0.03; n.vy += (mdy / mDist) * 0.03; n.vx *= 0.98; n.vy *= 0.98; }
        const pR = n.r * (1 + 0.3 * Math.sin(n.pulse));
        const c = colors[n.col];
        const grd = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, pR * 6);
        grd.addColorStop(0, `rgba(${c},0.15)`); grd.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(n.x, n.y, pR * 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(${c},${0.5 + 0.3 * Math.sin(n.pulse)})`; ctx.beginPath(); ctx.arc(n.x, n.y, pR, 0, Math.PI * 2); ctx.fill();
      }

      // Fireflies
      for (const f of fireflies) {
        f.phase += f.speed;
        f.x += f.drift.x; f.y += f.drift.y;
        if (f.x < -20 || f.x > W + 20) f.drift.x *= -1;
        if (f.y < -20 || f.y > H + 20) f.drift.y *= -1;
        const brightness = Math.pow(Math.max(0, Math.sin(f.phase)), 4);
        if (brightness > 0.01) {
          const grd = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 20 + brightness * 30);
          grd.addColorStop(0, `rgba(${f.col},${brightness * 0.6})`);
          grd.addColorStop(0.4, `rgba(${f.col},${brightness * 0.15})`);
          grd.addColorStop(1, `rgba(${f.col},0)`);
          ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(f.x, f.y, 20 + brightness * 30, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = `rgba(${f.col},${brightness * 0.9})`; ctx.beginPath(); ctx.arc(f.x, f.y, 1.5, 0, Math.PI * 2); ctx.fill();
        }
      }

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); window.removeEventListener('mousemove', handleMouse); };
  }, []);

  return <canvas ref={canvasRef} style={{ position: 'fixed', inset: 0, zIndex: 0 }} />;
};

// ══════════════════════════════════════════════════════════════════════════════
// 2. 3D ORBITING WELLNESS RING
// ══════════════════════════════════════════════════════════════════════════════
const OrbitingRing = () => {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    let t = 0, raf;
    const items = el.querySelectorAll('.orbit-item');
    const n = items.length;
    const animate = () => {
      t += 0.004;
      items.forEach((item, i) => {
        const angle = t + (i / n) * Math.PI * 2;
        const rx = 340, ry = 120;
        const x = Math.cos(angle) * rx, z = Math.sin(angle) * ry, y = Math.sin(angle * 0.5) * 20;
        const scale = 0.55 + 0.45 * ((z + ry) / (ry * 2));
        item.style.transform = `translate3d(${x}px, ${y}px, ${z}px) scale(${scale})`;
        item.style.opacity = 0.25 + 0.75 * ((z + ry) / (ry * 2));
        item.style.zIndex = Math.round(z);
      });
      raf = requestAnimationFrame(animate);
    };
    animate();
    return () => cancelAnimationFrame(raf);
  }, []);

  const icons = [
    { emoji: '🧘', label: 'Mindfulness' }, { emoji: '💚', label: 'Self-care' },
    { emoji: '🌿', label: 'Growth' }, { emoji: '🧠', label: 'Awareness' },
    { emoji: '🦋', label: 'Transform' }, { emoji: '🌊', label: 'Calm' },
    { emoji: '✨', label: 'Hope' }, { emoji: '🫂', label: 'Support' },
  ];

  return (
    <div ref={ref} style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', perspective: 800, zIndex: 1, pointerEvents: 'none' }}>
      {icons.map((item, i) => (
        <div key={i} className="orbit-item" style={{ position: 'absolute', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, willChange: 'transform' }}>
          <div style={{ width: 52, height: 52, borderRadius: 16, background: 'rgba(0,229,160,.06)', border: '1px solid rgba(0,229,160,.15)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, boxShadow: '0 8px 24px rgba(0,0,0,.3)' }}>{item.emoji}</div>
          <span style={{ fontSize: 9, fontWeight: 700, color: 'rgba(0,229,160,.4)', letterSpacing: '.5px', textTransform: 'uppercase' }}>{item.label}</span>
        </div>
      ))}
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════════════════
// 3. BREATHING GUIDE — Calming inhale/exhale circle
// ══════════════════════════════════════════════════════════════════════════════
const BreathingGuide = () => {
  const [phase, setPhase] = useState('Breathe in');
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const cycle = [
      { phase: 'Breathe in', scale: 1.35, dur: 4000 }, { phase: 'Hold', scale: 1.35, dur: 2000 },
      { phase: 'Breathe out', scale: 1, dur: 4000 }, { phase: 'Hold', scale: 1, dur: 2000 },
    ];
    let i = 0, timeout;
    const run = () => { const step = cycle[i % cycle.length]; setPhase(step.phase); setScale(step.scale); i++; timeout = setTimeout(run, step.dur); };
    run(); return () => clearTimeout(timeout);
  }, []);

  return (
    <div style={{ position: 'fixed', bottom: 40, right: 40, zIndex: 2, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, pointerEvents: 'none' }}>
      <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'radial-gradient(circle, rgba(0,229,160,.12) 0%, rgba(0,229,160,.02) 60%, transparent 100%)', border: '1.5px solid rgba(0,229,160,.2)', transform: `scale(${scale})`, transition: 'transform 4s cubic-bezier(.4,0,.2,1)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 ${scale > 1.2 ? 40 : 15}px rgba(0,229,160,${scale > 1.2 ? .15 : .05})` }}>
        <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'radial-gradient(circle, rgba(0,229,160,.25), rgba(0,229,160,.05))', border: '1px solid rgba(0,229,160,.3)', transition: 'transform 4s cubic-bezier(.4,0,.2,1)', transform: `scale(${scale > 1.2 ? 0.7 : 1})` }} />
      </div>
      <span style={{ fontSize: 10, fontWeight: 700, color: 'rgba(0,229,160,.45)', letterSpacing: 1.5, textTransform: 'uppercase' }}>{phase}</span>
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════════════════
// 4. FLOATING AFFIRMATION CARDS — 3D perspective floating messages
// ══════════════════════════════════════════════════════════════════════════════
const FloatingAffirmations = () => {
  const cards = useMemo(() => [
    { text: 'You are worthy of peace', icon: '🕊️', x: '8%', y: '15%', delay: 0, dur: 22 },
    { text: 'One step at a time', icon: '🌱', x: '82%', y: '12%', delay: -6, dur: 26 },
    { text: 'Your feelings are valid', icon: '💜', x: '5%', y: '72%', delay: -12, dur: 20 },
    { text: "It's okay to rest", icon: '🌙', x: '78%', y: '78%', delay: -8, dur: 24 },
    { text: 'You are not alone', icon: '🤝', x: '88%', y: '45%', delay: -3, dur: 28 },
    { text: 'Be gentle with yourself', icon: '🌸', x: '3%', y: '44%', delay: -16, dur: 21 },
  ], []);
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1, pointerEvents: 'none', perspective: 1000 }}>
      {cards.map((c, i) => (
        <div key={i} style={{ position: 'absolute', left: c.x, top: c.y, padding: '10px 16px', borderRadius: 14, background: 'rgba(10,18,13,.55)', backdropFilter: 'blur(12px)', border: '1px solid rgba(0,229,160,.1)', display: 'flex', alignItems: 'center', gap: 8, animation: `hsAff-float ${c.dur}s ease-in-out infinite`, animationDelay: `${c.delay}s`, boxShadow: '0 8px 32px rgba(0,0,0,.3)', transformStyle: 'preserve-3d' }}>
          <span style={{ fontSize: 16 }}>{c.icon}</span>
          <span style={{ fontSize: 11, fontWeight: 600, color: 'rgba(224,231,227,.4)', letterSpacing: '.2px' }}>{c.text}</span>
        </div>
      ))}
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════════════════
// 5. 3D ROTATING LOGO CUBE
// ══════════════════════════════════════════════════════════════════════════════
const LogoCube = () => {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    let t = 0, raf;
    const animate = () => { t += 0.006; el.style.transform = `rotateX(${Math.sin(t) * 20 + 15}deg) rotateY(${t * 18}deg)`; raf = requestAnimationFrame(animate); };
    animate(); return () => cancelAnimationFrame(raf);
  }, []);
  const size = 54, half = size / 2;
  const face = (tf) => ({ position: 'absolute', width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, borderRadius: 10, background: 'rgba(0,229,160,.08)', border: '1px solid rgba(0,229,160,.2)', backfaceVisibility: 'hidden', transform: tf });
  return (
    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 18, perspective: 400, height: 70 }}>
      <div ref={ref} style={{ width: size, height: size, position: 'relative', transformStyle: 'preserve-3d', willChange: 'transform' }}>
        <div style={face(`translateZ(${half}px)`)}>🧠</div><div style={face(`rotateY(180deg) translateZ(${half}px)`)}>🌿</div>
        <div style={face(`rotateY(90deg) translateZ(${half}px)`)}>💚</div><div style={face(`rotateY(-90deg) translateZ(${half}px)`)}>🦋</div>
        <div style={face(`rotateX(90deg) translateZ(${half}px)`)}>✨</div><div style={face(`rotateX(-90deg) translateZ(${half}px)`)}>🧘</div>
      </div>
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════════════════
// 6. MORPHING BLOBS
// ══════════════════════════════════════════════════════════════════════════════
const MorphingBlobs = () => (
  <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', overflow: 'hidden' }}>
    <div className="hs-blob hs-blob-1" /><div className="hs-blob hs-blob-2" /><div className="hs-blob hs-blob-3" />
  </div>
);

// ══════════════════════════════════════════════════════════════════════════════
// 7. NEW — HEARTBEAT ECG LINE — Animated SVG pulse running across screen
// ══════════════════════════════════════════════════════════════════════════════
const HeartbeatLine = () => (
  <div style={{ position: 'fixed', top: '50%', left: 0, right: 0, zIndex: 0, pointerEvents: 'none', opacity: 0.12, transform: 'translateY(-50%)' }}>
    <svg viewBox="0 0 1200 120" preserveAspectRatio="none" style={{ width: '100%', height: 120 }}>
      <defs>
        <linearGradient id="ecgGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#00e5a0" stopOpacity="0" />
          <stop offset="30%" stopColor="#00e5a0" stopOpacity="1" />
          <stop offset="50%" stopColor="#3d9eff" stopOpacity="1" />
          <stop offset="70%" stopColor="#b16fff" stopOpacity="1" />
          <stop offset="100%" stopColor="#b16fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path className="hs-ecg-path" d="M0,60 L200,60 L220,60 L240,20 L260,100 L280,40 L300,80 L320,60 L500,60 L520,60 L540,15 L560,105 L580,35 L600,85 L620,60 L800,60 L820,60 L840,25 L860,95 L880,45 L900,75 L920,60 L1200,60"
        fill="none" stroke="url(#ecgGrad)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </div>
);

// ══════════════════════════════════════════════════════════════════════════════
// 8. NEW — RIPPLE POND — Concentric expanding rings (serenity)
// ══════════════════════════════════════════════════════════════════════════════
const RipplePond = () => (
  <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    {[0, 1, 2, 3, 4].map(i => (
      <div key={i} className="hs-ripple" style={{ animationDelay: `${i * 2.5}s` }} />
    ))}
  </div>
);

// ══════════════════════════════════════════════════════════════════════════════
// 9. NEW — SHOOTING STARS — Periodic light streaks
// ══════════════════════════════════════════════════════════════════════════════
const ShootingStars = () => (
  <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', overflow: 'hidden' }}>
    {[0,1,2,3,4].map(i => (
      <div key={i} className="hs-star" style={{
        top: `${10 + i * 18}%`, left: `${-5 + i * 8}%`,
        animationDelay: `${i * 3.7}s`, animationDuration: `${1.5 + i * 0.3}s`,
      }} />
    ))}
  </div>
);

// ══════════════════════════════════════════════════════════════════════════════
// 10. NEW — SVG LOTUS BLOOM — Animated opening/closing lotus
// ══════════════════════════════════════════════════════════════════════════════
const LotusBloom = () => (
  <div style={{ position: 'fixed', bottom: 30, left: 40, zIndex: 2, pointerEvents: 'none', opacity: 0.35 }}>
    <svg width="70" height="60" viewBox="0 0 100 80" className="hs-lotus">
      <g transform="translate(50,65)">
        {/* Center petal */}
        <ellipse className="hs-lotus-petal hs-lp-c" cx="0" cy="-30" rx="10" ry="28" fill="rgba(0,229,160,.3)" stroke="rgba(0,229,160,.5)" strokeWidth="0.5" />
        {/* Left petals */}
        <ellipse className="hs-lotus-petal hs-lp-l1" cx="0" cy="-28" rx="9" ry="26" fill="rgba(61,158,255,.25)" stroke="rgba(61,158,255,.4)" strokeWidth="0.5" />
        <ellipse className="hs-lotus-petal hs-lp-l2" cx="0" cy="-24" rx="8" ry="22" fill="rgba(177,111,255,.2)" stroke="rgba(177,111,255,.35)" strokeWidth="0.5" />
        {/* Right petals */}
        <ellipse className="hs-lotus-petal hs-lp-r1" cx="0" cy="-28" rx="9" ry="26" fill="rgba(61,158,255,.25)" stroke="rgba(61,158,255,.4)" strokeWidth="0.5" />
        <ellipse className="hs-lotus-petal hs-lp-r2" cx="0" cy="-24" rx="8" ry="22" fill="rgba(177,111,255,.2)" stroke="rgba(177,111,255,.35)" strokeWidth="0.5" />
      </g>
    </svg>
    <span style={{ display: 'block', textAlign: 'center', fontSize: 9, fontWeight: 700, color: 'rgba(0,229,160,.3)', letterSpacing: 1, marginTop: 4, textTransform: 'uppercase' }}>Bloom</span>
  </div>
);

// ══════════════════════════════════════════════════════════════════════════════
// 11. NEW — FLOATING GLASS ORBS — 3D depth spheres
// ══════════════════════════════════════════════════════════════════════════════
const GlassOrbs = () => {
  const orbs = useMemo(() => [
    { size: 140, x: '10%', y: '20%', dur: 18, delay: 0, color: '0,229,160' },
    { size: 90, x: '75%', y: '15%', dur: 22, delay: -4, color: '61,158,255' },
    { size: 110, x: '80%', y: '65%', dur: 20, delay: -8, color: '177,111,255' },
    { size: 70, x: '15%', y: '70%', dur: 25, delay: -12, color: '0,229,160' },
    { size: 55, x: '50%', y: '85%', dur: 16, delay: -6, color: '61,158,255' },
  ], []);
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
      {orbs.map((o, i) => (
        <div key={i} style={{
          position: 'absolute', left: o.x, top: o.y, width: o.size, height: o.size, borderRadius: '50%',
          background: `radial-gradient(circle at 35% 35%, rgba(${o.color},.08), rgba(${o.color},.02) 50%, transparent 70%)`,
          border: `1px solid rgba(${o.color},.06)`,
          boxShadow: `inset 0 0 ${o.size/3}px rgba(${o.color},.04), 0 0 ${o.size/2}px rgba(${o.color},.02)`,
          animation: `hsOrb-float ${o.dur}s ease-in-out infinite`,
          animationDelay: `${o.delay}s`,
        }} />
      ))}
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════════════════
// 12. NEW — WAVE GRADIENT — Animated gradient wave at bottom edge
// ══════════════════════════════════════════════════════════════════════════════
const WaveBottom = () => (
  <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, height: 100, zIndex: 0, pointerEvents: 'none', overflow: 'hidden' }}>
    <svg viewBox="0 0 1440 100" preserveAspectRatio="none" style={{ width: '200%', height: '100%', position: 'absolute', bottom: 0 }} className="hs-wave-svg">
      <defs>
        <linearGradient id="waveGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="rgba(0,229,160,.06)" />
          <stop offset="50%" stopColor="rgba(61,158,255,.04)" />
          <stop offset="100%" stopColor="rgba(177,111,255,.06)" />
        </linearGradient>
      </defs>
      <path d="M0,40 C180,80 360,10 540,40 C720,70 900,15 1080,40 C1260,65 1440,20 1440,40 L1440,100 L0,100 Z" fill="url(#waveGrad)" />
      <path d="M0,55 C200,30 400,70 600,50 C800,30 1000,65 1200,45 C1400,25 1440,50 1440,55 L1440,100 L0,100 Z" fill="rgba(0,229,160,.03)" />
    </svg>
  </div>
);

// ══════════════════════════════════════════════════════════════════════════════
// 13. NEW — TILT CARD WRAPPER — 3D parallax tilt on mouse movement
// ══════════════════════════════════════════════════════════════════════════════
const TiltCard = ({ children, style }) => {
  const ref = useRef(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  useEffect(() => {
    const el = ref.current; if (!el) return;
    const handleMove = (e) => {
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
      const mx = e.clientX - cx, my = e.clientY - cy;
      const maxTilt = 6;
      setTilt({ rx: -(my / (rect.height / 2)) * maxTilt, ry: (mx / (rect.width / 2)) * maxTilt });
    };
    const handleLeave = () => setTilt({ rx: 0, ry: 0 });
    el.addEventListener('mousemove', handleMove);
    el.addEventListener('mouseleave', handleLeave);
    return () => { el.removeEventListener('mousemove', handleMove); el.removeEventListener('mouseleave', handleLeave); };
  }, []);

  return (
    <div ref={ref} style={{
      ...style,
      transform: `perspective(800px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
      transition: 'transform .15s ease-out',
      transformStyle: 'preserve-3d',
    }}>
      {/* Specular highlight that moves with tilt */}
      <div style={{
        position: 'absolute', inset: 0, borderRadius: 'inherit', pointerEvents: 'none', zIndex: 0,
        background: `radial-gradient(circle at ${50 + tilt.ry * 6}% ${50 + tilt.rx * 6}%, rgba(0,229,160,.04), transparent 60%)`,
        transition: 'background .15s ease-out',
      }} />
      <div style={{ position: 'relative', zIndex: 1 }}>{children}</div>
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════════════════
// GLOW INPUT COMPONENT
// ══════════════════════════════════════════════════════════════════════════════
const GlowInput = ({ icon, label, error: hasError, hint, children, ...rest }) => {
  const [focused, setFocused] = useState(false);
  const borderColor = hasError ? 'rgba(255,107,138,.6)' : focused ? 'rgba(0,229,160,.6)' : 'rgba(255,255,255,.08)';
  const shadow = focused ? '0 0 0 3px rgba(0,229,160,.12), 0 4px 20px rgba(0,229,160,.08)' : 'none';
  if (children) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        <label style={S.label}>{icon && <span>{icon}</span>} {label}</label>
        <div style={{ position: 'relative' }} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}>
          {React.Children.map(children, child => child?.type === 'input' ? React.cloneElement(child, { style: { ...S.input, borderColor, boxShadow: shadow, ...(child.props.style || {}) } }) : child)}
        </div>
        {hint && <span style={S.hint}>{hint}</span>}
      </div>
    );
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
      <label style={S.label}>{icon && <span>{icon}</span>} {label}</label>
      <input {...rest} style={{ ...S.input, borderColor, boxShadow: shadow, ...(rest.style || {}) }} onFocus={e => { setFocused(true); rest.onFocus?.(e); }} onBlur={e => { setFocused(false); rest.onBlur?.(e); }} />
      {hint && <span style={S.hint}>{hint}</span>}
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════════════════
// FEATURE PILL STRIP
// ══════════════════════════════════════════════════════════════════════════════
const FeatureStrip = () => {
  const features = [{ icon: '📓', text: 'AI Journaling' }, { icon: '🤖', text: 'Empathic Chatbot' }, { icon: '📊', text: 'Clinical Reports' }, { icon: '🧘', text: 'Wellness Score' }];
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginBottom: 24 }}>
      {features.map((f, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 12px', borderRadius: 50, background: 'rgba(0,229,160,.04)', border: '1px solid rgba(0,229,160,.1)', fontSize: 10, fontWeight: 600, color: 'rgba(0,229,160,.75)', animation: `hsAuth-in .5s cubic-bezier(.22,1,.36,1) ${0.6 + i * 0.08}s both` }}>
          <span style={{ fontSize: 13 }}>{f.icon}</span> {f.text}
        </div>
      ))}
    </div>
  );
};


// ══════════════════════════════════════════════════════════════════════════════
// APP COMPONENT — Dual-role auth (User + Therapist)
// ══════════════════════════════════════════════════════════════════════════════
function App() {
  const [currentPage, setCurrentPage] = useState('login');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authRole, setAuthRole] = useState('user'); // 'user' | 'therapist' | 'admin'
  const [loginData, setLoginData] = useState({ username: '', password: '' });
  const [signupData, setSignupData] = useState({ username: '', email: '', password: '', confirmPassword: '', full_name: '', phone: '', age: '', gender: 'prefer_not_to_say', country: '', state: '' });
  // Therapist-specific signup fields
  const [therapistData, setTherapistData] = useState({
    title: '', license_number: '', license_state: '', years_experience: '',
    education: '', bio: '', specialties: [], approaches: [],
    languages: ['English'], session_types: 'both',
    price_per_session: '', session_duration: '50', currency: 'INR',
    clinic_name: '', address: '', city: '', pincode: '',
    accepts_insurance: false,
  });
  const [chatMessages, setChatMessages] = useState([]);
  const [journalEntries, setJournalEntries] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [signupStep, setSignupStep] = useState(1);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [otpVerified, setOtpVerified] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [otpError, setOtpError] = useState('');
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [authAnim, setAuthAnim] = useState('in');
  const [activeSessionBooking, setActiveSessionBooking] = useState(null);
  const [activeSessionRole, setActiveSessionRole] = useState('patient');
  const [toasts, setToasts] = useState([]); // { id, message, type, action?, actionLabel? }
  const [shownReminders, setShownReminders] = useState(new Set());

  const API_URL = 'http://localhost:5000';

  // ── Toast helper ──
  const addToast = useCallback((message, type = 'info', action = null, actionLabel = '') => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type, action, actionLabel }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 8000);
  }, []);
  const removeToast = useCallback((id) => setToasts(prev => prev.filter(t => t.id !== id)), []);

  // ── FEATURE 3: Poll for 5-minute reminders (users only) ──
  useEffect(() => {
    if (!isLoggedIn || !currentUser || currentUser.role === 'therapist') return;
    const pollReminders = async () => {
      try {
        const r = await fetch(`${API_URL}/api/bookings/upcoming?username=${currentUser.username}`);
        if (r.ok) {
          const d = await r.json();
          (d.upcoming || []).forEach(b => {
            if (b.is_reminder && !shownReminders.has(b.booking_id)) {
              setShownReminders(prev => new Set([...prev, b.booking_id]));
              addToast(
                `Your session with ${b.therapist_name} starts in ${b.minutes_until} minutes`,
                'reminder',
                () => { joinSession(b, 'patient'); },
                'Join now'
              );
            }
          });
        }
      } catch (e) { /* silent */ }
    };
    pollReminders();
    const interval = setInterval(pollReminders, 60000); // every 60 seconds
    return () => clearInterval(interval);
  }, [isLoggedIn, currentUser?.username, currentUser?.role]);

  // ── FEATURE 2: Poll for session started notifications (users only) ──
  useEffect(() => {
    if (!isLoggedIn || !currentUser || currentUser.role === 'therapist') return;
    const pollSessionStatus = async () => {
      try {
        // Get user's confirmed bookings for today
        const r = await fetch(`${API_URL}/api/therapists/bookings/${currentUser.username}`);
        if (!r.ok) return;
        const d = await r.json();
        const today = new Date().toISOString().split('T')[0];
        const todayConfirmed = (d.bookings || []).filter(b => b.date === today && b.status === 'confirmed');

        for (const b of todayConfirmed) {
          const sr = await fetch(`${API_URL}/api/sessions/status?booking_id=${b.booking_id}`);
          if (sr.ok) {
            const sd = await sr.json();
            if (sd.status === 'active' && !shownReminders.has('active_' + b.booking_id)) {
              setShownReminders(prev => new Set([...prev, 'active_' + b.booking_id]));
              addToast(
                `Your session with ${b.therapist_name} has started!`,
                'session_active',
                () => { joinSession(b, 'patient'); },
                'Join session'
              );
            }
          }
        }
      } catch (e) { /* silent */ }
    };
    const interval = setInterval(pollSessionStatus, 8000); // every 8 seconds
    return () => clearInterval(interval);
  }, [isLoggedIn, currentUser?.username, currentUser?.role]);

  const SPECIALTIES = [
    { id: 'anxiety', label: 'Anxiety' }, { id: 'depression', label: 'Depression' },
    { id: 'ptsd', label: 'PTSD' }, { id: 'ocd', label: 'OCD' }, { id: 'adhd', label: 'ADHD' },
    { id: 'trauma', label: 'Trauma' }, { id: 'grief', label: 'Grief' },
    { id: 'relationships', label: 'Relationships' }, { id: 'couples', label: 'Couples' },
    { id: 'family', label: 'Family' }, { id: 'addiction', label: 'Addiction' },
    { id: 'stress', label: 'Stress' }, { id: 'self_esteem', label: 'Self Esteem' },
    { id: 'lgbtq', label: 'LGBTQ+' }, { id: 'child_adolescent', label: 'Teen/Youth' },
    { id: 'eating_disorders', label: 'Eating Disorders' }, { id: 'sleep_disorders', label: 'Sleep' },
    { id: 'workplace', label: 'Workplace' }, { id: 'bipolar', label: 'Bipolar' },
    { id: 'anger_management', label: 'Anger' },
  ];
  const APPROACHES = [
    { id: 'cbt', label: 'CBT' }, { id: 'dbt', label: 'DBT' }, { id: 'emdr', label: 'EMDR' },
    { id: 'psychodynamic', label: 'Psychodynamic' }, { id: 'humanistic', label: 'Humanistic' },
    { id: 'mindfulness', label: 'Mindfulness' }, { id: 'act', label: 'ACT' },
    { id: 'solution_focused', label: 'Solution-Focused' }, { id: 'art_therapy', label: 'Art Therapy' },
    { id: 'integrative', label: 'Integrative' }, { id: 'narrative', label: 'Narrative' },
    { id: 'ifs', label: 'IFS' }, { id: 'gestalt', label: 'Gestalt' },
  ];

  useEffect(() => {
    const savedUser = localStorage.getItem('HealthSphere_user');
    if (savedUser) {
      try {
        const userData = JSON.parse(savedUser);
        setCurrentUser(userData);
        setIsLoggedIn(true);
        setAuthRole(userData.role || 'user');
        setCurrentPage(userData.role === 'therapist' ? 'therapist' : userData.role === 'admin' ? 'admin' : 'dashboard');
        if (userData.role !== 'therapist' && userData.role !== 'admin') loadUserData(userData.username);
      } catch (e) { localStorage.removeItem('HealthSphere_user'); }
    }
  }, []);
  useEffect(() => { if (resendTimer > 0) { const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000); return () => clearTimeout(timer); } }, [resendTimer]);
  useEffect(() => { setPasswordStrength(signupData.password ? calculatePasswordStrength(signupData.password) : 0); }, [signupData.password]);

  const loadUserData = async (username) => { try { const jr = await fetch(`${API_URL}/api/journal/${username}`); if (jr.ok) setJournalEntries(await jr.json()); const cr = await fetch(`${API_URL}/api/chat/history/${username}`); if (cr.ok) setChatMessages(await cr.json()); } catch (e) { console.error(e); } };
  const calculatePasswordStrength = (p) => { let s = 0; if (p.length >= 8) s += 25; if (p.length >= 12) s += 25; if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s += 25; if (/\d/.test(p)) s += 15; if (/[!@#$%^&*(),.?":{}|<>]/.test(p)) s += 10; return Math.min(s, 100); };
  const getPasswordStrengthColor = (s) => s < 40 ? '#ff6b8a' : s < 70 ? '#ffd060' : '#00e5a0';
  const getPasswordStrengthText = (s) => s < 40 ? 'Weak' : s < 70 ? 'Medium' : 'Strong';

  const validateSignupStep1 = () => { const { username, email, password, confirmPassword } = signupData; if (!username.trim()) { setError('Username is required'); return false; } if (username.length < 3) { setError('Username must be at least 3 characters'); return false; } if (!/^[a-zA-Z0-9_]+$/.test(username)) { setError('Username can only contain letters, numbers, underscores'); return false; } if (!email.trim()) { setError('Email is required'); return false; } if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError('Invalid email'); return false; } if (!password || password.length < 8) { setError('Password must be at least 8 characters'); return false; } if (password !== confirmPassword) { setError('Passwords do not match'); return false; } return true; };
  const validateSignupStep3 = () => { const { full_name, age, phone } = signupData; if (!full_name.trim()) { setError('Full name is required'); return false; } if (age && (isNaN(age) || age < 13 || age > 120)) { setError('Invalid age'); return false; } if (phone && !/^\+?[\d\s-()]+$/.test(phone)) { setError('Invalid phone'); return false; } return true; };
  const validateTherapistStep = () => {
    if (!therapistData.title.trim()) { setError('Professional title is required'); return false; }
    if (!therapistData.license_number.trim()) { setError('License number is required'); return false; }
    if (!therapistData.license_state.trim()) { setError('License state is required'); return false; }
    if (therapistData.specialties.length === 0) { setError('Select at least one specialty'); return false; }
    if (!therapistData.price_per_session) { setError('Session price is required'); return false; }
    return true;
  };

  const sendOTP = async () => { setIsLoading(true); setError(''); setOtpError(''); try { const r = await fetch(`${API_URL}/api/send-otp`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: signupData.email, username: signupData.username }) }); const d = await r.json(); if (r.ok) { setResendTimer(60); setSuccess('Code sent!'); setTimeout(() => setSuccess(''), 3000); return true; } else { setError(d.error || 'Failed to send OTP'); return false; } } catch (e) { setError('Connection error'); return false; } finally { setIsLoading(false); } };
  const verifyOTP = async () => { const code = otp.join(''); if (code.length !== 6) { setOtpError('Enter 6-digit code'); return; } setIsLoading(true); setOtpError(''); try { const r = await fetch(`${API_URL}/api/verify-otp`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: signupData.email, otp: code }) }); const d = await r.json(); if (r.ok && d.verified) { setOtpVerified(true); setSuccess('Email verified!'); setTimeout(() => { setSuccess(''); setSignupStep(3); }, 1500); } else { setOtpError(d.error || 'Invalid code'); setOtp(['','','','','','']); } } catch (e) { setOtpError('Connection error'); } finally { setIsLoading(false); } };
  const resendOTP = async () => { if (resendTimer > 0) return; setIsLoading(true); setOtpError(''); try { const r = await fetch(`${API_URL}/api/resend-otp`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: signupData.email, username: signupData.username }) }); if (r.ok) { setResendTimer(60); setOtp(['','','','','','']); setSuccess('Code resent!'); setTimeout(() => setSuccess(''), 3000); } else { const d = await r.json(); setOtpError(d.error); } } catch (e) { setOtpError('Connection error'); } finally { setIsLoading(false); } };
  const handleOtpChange = (i, v) => { if (!/^\d*$/.test(v)) return; const n = [...otp]; n[i] = v.slice(-1); setOtp(n); setOtpError(''); if (v && i < 5) document.getElementById(`otp-${i+1}`)?.focus(); };
  const handleOtpPaste = (e) => { e.preventDefault(); const p = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6); const n = [...otp]; for (let i = 0; i < p.length; i++) n[i] = p[i]; setOtp(n); };
  const handleOtpKeyDown = (i, e) => { if (e.key === 'Backspace' && !otp[i] && i > 0) document.getElementById(`otp-${i-1}`)?.focus(); };

  // ── LOGIN — routes to correct endpoint based on role ──
  const handleLogin = async (e) => {
    e.preventDefault(); setIsLoading(true); setError('');
    if (!loginData.username.trim() || !loginData.password) { setError('Enter credentials'); setIsLoading(false); return; }
    try {
      const endpoint = authRole === 'therapist' ? `${API_URL}/api/therapists/login` : authRole === 'admin' ? `${API_URL}/api/admin/login` : `${API_URL}/api/login`;
      const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(loginData) });
      const d = await r.json();
      if (r.ok) {
        let u;
        if (authRole === 'therapist') {
          u = { username: d.therapist.username, fullName: d.therapist.full_name, role: 'therapist', therapistId: d.therapist.id };
        } else if (authRole === 'admin') {
          u = { username: d.admin.username, fullName: 'Admin', role: 'admin' };
        } else {
          u = { username: loginData.username, userId: d.user_id, fullName: d.full_name, role: 'user' };
        }
        setCurrentUser(u);
        localStorage.setItem('HealthSphere_user', JSON.stringify(u));
        setIsLoggedIn(true);
        setCurrentPage(authRole === 'therapist' ? 'therapist' : authRole === 'admin' ? 'admin' : 'dashboard');
        if (authRole !== 'therapist' && authRole !== 'admin') loadUserData(loginData.username);
      } else { setError(d.error || 'Login failed'); }
    } catch (e) { setError('Connection error'); }
    finally { setIsLoading(false); }
  };

  const handleSignupNext = async (e) => { e.preventDefault(); setError(''); if (signupStep === 1 && validateSignupStep1()) { if (await sendOTP()) setSignupStep(2); } };
  const handleSignupBack = () => {
    if (signupStep === 4) { setSignupStep(3); setError(''); return; }
    setSignupStep(1); setOtp(['','','','','','']); setOtpVerified(false); setOtpError(''); setError('');
  };

  // ── SIGNUP — creates user or therapist account ──
  const handleSignup = async (e) => {
    e.preventDefault(); setError('');
    if (authRole === 'user') {
      // Standard user signup
      if (!validateSignupStep3()) return;
      if (!otpVerified) { setError('Verify email first'); return; }
      setIsLoading(true);
      try {
        const r = await fetch(`${API_URL}/api/signup`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(signupData) });
        const d = await r.json();
        if (r.ok) { setSuccess('Account created!'); setTimeout(() => { resetAuth(); }, 2000); }
        else { setError(d.error); }
      } catch (e) { setError('Connection error'); }
      finally { setIsLoading(false); }
    } else {
      // Therapist signup — step 3 is personal info, step 4 is professional
      if (signupStep === 3) {
        if (!validateSignupStep3()) return;
        setSignupStep(4);
        return;
      }
      if (signupStep === 4) {
        if (!validateTherapistStep()) return;
        if (!otpVerified) { setError('Verify email first'); return; }
        setIsLoading(true);
        try {
          const payload = {
            username: signupData.username, email: signupData.email, password: signupData.password,
            full_name: signupData.full_name, phone: signupData.phone,
            title: therapistData.title, license_number: therapistData.license_number,
            license_state: therapistData.license_state,
            years_experience: parseInt(therapistData.years_experience) || 0,
            education: therapistData.education, bio: therapistData.bio,
            specialties: therapistData.specialties, approaches: therapistData.approaches,
            languages: therapistData.languages.filter(l => l.trim()),
            session_types: therapistData.session_types,
            price_per_session: parseInt(therapistData.price_per_session) || 0,
            session_duration: parseInt(therapistData.session_duration) || 50,
            currency: therapistData.currency,
            accepts_insurance: therapistData.accepts_insurance,
            location: {
              clinic_name: therapistData.clinic_name, address: therapistData.address,
              city: therapistData.city || signupData.state, state: signupData.state,
              country: signupData.country || 'India', pincode: therapistData.pincode,
            },
          };
          const r = await fetch(`${API_URL}/api/therapists/signup`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
          const d = await r.json();
          if (r.ok) { setSuccess('Therapist account created! Pending verification.'); setTimeout(() => { resetAuth(); }, 2500); }
          else { setError(d.error); }
        } catch (e) { setError('Connection error'); }
        finally { setIsLoading(false); }
      }
    }
  };

  const resetAuth = () => {
    setCurrentPage('login'); setSignupStep(1);
    setSignupData({ username: '', email: '', password: '', confirmPassword: '', full_name: '', phone: '', age: '', gender: 'prefer_not_to_say', country: '', state: '' });
    setTherapistData({ title: '', license_number: '', license_state: '', years_experience: '', education: '', bio: '', specialties: [], approaches: [], languages: ['English'], session_types: 'both', price_per_session: '', session_duration: '50', currency: 'INR', clinic_name: '', address: '', city: '', pincode: '', accepts_insurance: false });
    setOtp(['','','','','','']); setOtpVerified(false); setError(''); setSuccess('');
  };

  const handleLogout = () => { localStorage.removeItem('HealthSphere_user'); setIsLoggedIn(false); setCurrentUser(null); setCurrentPage('login'); setAuthRole('user'); };
  const navigateTo = (p) => setCurrentPage(p);
  const joinSession = (booking, role) => { setActiveSessionBooking(booking); setActiveSessionRole(role || 'patient'); setCurrentPage('session'); };
  const onJournalUpdate = () => { setRefreshTrigger(prev => prev + 1); };
  const switchTo = useCallback((page) => { setAuthAnim('out'); setTimeout(() => { setCurrentPage(page); setError(''); setSuccess(''); if (page === 'login') { setSignupStep(1); setOtp(['','','','','','']); setOtpVerified(false); } setAuthAnim('in'); }, 300); }, []);

  const toggleSpecialty = (id) => { setTherapistData(d => ({ ...d, specialties: d.specialties.includes(id) ? d.specialties.filter(s => s !== id) : [...d.specialties, id] })); };
  const toggleApproach = (id) => { setTherapistData(d => ({ ...d, approaches: d.approaches.includes(id) ? d.approaches.filter(a => a !== id) : [...d.approaches, id] })); };

  // ── Role Toggle Component ──
  const RoleToggle = () => (
    <div style={{ display: 'flex', borderRadius: 14, overflow: 'hidden', border: '1.5px solid rgba(255,255,255,.1)', marginBottom: 22 }}>
      <button type="button" onClick={() => setAuthRole('user')}
        style={{ flex: 1, padding: '11px 0', border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
          background: authRole === 'user' ? 'linear-gradient(135deg, var(--hs-accent), var(--hs-accent-dk))' : 'transparent',
          color: authRole === 'user' ? 'var(--hs-bg)' : 'rgba(224,231,227,.7)', transition: 'all .25s ease',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
        <span style={{ fontSize: 15 }}>👤</span> I need help
      </button>
      <button type="button" onClick={() => setAuthRole('therapist')}
        style={{ flex: 1, padding: '11px 0', border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
          borderLeft: '1.5px solid rgba(255,255,255,.1)',
          background: authRole === 'therapist' ? 'linear-gradient(135deg, var(--hs-blue), #2d7acc)' : 'transparent',
          color: authRole === 'therapist' ? '#fff' : 'rgba(224,231,227,.7)', transition: 'all .25s ease',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
        <span style={{ fontSize: 15 }}>🩺</span> I'm a therapist
      </button>
      <button type="button" onClick={() => setAuthRole('admin')}
        style={{ flex: 1, padding: '11px 0', border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
          borderLeft: '1.5px solid rgba(255,255,255,.1)',
          background: authRole === 'admin' ? 'linear-gradient(135deg, #ff6b8a, #e0455e)' : 'transparent',
          color: authRole === 'admin' ? '#fff' : 'rgba(224,231,227,.7)', transition: 'all .25s ease',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
        <span style={{ fontSize: 15 }}>🛡️</span> Admin
      </button>
    </div>
  );

  // ── Shared background layers ──
  const BgLayers = () => (<>
    <NeuralCanvas /><MorphingBlobs /><GlassOrbs /><HeartbeatLine /><RipplePond />
    <ShootingStars /><WaveBottom /><OrbitingRing /><FloatingAffirmations /><LotusBloom /><BreathingGuide />
  </>);

  const cardAnim = authAnim === 'in' ? 'hsAuth-in .65s cubic-bezier(.22,1,.36,1) forwards' : 'hsAuth-out .3s ease forwards';

  // ════════════════════════════════════════════════════════════════════════
  // LOGIN PAGE — with role toggle
  // ════════════════════════════════════════════════════════════════════════
  if (currentPage === 'login' && !isLoggedIn) {
    return (
      <div style={S.page}>
        <BgLayers />
        <TiltCard style={{ ...S.card, animation: cardAnim }}>
          <LogoCube />
          <h1 style={S.brand}>HealthSphere</h1>
          <p style={S.tagline}>{authRole === 'therapist' ? 'Therapist portal' : authRole === 'admin' ? 'Admin control panel' : 'Your sanctuary for mental wellness'}</p>
          <RoleToggle />
          {authRole === 'user' && <FeatureStrip />}
          <form onSubmit={handleLogin} style={S.form}>
            <GlowInput icon={authRole === 'therapist' ? '🩺' : authRole === 'admin' ? '🛡️' : '👤'} label="Username"><input type="text" placeholder={authRole === 'therapist' ? 'Therapist username' : authRole === 'admin' ? 'Admin username' : 'Enter your username'} value={loginData.username} onChange={(e) => setLoginData({ ...loginData, username: e.target.value })} disabled={isLoading} /></GlowInput>
            <GlowInput icon="🔒" label="Password"><input type={showPassword ? 'text' : 'password'} placeholder="Enter your password" value={loginData.password} onChange={(e) => setLoginData({ ...loginData, password: e.target.value })} disabled={isLoading} /><button type="button" onClick={() => setShowPassword(!showPassword)} style={S.eye}>{showPassword ? '🙈' : '👁️'}</button></GlowInput>
            {error && <div style={S.errorBox}>⚠️ {error}</div>}
            <button type="submit" style={{ ...S.primaryBtn, ...(authRole === 'therapist' ? { background: 'linear-gradient(135deg, var(--hs-blue), #2d7acc)' } : authRole === 'admin' ? { background: 'linear-gradient(135deg, #ff6b8a, #e0455e)' } : {}) }} disabled={isLoading}>
              {isLoading ? <><span style={S.spinner} /> Signing in...</> : <>{authRole === 'therapist' ? '🩺 Sign In as Therapist' : authRole === 'admin' ? '🛡️ Sign In as Admin' : 'Sign In'} <span style={{ fontSize: 16 }}>→</span></>}
            </button>
          </form>
          <div style={S.divider}><span style={S.dividerLine} /><span style={S.dividerText}>or</span><span style={S.dividerLine} /></div>
          {authRole !== 'admin' ? (
            <p style={S.switchText}>No account? <span style={S.switchLink} onClick={() => switchTo('signup')}>{authRole === 'therapist' ? 'Join as therapist' : 'Create one'}</span></p>
          ) : (
            <p style={S.switchText}>Admin accounts are managed internally</p>
          )}
          <div style={S.crisisFooter}><span style={{ fontSize: 16 }}>💚</span><span>Crisis? Call <strong>988</strong> or text HOME to <strong>741741</strong></span></div>
        </TiltCard>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════════════
  // SIGNUP PAGE — with role toggle + therapist professional step
  // ════════════════════════════════════════════════════════════════════════
  if (currentPage === 'signup' && !isLoggedIn) {
    const isTherapist = authRole === 'therapist';
    const totalSteps = isTherapist ? 4 : 3;
    const stepLabels = isTherapist ? ['Account', 'Verify', 'Personal', 'Professional'] : ['Account', 'Verify', 'Profile'];
    const progressPct = (signupStep / totalSteps) * 100;

    return (
      <div style={S.page}>
        <BgLayers />
        <TiltCard style={{ ...S.card, maxWidth: isTherapist && signupStep === 4 ? 580 : 520, animation: cardAnim }}>
          <LogoCube />
          <h1 style={S.brand}>{isTherapist ? 'Join as Therapist' : 'Join HealthSphere'}</h1>
          <p style={S.tagline}>{isTherapist ? 'Help people on their wellness journey' : 'Start your wellness journey'}</p>
          <RoleToggle />

          {/* Progress stepper */}
          <div style={{ marginBottom: 28 }}>
            <div style={S.progressTrack}><div style={{ ...S.progressFill, width: `${progressPct}%`, ...(isTherapist ? { background: 'linear-gradient(90deg, var(--hs-blue), var(--hs-accent))' } : {}) }} /></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10 }}>
              {stepLabels.map((lbl, i) => (
                <span key={lbl} style={{ fontSize: 11, fontWeight: signupStep === i + 1 ? 700 : 500, color: signupStep >= i + 1 ? (isTherapist ? 'var(--hs-blue)' : 'var(--hs-accent)') : 'rgba(224,231,227,.5)', transition: 'color .3s', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 20, height: 20, borderRadius: '50%', fontSize: 9, fontWeight: 800, background: signupStep > i + 1 ? 'rgba(0,229,160,.18)' : signupStep === i + 1 ? 'rgba(0,229,160,.1)' : 'rgba(255,255,255,.04)', border: signupStep >= i + 1 ? '1.5px solid rgba(0,229,160,.4)' : '1.5px solid rgba(255,255,255,.06)', color: signupStep >= i + 1 ? 'var(--hs-accent)' : 'rgba(224,231,227,.5)', transition: 'all .3s' }}>{signupStep > i + 1 ? '✓' : i + 1}</span>
                  {lbl}
                </span>
              ))}
            </div>
          </div>

          {/* STEP 1 — Account credentials (same for both roles) */}
          {signupStep === 1 && (
            <form onSubmit={handleSignupNext} style={S.form}>
              <GlowInput icon="👤" label="Username" hint="Letters, numbers, underscores"><input type="text" placeholder="Choose a username" value={signupData.username} onChange={(e) => setSignupData({...signupData, username: e.target.value})} disabled={isLoading}/></GlowInput>
              <GlowInput icon="📧" label="Email" hint="We'll send a verification code"><input type="email" placeholder="your@email.com" value={signupData.email} onChange={(e) => setSignupData({...signupData, email: e.target.value})} disabled={isLoading}/></GlowInput>
              <GlowInput icon="🔒" label="Password"><input type={showPassword ? 'text' : 'password'} placeholder="Create a strong password" value={signupData.password} onChange={(e) => setSignupData({...signupData, password: e.target.value})} disabled={isLoading}/><button type="button" onClick={() => setShowPassword(!showPassword)} style={S.eye}>{showPassword ? '🙈' : '👁️'}</button></GlowInput>
              {signupData.password && <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: -6 }}><div style={S.strengthTrack}><div style={{ height: '100%', borderRadius: 50, width: `${passwordStrength}%`, background: getPasswordStrengthColor(passwordStrength), transition: 'all .35s ease', boxShadow: `0 0 12px ${getPasswordStrengthColor(passwordStrength)}33` }} /></div><span style={{ fontSize: 11, fontWeight: 700, color: getPasswordStrengthColor(passwordStrength), minWidth: 50 }}>{getPasswordStrengthText(passwordStrength)}</span></div>}
              <GlowInput icon="🔐" label="Confirm Password" error={signupData.confirmPassword && signupData.password !== signupData.confirmPassword}><input type={showConfirmPassword ? 'text' : 'password'} placeholder="Confirm your password" value={signupData.confirmPassword} onChange={(e) => setSignupData({...signupData, confirmPassword: e.target.value})} disabled={isLoading}/><button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} style={S.eye}>{showConfirmPassword ? '🙈' : '👁️'}</button></GlowInput>
              {signupData.confirmPassword && signupData.password !== signupData.confirmPassword && <span style={{ fontSize: 11, color: 'var(--hs-rose)', marginTop: -8 }}>Passwords don't match</span>}
              {error && <div style={S.errorBox}>⚠️ {error}</div>}
              <button type="submit" style={{ ...S.primaryBtn, ...(isTherapist ? { background: 'linear-gradient(135deg, var(--hs-blue), #2d7acc)' } : {}) }} disabled={isLoading}>{isLoading ? <><span style={S.spinner} /> Sending code...</> : <>Continue <span style={{ fontSize: 16 }}>→</span></>}</button>
            </form>
          )}

          {/* STEP 2 — OTP verification (same for both roles) */}
          {signupStep === 2 && (
            <div style={{ ...S.form, textAlign: 'center' }}>
              <div style={{ fontSize: 52, marginBottom: 12, animation: 'hsAuth-float 2.5s ease-in-out infinite' }}>📧</div>
              <h3 style={{ fontSize: 20, fontWeight: 800, color: '#e0e7e3', margin: '0 0 6px' }}>Verify Your Email</h3>
              <p style={{ fontSize: 13, color: 'rgba(224,231,227,.7)', margin: '0 0 24px', lineHeight: 1.7 }}>Enter the 6-digit code sent to<br /><strong style={{ color: 'var(--hs-accent)' }}>{signupData.email}</strong></p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginBottom: 18 }}>
                {otp.map((d, i) => (<input key={i} id={`otp-${i}`} type="text" inputMode="numeric" maxLength={1} value={d} onChange={(e) => handleOtpChange(i, e.target.value)} onKeyDown={(e) => handleOtpKeyDown(i, e)} onPaste={i === 0 ? handleOtpPaste : undefined} disabled={isLoading} style={{ ...S.otpInput, borderColor: otpError ? 'rgba(255,107,138,.6)' : d ? 'rgba(0,229,160,.5)' : 'rgba(255,255,255,.1)', boxShadow: d ? '0 0 16px rgba(0,229,160,.1)' : 'none' }} />))}
              </div>
              {otpError && <div style={{ ...S.errorBox, justifyContent: 'center', marginBottom: 14 }}>⚠️ {otpError}</div>}
              {success && <div style={{ ...S.successBox, justifyContent: 'center', marginBottom: 14 }}>✓ {success}</div>}
              <button onClick={verifyOTP} style={S.primaryBtn} disabled={isLoading || otp.join('').length !== 6}>{isLoading ? <><span style={S.spinner} /> Verifying...</> : <>Verify Email <span style={{ fontSize: 16 }}>→</span></>}</button>
              <div style={{ marginTop: 18 }}><p style={{ fontSize: 13, color: 'rgba(224,231,227,.7)', margin: 0 }}>Didn't get code? {resendTimer > 0 ? <span style={{ color: 'rgba(224,231,227,.55)', fontWeight: 600 }}>Resend in {resendTimer}s</span> : <span style={S.switchLink} onClick={resendOTP}>Resend</span>}</p></div>
              <button onClick={handleSignupBack} style={{ ...S.ghostBtn, marginTop: 14 }}>← Back</button>
            </div>
          )}

          {/* STEP 3 — Personal info (same for both roles) */}
          {signupStep === 3 && (
            <form onSubmit={handleSignup} style={S.form}>
              <div style={S.verifiedBadge}>✓ Email verified: {signupData.email}</div>
              <GlowInput icon="📝" label="Full Name"><input type="text" placeholder="Your full name" value={signupData.full_name} onChange={(e) => setSignupData({...signupData, full_name: e.target.value})} disabled={isLoading}/></GlowInput>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <GlowInput icon="🎂" label="Age"><input type="number" placeholder="Age" value={signupData.age} onChange={(e) => setSignupData({...signupData, age: e.target.value})} min="13" max="120" disabled={isLoading}/></GlowInput>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}><label style={S.label}><span>⚧️</span> Gender</label><select value={signupData.gender} onChange={(e) => setSignupData({...signupData, gender: e.target.value})} style={S.select} disabled={isLoading}><option value="prefer_not_to_say">Prefer not to say</option><option value="male">Male</option><option value="female">Female</option><option value="non_binary">Non-binary</option><option value="other">Other</option></select></div>
              </div>
              <GlowInput icon="📱" label="Phone"><input type="tel" placeholder="+91 98765 43210" value={signupData.phone} onChange={(e) => setSignupData({...signupData, phone: e.target.value})} disabled={isLoading}/></GlowInput>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <GlowInput icon="🌍" label="Country"><input type="text" placeholder="Country" value={signupData.country} onChange={(e) => setSignupData({...signupData, country: e.target.value})} disabled={isLoading}/></GlowInput>
                <GlowInput icon="📍" label="State"><input type="text" placeholder="State" value={signupData.state} onChange={(e) => setSignupData({...signupData, state: e.target.value})} disabled={isLoading}/></GlowInput>
              </div>
              {error && <div style={S.errorBox}>⚠️ {error}</div>}
              {success && <div style={S.successBox}>✓ {success}</div>}
              <div style={{ display: 'flex', gap: 12 }}>
                <button type="button" onClick={handleSignupBack} style={{ ...S.ghostBtn, flex: 1 }}>← Back</button>
                <button type="submit" style={{ ...S.primaryBtn, flex: 2, ...(isTherapist ? { background: 'linear-gradient(135deg, var(--hs-blue), #2d7acc)' } : {}) }} disabled={isLoading}>
                  {isTherapist ? <>Professional Details <span style={{ fontSize: 16 }}>→</span></> : (isLoading ? <><span style={S.spinner} /> Creating...</> : <>Create Account <span style={{ fontSize: 16 }}>→</span></>)}
                </button>
              </div>
            </form>
          )}

          {/* STEP 4 — Therapist professional details (therapist only) */}
          {signupStep === 4 && isTherapist && (
            <form onSubmit={handleSignup} style={S.form}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: 'rgba(61,158,255,.06)', border: '1px solid rgba(61,158,255,.2)', borderRadius: 12, color: 'var(--hs-blue)', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                🩺 Professional Information
              </div>
              <GlowInput icon="🏷️" label="Professional Title"><input type="text" placeholder="e.g. Clinical Psychologist" value={therapistData.title} onChange={(e) => setTherapistData({...therapistData, title: e.target.value})} disabled={isLoading}/></GlowInput>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <GlowInput icon="📜" label="License Number"><input type="text" placeholder="PSY-MH-2020-XXXX" value={therapistData.license_number} onChange={(e) => setTherapistData({...therapistData, license_number: e.target.value})} disabled={isLoading}/></GlowInput>
                <GlowInput icon="📍" label="License State"><input type="text" placeholder="State of license" value={therapistData.license_state} onChange={(e) => setTherapistData({...therapistData, license_state: e.target.value})} disabled={isLoading}/></GlowInput>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <GlowInput icon="📅" label="Years of Experience"><input type="number" placeholder="e.g. 5" value={therapistData.years_experience} onChange={(e) => setTherapistData({...therapistData, years_experience: e.target.value})} min="0" max="50" disabled={isLoading}/></GlowInput>
                <GlowInput icon="🎓" label="Education"><input type="text" placeholder="Degree, University" value={therapistData.education} onChange={(e) => setTherapistData({...therapistData, education: e.target.value})} disabled={isLoading}/></GlowInput>
              </div>

              {/* Specialties multi-select */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <label style={S.label}>🧠 Specialties (select all that apply)</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {SPECIALTIES.map(s => (
                    <button key={s.id} type="button" onClick={() => toggleSpecialty(s.id)}
                      style={{ padding: '5px 12px', borderRadius: 50, fontSize: 11, fontWeight: 600, cursor: 'pointer', border: '1.5px solid', fontFamily: 'inherit', transition: 'all .2s',
                        background: therapistData.specialties.includes(s.id) ? 'rgba(0,229,160,.12)' : 'transparent',
                        borderColor: therapistData.specialties.includes(s.id) ? 'rgba(0,229,160,.4)' : 'rgba(255,255,255,.1)',
                        color: therapistData.specialties.includes(s.id) ? 'var(--hs-accent)' : 'rgba(224,231,227,.65)' }}>
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Approaches multi-select */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <label style={S.label}>💡 Therapeutic Approaches</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {APPROACHES.map(a => (
                    <button key={a.id} type="button" onClick={() => toggleApproach(a.id)}
                      style={{ padding: '5px 12px', borderRadius: 50, fontSize: 11, fontWeight: 600, cursor: 'pointer', border: '1.5px solid', fontFamily: 'inherit', transition: 'all .2s',
                        background: therapistData.approaches.includes(a.id) ? 'rgba(61,158,255,.12)' : 'transparent',
                        borderColor: therapistData.approaches.includes(a.id) ? 'rgba(61,158,255,.4)' : 'rgba(255,255,255,.1)',
                        color: therapistData.approaches.includes(a.id) ? 'var(--hs-blue)' : 'rgba(224,231,227,.65)' }}>
                      {a.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Session details */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
                <GlowInput icon="💰" label="Price / Session"><input type="number" placeholder="₹1500" value={therapistData.price_per_session} onChange={(e) => setTherapistData({...therapistData, price_per_session: e.target.value})} min="0" disabled={isLoading}/></GlowInput>
                <GlowInput icon="⏱️" label="Duration (min)"><input type="number" placeholder="50" value={therapistData.session_duration} onChange={(e) => setTherapistData({...therapistData, session_duration: e.target.value})} min="30" max="120" disabled={isLoading}/></GlowInput>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  <label style={S.label}>📍 Session Type</label>
                  <select value={therapistData.session_types} onChange={(e) => setTherapistData({...therapistData, session_types: e.target.value})} style={S.select} disabled={isLoading}>
                    <option value="online">Online Only</option><option value="clinic">Clinic Only</option><option value="both">Both</option>
                  </select>
                </div>
              </div>

              {/* Clinic info (if applicable) */}
              {(therapistData.session_types === 'clinic' || therapistData.session_types === 'both') && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                  <GlowInput icon="🏥" label="Clinic Name"><input type="text" placeholder="Your clinic name" value={therapistData.clinic_name} onChange={(e) => setTherapistData({...therapistData, clinic_name: e.target.value})} disabled={isLoading}/></GlowInput>
                  <GlowInput icon="📍" label="Clinic City"><input type="text" placeholder="City" value={therapistData.city} onChange={(e) => setTherapistData({...therapistData, city: e.target.value})} disabled={isLoading}/></GlowInput>
                </div>
              )}

              {error && <div style={S.errorBox}>⚠️ {error}</div>}
              {success && <div style={S.successBox}>✓ {success}</div>}
              <div style={{ display: 'flex', gap: 12 }}>
                <button type="button" onClick={handleSignupBack} style={{ ...S.ghostBtn, flex: 1 }}>← Back</button>
                <button type="submit" style={{ ...S.primaryBtn, flex: 2, background: 'linear-gradient(135deg, var(--hs-blue), #2d7acc)' }} disabled={isLoading}>
                  {isLoading ? <><span style={S.spinner} /> Creating...</> : <>Create Therapist Account <span style={{ fontSize: 16 }}>→</span></>}
                </button>
              </div>
            </form>
          )}

          <div style={S.divider}><span style={S.dividerLine} /><span style={S.dividerText}>or</span><span style={S.dividerLine} /></div>
          <p style={S.switchText}>Have account? <span style={S.switchLink} onClick={() => switchTo('login')}>Sign in</span></p>
        </TiltCard>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════════════
  // LOGGED-IN ROUTING — supports both user and therapist roles
  // ════════════════════════════════════════════════════════════════════════
  if (isLoggedIn) {
    let pageContent;
    switch (currentPage) {
      case 'dashboard': pageContent = <Dashboard username={currentUser?.username} onNavigate={navigateTo} onLogout={handleLogout} refreshTrigger={refreshTrigger}/>; break;
      case 'journal': pageContent = <Journaling username={currentUser?.username} onNavigate={navigateTo} onLogout={handleLogout} entries={journalEntries} onUpdate={onJournalUpdate}/>; break;
      case 'chatbot': pageContent = <MentalHealthChatbot username={currentUser?.username} onNavigate={navigateTo} onLogout={handleLogout}/>; break;
      case 'helpzone': pageContent = <HelpZone username={currentUser?.username} onBack={() => navigateTo('dashboard')}/>; break;
      case 'profile': pageContent = <ProfilePage username={currentUser?.username} onBack={() => navigateTo('dashboard')}/>; break;
      case 'community': pageContent = <CommunityCircle username={currentUser?.username} onNavigate={navigateTo} onLogout={handleLogout}/>; break;
      case 'peerconnect': pageContent = <PeerConnect username={currentUser?.username} onNavigate={navigateTo} onLogout={handleLogout}/>; break;
      case 'therapist': pageContent = <TherapistConnect username={currentUser?.username} userRole={currentUser?.role} therapistId={currentUser?.therapistId} onNavigate={navigateTo} onLogout={handleLogout} onJoinSession={joinSession}/>; break;
      case 'session': pageContent = <SessionRoom username={currentUser?.username} booking={activeSessionBooking} userRole={activeSessionRole} onLeave={() => { setActiveSessionBooking(null); navigateTo('therapist'); }}/>; break;
      case 'admin': pageContent = <AdminPortal onNavigate={navigateTo} onLogout={handleLogout}/>; break;
      default: pageContent = <Dashboard username={currentUser?.username} onNavigate={navigateTo} onLogout={handleLogout} refreshTrigger={refreshTrigger}/>; break;
    }

    return (
      <>
        {pageContent}
        {/* ── Toast notification overlay ── */}
        {toasts.length > 0 && (
          <div style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 380 }}>
            {toasts.map(t => (
              <div key={t.id} style={{
                padding: '14px 18px', borderRadius: 16,
                background: t.type === 'session_active' ? 'linear-gradient(135deg, rgba(0,229,160,.95), rgba(0,163,110,.95))'
                  : t.type === 'reminder' ? 'linear-gradient(135deg, rgba(61,158,255,.95), rgba(45,122,204,.95))'
                  : 'rgba(8,16,11,.92)',
                backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,.15)',
                color: '#fff', boxShadow: '0 12px 40px rgba(0,0,0,.4)', fontFamily: 'var(--hs-font-body)',
                animation: 'hsAuth-in .4s cubic-bezier(.22,1,.36,1) forwards',
                display: 'flex', alignItems: 'center', gap: 12,
              }}>
                <span style={{ fontSize: 22 }}>{t.type === 'session_active' ? '🔔' : t.type === 'reminder' ? '⏰' : 'ℹ️'}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.4 }}>{t.message}</div>
                  {t.action && (
                    <button onClick={() => { t.action(); removeToast(t.id); }}
                      style={{ marginTop: 8, padding: '6px 16px', borderRadius: 8, border: '1px solid rgba(255,255,255,.3)', background: 'rgba(255,255,255,.15)', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                      {t.actionLabel || 'Open'}
                    </button>
                  )}
                </div>
                <button onClick={() => removeToast(t.id)}
                  style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,.5)', fontSize: 16, cursor: 'pointer', padding: 4 }}>✕</button>
              </div>
            ))}
          </div>
        )}
      </>
    );
  }
  return null;
}


// STYLES
const S = {
  page: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--hs-bg)', padding: 20, position: 'relative', overflow: 'hidden', fontFamily: "var(--hs-font-body)" },
  card: { background: 'rgba(8,16,11,.8)', backdropFilter: 'blur(50px) saturate(1.5)', WebkitBackdropFilter: 'blur(50px) saturate(1.5)', borderRadius: 28, padding: '38px 36px', width: '100%', maxWidth: 460, border: '1px solid rgba(255,255,255,.1)', boxShadow: '0 40px 100px rgba(0,0,0,.55), 0 0 120px rgba(0,229,160,.03), inset 0 1px 0 rgba(255,255,255,.03)', position: 'relative', zIndex: 10 },
  brand: { fontSize: 32, fontWeight: 800, textAlign: 'center', margin: '0 0 6px', letterSpacing: '-1px', background: 'linear-gradient(135deg, var(--hs-accent) 0%, var(--hs-blue) 50%, var(--hs-violet) 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' },
  tagline: { fontSize: 13, color: 'rgba(224,231,227,.7)', textAlign: 'center', margin: '0 0 20px', fontWeight: 500, letterSpacing: '.5px' },
  form: { display: 'flex', flexDirection: 'column', gap: 18 },
  label: { fontSize: 12, fontWeight: 700, color: 'rgba(224,231,227,.85)', display: 'flex', alignItems: 'center', gap: 6, letterSpacing: '.4px' },
  input: { width: '100%', padding: '13px 16px', borderRadius: 14, border: '1.5px solid rgba(255,255,255,.1)', fontSize: 14, outline: 'none', background: 'rgba(10,20,14,.7)', color: '#e0e7e3', fontFamily: 'inherit', transition: 'all .25s ease', boxSizing: 'border-box' },
  select: { width: '100%', padding: '13px 16px', borderRadius: 14, border: '1.5px solid rgba(255,255,255,.1)', fontSize: 14, outline: 'none', background: 'rgba(10,20,14,.7)', color: '#e0e7e3', fontFamily: 'inherit', cursor: 'pointer', appearance: 'none', transition: 'all .25s ease', boxSizing: 'border-box' },
  eye: { position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 17, opacity: 0.5, padding: 4, lineHeight: 1 },
  hint: { fontSize: 11, color: 'rgba(224,231,227,.55)' },
  primaryBtn: { padding: '14px 24px', borderRadius: 14, border: 'none', background: 'linear-gradient(135deg, var(--hs-accent) 0%, var(--hs-accent-dk) 100%)', color: 'var(--hs-bg)', fontSize: 15, fontWeight: 800, cursor: 'pointer', boxShadow: '0 8px 28px rgba(0,229,160,.22), 0 2px 8px rgba(0,229,160,.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontFamily: 'inherit', transition: 'all .2s ease', position: 'relative', overflow: 'hidden' },
  ghostBtn: { padding: '13px 20px', borderRadius: 14, border: '1.5px solid rgba(255,255,255,.1)', background: 'rgba(10,20,14,.7)', color: 'rgba(224,231,227,.8)', fontSize: 14, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontFamily: 'inherit', transition: 'all .2s ease' },
  spinner: { display: 'inline-block', width: 16, height: 16, border: '2px solid rgba(5,12,9,.2)', borderTop: '2px solid #050c09', borderRadius: '50%', animation: 'hsAuth-spin .8s linear infinite' },
  divider: { display: 'flex', alignItems: 'center', gap: 14, margin: '22px 0' },
  dividerLine: { flex: 1, height: 1, background: 'rgba(255,255,255,.1)' },
  dividerText: { fontSize: 12, color: 'rgba(224,231,227,.55)', fontWeight: 500 },
  switchText: { textAlign: 'center', color: 'rgba(224,231,227,.7)', fontSize: 13, margin: 0 },
  switchLink: { color: 'var(--hs-accent)', cursor: 'pointer', fontWeight: 700, transition: 'color .2s' },
  errorBox: { padding: '11px 14px', background: 'rgba(255,107,138,.08)', border: '1px solid rgba(255,107,138,.22)', borderRadius: 12, color: 'var(--hs-rose)', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 },
  successBox: { padding: '11px 14px', background: 'rgba(0,229,160,.08)', border: '1px solid rgba(0,229,160,.22)', borderRadius: 12, color: 'var(--hs-accent)', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 },
  crisisFooter: { marginTop: 22, padding: '13px 16px', background: 'rgba(255,107,138,.04)', border: '1px solid rgba(255,107,138,.12)', borderRadius: 14, display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, color: 'rgba(255,107,138,.85)' },
  otpInput: { width: 48, height: 56, textAlign: 'center', fontSize: 22, fontWeight: 800, borderRadius: 14, border: '1.5px solid rgba(255,255,255,.1)', background: 'rgba(10,20,14,.7)', color: 'var(--hs-accent)', outline: 'none', fontFamily: "var(--hs-font-mono)", transition: 'all .25s ease' },
  progressTrack: { height: 5, background: 'rgba(255,255,255,.1)', borderRadius: 50, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 50, transition: 'width .5s cubic-bezier(.22,1,.36,1)', background: 'linear-gradient(90deg, var(--hs-accent), var(--hs-blue))', boxShadow: '0 0 14px rgba(0,229,160,.3)' },
  strengthTrack: { flex: 1, height: 5, background: 'rgba(255,255,255,.1)', borderRadius: 50, overflow: 'hidden' },
  verifiedBadge: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '11px 18px', background: 'var(--hs-accent-soft)', border: '1px solid var(--hs-accent-mid)', borderRadius: 12, color: 'var(--hs-accent)', fontSize: 13, fontWeight: 700 },
};

// GLOBAL KEYFRAMES
const styleSheet = document.createElement('style');
styleSheet.textContent = `
  /* Placeholder text visibility */
  input::placeholder { color: rgba(224,231,227,.4) !important; opacity: 1 !important; }
  input::-webkit-input-placeholder { color: rgba(224,231,227,.4) !important; }
  input::-moz-placeholder { color: rgba(224,231,227,.4) !important; }

  @keyframes hsAuth-in { 0% { opacity: 0; transform: translateY(30px) scale(.96); filter: blur(4px); } 100% { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); } }
  @keyframes hsAuth-out { 0% { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); } 100% { opacity: 0; transform: translateY(-20px) scale(.96); filter: blur(4px); } }
  @keyframes hsAuth-spin { to { transform: rotate(360deg); } }
  @keyframes hsAuth-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }

  @keyframes hsAff-float {
    0%, 100% { transform: perspective(800px) translateY(0) rotateX(0deg) rotateY(0deg); opacity: 0.35; }
    25% { transform: perspective(800px) translateY(-18px) rotateX(3deg) rotateY(-4deg); opacity: 0.55; }
    50% { transform: perspective(800px) translateY(-8px) rotateX(-2deg) rotateY(3deg); opacity: 0.4; }
    75% { transform: perspective(800px) translateY(-22px) rotateX(4deg) rotateY(-2deg); opacity: 0.5; }
  }

  /* Morphing blobs */
  .hs-blob { position: absolute; border-radius: 50%; filter: blur(80px); opacity: 0.5; will-change: transform; }
  .hs-blob-1 { width: 50vw; height: 50vw; top: -20%; right: -15%; background: radial-gradient(ellipse, rgba(0,229,160,.1) 0%, transparent 70%); animation: hsBlobDrift1 20s ease-in-out infinite; }
  .hs-blob-2 { width: 45vw; height: 45vw; bottom: -18%; left: -12%; background: radial-gradient(ellipse, rgba(61,158,255,.08) 0%, transparent 70%); animation: hsBlobDrift2 26s ease-in-out infinite; }
  .hs-blob-3 { width: 35vw; height: 35vw; top: 30%; left: 40%; background: radial-gradient(ellipse, rgba(177,111,255,.06) 0%, transparent 70%); animation: hsBlobDrift3 30s ease-in-out infinite; }
  @keyframes hsBlobDrift1 { 0%, 100% { transform: translate(0, 0) scale(1) rotate(0deg); } 33% { transform: translate(-50px, 40px) scale(1.08) rotate(5deg); } 66% { transform: translate(40px, -30px) scale(.94) rotate(-3deg); } }
  @keyframes hsBlobDrift2 { 0%, 100% { transform: translate(0, 0) scale(1) rotate(0deg); } 33% { transform: translate(60px, -40px) scale(1.1) rotate(-4deg); } 66% { transform: translate(-40px, 50px) scale(.9) rotate(6deg); } }
  @keyframes hsBlobDrift3 { 0%, 100% { transform: translate(0, 0) scale(1); opacity: 0.4; } 50% { transform: translate(30px, 30px) scale(1.15); opacity: 0.7; } }

  /* ECG heartbeat line */
  .hs-ecg-path {
    stroke-dasharray: 2000;
    stroke-dashoffset: 2000;
    animation: hsEcg-draw 4s linear infinite;
  }
  @keyframes hsEcg-draw { 0% { stroke-dashoffset: 2000; } 100% { stroke-dashoffset: 0; } }

  /* Ripple pond */
  .hs-ripple {
    position: absolute; border-radius: 50%;
    border: 1px solid rgba(0,229,160,.12);
    width: 20px; height: 20px;
    animation: hsRipple 12.5s ease-out infinite;
    opacity: 0;
  }
  @keyframes hsRipple {
    0% { width: 20px; height: 20px; opacity: 0.4; border-color: rgba(0,229,160,.2); }
    100% { width: 700px; height: 700px; margin-left: -350px; margin-top: -350px; opacity: 0; border-color: rgba(61,158,255,.05); }
  }

  /* Shooting stars */
  .hs-star {
    position: absolute; width: 80px; height: 1px;
    background: linear-gradient(90deg, transparent, rgba(0,229,160,.5), rgba(61,158,255,.4), transparent);
    border-radius: 2px;
    animation: hsStar-shoot 4s ease-in infinite;
    opacity: 0;
    transform: rotate(-35deg);
  }
  @keyframes hsStar-shoot {
    0% { transform: rotate(-35deg) translateX(0); opacity: 0; }
    10% { opacity: 0.8; }
    30% { opacity: 0.3; }
    100% { transform: rotate(-35deg) translateX(calc(100vw + 200px)); opacity: 0; }
  }

  /* Glass orbs float */
  @keyframes hsOrb-float {
    0%, 100% { transform: translateY(0) scale(1); }
    33% { transform: translateY(-25px) scale(1.04); }
    66% { transform: translateY(15px) scale(0.97); }
  }

  /* Lotus bloom */
  .hs-lotus { overflow: visible; }
  .hs-lotus-petal { transform-origin: 50% 100%; }
  .hs-lp-c { animation: hsLotus-center 8s ease-in-out infinite; }
  .hs-lp-l1 { animation: hsLotus-left1 8s ease-in-out infinite; }
  .hs-lp-l2 { animation: hsLotus-left2 8s ease-in-out infinite; }
  .hs-lp-r1 { animation: hsLotus-right1 8s ease-in-out infinite; }
  .hs-lp-r2 { animation: hsLotus-right2 8s ease-in-out infinite; }
  @keyframes hsLotus-center { 0%, 100% { transform: scaleX(1); } 50% { transform: scaleX(1.15); } }
  @keyframes hsLotus-left1 { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(-22deg); } }
  @keyframes hsLotus-left2 { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(-40deg); } }
  @keyframes hsLotus-right1 { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(22deg); } }
  @keyframes hsLotus-right2 { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(40deg); } }

  /* Wave bottom scroll */
  .hs-wave-svg { animation: hsWave-scroll 12s linear infinite; }
  @keyframes hsWave-scroll { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }

  /* Input & button interactions — handled by DesignSystem.js, keep App-specific overrides */
  select option { background: #0a140e; color: #e0e7e3; }

  @media (max-width: 640px) { .orbit-item { display: none !important; } .hs-star { display: none; } }
`;
document.head.appendChild(styleSheet);

// Wrap App with ThemeProvider so all child modules share one theme state
const AppWithTheme = () => (
  <ThemeProvider>
    <App />
  </ThemeProvider>
);

export default AppWithTheme;