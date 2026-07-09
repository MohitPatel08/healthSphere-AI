import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useDesignTokens, useTheme } from './DesignSystem';

// ═══════════════════════════════════════════════════════════════════════════════
// CSS INJECTION — "Midnight Sanctuary" design, matching TherapistConnect
// ═══════════════════════════════════════════════════════════════════════════════
const _oldAPStyle = document.head.querySelector('[data-ap-v1]');
if (_oldAPStyle) _oldAPStyle.remove();

if (!document.head.querySelector('[data-ap-v1]')) {
  const _s = document.createElement('style');
  _s.dataset.apV1 = '1';
  _s.textContent = `
@keyframes ap-up       { from{opacity:0;transform:translateY(14px) scale(.98)} to{opacity:1;transform:none} }
@keyframes ap-in       { from{opacity:0;transform:translateX(-10px)} to{opacity:1;transform:none} }
@keyframes ap-fade     { from{opacity:0} to{opacity:1} }
@keyframes ap-spin     { to{transform:rotate(360deg)} }
@keyframes ap-pulse    { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.55;transform:scale(1.18)} }
@keyframes ap-slide-up { from{opacity:0;transform:translateY(22px)} to{opacity:1;transform:none} }
@keyframes ap-pop      { 0%{transform:scale(.7)} 70%{transform:scale(1.08)} 100%{transform:scale(1)} }
@keyframes ap-shimmer  { 0%{background-position:-300px 0} 100%{background-position:300px 0} }
@keyframes ap-count    { from{opacity:0;transform:scale(.5)} to{opacity:1;transform:scale(1)} }

.ap-root {
  min-height: 100vh;
  background: var(--hs-bg);
  font-family: var(--hs-font-body);
  color: var(--hs-text);
  display: flex;
  flex-direction: column;
  position: relative;
}
.ap-root::before {
  content: '';
  position: fixed; inset: 0; pointer-events: none; z-index: 0;
  background:
    radial-gradient(ellipse 55% 45% at 10% 8%, rgba(255,107,138,.03) 0%, transparent 70%),
    radial-gradient(ellipse 45% 40% at 90% 85%, rgba(61,158,255,.02) 0%, transparent 70%);
}

.ap-topbar {
  position: sticky; top: 0; z-index: 200;
  background: var(--hs-topbar);
  backdrop-filter: blur(28px) saturate(1.6);
  -webkit-backdrop-filter: blur(28px) saturate(1.6);
  border-bottom: 1px solid var(--hs-border);
  padding: 0 24px; height: 64px;
  display: flex; align-items: center; justify-content: space-between;
}

.ap-card {
  background: var(--hs-card);
  border: 1px solid var(--hs-border);
  border-radius: 20px;
  padding: 24px;
  position: relative;
  overflow: hidden;
  transition: all .25s cubic-bezier(.4,0,.2,1);
  animation: ap-up .5s cubic-bezier(.22,1,.36,1) both;
}
.ap-card::before {
  content: '';
  position: absolute; top: 0; left: 0; right: 0; height: 1px;
  background: linear-gradient(90deg, transparent, var(--hs-accent-soft), transparent);
  pointer-events: none;
}
.ap-card:hover {
  border-color: var(--hs-accent-mid);
  box-shadow: var(--hs-shadow-md);
  transform: translateY(-2px);
}

.ap-btn-primary {
  padding: 12px 24px; border-radius: 14px; border: none;
  background: linear-gradient(135deg, var(--hs-accent), var(--hs-accent-dk));
  color: var(--hs-bg); font-size: 14px; font-weight: 700;
  cursor: pointer; font-family: var(--hs-font-body);
  display: inline-flex; align-items: center; gap: 8px;
  transition: all .2s ease;
  box-shadow: 0 4px 16px rgba(0,229,160,.2);
}
.ap-btn-primary:hover { transform: translateY(-2px); box-shadow: 0 6px 24px rgba(0,229,160,.3); }
.ap-btn-primary:disabled { opacity: .4; cursor: not-allowed; transform: none; }

.ap-btn-danger {
  padding: 12px 24px; border-radius: 14px; border: none;
  background: linear-gradient(135deg, #ff6b8a, #e0455e);
  color: #fff; font-size: 14px; font-weight: 700;
  cursor: pointer; font-family: var(--hs-font-body);
  display: inline-flex; align-items: center; gap: 8px;
  transition: all .2s ease;
  box-shadow: 0 4px 16px rgba(255,107,138,.2);
}
.ap-btn-danger:hover { transform: translateY(-2px); box-shadow: 0 6px 24px rgba(255,107,138,.3); }
.ap-btn-danger:disabled { opacity: .4; cursor: not-allowed; transform: none; }

.ap-btn-ghost {
  padding: 10px 18px; border-radius: 12px;
  border: 1px solid var(--hs-border);
  background: transparent; color: var(--hs-mutedhi);
  font-size: 13px; font-weight: 600; cursor: pointer;
  font-family: var(--hs-font-body);
  transition: all .2s ease;
}
.ap-btn-ghost:hover { background: var(--hs-card); border-color: var(--hs-accent-mid); color: var(--hs-accent); }

@media (max-width: 768px) {
  .ap-topbar { padding: 0 16px; }
  .ap-card { padding: 18px; border-radius: 16px; }
}
`;
  document.head.appendChild(_s);
}

