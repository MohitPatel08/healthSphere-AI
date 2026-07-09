import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useDesignTokens, useTheme } from './DesignSystem';

// ═══════════════════════════════════════════════════════════════════════════════
// CSS INJECTION
// ═══════════════════════════════════════════════════════════════════════════════
if (!document.head.querySelector('[data-sr-v1]')) {
  const _s = document.createElement('style');
  _s.dataset.srV1 = '1';
  _s.textContent = `
@keyframes sr-up   { from{opacity:0;transform:translateY(14px) scale(.98)} to{opacity:1;transform:none} }
@keyframes sr-fade { from{opacity:0} to{opacity:1} }
@keyframes sr-spin { to{transform:rotate(360deg)} }
@keyframes sr-pulse{ 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.5;transform:scale(1.15)} }
@keyframes sr-pop  { 0%{transform:scale(.7)} 70%{transform:scale(1.08)} 100%{transform:scale(1)} }
@keyframes sr-dot  { 0%,80%,100%{transform:scale(0);opacity:.4} 40%{transform:scale(1);opacity:1} }

.sr-root {
  min-height: 100vh;
  background: var(--hs-bg);
  font-family: var(--hs-font-body); color: var(--hs-text);
  display: flex; flex-direction: column;
  position: relative;
}
.sr-root::before {
  content: '';
  position: fixed; inset: 0; pointer-events: none; z-index: 0;
  background:
    radial-gradient(ellipse 60% 50% at 15% 10%, rgba(0,229,160,.025) 0%, transparent 60%),
    radial-gradient(ellipse 50% 45% at 85% 80%, rgba(61,158,255,.02) 0%, transparent 60%),
    radial-gradient(ellipse 40% 35% at 50% 50%, rgba(177,111,255,.015) 0%, transparent 60%);
  animation: sr-ambient 15s ease-in-out infinite alternate;
}
@keyframes sr-ambient {
  0%   { opacity: .6; }
  50%  { opacity: 1; }
  100% { opacity: .7; }
}
.sr-focus-mode .sr-chat-panel,
.sr-focus-mode .sr-notes-panel { display: none; }
.sr-focus-mode .sr-video-panel { flex: 1; }
.sr-focus-mode .sr-topbar { opacity: .4; transition: opacity .3s; }
.sr-focus-mode .sr-topbar:hover { opacity: 1; }
.sr-topbar {
  position: sticky; top: 0; z-index: 200;
  background: var(--hs-topbar); backdrop-filter: blur(28px) saturate(1.6);
  border-bottom: 1px solid var(--hs-border);
  padding: 0 20px; height: 56px;
  display: flex; align-items: center; justify-content: space-between;
}
.sr-main { flex: 1; display: flex; overflow: hidden; }
.sr-video-panel { flex: 1; display: flex; flex-direction: column; position: relative; min-width: 0; }
.sr-chat-panel {
  width: 360px; flex-shrink: 0; display: flex; flex-direction: column;
  border-left: 1px solid var(--hs-border); background: var(--hs-bg-elevated, var(--hs-bg));
}
.sr-chat-messages { flex: 1; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 6px; }
.sr-chat-input-bar {
  display: flex; gap: 8px; padding: 12px; border-top: 1px solid var(--hs-border);
  background: var(--hs-card);
}
.sr-msg {
  max-width: 85%; padding: 8px 14px; border-radius: 14px;
  font-size: 13px; line-height: 1.6; animation: sr-up .3s ease both;
}
.sr-msg-user {
  align-self: flex-end; background: var(--hs-accent-soft);
  color: var(--hs-text); border-bottom-right-radius: 4px;
}
.sr-msg-other {
  align-self: flex-start; background: var(--hs-card);
  border: 1px solid var(--hs-border); border-bottom-left-radius: 4px;
}
.sr-msg-system {
  align-self: center; text-align: center;
  font-size: 11px; color: var(--hs-muted);
  padding: 4px 12px; font-style: italic;
}
.sr-notes-panel {
  width: 300px; flex-shrink: 0; display: flex; flex-direction: column;
  border-left: 1px solid var(--hs-border); background: var(--hs-bg-elevated, var(--hs-bg));
}
.sr-btn-primary {
  padding: 10px 20px; border-radius: 12px; border: none;
  background: linear-gradient(135deg, var(--hs-accent), var(--hs-accent-dk));
  color: var(--hs-bg); font-size: 13px; font-weight: 700;
  cursor: pointer; font-family: var(--hs-font-body);
  display: inline-flex; align-items: center; gap: 6px;
  transition: all .2s; box-shadow: 0 4px 14px rgba(0,229,160,.2);
}
.sr-btn-primary:hover { transform: translateY(-1px); }
.sr-btn-primary:disabled { opacity: .4; cursor: not-allowed; transform: none; }
.sr-btn-ghost {
  padding: 8px 14px; border-radius: 10px;
  border: 1px solid var(--hs-border); background: transparent;
  color: var(--hs-mutedhi); font-size: 12px; font-weight: 600;
  cursor: pointer; font-family: var(--hs-font-body); transition: all .2s;
}
.sr-btn-ghost:hover { background: var(--hs-card); border-color: var(--hs-accent-mid); }
.sr-btn-danger {
  padding: 10px 20px; border-radius: 12px;
  border: 1px solid var(--hs-rose); background: transparent;
  color: var(--hs-rose); font-size: 13px; font-weight: 700;
  cursor: pointer; font-family: var(--hs-font-body); transition: all .2s;
}
.sr-btn-danger:hover { background: rgba(255,107,138,.08); }
.sr-timer {
  font-family: var(--hs-font-mono); font-size: 18px; font-weight: 500;
  color: var(--hs-accent); letter-spacing: .03em;
}
.sr-timer-bar {
  position: absolute; bottom: 0; left: 0; right: 0; height: 3px;
  background: var(--hs-border);
}
.sr-timer-fill {
  height: 100%; border-radius: 0 2px 2px 0;
  background: linear-gradient(90deg, var(--hs-accent), var(--hs-blue));
  transition: width 1s linear, background .5s;
}
.sr-timer-fill.warning { background: linear-gradient(90deg, #ffc107, #ff9800); }
.sr-timer-fill.ending  { background: linear-gradient(90deg, #ff6b8a, #e53935); }
.sr-typing {
  padding: 4px 14px; font-size: 11px; color: var(--hs-muted);
  font-style: italic; display: flex; align-items: center; gap: 6;
}
.sr-typing-dots { display: flex; gap: 3px; }
.sr-typing-dots span {
  width: 4px; height: 4px; border-radius: 50%; background: var(--hs-muted);
  animation: sr-dot 1.2s ease-in-out infinite;
}
.sr-typing-dots span:nth-child(2) { animation-delay: .15s; }
.sr-typing-dots span:nth-child(3) { animation-delay: .3s; }
.sr-note-section {
  margin-bottom: 14px; padding: 12px; border-radius: 10px;
  background: var(--hs-bg); border: 1px solid var(--hs-border);
}
.sr-note-label { font-size: 11px; font-weight: 700; color: var(--hs-muted); margin-bottom: 6px; }
@media (max-width: 900px) {
  .sr-chat-panel { width: 280px; }
  .sr-notes-panel { display: none; }
}
@media (max-width: 700px) {
  .sr-main { flex-direction: column; }
  .sr-chat-panel { width: 100%; height: 300px; border-left: none; border-top: 1px solid var(--hs-border); }
  .sr-video-panel { min-height: 300px; }
}
`;
  document.head.appendChild(_s);
}

// ═══════════════════════════════════════════════════════════════════════════════
// SESSION ROOM COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════
const SessionRoom = ({ username, booking, userRole, onLeave }) => {
  const { isDark } = useTheme();
  const dt = useDesignTokens();
  const API = 'http://localhost:5000';

  // ── State ──
  const [sessionState, setSessionState] = useState(null); // null | { status, room_id, ... }
  const [messages, setMessages] = useState([]);
  const [inputMsg, setInputMsg] = useState('');
  const [notes, setNotes] = useState('');
  const [notesSaved, setNotesSaved] = useState(false);
  const [phase, setPhase] = useState('joining'); // joining | waiting | active | ended | summary
  const [elapsed, setElapsed] = useState(0);
  const [showNotes, setShowNotes] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const typingTimeout = useRef(null);
  const [noteMood, setNoteMood] = useState('');
  const [noteKeyPoints, setNoteKeyPoints] = useState('');
  const [noteActions, setNoteActions] = useState('');
  const [noteAutoSaved, setNoteAutoSaved] = useState('');
  const [endConfirm, setEndConfirm] = useState(false);
  const [summaryData, setSummaryData] = useState(null);
  const [reportData, setReportData] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [editingSummary, setEditingSummary] = useState('');
  const [editingEmotions, setEditingEmotions] = useState('');
  const [editingRisk, setEditingRisk] = useState('');
  const [editingRecs, setEditingRecs] = useState('');
  const [reportSaving, setReportSaving] = useState(false);
  const [reportApproving, setReportApproving] = useState(false);
  const [reportMsg, setReportMsg] = useState('');

  const messagesEndRef = useRef(null);
  const lastMsgTime = useRef('');
  const pollRef = useRef(null);
  const timerRef = useRef(null);
  const jitsiContainerRef = useRef(null);

  const isTherapist = userRole === 'therapist';
  const bookingId = booking?.booking_id || booking?.id || '';
  const displayName = isTherapist ? booking?.therapist_name : booking?.patient_name || username;

  // ── Start or Join session on mount ──
  useEffect(() => {
    if (!bookingId) return;
    const initSession = async () => {
      try {
        // Therapist starts the session, patient joins
        const endpoint = isTherapist ? `${API}/api/sessions/start` : `${API}/api/sessions/join`;
        const r = await fetch(endpoint, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ booking_id: bookingId, username }),
        });
        if (r.ok) {
          const d = await r.json();
          setSessionState(d.session);
          if (d.session?.status === 'active') setPhase('active');
          else if (d.session?.status === 'completed') { setPhase('ended'); loadSummary(); }
          else setPhase('waiting');
        } else {
          const d = await r.json().catch(() => ({}));
          if (d.error && !isTherapist) setPhase('waiting'); // session not started yet
        }
      } catch (e) { console.error('Session init failed:', e); }
    };
    initSession();
    return () => { clearInterval(pollRef.current); clearInterval(timerRef.current); };
  }, [bookingId]);

  // ── Poll for session state + messages ──
  useEffect(() => {
    if (!bookingId || phase === 'summary') return;
    pollRef.current = setInterval(async () => {
      try {
        // Poll state
        const sr = await fetch(`${API}/api/sessions/state/${bookingId}`);
        if (sr.ok) {
          const sd = await sr.json();
          if (sd.session) {
            setSessionState(sd.session);
            if (sd.session.status === 'active' && phase === 'waiting') setPhase('active');
            if (sd.session.status === 'completed' && phase !== 'ended' && phase !== 'summary') { setPhase('ended'); loadSummary(); }
          }
        }
        // Poll messages
        const url = lastMsgTime.current
          ? `${API}/api/sessions/messages/${bookingId}?after=${lastMsgTime.current}`
          : `${API}/api/sessions/messages/${bookingId}`;
        const mr = await fetch(url);
        if (mr.ok) {
          const md = await mr.json();
          if (md.messages && md.messages.length > 0) {
            setMessages(prev => {
              const ids = new Set(prev.map(m => m.id));
              const fresh = md.messages.filter(m => !ids.has(m.id));
              return fresh.length > 0 ? [...prev, ...fresh] : prev;
            });
            lastMsgTime.current = md.messages[md.messages.length - 1].timestamp;
          }
        }
      } catch (e) { /* silent */ }
    }, 2000);
    return () => clearInterval(pollRef.current);
  }, [bookingId, phase]);

  // ── Session timer ──
  useEffect(() => {
    if (phase === 'active' && sessionState?.started_at) {
      const startTime = new Date(sessionState.started_at).getTime();
      timerRef.current = setInterval(() => {
        setElapsed(Math.floor((Date.now() - startTime) / 1000));
      }, 1000);
      return () => clearInterval(timerRef.current);
    }
  }, [phase, sessionState?.started_at]);

  // ── Auto-scroll messages ──
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  // ── Load Jitsi when active + online ──
  useEffect(() => {
    if (phase !== 'active' || booking?.session_type !== 'online' || !sessionState?.room_id) return;
    if (!jitsiContainerRef.current) return;

    // Load Jitsi Meet external API
    const existingScript = document.querySelector('script[src*="jitsi"]');
    const initJitsi = () => {
      if (typeof window.JitsiMeetExternalAPI === 'undefined') return;
      try {
        const api = new window.JitsiMeetExternalAPI('meet.jit.si', {
          roomName: sessionState.room_id,
          parentNode: jitsiContainerRef.current,
          width: '100%', height: '100%',
          userInfo: { displayName: displayName || username },
          configOverwrite: {
            startWithAudioMuted: false, startWithVideoMuted: false,
            prejoinPageEnabled: false, disableDeepLinking: true,
            toolbarButtons: ['microphone','camera','desktop','chat','raisehand','hangup','settings'],
          },
          interfaceConfigOverwrite: {
            SHOW_BRAND_WATERMARK: false, SHOW_JITSI_WATERMARK: false,
            SHOW_POWERED_BY: false, SHOW_PROMOTIONAL_CLOSE_PAGE: false,
            TOOLBAR_ALWAYS_VISIBLE: true, DEFAULT_BACKGROUND: isDark ? '#0a1410' : '#f2f7f4',
          },
        });
        api.addEventListener('videoConferenceLeft', () => { /* user left video */ });
      } catch (e) { console.error('Jitsi init error:', e); }
    };

    if (existingScript) { initJitsi(); }
    else {
      const script = document.createElement('script');
      script.src = 'https://meet.jit.si/external_api.js';
      script.onload = initJitsi;
      document.head.appendChild(script);
    }
  }, [phase, sessionState?.room_id, booking?.session_type]);

  // ── Actions ──
  const sendMessage = async () => {
    if (!inputMsg.trim()) return;
    const content = inputMsg.trim();
    setInputMsg('');
    try {
      await fetch(`${API}/api/sessions/messages/${bookingId}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, sender_name: displayName, content, type: 'text' }),
      });
    } catch (e) { console.error(e); }
    // Simulate remote typing indicator
    if (typingTimeout.current) clearTimeout(typingTimeout.current);
    setIsTyping(false);
  };

  // Simulate typing indicator when other party sends
  useEffect(() => {
    if (messages.length > 0) {
      const last = messages[messages.length - 1];
      if (last.sender !== username && last.type !== 'system') {
        setIsTyping(false);
      }
    }
  }, [messages.length]);

  const handleInputChange = (val) => {
    setInputMsg(val);
    // Show typing to simulate awareness
  };

  const saveNotes = async () => {
    try {
      await fetch(`${API}/api/sessions/notes`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ booking_id: bookingId, username, note: notes, tags: [] }),
      });
      setNotesSaved(true);
      setTimeout(() => setNotesSaved(false), 2000);
    } catch (e) { console.error(e); }
  };

  const endSession = async () => {
    try {
      const r = await fetch(`${API}/api/sessions/end`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ booking_id: bookingId, username }),
      });
      if (r.ok) { setPhase('ended'); setEndConfirm(false); loadSummary(); }
    } catch (e) { console.error(e); }
  };

  const loadSummary = async () => {
    try {
      const r = await fetch(`${API}/api/sessions/summary/${bookingId}`);
      if (r.ok) { const d = await r.json(); setSummaryData(d.summary); setPhase('summary'); }
    } catch (e) { console.error(e); }
    // Also load report
    loadReport();
  };

  const loadReport = async () => {
    setReportLoading(true);
    try {
      const role = isTherapist ? 'therapist' : 'patient';
      const r = await fetch(`${API}/api/sessions/report/${bookingId}?username=${username}&role=${role}`);
      if (r.ok) {
        const d = await r.json();
        setReportData(d.report);
        if (d.report?.therapist_final) {
          setEditingSummary(d.report.therapist_final.summary || '');
          setEditingEmotions((d.report.therapist_final.detected_emotions || []).join(', '));
          setEditingRisk(d.report.therapist_final.risk_level || 'low');
          setEditingRecs((d.report.therapist_final.recommendations || []).join('\n'));
        }
      }
    } catch (e) { console.error(e); }
    finally { setReportLoading(false); }
  };

  const saveReport = async () => {
    setReportSaving(true); setReportMsg('');
    try {
      const r = await fetch(`${API}/api/sessions/report/${bookingId}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          summary: editingSummary,
          detected_emotions: editingEmotions.split(',').map(e => e.trim()).filter(Boolean),
          risk_level: editingRisk,
          recommendations: editingRecs.split('\n').map(r => r.trim()).filter(Boolean),
        }),
      });
      if (r.ok) { setReportMsg('Report saved'); loadReport(); }
      else { const d = await r.json().catch(() => ({})); setReportMsg(d.error || 'Save failed'); }
    } catch (e) { setReportMsg('Connection error'); }
    finally { setReportSaving(false); }
  };

  const approveReport = async () => {
    setReportApproving(true); setReportMsg('');
    try {
      const r = await fetch(`${API}/api/sessions/report/${bookingId}/approve`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username }),
      });
      if (r.ok) { setReportMsg('Report approved — now visible to patient'); loadReport(); }
      else { const d = await r.json().catch(() => ({})); setReportMsg(d.error || 'Approve failed'); }
    } catch (e) { setReportMsg('Connection error'); }
    finally { setReportApproving(false); }
  };

  const formatTime = (s) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return h > 0
      ? `${h}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`
      : `${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;
  };

  // ═══ RENDER: WAITING ROOM ═══════════════════════════════════════════════
  if (phase === 'joining' || phase === 'waiting') {
    return (
      <div className="sr-root">
        <div className="sr-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button onClick={onLeave} style={{ background: 'none', border: 'none', cursor: 'pointer', color: dt.muted, fontSize: 16 }}>←</button>
            <span style={{ fontSize: 14, fontWeight: 700, fontFamily: dt.fontDisplay }}>Session Room</span>
          </div>
          <span style={{ fontSize: 12, color: dt.muted, fontFamily: dt.fontMono }}>{bookingId}</span>
        </div>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ textAlign: 'center', padding: 40, maxWidth: 420, animation: 'sr-up .5s ease both' }}>
            <div style={{ width: 80, height: 80, borderRadius: '50%', background: dt.accentSoft, border: `2px solid ${dt.accentRaw}40`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', animation: 'sr-pulse 2s ease-in-out infinite' }}>
              <span style={{ fontSize: 32 }}>🩺</span>
            </div>
            <h2 style={{ fontSize: 20, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, margin: '0 0 8px' }}>
              {phase === 'joining' ? 'Joining session...' : 'Waiting for the other person'}
            </h2>
            <p style={{ fontSize: 14, color: dt.muted, lineHeight: 1.7, margin: '0 0 20px' }}>
              {isTherapist
                ? `Waiting for ${sessionState?.patient_name || 'your patient'} to join the session.`
                : `Waiting for ${sessionState?.therapist_name || 'your therapist'} to join. They'll be with you shortly.`}
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 16, marginBottom: 24 }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ width: 40, height: 40, borderRadius: '50%', background: sessionState?.patient_joined ? dt.accentSoft : dt.card, border: `2px solid ${sessionState?.patient_joined ? dt.accentRaw : 'var(--hs-border)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 6px' }}>
                  <span style={{ fontSize: 16 }}>{sessionState?.patient_joined ? '✓' : '⏳'}</span>
                </div>
                <span style={{ fontSize: 11, color: sessionState?.patient_joined ? dt.accentRaw : dt.muted }}>Patient</span>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ width: 40, height: 40, borderRadius: '50%', background: sessionState?.therapist_joined ? dt.accentSoft : dt.card, border: `2px solid ${sessionState?.therapist_joined ? dt.accentRaw : 'var(--hs-border)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 6px' }}>
                  <span style={{ fontSize: 16 }}>{sessionState?.therapist_joined ? '✓' : '⏳'}</span>
                </div>
                <span style={{ fontSize: 11, color: sessionState?.therapist_joined ? dt.accentRaw : dt.muted }}>Therapist</span>
              </div>
            </div>
            {booking?.session_type === 'online' && (
              <p style={{ fontSize: 12, color: dt.muted, padding: '10px 16px', background: dt.card, borderRadius: 12, border: `1px solid var(--hs-border)` }}>
                📹 Video call will start automatically when both parties join
              </p>
            )}
            {booking?.session_type === 'clinic' && (
              <p style={{ fontSize: 12, color: dt.muted, padding: '10px 16px', background: dt.card, borderRadius: 12, border: `1px solid var(--hs-border)` }}>
                🏥 Clinic visit — use this chat for notes and follow-up communication
              </p>
            )}
            <button className="sr-btn-ghost" onClick={onLeave} style={{ marginTop: 16 }}>← Leave waiting room</button>
          </div>
        </div>
      </div>
    );
  }

  // ═══ RENDER: POST-SESSION SUMMARY + REPORT WORKFLOW ═══════════════════════
  if (phase === 'summary' || phase === 'ended') {
    const s = summaryData;
    const dur = s?.duration_seconds || elapsed;
    const rpt = reportData;
    const rptFinal = rpt?.therapist_final || rpt?.report || null;
    const rptAI = rpt?.ai_generated || null;
    const rptStatus = rpt?.status || 'none';

    return (
      <div className="sr-root">
        <div className="sr-topbar">
          <span style={{ fontSize: 14, fontWeight: 700, fontFamily: dt.fontDisplay }}>Session complete</span>
          <button className="sr-btn-ghost" onClick={onLeave}>Back to appointments</button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 20px' }}>
          <div style={{ maxWidth: 700, margin: '0 auto' }}>
            {/* Header */}
            <div style={{ textAlign: 'center', marginBottom: 24, animation: 'sr-up .5s ease both' }}>
              <div style={{ fontSize: 42, marginBottom: 8, animation: 'sr-pop .5s ease both' }}>✅</div>
              <h2 style={{ fontSize: 20, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, margin: '0 0 4px' }}>Session complete</h2>
              <p style={{ fontSize: 13, color: dt.muted }}>
                {isTherapist ? `Session with ${s?.patient_name || username}` : `Session with ${s?.therapist_name || ''}`}
              </p>
            </div>

            {/* Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 24 }}>
              <div style={{ background: dt.card, border: `1px solid var(--hs-border)`, borderRadius: 14, padding: 14, textAlign: 'center' }}>
                <div style={{ fontSize: 20, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.accent }}>{formatTime(dur)}</div>
                <div style={{ fontSize: 11, color: dt.muted }}>Duration</div>
              </div>
              <div style={{ background: dt.card, border: `1px solid var(--hs-border)`, borderRadius: 14, padding: 14, textAlign: 'center' }}>
                <div style={{ fontSize: 20, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.blue }}>{s?.messages_exchanged || messages.length}</div>
                <div style={{ fontSize: 11, color: dt.muted }}>Messages</div>
              </div>
              <div style={{ background: dt.card, border: `1px solid var(--hs-border)`, borderRadius: 14, padding: 14, textAlign: 'center' }}>
                <div style={{ fontSize: 20, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.gold }}>₹{s?.price || booking?.price || 0}</div>
                <div style={{ fontSize: 11, color: dt.muted }}>Session fee</div>
              </div>
            </div>

            {/* ── REPORT SECTION ── */}
            {reportLoading ? (
              <div style={{ textAlign: 'center', padding: 30 }}>
                <div style={{ width: 28, height: 28, border: `3px solid ${dt.accentRaw}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'sr-spin .8s linear infinite', margin: '0 auto 10px' }} />
                <div style={{ fontSize: 12, color: dt.muted }}>Generating AI report...</div>
              </div>
            ) : rptFinal ? (
              <div style={{ background: dt.card, border: `1px solid var(--hs-border)`, borderRadius: 16, overflow: 'hidden', marginBottom: 20 }}>
                {/* Report header */}
                <div style={{ padding: '14px 18px', borderBottom: `1px solid var(--hs-border)`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 16 }}>📋</span>
                    <span style={{ fontSize: 14, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text }}>Session report</span>
                  </div>
                  <span style={{
                    fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 50,
                    background: rptStatus === 'approved' ? `${dt.accentRaw}15` : `${dt.goldRaw}15`,
                    color: rptStatus === 'approved' ? dt.accentRaw : dt.goldRaw,
                  }}>{rptStatus === 'approved' ? '✓ Approved' : '⏳ Pending review'}</span>
                </div>

                <div style={{ padding: '16px 18px' }}>
                  {/* ── THERAPIST VIEW: Edit + Approve ── */}
                  {isTherapist ? (
                    <>
                      {rptAI && (
                        <div style={{ marginBottom: 16, padding: '12px 14px', background: isDark ? 'rgba(61,158,255,.04)' : 'rgba(26,127,212,.04)', borderRadius: 12, border: `1px solid ${isDark ? 'rgba(61,158,255,.12)' : 'rgba(26,127,212,.1)'}` }}>
                          <div style={{ fontSize: 11, fontWeight: 700, color: dt.blueRaw, marginBottom: 6 }}>🤖 AI-generated (original)</div>
                          <p style={{ fontSize: 12, color: dt.muted, lineHeight: 1.6, margin: 0 }}>{rptAI.summary}</p>
                        </div>
                      )}

                      <div style={{ fontSize: 12, fontWeight: 700, color: dt.muted, marginBottom: 6 }}>Your final report (editable)</div>
                      <div style={{ marginBottom: 12 }}>
                        <label style={{ fontSize: 11, color: dt.muted, display: 'block', marginBottom: 4 }}>Summary</label>
                        <textarea value={editingSummary} onChange={e => setEditingSummary(e.target.value)}
                          style={{ width: '100%', minHeight: 80, padding: 10, borderRadius: 10, border: `1px solid var(--hs-border)`, background: 'var(--hs-bg)', color: dt.text, fontSize: 13, fontFamily: dt.fontBody, resize: 'vertical', outline: 'none', lineHeight: 1.6 }} />
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
                        <div>
                          <label style={{ fontSize: 11, color: dt.muted, display: 'block', marginBottom: 4 }}>Detected emotions (comma-separated)</label>
                          <input value={editingEmotions} onChange={e => setEditingEmotions(e.target.value)}
                            style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: `1px solid var(--hs-border)`, background: 'var(--hs-bg)', color: dt.text, fontSize: 12, outline: 'none' }} />
                        </div>
                        <div>
                          <label style={{ fontSize: 11, color: dt.muted, display: 'block', marginBottom: 4 }}>Risk level</label>
                          <select value={editingRisk} onChange={e => setEditingRisk(e.target.value)}
                            style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: `1px solid var(--hs-border)`, background: 'var(--hs-bg)', color: dt.text, fontSize: 12, outline: 'none', cursor: 'pointer' }}>
                            <option value="none">None</option><option value="low">Low</option>
                            <option value="moderate">Moderate</option><option value="high">High</option>
                            <option value="critical">Critical</option>
                          </select>
                        </div>
                      </div>
                      <div style={{ marginBottom: 14 }}>
                        <label style={{ fontSize: 11, color: dt.muted, display: 'block', marginBottom: 4 }}>Recommendations (one per line)</label>
                        <textarea value={editingRecs} onChange={e => setEditingRecs(e.target.value)}
                          style={{ width: '100%', minHeight: 60, padding: 10, borderRadius: 10, border: `1px solid var(--hs-border)`, background: 'var(--hs-bg)', color: dt.text, fontSize: 12, fontFamily: dt.fontBody, resize: 'vertical', outline: 'none', lineHeight: 1.6 }} />
                      </div>

                      {reportMsg && <div style={{ fontSize: 12, color: reportMsg.includes('approved') || reportMsg.includes('saved') ? dt.accentRaw : dt.roseRaw, marginBottom: 10 }}>{reportMsg}</div>}

                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="sr-btn-ghost" style={{ flex: 1 }} onClick={saveReport} disabled={reportSaving}>
                          {reportSaving ? 'Saving...' : '💾 Save changes'}
                        </button>
                        {rptStatus !== 'approved' && (
                          <button className="sr-btn-primary" style={{ flex: 1 }} onClick={approveReport} disabled={reportApproving}>
                            {reportApproving ? 'Approving...' : '✓ Approve & share with patient'}
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    /* ── PATIENT VIEW: Read-only approved report ── */
                    <>
                      <div style={{ marginBottom: 12 }}>
                        <div style={{ fontSize: 12, fontWeight: 700, color: dt.muted, marginBottom: 6 }}>Summary</div>
                        <p style={{ fontSize: 13, color: dt.mutedHi, lineHeight: 1.7, margin: 0 }}>{rptFinal.summary}</p>
                      </div>
                      {rptFinal.detected_emotions?.length > 0 && (
                        <div style={{ marginBottom: 12 }}>
                          <div style={{ fontSize: 12, fontWeight: 700, color: dt.muted, marginBottom: 6 }}>Detected emotions</div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {rptFinal.detected_emotions.map((e, i) => (
                              <span key={i} style={{ padding: '4px 10px', borderRadius: 50, fontSize: 11, fontWeight: 600, background: `${dt.blueRaw}12`, color: dt.blueRaw, border: `1px solid ${dt.blueRaw}25` }}>{e}</span>
                            ))}
                          </div>
                        </div>
                      )}
                      {rptFinal.risk_level && (
                        <div style={{ marginBottom: 12 }}>
                          <div style={{ fontSize: 12, fontWeight: 700, color: dt.muted, marginBottom: 4 }}>Risk level</div>
                          <span style={{ fontSize: 12, fontWeight: 700, padding: '4px 10px', borderRadius: 50,
                            background: rptFinal.risk_level === 'critical' || rptFinal.risk_level === 'high' ? `${dt.roseRaw}12` : rptFinal.risk_level === 'moderate' ? `${dt.goldRaw}12` : `${dt.accentRaw}12`,
                            color: rptFinal.risk_level === 'critical' || rptFinal.risk_level === 'high' ? dt.roseRaw : rptFinal.risk_level === 'moderate' ? dt.goldRaw : dt.accentRaw,
                          }}>{rptFinal.risk_level}</span>
                        </div>
                      )}
                      {rptFinal.recommendations?.length > 0 && (
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 700, color: dt.muted, marginBottom: 6 }}>Recommendations</div>
                          {rptFinal.recommendations.map((r, i) => (
                            <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginBottom: 6 }}>
                              <span style={{ color: dt.accentRaw, fontSize: 12, flexShrink: 0 }}>•</span>
                              <span style={{ fontSize: 13, color: dt.mutedHi, lineHeight: 1.6 }}>{r}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            ) : !isTherapist ? (
              <div style={{ textAlign: 'center', padding: 24, background: dt.card, border: `1px solid var(--hs-border)`, borderRadius: 14, marginBottom: 20 }}>
                <div style={{ fontSize: 28, marginBottom: 8 }}>📋</div>
                <div style={{ fontSize: 13, color: dt.muted }}>Your therapist is reviewing the session report. It will appear here once approved.</div>
              </div>
            ) : null}

            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 16 }}>
              <button className="sr-btn-primary" onClick={onLeave}>Back to appointments</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ═══ RENDER: ACTIVE SESSION ══════════════════════════════════════════════
  return (
    <div className={`sr-root ${focusMode ? 'sr-focus-mode' : ''}`}>
      {/* Top bar */}
      <div className="sr-topbar" style={{ position: 'relative' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: dt.accentRaw, animation: 'sr-pulse 2s ease-in-out infinite' }} />
          <span style={{ fontSize: 14, fontWeight: 700, fontFamily: dt.fontDisplay, color: dt.text }}>
            {isTherapist ? `Session with ${sessionState?.patient_name || username}` : `Session with ${sessionState?.therapist_name || ''}`}
          </span>
          <span style={{ fontSize: 12, color: dt.muted, fontFamily: dt.fontMono }}>{bookingId}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className="sr-timer">{formatTime(elapsed)}</span>
          {isTherapist && (
            <button className="sr-btn-ghost" onClick={() => setShowNotes(!showNotes)} style={{ fontSize: 11 }}>
              {showNotes ? '✕ Hide notes' : '📝 Notes'}
            </button>
          )}
          {endConfirm ? (
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: dt.rose }}>End session?</span>
              <button className="sr-btn-danger" style={{ padding: '6px 14px', fontSize: 12 }} onClick={endSession}>Yes, end</button>
              <button className="sr-btn-ghost" style={{ padding: '6px 10px', fontSize: 12 }} onClick={() => setEndConfirm(false)}>Cancel</button>
            </div>
          ) : (
            <button className="sr-btn-danger" style={{ padding: '8px 14px', fontSize: 12 }} onClick={() => setEndConfirm(true)}>
              End session
            </button>
          )}
          <button className="sr-btn-ghost" onClick={() => setFocusMode(!focusMode)} style={{ fontSize: 11, padding: '6px 10px' }}>
            {focusMode ? '◻ Exit focus' : '◉ Focus mode'}
          </button>
        </div>
        {/* Timer progress bar */}
        <div className="sr-timer-bar">
          <div className={`sr-timer-fill ${elapsed > (booking?.session_duration || 50) * 60 * 0.9 ? 'ending' : elapsed > (booking?.session_duration || 50) * 60 * 0.75 ? 'warning' : ''}`}
            style={{ width: `${Math.min(100, (elapsed / ((booking?.session_duration || 50) * 60)) * 100)}%` }} />
        </div>
      </div>

      {/* Main content: Video + Chat + Notes */}
      <div className="sr-main">
        {/* Video panel */}
        <div className="sr-video-panel">
          {booking?.session_type === 'online' ? (
            <div ref={jitsiContainerRef} style={{ flex: 1, background: isDark ? '#0a1410' : '#f2f7f4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ textAlign: 'center', color: dt.muted }}>
                <div style={{ width: 32, height: 32, border: `3px solid ${dt.accentRaw}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'sr-spin .8s linear infinite', margin: '0 auto 12px' }} />
                <div style={{ fontSize: 13 }}>Loading video...</div>
                <div style={{ fontSize: 11, marginTop: 4 }}>If video doesn't load, use the chat panel</div>
              </div>
            </div>
          ) : (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', background: isDark ? 'rgba(0,229,160,.02)' : 'rgba(0,158,109,.02)' }}>
              <div style={{ textAlign: 'center', padding: 40, maxWidth: 400 }}>
                <div style={{ fontSize: 48, marginBottom: 12 }}>🏥</div>
                <h3 style={{ fontSize: 18, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, margin: '0 0 8px' }}>Clinic session in progress</h3>
                <p style={{ fontSize: 13, color: dt.muted, lineHeight: 1.7 }}>
                  Use the chat panel to share resources, links, or notes during your in-person session.
                </p>
                {booking?.clinic_address && (
                  <div style={{ fontSize: 12, color: dt.muted, marginTop: 12, padding: '8px 14px', background: dt.card, borderRadius: 10, border: `1px solid var(--hs-border)` }}>
                    📍 {booking.clinic_address}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Chat panel */}
        <div className="sr-chat-panel">
          <div style={{ padding: '10px 14px', borderBottom: `1px solid var(--hs-border)`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: dt.text }}>Session chat</span>
            <span style={{ fontSize: 11, color: dt.muted }}>{messages.filter(m => m.type !== 'system').length} messages</span>
          </div>
          <div className="sr-chat-messages">
            {messages.map((m, i) => (
              m.type === 'system' ? (
                <div key={m.id || i} className="sr-msg sr-msg-system">{m.content}</div>
              ) : (
                <div key={m.id || i}>
                  {m.sender !== username && (
                    <div style={{ fontSize: 11, color: dt.muted, marginBottom: 2, paddingLeft: 2 }}>{m.sender_name}</div>
                  )}
                  <div className={`sr-msg ${m.sender === username ? 'sr-msg-user' : 'sr-msg-other'}`}>
                    {m.content}
                  </div>
                  <div style={{ fontSize: 10, color: dt.muted, marginTop: 1, textAlign: m.sender === username ? 'right' : 'left', paddingLeft: 2, paddingRight: 2 }}>
                    {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              )
            ))}
            <div ref={messagesEndRef} />
          </div>
          {/* Typing indicator */}
          {isTyping && (
            <div className="sr-typing">
              <div className="sr-typing-dots"><span/><span/><span/></div>
              <span>{isTherapist ? sessionState?.patient_name : sessionState?.therapist_name} is typing...</span>
            </div>
          )}
          <div className="sr-chat-input-bar">
            <input
              value={inputMsg}
              onChange={e => handleInputChange(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), sendMessage())}
              placeholder="Type a message..."
              style={{ flex: 1, padding: '10px 14px', borderRadius: 10, border: `1px solid var(--hs-border)`, background: 'var(--hs-bg)', color: dt.text, fontSize: 13, fontFamily: dt.fontBody, outline: 'none' }}
            />
            <button className="sr-btn-primary" style={{ padding: '10px 16px', fontSize: 13 }} onClick={sendMessage} disabled={!inputMsg.trim()}>
              Send
            </button>
          </div>
        </div>

        {/* Therapist structured notes panel */}
        {showNotes && isTherapist && (
          <div className="sr-notes-panel" style={{ animation: 'sr-fade .2s ease', width: 340 }}>
            <div style={{ padding: '10px 14px', borderBottom: `1px solid var(--hs-border)`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: dt.text }}>📝 Session notes</span>
              <span style={{ fontSize: 11, color: notesSaved ? dt.accentRaw : dt.muted }}>
                {notesSaved ? '✓ Saved just now' : 'Private — not visible to patient'}
              </span>
            </div>
            <div style={{ flex: 1, padding: 14, overflowY: 'auto' }}>
              {/* Mood selector */}
              <div className="sr-note-section">
                <div className="sr-note-label">Patient mood</div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {[{v:'calm',e:'😌'},{v:'anxious',e:'😰'},{v:'sad',e:'😢'},{v:'angry',e:'😤'},{v:'hopeful',e:'🌱'},{v:'neutral',e:'😐'},{v:'distressed',e:'😣'},{v:'improving',e:'📈'}].map(m => (
                    <button key={m.v} onClick={() => setNoteMood(m.v)}
                      style={{ padding: '4px 10px', borderRadius: 50, fontSize: 11, cursor: 'pointer', border: `1.5px solid ${noteMood === m.v ? dt.accentRaw + '50' : 'var(--hs-border)'}`, background: noteMood === m.v ? dt.accentSoft : 'transparent', color: noteMood === m.v ? dt.accentRaw : dt.muted, fontFamily: dt.fontBody, transition: 'all .15s', display: 'flex', alignItems: 'center', gap: 3 }}>
                      {m.e} {m.v}
                    </button>
                  ))}
                </div>
              </div>

              {/* Key discussion points */}
              <div className="sr-note-section">
                <div className="sr-note-label">Key discussion points</div>
                <textarea value={noteKeyPoints} onChange={e => setNoteKeyPoints(e.target.value)}
                  placeholder="Main topics covered..."
                  style={{ width: '100%', minHeight: 70, border: `1px solid var(--hs-border)`, borderRadius: 8, padding: 10, background: 'var(--hs-bg)', color: dt.text, fontSize: 12, fontFamily: dt.fontBody, resize: 'vertical', outline: 'none', lineHeight: 1.6 }} />
              </div>

              {/* Action items */}
              <div className="sr-note-section">
                <div className="sr-note-label">Action items / Homework</div>
                <textarea value={noteActions} onChange={e => setNoteActions(e.target.value)}
                  placeholder="Tasks for the patient..."
                  style={{ width: '100%', minHeight: 50, border: `1px solid var(--hs-border)`, borderRadius: 8, padding: 10, background: 'var(--hs-bg)', color: dt.text, fontSize: 12, fontFamily: dt.fontBody, resize: 'vertical', outline: 'none', lineHeight: 1.6 }} />
              </div>

              {/* Free-form notes */}
              <div className="sr-note-section">
                <div className="sr-note-label">Additional observations</div>
                <textarea value={notes} onChange={e => setNotes(e.target.value)}
                  placeholder="Clinical observations, patterns noticed..."
                  style={{ width: '100%', minHeight: 60, border: `1px solid var(--hs-border)`, borderRadius: 8, padding: 10, background: 'var(--hs-bg)', color: dt.text, fontSize: 12, fontFamily: dt.fontBody, resize: 'vertical', outline: 'none', lineHeight: 1.6 }} />
              </div>
            </div>
            <div style={{ padding: '10px 14px', borderTop: `1px solid var(--hs-border)` }}>
              <button className="sr-btn-primary" style={{ width: '100%', fontSize: 12, padding: '10px' }} onClick={() => {
                const combined = [noteMood && `Mood: ${noteMood}`, noteKeyPoints && `Key points: ${noteKeyPoints}`, noteActions && `Action items: ${noteActions}`, notes].filter(Boolean).join('\n\n');
                const origNotes = notes;
                // Temporarily set combined for saving
                const saveEl = async () => {
                  try {
                    await fetch(`${API}/api/sessions/notes`, {
                      method: 'POST', headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ booking_id: bookingId, username, note: combined, tags: [noteMood].filter(Boolean) }),
                    });
                    setNotesSaved(true);
                    setNoteAutoSaved(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
                    setTimeout(() => setNotesSaved(false), 3000);
                  } catch (e) { console.error(e); }
                };
                saveEl();
              }}>
                {notesSaved ? `✓ Saved at ${noteAutoSaved}` : '💾 Save all notes'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SessionRoom;