// ═══════════════════════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════════
const API = 'http://localhost:5000';
const ADMIN_SECRET = 'admin-secret-change-me';

const SPECIALTIES_MAP = {
  anxiety: 'Anxiety', depression: 'Depression', ptsd: 'PTSD', ocd: 'OCD',
  adhd: 'ADHD', trauma: 'Trauma', grief: 'Grief & Loss', relationships: 'Relationships',
  couples: 'Couples', family: 'Family', addiction: 'Addiction', stress: 'Stress',
  self_esteem: 'Self Esteem', lgbtq: 'LGBTQ+', child_adolescent: 'Teen/Youth',
  anger_management: 'Anger', eating_disorders: 'Eating Disorders',
  sleep_disorders: 'Sleep', workplace: 'Workplace', bipolar: 'Bipolar',
};

const APPROACHES_MAP = {
  cbt: 'CBT', dbt: 'DBT', psychodynamic: 'Psychodynamic', humanistic: 'Humanistic',
  emdr: 'EMDR', mindfulness: 'Mindfulness', act: 'ACT', solution_focused: 'Solution-Focused',
  art_therapy: 'Art Therapy', play_therapy: 'Play Therapy', ifs: 'IFS',
  gestalt: 'Gestalt', narrative: 'Narrative', integrative: 'Integrative',
};

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════
const AdminPortal = ({ onNavigate, onLogout }) => {
  const { isDark } = useTheme();
  const dt = useDesignTokens();

  const [view, setView] = useState('dashboard'); // dashboard | pending | therapists
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [pending, setPending] = useState([]);
  const [pendingLoading, setPendingLoading] = useState(false);
  const [allTherapists, setAllTherapists] = useState([]);
  const [allLoading, setAllLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [expandedCard, setExpandedCard] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');

  const headers = { 'Content-Type': 'application/json', 'X-Admin-Secret': ADMIN_SECRET };

  // ── DATA LOADERS ─────────────────────────────────────────────────────
  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const r = await fetch(`${API}/api/admin/dashboard`, { headers });
      if (r.ok) setStats(await r.json());
    } catch (e) { console.error(e); }
    finally { setStatsLoading(false); }
  }, []);

  const loadPending = useCallback(async () => {
    setPendingLoading(true);
    try {
      const r = await fetch(`${API}/api/admin/pending-therapists`, { headers });
      if (r.ok) { const d = await r.json(); setPending(d.therapists || []); }
    } catch (e) { console.error(e); }
    finally { setPendingLoading(false); }
  }, []);

  const loadAllTherapists = useCallback(async (status) => {
    setAllLoading(true);
    try {
      const params = new URLSearchParams({ limit: 50 });
      if (status) params.append('status', status);
      const r = await fetch(`${API}/api/admin/all-therapists?${params}`, { headers });
      if (r.ok) { const d = await r.json(); setAllTherapists(d.therapists || []); }
    } catch (e) { console.error(e); }
    finally { setAllLoading(false); }
  }, []);

  useEffect(() => { loadStats(); }, [loadStats]);

  useEffect(() => {
    if (view === 'pending') loadPending();
    if (view === 'therapists') loadAllTherapists(statusFilter);
  }, [view, statusFilter]);

  // ── ACTIONS ──────────────────────────────────────────────────────────
  const approveTherapist = async (id) => {
    setActionLoading(id);
    try {
      const r = await fetch(`${API}/api/admin/therapists/${id}/approve`, {
        method: 'PUT', headers,
      });
      if (r.ok) {
        const d = await r.json();
        setSuccessMsg(d.message);
        setTimeout(() => setSuccessMsg(''), 3000);
        loadPending(); loadStats();
        if (view === 'therapists') loadAllTherapists(statusFilter);
      }
    } catch (e) { console.error(e); }
    finally { setActionLoading(null); }
  };

  const rejectTherapist = async (id) => {
    setActionLoading(id);
    try {
      const r = await fetch(`${API}/api/admin/therapists/${id}/reject`, {
        method: 'PUT', headers,
        body: JSON.stringify({ reason: rejectReason }),
      });
      if (r.ok) {
        const d = await r.json();
        setSuccessMsg(d.message);
        setTimeout(() => setSuccessMsg(''), 3000);
        setShowRejectModal(null); setRejectReason('');
        loadPending(); loadStats();
        if (view === 'therapists') loadAllTherapists(statusFilter);
      }
    } catch (e) { console.error(e); }
    finally { setActionLoading(null); }
  };

  const reactivateTherapist = async (id) => {
    setActionLoading(id);
    try {
      const r = await fetch(`${API}/api/admin/therapists/${id}/reactivate`, {
        method: 'PUT', headers,
      });
      if (r.ok) {
        setSuccessMsg('Therapist reactivated');
        setTimeout(() => setSuccessMsg(''), 3000);
        loadAllTherapists(statusFilter); loadStats();
      }
    } catch (e) { console.error(e); }
    finally { setActionLoading(null); }
  };

  const deactivateTherapist = async (id) => {
    setActionLoading(id);
    try {
      const r = await fetch(`${API}/api/therapists/${id}/deactivate`, {
        method: 'PUT', headers,
      });
      if (r.ok) {
        setSuccessMsg('Therapist deactivated');
        setTimeout(() => setSuccessMsg(''), 3000);
        loadAllTherapists(statusFilter); loadStats();
      }
    } catch (e) { console.error(e); }
    finally { setActionLoading(null); }
  };

  // ── HELPERS ──────────────────────────────────────────────────────────
  const timeSince = (isoStr) => {
    if (!isoStr) return 'Unknown';
    const diff = Date.now() - new Date(isoStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  };

  // ══ TOPBAR ═══════════════════════════════════════════════════════════
  const TopBar = () => (
    <div className="ap-topbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, letterSpacing: '-.3px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 20 }}>🛡️</span> Admin Portal
          </div>
          <div style={{ fontSize: 11, color: dt.muted }}>
            {view === 'dashboard' ? 'Platform overview' : view === 'pending' ? 'Pending approvals' : 'Manage therapists'}
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        {['dashboard', 'pending', 'therapists'].map(v => (
          <button key={v} className="ap-btn-ghost"
            onClick={() => setView(v)}
            style={{
              fontSize: 12, padding: '8px 16px',
              background: view === v ? (isDark ? 'rgba(255,107,138,.08)' : 'rgba(255,107,138,.06)') : 'transparent',
              borderColor: view === v ? `${dt.roseRaw}40` : undefined,
              color: view === v ? dt.roseRaw : dt.mutedHi,
            }}>
            {v === 'dashboard' ? '📊 Dashboard' : v === 'pending' ? `🔔 Pending${stats?.pending_approval ? ` (${stats.pending_approval})` : ''}` : '👥 Therapists'}
          </button>
        ))}
        <div style={{ width: 1, height: 28, background: isDark ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.06)', margin: '0 4px' }} />
        <button className="ap-btn-ghost" style={{ fontSize: 12, padding: '8px 16px' }}
          onClick={onLogout}>
          Logout
        </button>
      </div>
    </div>
  );

  // ══ SUCCESS TOAST ════════════════════════════════════════════════════
  const SuccessToast = () => successMsg ? (
    <div style={{
      position: 'fixed', top: 80, right: 20, zIndex: 999, padding: '14px 22px', borderRadius: 16,
      background: 'linear-gradient(135deg, rgba(0,229,160,.95), rgba(0,163,110,.95))',
      color: '#fff', fontSize: 14, fontWeight: 700, fontFamily: dt.fontBody,
      boxShadow: '0 12px 40px rgba(0,229,160,.35)', animation: 'ap-up .4s ease both',
      display: 'flex', alignItems: 'center', gap: 10,
    }}>
      <span style={{ fontSize: 18 }}>✅</span> {successMsg}
    </div>
  ) : null;

  // ══ REJECT MODAL ═════════════════════════════════════════════════════
  const RejectModal = () => showRejectModal ? (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 500, display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(0,0,0,.6)', backdropFilter: 'blur(8px)', animation: 'ap-fade .2s ease both',
    }} onClick={(e) => e.target === e.currentTarget && setShowRejectModal(null)}>
      <div className="ap-card" style={{ maxWidth: 460, width: '90%', animation: 'ap-up .35s ease both' }}>
        <div style={{ fontSize: 16, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, marginBottom: 4 }}>
          Reject Therapist
        </div>
        <div style={{ fontSize: 13, color: dt.muted, marginBottom: 16 }}>
          Rejecting <strong style={{ color: dt.text }}>{showRejectModal.full_name}</strong>. This will deactivate their profile.
        </div>
        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 12, fontWeight: 700, color: dt.muted, marginBottom: 6, display: 'block' }}>Reason (optional)</label>
          <textarea
            value={rejectReason}
            onChange={e => setRejectReason(e.target.value)}
            placeholder="Reason for rejection..."
            rows={3}
            style={{
              width: '100%', padding: '12px 16px', borderRadius: 12, border: `1.5px solid ${isDark ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.08)'}`,
              background: isDark ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.02)', color: dt.text,
              fontFamily: dt.fontBody, fontSize: 14, outline: 'none', resize: 'vertical', boxSizing: 'border-box',
            }}
          />
        </div>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button className="ap-btn-ghost" onClick={() => { setShowRejectModal(null); setRejectReason(''); }}>Cancel</button>
          <button className="ap-btn-danger" style={{ fontSize: 13, padding: '10px 20px' }}
            disabled={actionLoading === showRejectModal.id}
            onClick={() => rejectTherapist(showRejectModal.id)}>
            {actionLoading === showRejectModal.id ? 'Rejecting...' : '✕ Confirm Reject'}
          </button>
        </div>
      </div>
    </div>
  ) : null;

  // ══ THERAPIST DETAIL CARD ════════════════════════════════════════════
  const TherapistDetailCard = ({ t, showActions = true, isPending = false }) => {
    const isExpanded = expandedCard === t.id;

    return (
      <div className="ap-card" style={{ animationDelay: `${Math.random() * .1}s` }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', flex: 1, minWidth: 0 }}>
            <div style={{
              width: 52, height: 52, borderRadius: 16,
              background: `linear-gradient(135deg, ${dt.roseRaw}20, ${dt.blueRaw}20)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 24, flexShrink: 0,
            }}>
              🩺
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 16, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, display: 'flex', alignItems: 'center', gap: 8 }}>
                {t.full_name}
                {t.is_verified && (
                  <span style={{
                    fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 50,
                    background: `${dt.accentRaw}15`, color: dt.accentRaw, border: `1px solid ${dt.accentRaw}30`,
                  }}>✓ Verified</span>
                )}
                {!t.is_verified && t.is_active && (
                  <span style={{
                    fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 50,
                    background: `${dt.goldRaw}15`, color: dt.goldRaw, border: `1px solid ${dt.goldRaw}30`,
                    animation: 'ap-pulse 2s infinite',
                  }}>⏳ Pending</span>
                )}
                {!t.is_active && (
                  <span style={{
                    fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 50,
                    background: `${dt.roseRaw}15`, color: dt.roseRaw, border: `1px solid ${dt.roseRaw}30`,
                  }}>✕ Rejected</span>
                )}
              </div>
              <div style={{ fontSize: 13, color: dt.muted }}>{t.title || 'Therapist'}</div>
              <div style={{ fontSize: 11, color: dt.muted, marginTop: 2 }}>@{t.username} · {t.email}</div>
            </div>
          </div>
          {isPending && t.created_at && (
            <div style={{ fontSize: 11, color: dt.muted, fontWeight: 600, whiteSpace: 'nowrap' }}>
              Applied {timeSince(t.created_at)}
            </div>
          )}
        </div>

        {/* Quick info */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
          {t.years_experience > 0 && (
            <span style={{ fontSize: 11, padding: '4px 10px', borderRadius: 8, background: isDark ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.03)', color: dt.mutedHi, fontWeight: 600 }}>
              🎓 {t.years_experience} yrs exp
            </span>
          )}
          <span style={{ fontSize: 11, padding: '4px 10px', borderRadius: 8, background: isDark ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.03)', color: dt.mutedHi, fontWeight: 600 }}>
            💰 ₹{t.price_per_session}/session
          </span>
          <span style={{ fontSize: 11, padding: '4px 10px', borderRadius: 8, background: isDark ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.03)', color: dt.mutedHi, fontWeight: 600 }}>
            ⏱ {t.session_duration}min
          </span>
          <span style={{ fontSize: 11, padding: '4px 10px', borderRadius: 8, background: `${dt.blueRaw}12`, color: dt.blueRaw, fontWeight: 600 }}>
            📹 Online
          </span>
          {t.location?.city && (
            <span style={{ fontSize: 11, padding: '4px 10px', borderRadius: 8, background: isDark ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.03)', color: dt.mutedHi, fontWeight: 600 }}>
              📍 {t.location.city}{t.location.state ? `, ${t.location.state}` : ''}
            </span>
          )}
        </div>

        {/* Specialties */}
        {t.specialties?.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
            {t.specialties.map(s => (
              <span key={s} style={{
                fontSize: 10, padding: '3px 10px', borderRadius: 50, fontWeight: 600,
                background: `${dt.accentRaw}10`, color: dt.accentRaw, border: `1px solid ${dt.accentRaw}25`,
              }}>
                {SPECIALTIES_MAP[s] || s}
              </span>
            ))}
          </div>
        )}

        {/* Expand/Collapse */}
        <button
          onClick={() => setExpandedCard(isExpanded ? null : t.id)}
          style={{
            marginTop: 12, padding: '6px 14px', borderRadius: 8, border: 'none',
            background: isDark ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.03)',
            color: dt.muted, fontSize: 11, fontWeight: 600, cursor: 'pointer',
            fontFamily: dt.fontBody, transition: 'all .2s',
          }}>
          {isExpanded ? '▲ Less details' : '▼ View full details'}
        </button>

        {/* Expanded Details */}
        {isExpanded && (
          <div style={{ marginTop: 16, paddingTop: 16, borderTop: `1px solid ${isDark ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.06)'}`, animation: 'ap-up .3s ease both' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <div style={{ fontSize: 10, fontWeight: 700, color: dt.muted, marginBottom: 4, textTransform: 'uppercase', letterSpacing: '.5px' }}>License</div>
                <div style={{ fontSize: 13, color: dt.text }}>{t.license_number || 'Not provided'}</div>
                <div style={{ fontSize: 11, color: dt.muted }}>{t.license_state || ''}</div>
              </div>
              <div>
                <div style={{ fontSize: 10, fontWeight: 700, color: dt.muted, marginBottom: 4, textTransform: 'uppercase', letterSpacing: '.5px' }}>Education</div>
                <div style={{ fontSize: 13, color: dt.text }}>{t.education || 'Not provided'}</div>
              </div>
              <div>
                <div style={{ fontSize: 10, fontWeight: 700, color: dt.muted, marginBottom: 4, textTransform: 'uppercase', letterSpacing: '.5px' }}>Phone</div>
                <div style={{ fontSize: 13, color: dt.text }}>{t.phone || 'Not provided'}</div>
              </div>
              <div>
                <div style={{ fontSize: 10, fontWeight: 700, color: dt.muted, marginBottom: 4, textTransform: 'uppercase', letterSpacing: '.5px' }}>Languages</div>
                <div style={{ fontSize: 13, color: dt.text }}>{(t.languages || []).join(', ') || 'English'}</div>
              </div>
            </div>

            {t.bio && (
              <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: dt.muted, marginBottom: 4, textTransform: 'uppercase', letterSpacing: '.5px' }}>Bio</div>
                <div style={{ fontSize: 13, color: dt.mutedHi, lineHeight: 1.6 }}>{t.bio}</div>
              </div>
            )}

            {t.approaches?.length > 0 && (
              <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: dt.muted, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '.5px' }}>Approaches</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {t.approaches.map(a => (
                    <span key={a} style={{
                      fontSize: 10, padding: '3px 10px', borderRadius: 50, fontWeight: 600,
                      background: `${dt.blueRaw}10`, color: dt.blueRaw, border: `1px solid ${dt.blueRaw}25`,
                    }}>
                      {APPROACHES_MAP[a] || a}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {t.avg_rating > 0 && (
              <div style={{ marginTop: 14, display: 'flex', gap: 16 }}>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, color: dt.muted, textTransform: 'uppercase', letterSpacing: '.5px' }}>Rating</div>
                  <div style={{ fontSize: 16, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.goldRaw }}>⭐ {t.avg_rating.toFixed(1)}</div>
                </div>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, color: dt.muted, textTransform: 'uppercase', letterSpacing: '.5px' }}>Reviews</div>
                  <div style={{ fontSize: 16, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text }}>{t.total_reviews || 0}</div>
                </div>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, color: dt.muted, textTransform: 'uppercase', letterSpacing: '.5px' }}>Sessions</div>
                  <div style={{ fontSize: 16, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text }}>{t.total_sessions || 0}</div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Action Buttons */}
        {showActions && (
          <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
            {!t.is_verified && t.is_active && (
              <>
                <button className="ap-btn-primary" style={{ fontSize: 13, padding: '10px 22px' }}
                  disabled={actionLoading === t.id}
                  onClick={() => approveTherapist(t.id)}>
                  {actionLoading === t.id ? 'Approving...' : '✓ Approve'}
                </button>
                <button className="ap-btn-danger" style={{ fontSize: 13, padding: '10px 22px' }}
                  disabled={actionLoading === t.id}
                  onClick={() => setShowRejectModal(t)}>
                  ✕ Reject
                </button>
              </>
            )}
            {t.is_verified && t.is_active && (
              <button className="ap-btn-ghost" style={{ fontSize: 11, color: dt.roseRaw, borderColor: `${dt.roseRaw}30` }}
                disabled={actionLoading === t.id}
                onClick={() => { if (window.confirm(`Deactivate ${t.full_name}?`)) deactivateTherapist(t.id); }}>
                Deactivate
              </button>
            )}
            {!t.is_active && (
              <button className="ap-btn-primary" style={{ fontSize: 13, padding: '10px 22px' }}
                disabled={actionLoading === t.id}
                onClick={() => reactivateTherapist(t.id)}>
                🔄 Reactivate
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  // ══ DASHBOARD VIEW ═══════════════════════════════════════════════════
  const DashboardView = () => (
    <div style={{ maxWidth: 1000, margin: '0 auto', padding: '28px 20px' }}>
      <div style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: 22, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, margin: '0 0 4px' }}>
          Platform Overview
        </h2>
        <p style={{ fontSize: 13, color: dt.muted, margin: 0 }}>Monitor and manage your therapy platform</p>
      </div>

      {statsLoading ? (
        <div style={{ textAlign: 'center', padding: 60 }}>
          <div style={{ width: 36, height: 36, border: `3px solid ${dt.roseRaw}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'ap-spin .8s linear infinite', margin: '0 auto' }} />
        </div>
      ) : stats && (
        <>
          {/* Alert banner for pending */}
          {stats.pending_approval > 0 && (
            <div className="ap-card" style={{
              padding: '18px 24px', marginBottom: 20,
              background: isDark ? 'linear-gradient(135deg, rgba(255,210,96,.06), rgba(255,107,138,.04))' : 'linear-gradient(135deg, rgba(255,210,96,.08), rgba(255,107,138,.05))',
              border: `1.5px solid ${dt.goldRaw}30`,
              cursor: 'pointer',
            }} onClick={() => setView('pending')}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: 28, animation: 'ap-pulse 2s infinite' }}>🔔</span>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text }}>
                      {stats.pending_approval} therapist{stats.pending_approval !== 1 ? 's' : ''} awaiting approval
                    </div>
                    <div style={{ fontSize: 13, color: dt.muted }}>Review their credentials and approve or reject</div>
                  </div>
                </div>
                <button className="ap-btn-primary" style={{ padding: '10px 22px', fontSize: 13 }}>
                  Review now →
                </button>
              </div>
            </div>
          )}

          {/* Stats Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 24 }}>
            {[
              { label: 'Total Therapists', value: stats.total_therapists, icon: '🩺', color: dt.text },
              { label: 'Pending Approval', value: stats.pending_approval, icon: '⏳', color: dt.goldRaw },
              { label: 'Verified & Active', value: stats.verified_therapists, icon: '✅', color: dt.accentRaw },
              { label: 'Rejected', value: stats.rejected_therapists, icon: '✕', color: dt.roseRaw },
              { label: 'Total Bookings', value: stats.total_bookings, icon: '📅', color: dt.blueRaw },
              { label: 'Completed Sessions', value: stats.completed_sessions, icon: '🎯', color: dt.accentRaw },
              { label: 'Total Revenue', value: `₹${(stats.total_revenue || 0).toLocaleString()}`, icon: '💰', color: dt.goldRaw },
              { label: 'Reviews', value: stats.total_reviews, icon: '⭐', color: dt.goldRaw },
              { label: 'Flagged Reviews', value: stats.flagged_reviews, icon: '🚩', color: dt.roseRaw },
              { label: 'Signups (7 days)', value: stats.recent_signups, icon: '📈', color: dt.blueRaw },
            ].map((s, i) => (
              <div key={i} className="ap-card" style={{ padding: '18px 20px', textAlign: 'center', animationDelay: `${i * .04}s` }}>
                <div style={{ fontSize: 26, marginBottom: 6 }}>{s.icon}</div>
                <div style={{ fontSize: 24, fontWeight: 800, fontFamily: dt.fontDisplay, color: s.color, animation: 'ap-count .5s ease both', animationDelay: `${i * .05 + .2}s` }}>
                  {s.value}
                </div>
                <div style={{ fontSize: 11, color: dt.muted, fontWeight: 600, marginTop: 2 }}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* Quick Actions */}
          <div className="ap-card" style={{ padding: '20px 24px' }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: dt.text, marginBottom: 14 }}>Quick Actions</div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button className="ap-btn-ghost" onClick={() => setView('pending')}>
                🔔 Review pending ({stats.pending_approval})
              </button>
              <button className="ap-btn-ghost" onClick={() => { setStatusFilter('verified'); setView('therapists'); }}>
                ✅ View verified therapists
              </button>
              <button className="ap-btn-ghost" onClick={() => { setStatusFilter('rejected'); setView('therapists'); }}>
                ✕ View rejected
              </button>
              <button className="ap-btn-ghost" onClick={() => { setStatusFilter(''); setView('therapists'); }}>
                👥 All therapists
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );

  // ══ PENDING VIEW ═════════════════════════════════════════════════════
  const PendingView = () => (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '28px 20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, margin: '0 0 4px' }}>
            🔔 Pending Approvals
          </h2>
          <p style={{ fontSize: 13, color: dt.muted, margin: 0 }}>Review therapist applications and approve or reject</p>
        </div>
        <button className="ap-btn-ghost" style={{ fontSize: 12 }} onClick={() => loadPending()}>
          🔄 Refresh
        </button>
      </div>

      {pendingLoading ? (
        <div style={{ textAlign: 'center', padding: 60 }}>
          <div style={{ width: 36, height: 36, border: `3px solid ${dt.goldRaw}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'ap-spin .8s linear infinite', margin: '0 auto' }} />
          <div style={{ marginTop: 12, fontSize: 13, color: dt.muted }}>Loading pending requests...</div>
        </div>
      ) : pending.length === 0 ? (
        <div className="ap-card" style={{ textAlign: 'center', padding: 50 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🎉</div>
          <div style={{ fontSize: 18, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text }}>All caught up!</div>
          <div style={{ fontSize: 14, color: dt.muted, marginTop: 6 }}>No pending therapist applications to review</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: dt.muted, padding: '0 4px' }}>
            {pending.length} application{pending.length !== 1 ? 's' : ''} waiting for review
          </div>
          {pending.map(t => (
            <TherapistDetailCard key={t.id} t={t} isPending showActions />
          ))}
        </div>
      )}
    </div>
  );

  // ══ ALL THERAPISTS VIEW ═══════════════════════════════════════════════
  const TherapistsView = () => (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '28px 20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <h2 style={{ fontSize: 20, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, margin: 0 }}>
          👥 All Therapists
        </h2>
        <button className="ap-btn-ghost" style={{ fontSize: 12 }} onClick={() => loadAllTherapists(statusFilter)}>
          🔄 Refresh
        </button>
      </div>

      {/* Filter tabs */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 20, flexWrap: 'wrap' }}>
        {[
          { value: '', label: '🌐 All' },
          { value: 'pending', label: '⏳ Pending' },
          { value: 'verified', label: '✅ Verified' },
          { value: 'rejected', label: '✕ Rejected' },
        ].map(f => (
          <button key={f.value} onClick={() => setStatusFilter(f.value)}
            style={{
              padding: '8px 18px', borderRadius: 50, fontSize: 12, fontWeight: 700, cursor: 'pointer',
              border: `1.5px solid ${statusFilter === f.value ? `${dt.roseRaw}50` : isDark ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.06)'}`,
              background: statusFilter === f.value ? `${dt.roseRaw}10` : 'transparent',
              color: statusFilter === f.value ? dt.roseRaw : dt.muted,
              fontFamily: dt.fontBody, transition: 'all .2s',
            }}>
            {f.label}
          </button>
        ))}
      </div>

      {allLoading ? (
        <div style={{ textAlign: 'center', padding: 60 }}>
          <div style={{ width: 36, height: 36, border: `3px solid ${dt.blueRaw}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'ap-spin .8s linear infinite', margin: '0 auto' }} />
        </div>
      ) : allTherapists.length === 0 ? (
        <div className="ap-card" style={{ textAlign: 'center', padding: 50 }}>
          <div style={{ fontSize: 36, marginBottom: 10 }}>📭</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: dt.text }}>No therapists found</div>
          <div style={{ fontSize: 13, color: dt.muted, marginTop: 4 }}>Try changing the filter</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: dt.muted, padding: '0 4px' }}>
            {allTherapists.length} therapist{allTherapists.length !== 1 ? 's' : ''}
          </div>
          {allTherapists.map(t => (
            <TherapistDetailCard key={t.id} t={t} showActions />
          ))}
        </div>
      )}
    </div>
  );

  // ══ MAIN RENDER ══════════════════════════════════════════════════════
  return (
    <div className="ap-root">
      <TopBar />
      <SuccessToast />
      <RejectModal />
      <div style={{ position: 'relative', zIndex: 1, flex: 1 }}>
        {view === 'dashboard' && <DashboardView />}
        {view === 'pending' && <PendingView />}
        {view === 'therapists' && <TherapistsView />}
      </div>
    </div>
  );
};

export default AdminPortal;