import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useDesignTokens, useTheme } from './DesignSystem';

// ═══════════════════════════════════════════════════════════════════════════════
// CSS INJECTION — "Midnight Sanctuary" design, matching CommunityCircle/PeerConnect
// ═══════════════════════════════════════════════════════════════════════════════
const _oldTCStyle = document.head.querySelector('[data-tc-v1]');
if (_oldTCStyle) _oldTCStyle.remove();

if (!document.head.querySelector('[data-tc-v1]')) {
  const _s = document.createElement('style');
  _s.dataset.tcV1 = '1';
  _s.textContent = `
/* ── Animations ─────────────────────────────────────────────────────────────── */
@keyframes tc-up       { from{opacity:0;transform:translateY(14px) scale(.98)} to{opacity:1;transform:none} }
@keyframes tc-in       { from{opacity:0;transform:translateX(-10px)} to{opacity:1;transform:none} }
@keyframes tc-fade     { from{opacity:0} to{opacity:1} }
@keyframes tc-spin     { to{transform:rotate(360deg)} }
@keyframes tc-pulse    { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.55;transform:scale(1.18)} }
@keyframes tc-slide-up { from{opacity:0;transform:translateY(22px)} to{opacity:1;transform:none} }
@keyframes tc-pop      { 0%{transform:scale(.7)} 70%{transform:scale(1.08)} 100%{transform:scale(1)} }
@keyframes tc-shimmer  { 0%{background-position:-300px 0} 100%{background-position:300px 0} }
@keyframes tc-glow     { 0%,100%{box-shadow:0 0 12px rgba(0,229,160,.15)} 50%{box-shadow:0 0 28px rgba(0,229,160,.4)} }
@keyframes tc-star     { 0%{transform:scale(0) rotate(-90deg);opacity:0} 60%{transform:scale(1.3) rotate(10deg);opacity:1} 100%{transform:scale(1) rotate(0);opacity:1} }
@keyframes tc-badge-in { 0%{opacity:0;transform:scale(.6)} 100%{opacity:1;transform:scale(1)} }

/* ── Root ────────────────────────────────────────────────────────────────────── */
.tc-root {
  min-height: 100vh;
  background: var(--hs-bg);
  font-family: var(--hs-font-body);
  color: var(--hs-text);
  display: flex;
  flex-direction: column;
  position: relative;
}
.tc-root::before {
  content: '';
  position: fixed; inset: 0; pointer-events: none; z-index: 0;
  background:
    radial-gradient(ellipse 55% 45% at 10% 8%, rgba(0,229,160,.03) 0%, transparent 70%),
    radial-gradient(ellipse 45% 40% at 90% 85%, rgba(61,158,255,.02) 0%, transparent 70%);
}

/* ── Top bar ─────────────────────────────────────────────────────────────────── */
.tc-topbar {
  position: sticky; top: 0; z-index: 200;
  background: var(--hs-topbar);
  backdrop-filter: blur(28px) saturate(1.6);
  -webkit-backdrop-filter: blur(28px) saturate(1.6);
  border-bottom: 1px solid var(--hs-border);
  padding: 0 24px; height: 64px;
  display: flex; align-items: center; justify-content: space-between;
}

/* ── Cards ────────────────────────────────────────────────────────────────────── */
.tc-card {
  background: var(--hs-card);
  border: 1px solid var(--hs-border);
  border-radius: 20px;
  padding: 24px;
  position: relative;
  overflow: hidden;
  transition: all .25s cubic-bezier(.4,0,.2,1);
  animation: tc-up .5s cubic-bezier(.22,1,.36,1) both;
}
.tc-card::before {
  content: '';
  position: absolute; top: 0; left: 0; right: 0; height: 1px;
  background: linear-gradient(90deg, transparent, var(--hs-accent-soft), transparent);
  pointer-events: none;
}
.tc-card:hover {
  border-color: var(--hs-accent-mid);
  box-shadow: var(--hs-shadow-md);
  transform: translateY(-2px);
}

/* ── Buttons ──────────────────────────────────────────────────────────────────── */
.tc-btn-primary {
  padding: 12px 24px; border-radius: 14px; border: none;
  background: linear-gradient(135deg, var(--hs-accent), var(--hs-accent-dk));
  color: var(--hs-bg); font-size: 14px; font-weight: 700;
  cursor: pointer; font-family: var(--hs-font-body);
  display: inline-flex; align-items: center; gap: 8px;
  transition: all .2s ease;
  box-shadow: 0 4px 16px rgba(0,229,160,.2);
}
.tc-btn-primary:hover { transform: translateY(-2px); box-shadow: 0 6px 24px rgba(0,229,160,.3); }
.tc-btn-primary:active:not(:disabled) { transform: translateY(0) scale(.97); box-shadow: 0 2px 10px rgba(0,229,160,.15); }
.tc-btn-primary:disabled { opacity: .4; cursor: not-allowed; transform: none; }

.tc-btn-ghost {
  padding: 10px 18px; border-radius: 12px;
  border: 1px solid var(--hs-border);
  background: transparent; color: var(--hs-mutedhi);
  font-size: 13px; font-weight: 600; cursor: pointer;
  font-family: var(--hs-font-body);
  transition: all .2s ease;
}
.tc-btn-ghost:hover { background: var(--hs-card); border-color: var(--hs-accent-mid); color: var(--hs-accent); }

/* ── Inputs ───────────────────────────────────────────────────────────────────── */
.tc-input {
  width: 100%; padding: 12px 16px; border-radius: 12px;
  border: 1.5px solid var(--hs-border); font-size: 14px;
  background: var(--hs-card); color: var(--hs-text);
  font-family: var(--hs-font-body); outline: none;
  transition: all .25s ease;
}
.tc-input:focus { border-color: var(--hs-accent); box-shadow: 0 0 0 3px var(--hs-accent-soft); }
.tc-input::placeholder { color: var(--hs-muted); }

.tc-select {
  width: 100%; padding: 12px 16px; border-radius: 12px;
  border: 1.5px solid var(--hs-border); font-size: 14px;
  background: var(--hs-card); color: var(--hs-text);
  font-family: var(--hs-font-body); outline: none;
  cursor: pointer; appearance: none;
  transition: all .25s ease;
}

/* ── Tags / Chips ─────────────────────────────────────────────────────────────── */
.tc-chip {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 5px 12px; border-radius: 50px;
  font-size: 12px; font-weight: 600;
  background: var(--hs-accent-soft);
  color: var(--hs-accent);
  border: 1px solid var(--hs-accent-mid);
  transition: all .2s ease;
}
.tc-chip-outline {
  background: transparent;
  border: 1px solid var(--hs-border);
  color: var(--hs-muted);
}
.tc-chip-outline:hover, .tc-chip-outline.active {
  background: var(--hs-accent-soft);
  border-color: var(--hs-accent-mid);
  color: var(--hs-accent);
  cursor: pointer;
}

/* ── Stars ────────────────────────────────────────────────────────────────────── */
.tc-stars { display: flex; gap: 3px; }
.tc-star { font-size: 16px; cursor: pointer; transition: transform .15s; }
.tc-star:hover { transform: scale(1.3); }
.tc-star.filled { color: #ffd060; }
.tc-star.empty  { color: var(--hs-border-md); }

/* ── Skeleton ─────────────────────────────────────────────────────────────────── */
.tc-skel {
  background: linear-gradient(90deg, var(--hs-shimmer1) 25%, var(--hs-shimmer2) 50%, var(--hs-shimmer1) 75%);
  background-size: 600px 100%;
  animation: tc-shimmer 1.6s ease-in-out infinite;
  border-radius: 8px;
}

/* ── Badge ────────────────────────────────────────────────────────────────────── */
.tc-verified {
  display: inline-flex; align-items: center; gap: 4px;
  font-size: 11px; font-weight: 700; color: var(--hs-accent);
  background: var(--hs-accent-soft); padding: 3px 10px;
  border-radius: 50px; border: 1px solid var(--hs-accent-mid);
  animation: tc-badge-in .4s ease both;
}

/* ── Responsive ───────────────────────────────────────────────────────────────── */
@media (max-width: 768px) {
  .tc-topbar { padding: 0 16px; }
  .tc-card { padding: 18px; border-radius: 16px; }
}
`;
  document.head.appendChild(_s);
}

// ═══════════════════════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════════
const API = 'http://localhost:5000';

const SPECIALTIES = [
  { id: 'anxiety', label: 'Anxiety', emoji: '😰' },
  { id: 'depression', label: 'Depression', emoji: '😢' },
  { id: 'ptsd', label: 'PTSD', emoji: '🫣' },
  { id: 'ocd', label: 'OCD', emoji: '🔄' },
  { id: 'adhd', label: 'ADHD', emoji: '⚡' },
  { id: 'trauma', label: 'Trauma', emoji: '💔' },
  { id: 'grief', label: 'Grief & Loss', emoji: '🕊️' },
  { id: 'relationships', label: 'Relationships', emoji: '💞' },
  { id: 'couples', label: 'Couples', emoji: '👫' },
  { id: 'family', label: 'Family', emoji: '👨‍👩‍👧' },
  { id: 'addiction', label: 'Addiction', emoji: '🔗' },
  { id: 'stress', label: 'Stress', emoji: '😤' },
  { id: 'self_esteem', label: 'Self Esteem', emoji: '💪' },
  { id: 'lgbtq', label: 'LGBTQ+', emoji: '🏳️‍🌈' },
  { id: 'child_adolescent', label: 'Teen/Youth', emoji: '🧑' },
  { id: 'anger_management', label: 'Anger', emoji: '🌋' },
  { id: 'eating_disorders', label: 'Eating Disorders', emoji: '🍽️' },
  { id: 'sleep_disorders', label: 'Sleep', emoji: '😴' },
  { id: 'workplace', label: 'Workplace', emoji: '💼' },
  { id: 'bipolar', label: 'Bipolar', emoji: '🔀' },
];

const APPROACHES_MAP = {
  cbt: 'CBT', dbt: 'DBT', psychodynamic: 'Psychodynamic', humanistic: 'Humanistic',
  emdr: 'EMDR', mindfulness: 'Mindfulness', act: 'ACT', solution_focused: 'Solution-Focused',
  art_therapy: 'Art Therapy', play_therapy: 'Play Therapy', ifs: 'IFS',
  gestalt: 'Gestalt', narrative: 'Narrative', integrative: 'Integrative',
};

// ═══════════════════════════════════════════════════════════════════════════════
// STAR RATING COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════
const StarRating = ({ rating, size = 16, interactive = false, onChange }) => {
  const [hover, setHover] = useState(0);
  return (
    <div className="tc-stars" style={{ fontSize: size }}>
      {[1,2,3,4,5].map(i => (
        <span key={i}
          className={`tc-star ${i <= (hover || rating) ? 'filled' : 'empty'}`}
          style={{ fontSize: size, cursor: interactive ? 'pointer' : 'default' }}
          onMouseEnter={() => interactive && setHover(i)}
          onMouseLeave={() => interactive && setHover(0)}
          onClick={() => interactive && onChange?.(i)}
        >{i <= (hover || rating) ? '★' : '☆'}</span>
      ))}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════
const TherapistConnect = ({ username, userRole, therapistId, onNavigate, onLogout, onJoinSession }) => {
  const { isDark } = useTheme();
  const dt = useDesignTokens();
  const isTherapistPortal = userRole === 'therapist' && !!therapistId;

  // ── View state ──
  const [view, setView] = useState('directory'); // directory | profile | booking | appointments
  const [selectedTherapist, setSelectedTherapist] = useState(null);

  // ── Directory state ──
  const [therapists, setTherapists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSpecialty, setFilterSpecialty] = useState('');
  const [filterSessionType, setFilterSessionType] = useState('');
  const [filterCity, setFilterCity] = useState('');
  const [sortBy, setSortBy] = useState('rating');
  const [maxPrice, setMaxPrice] = useState('');
  const [priceRange, setPriceRange] = useState([0, 5000]);
  const [selectedSpecialties, setSelectedSpecialties] = useState([]);
  const [showQuickMatch, setShowQuickMatch] = useState(false);
  const [qmStep, setQmStep] = useState(0);
  const [qmAnswers, setQmAnswers] = useState({ struggles: [], gender: '', budget: '' });
  const [qmResults, setQmResults] = useState([]);
  const [qmLoading, setQmLoading] = useState(false);
  const [filtersExpanded, setFiltersExpanded] = useState(false);

  // ── Profile / Booking state ──
  const [profileLoading, setProfileLoading] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [reviewsDist, setReviewsDist] = useState({});
  const [availability, setAvailability] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [bookingType, setBookingType] = useState('online');
  const [bookingNotes, setBookingNotes] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(null);

  // ── Appointments state ──
  const [appointments, setAppointments] = useState([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(false);

  // ── Review submission ──
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewContent, setReviewContent] = useState('');
  const [reviewAnonymous, setReviewAnonymous] = useState(false);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');

  // ── Platform stats ──
  const [stats, setStats] = useState(null);

  // ══ THERAPIST PORTAL STATE (only used when isTherapistPortal) ═══════════
  const [tpView, setTpView] = useState('overview'); // overview | patients | schedule
  const [tpDash, setTpDash] = useState(null);
  const [tpDashLoading, setTpDashLoading] = useState(true);
  const [tpPatients, setTpPatients] = useState([]);
  const [tpPatientsLoading, setTpPatientsLoading] = useState(false);
  const [tpSchedule, setTpSchedule] = useState([]);
  const [tpScheduleDate, setTpScheduleDate] = useState(new Date().toISOString().split('T')[0]);
  const [tpScheduleLoading, setTpScheduleLoading] = useState(false);
  const [tpScheduleInfo, setTpScheduleInfo] = useState(null);
  const [tpHistory, setTpHistory] = useState([]);
  const [tpHistoryLoading, setTpHistoryLoading] = useState(false);
  const [tpBookings, setTpBookings] = useState([]);
  const [tpBookingsLoading, setTpBookingsLoading] = useState(false);
  const [tpPatientDetail, setTpPatientDetail] = useState(null); // { username, name }
  const [tpPatientSessions, setTpPatientSessions] = useState([]);
  const [tpPatientLoading, setTpPatientLoading] = useState(false);

  // ── Availability management state ──
  const DAYS_ORDER = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const [tpWeeklySlots, setTpWeeklySlots] = useState({});
  const [tpShowAvailModal, setTpShowAvailModal] = useState(false);
  const [tpAvailSaving, setTpAvailSaving] = useState(false);
  const [tpEditSlots, setTpEditSlots] = useState({}); // local editing copy inside modal

  // ── User session history state ──
  const [userHistory, setUserHistory] = useState([]);
  const [userHistoryLoading, setUserHistoryLoading] = useState(false);
  const [historyDetail, setHistoryDetail] = useState(null); // booking detail modal

  // ══ DATA LOADERS ═══════════════════════════════════════════════════════════
  const loadTherapists = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 12, sort: sortBy });
      if (searchQuery) params.append('q', searchQuery);
      if (filterSpecialty) params.append('specialty', filterSpecialty);
      if (filterSessionType) params.append('session_type', filterSessionType);
      if (filterCity) params.append('city', filterCity);
      if (maxPrice) params.append('max_price', maxPrice);
      params.append('verified_only', 'true');

      const r = await fetch(`${API}/api/therapists?${params}`);
      if (r.ok) {
        const d = await r.json();
        setTherapists(d.therapists || []);
        setTotalPages(d.pages || 1);
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [page, searchQuery, filterSpecialty, filterSessionType, filterCity, sortBy, maxPrice]);

  useEffect(() => { loadTherapists(); }, [loadTherapists]);

  useEffect(() => {
    fetch(`${API}/api/therapists/stats`).then(r => r.ok ? r.json() : null).then(d => d && setStats(d)).catch(() => {});
  }, []);

  // ══ THERAPIST PORTAL DATA LOADERS ═══════════════════════════════════════
  const loadTpDashboard = useCallback(async () => {
    if (!isTherapistPortal) return;
    setTpDashLoading(true);
    try {
      const r = await fetch(`${API}/api/therapists/${therapistId}/dashboard-stats`);
      if (r.ok) setTpDash(await r.json());
    } catch (e) { console.error(e); }
    finally { setTpDashLoading(false); }
  }, [therapistId, isTherapistPortal]);

  const loadTpPatients = useCallback(async () => {
    if (!isTherapistPortal) return;
    setTpPatientsLoading(true);
    try {
      const r = await fetch(`${API}/api/therapists/${therapistId}/my-patients`);
      if (r.ok) { const d = await r.json(); setTpPatients(d.patients || []); }
    } catch (e) { console.error(e); }
    finally { setTpPatientsLoading(false); }
  }, [therapistId, isTherapistPortal]);

  const loadTpSchedule = useCallback(async (date) => {
    if (!isTherapistPortal) return;
    setTpScheduleLoading(true);
    try {
      const r = await fetch(`${API}/api/therapists/${therapistId}/schedule-day?date=${date || tpScheduleDate}`);
      if (r.ok) { const d = await r.json(); setTpSchedule(d.slots || []); setTpScheduleInfo(d); }
    } catch (e) { console.error(e); }
    finally { setTpScheduleLoading(false); }
  }, [therapistId, tpScheduleDate, isTherapistPortal]);

  useEffect(() => {
    if (isTherapistPortal) {
      loadTpDashboard();
      loadTpSchedule(tpScheduleDate);
      loadTpWeeklyAvailability();
    }
  }, [isTherapistPortal, loadTpDashboard]);

  useEffect(() => {
    if (isTherapistPortal && tpView === 'patients' && tpPatients.length === 0) {
      loadTpPatients();
    }
  }, [tpView, isTherapistPortal]);

  const loadTpHistory = useCallback(async () => {
    if (!isTherapistPortal) return;
    setTpHistoryLoading(true);
    try {
      const r = await fetch(`${API}/api/sessions/history/therapist/${therapistId}`);
      if (r.ok) { const d = await r.json(); setTpHistory(d.sessions || []); }
    } catch (e) { console.error(e); }
    finally { setTpHistoryLoading(false); }
  }, [therapistId, isTherapistPortal]);

  const loadTpBookings = useCallback(async () => {
    if (!isTherapistPortal) return;
    setTpBookingsLoading(true);
    try {
      const r = await fetch(`${API}/api/therapist/bookings?username=${username}`);
      if (r.ok) { const d = await r.json(); setTpBookings(d.bookings || []); }
    } catch (e) { console.error(e); }
    finally { setTpBookingsLoading(false); }
  }, [username, isTherapistPortal]);

  const loadTpWeeklyAvailability = useCallback(async () => {
    if (!isTherapistPortal) return;
    try {
      const r = await fetch(`${API}/api/therapists/${therapistId}/availability`);
      if (r.ok) {
        const d = await r.json();
        setTpWeeklySlots(d.weekly_slots || {});
      }
    } catch (e) { console.error(e); }
  }, [therapistId, isTherapistPortal]);

  const saveTpAvailability = async (weeklySlots) => {
    setTpAvailSaving(true);
    try {
      const r = await fetch(`${API}/api/therapists/${therapistId}/availability`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ weekly_slots: weeklySlots }),
      });
      if (r.ok) {
        setTpWeeklySlots(weeklySlots);
        setTpShowAvailModal(false);
        loadTpSchedule(tpScheduleDate);
      } else {
        const d = await r.json().catch(() => ({}));
        alert(d.error || 'Failed to save availability');
      }
    } catch (e) { alert('Connection error'); }
    finally { setTpAvailSaving(false); }
  };

  const loadPatientHistory = async (patientUsername, patientName) => {
    setTpPatientDetail({ username: patientUsername, name: patientName });
    setTpPatientLoading(true);
    try {
      const r = await fetch(`${API}/api/therapist/patient-history?therapist_id=${therapistId}&patient_username=${patientUsername}`);
      if (r.ok) { const d = await r.json(); setTpPatientSessions(d.sessions || []); }
    } catch (e) { console.error(e); }
    finally { setTpPatientLoading(false); }
  };

  const loadUserHistory = useCallback(async () => {
    if (isTherapistPortal) return;
    setUserHistoryLoading(true);
    try {
      const r = await fetch(`${API}/api/bookings/history?patient_username=${username}`);
      if (r.ok) { const d = await r.json(); setUserHistory(d.history || []); }
    } catch (e) { console.error(e); }
    finally { setUserHistoryLoading(false); }
  }, [username, isTherapistPortal]);

  const runQuickMatch = async () => {
    setQmLoading(true);
    try {
      const params = new URLSearchParams();
      if (qmAnswers.struggles.length > 0) params.append('specialty', qmAnswers.struggles[0]);
      if (qmAnswers.budget) params.append('max_price', qmAnswers.budget);
      params.append('sort', 'rating');
      params.append('limit', '3');
      const r = await fetch(`${API}/api/therapists?${params}`);
      if (r.ok) { const d = await r.json(); setQmResults(d.therapists || []); setQmStep(4); }
    } catch (e) { console.error(e); }
    finally { setQmLoading(false); }
  };

  const toggleFilterSpecialty = (id) => {
    setSelectedSpecialties(prev =>
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
    // Apply first selected as filter
    setFilterSpecialty(prev => {
      const next = selectedSpecialties.includes(id)
        ? selectedSpecialties.filter(s => s !== id)
        : [...selectedSpecialties, id];
      return next[0] || '';
    });
    setPage(1);
  };

  const startSessionNow = async (bookingId) => {
    try {
      const r = await fetch(`${API}/api/sessions/start`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ booking_id: bookingId, username }),
      });
      if (r.ok) {
        const d = await r.json();
        loadTpBookings();
        onJoinSession?.({ ...d.session, booking_id: bookingId }, 'therapist');
      } else {
        const d = await r.json().catch(() => ({}));
        alert(d.error || 'Failed to start session');
      }
    } catch (e) { alert('Connection error'); }
  };

  useEffect(() => {
    if (isTherapistPortal && tpView === 'history' && tpHistory.length === 0) {
      loadTpHistory();
    }
    if (isTherapistPortal && tpView === 'bookings' && tpBookings.length === 0) {
      loadTpBookings();
    }
  }, [tpView, isTherapistPortal]);

  const handleTpDateChange = (date) => {
    setTpScheduleDate(date);
    loadTpSchedule(date);
  };

  const loadProfile = async (id) => {
    setProfileLoading(true);
    setView('profile');
    try {
      const [tR, rR] = await Promise.all([
        fetch(`${API}/api/therapists/${id}`),
        fetch(`${API}/api/therapists/${id}/reviews?limit=10`),
      ]);
      if (tR.ok) setSelectedTherapist(await tR.json().then(d => d.therapist));
      if (rR.ok) { const rd = await rR.json(); setReviews(rd.reviews || []); setReviewsDist(rd.distribution || {}); }
    } catch (e) { console.error(e); }
    finally { setProfileLoading(false); }
  };

  const loadAvailability = async (therapistId, date) => {
    try {
      const r = await fetch(`${API}/api/therapists/${therapistId}/availability?date=${date}`);
      if (r.ok) { const d = await r.json(); setAvailability(d.available_slots || []); }
    } catch (e) { console.error(e); }
  };

  const handleDateSelect = (date) => {
    setSelectedDate(date);
    setSelectedSlot(null);
    if (selectedTherapist) loadAvailability(selectedTherapist.id, date);
  };

  const handleBook = async () => {
    if (!selectedSlot || !selectedDate || !selectedTherapist) return;
    setBookingLoading(true);
    try {
      const r = await fetch(`${API}/api/therapists/${selectedTherapist.id}/book`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username, patient_name: username, session_type: bookingType,
          date: selectedDate, start_time: selectedSlot.start, notes: bookingNotes,
        }),
      });
      const d = await r.json();
      if (r.ok) { setBookingSuccess(d.booking); }
      else { alert(d.error || 'Booking failed'); }
    } catch (e) { alert('Connection error'); }
    finally { setBookingLoading(false); }
  };

  const loadAppointments = async () => {
    setAppointmentsLoading(true);
    try {
      const r = await fetch(`${API}/api/therapists/bookings/${username}`);
      if (r.ok) { const d = await r.json(); setAppointments(d.bookings || []); }
    } catch (e) { console.error(e); }
    finally { setAppointmentsLoading(false); }
  };

  const cancelBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) return;
    try {
      const r = await fetch(`${API}/api/therapists/bookings/${bookingId}/cancel`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username }),
      });
      if (r.ok) loadAppointments();
    } catch (e) { console.error(e); }
  };

  const submitReview = async () => {
    if (!reviewRating || !reviewContent.trim()) { setReviewError('Rating and review content are required'); return; }
    setReviewSubmitting(true); setReviewError('');
    try {
      const r = await fetch(`${API}/api/therapists/${selectedTherapist.id}/reviews`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, rating: reviewRating, title: reviewTitle, content: reviewContent, is_anonymous: reviewAnonymous }),
      });
      const d = await r.json();
      if (r.ok) { setShowReviewForm(false); setReviewRating(0); setReviewTitle(''); setReviewContent(''); loadProfile(selectedTherapist.id); }
      else { setReviewError(d.error || 'Failed to submit review'); }
    } catch (e) { setReviewError('Connection error'); }
    finally { setReviewSubmitting(false); }
  };

  // ══ DATE HELPERS ═══════════════════════════════════════════════════════════
  const getNext14Days = () => {
    const days = [];
    for (let i = 1; i <= 14; i++) {
      const d = new Date(); d.setDate(d.getDate() + i);
      days.push({
        dateStr: d.toISOString().split('T')[0],
        day: d.toLocaleDateString('en-US', { weekday: 'short' }),
        date: d.getDate(),
        month: d.toLocaleDateString('en-US', { month: 'short' }),
      });
    }
    return days;
  };
  const next14 = useMemo(() => getNext14Days(), []);

  // ══ RENDER: TOP BAR ════════════════════════════════════════════════════════
  const TopBar = () => (
    <div className="tc-topbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <button onClick={() => view === 'directory' ? onNavigate('dashboard') : (setView('directory'), setBookingSuccess(null))}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: dt.muted, fontSize: 18 }}>
          ←
        </button>
        <div>
          <div style={{ fontSize: 16, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, letterSpacing: '-.3px' }}>
            🩺 TherapistConnect
          </div>
          <div style={{ fontSize: 11, color: dt.muted }}>
            {view === 'directory' ? 'Find your ideal therapist' : view === 'profile' ? selectedTherapist?.full_name || '' : view === 'appointments' ? 'Your appointments' : 'Book a session'}
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button className="tc-btn-ghost" onClick={() => { setView('appointments'); loadAppointments(); }}>
          📅 My Appointments
        </button>
        <button className="tc-btn-ghost" onClick={() => { setView('history'); loadUserHistory(); }}>
          📜 History
        </button>
        <button className="tc-btn-ghost" onClick={() => onNavigate('dashboard')}>Dashboard</button>
      </div>
    </div>
  );

  // ══ RENDER: DIRECTORY ══════════════════════════════════════════════════════
  const DirectoryView = () => (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 20px' }}>
      {/* Hero stats */}
      {stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 28, animation: 'tc-up .5s ease both' }}>
          {[
            { label: 'Therapists', value: stats.verified_therapists, icon: '🩺' },
            { label: 'Sessions Done', value: stats.total_sessions_completed, icon: '✅' },
            { label: 'Reviews', value: stats.total_reviews, icon: '⭐' },
          ].map((s, i) => (
            <div key={i} className="tc-card" style={{ padding: '16px 20px', textAlign: 'center', animationDelay: `${i * .08}s` }}>
              <div style={{ fontSize: 24, marginBottom: 4 }}>{s.icon}</div>
              <div style={{ fontSize: 22, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.accent }}>{s.value}</div>
              <div style={{ fontSize: 11, color: dt.muted, fontWeight: 600 }}>{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* ── Quick Match CTA ── */}
      <div className="tc-card" style={{ padding: '20px 24px', marginBottom: 16, background: isDark ? 'linear-gradient(135deg, rgba(0,229,160,.06), rgba(61,158,255,.04))' : 'linear-gradient(135deg, rgba(0,229,160,.06), rgba(61,158,255,.03))', border: `1.5px solid ${isDark ? 'rgba(0,229,160,.12)' : 'rgba(0,229,160,.15)'}` }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, marginBottom: 4 }}>Not sure where to start?</div>
            <div style={{ fontSize: 13, color: dt.muted }}>Answer 3 quick questions and we'll match you with the right therapist</div>
          </div>
          <button className="tc-btn-primary" style={{ padding: '12px 24px', fontSize: 14 }}
            onClick={() => { setShowQuickMatch(true); setQmStep(1); setQmAnswers({ struggles: [], gender: '', budget: '' }); setQmResults([]); }}>
            ✨ Find my therapist
          </button>
        </div>
      </div>

      {/* ── Smart Search + Filters ── */}
      <div className="tc-card" style={{ padding: '20px 24px', marginBottom: 24 }}>
        {/* Search bar */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <input className="tc-input" placeholder="Search therapists by name, specialty, city..." value={searchQuery}
              onChange={e => { setSearchQuery(e.target.value); setPage(1); }}
              style={{ width: '100%', paddingLeft: 38 }} />
            <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 15, opacity: .4 }}>🔍</span>
          </div>
          <button className="tc-btn-ghost" onClick={() => setFiltersExpanded(!filtersExpanded)}
            style={{ padding: '10px 16px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
            {filtersExpanded ? '✕ Hide' : '⚙ Filters'}
            {(filterSpecialty || filterSessionType !== '' || maxPrice || filterCity) && (
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: dt.accentRaw }} />
            )}
          </button>
        </div>

        {/* Sort chips */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: filtersExpanded ? 14 : 0 }}>
          {[
            { value: 'rating', label: '⭐ Top rated' },
            { value: 'experience', label: '🎓 Most experienced' },
            { value: 'price_asc', label: '💰 Price: Low→High' },
            { value: 'price_desc', label: '💎 Price: High→Low' },
          ].map(s => (
            <button key={s.value} onClick={() => setSortBy(s.value)}
              style={{ padding: '6px 14px', borderRadius: 50, fontSize: 11, fontWeight: 700, cursor: 'pointer', border: `1.5px solid ${sortBy === s.value ? dt.accentRaw + '50' : 'var(--hs-border)'}`, background: sortBy === s.value ? dt.accentSoft : 'transparent', color: sortBy === s.value ? dt.accentRaw : dt.muted, fontFamily: dt.fontBody, transition: 'all .2s' }}>
              {s.label}
            </button>
          ))}

          {/* Session type chips */}
          {['', 'online'].map(t => (
            <button key={t || 'all'} onClick={() => { setFilterSessionType(t); setPage(1); }}
              style={{ padding: '6px 14px', borderRadius: 50, fontSize: 11, fontWeight: 700, cursor: 'pointer', border: `1.5px solid ${filterSessionType === t ? dt.blueRaw + '50' : 'var(--hs-border)'}`, background: filterSessionType === t ? (isDark ? 'rgba(61,158,255,.1)' : 'rgba(61,158,255,.06)') : 'transparent', color: filterSessionType === t ? dt.blueRaw : dt.muted, fontFamily: dt.fontBody, transition: 'all .2s' }}>
              {t === '' ? '🌐 All' : '📹 Online'}
            </button>
          ))}
        </div>

        {/* Expanded filters */}
        {filtersExpanded && (
          <div style={{ animation: 'tc-up .3s ease both' }}>
            {/* Specialty chips */}
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: dt.muted, marginBottom: 8 }}>SPECIALTIES</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {SPECIALTIES.map(s => {
                  const isSelected = selectedSpecialties.includes(s.id) || filterSpecialty === s.id;
                  return (
                    <button key={s.id} onClick={() => { toggleFilterSpecialty(s.id); }}
                      style={{ padding: '5px 12px', borderRadius: 50, fontSize: 11, fontWeight: 600, cursor: 'pointer', border: `1.5px solid ${isSelected ? dt.accentRaw + '50' : 'var(--hs-border)'}`, background: isSelected ? dt.accentSoft : 'transparent', color: isSelected ? dt.accentRaw : dt.muted, fontFamily: dt.fontBody, transition: 'all .2s', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ fontSize: 13 }}>{s.emoji}</span> {s.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Price + City row */}
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <div style={{ flex: '1 1 200px' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: dt.muted, marginBottom: 6 }}>MAX PRICE: ₹{maxPrice || 'Any'}</div>
                <input type="range" min="500" max="5000" step="100" value={maxPrice || 5000}
                  onChange={e => { setMaxPrice(e.target.value === '5000' ? '' : e.target.value); setPage(1); }}
                  style={{ width: '100%', accentColor: dt.accentRaw }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: dt.muted }}><span>₹500</span><span>₹5000+</span></div>
              </div>
              <div style={{ flex: '0 1 180px' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: dt.muted, marginBottom: 6 }}>CITY</div>
                <input className="tc-input" placeholder="Any city" value={filterCity}
                  onChange={e => { setFilterCity(e.target.value); setPage(1); }}
                  style={{ fontSize: 12, padding: '8px 12px' }} />
              </div>
              <button className="tc-btn-ghost" style={{ fontSize: 11, padding: '8px 14px' }}
                onClick={() => { setSearchQuery(''); setFilterSpecialty(''); setFilterSessionType(''); setFilterCity(''); setMaxPrice(''); setSortBy('rating'); setSelectedSpecialties([]); setPage(1); }}>
                ✕ Clear all
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Quick Match Modal ── */}
      {showQuickMatch && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 500, background: 'rgba(0,0,0,.6)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
          onClick={e => e.target === e.currentTarget && setShowQuickMatch(false)}>
          <div className="tc-card" style={{ maxWidth: 520, width: '100%', padding: '32px 28px', animation: 'tc-pop .4s ease both' }}>
            {/* Step indicators */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 24 }}>
              {[1,2,3].map(n => (
                <div key={n} style={{ width: 40, height: 4, borderRadius: 2, background: qmStep >= n ? dt.accentRaw : 'var(--hs-border)', transition: 'background .3s' }} />
              ))}
            </div>

            {qmStep === 1 && (
              <div style={{ animation: 'tc-up .3s ease both' }}>
                <h3 style={{ fontSize: 18, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, marginBottom: 6, textAlign: 'center' }}>What are you struggling with?</h3>
                <p style={{ fontSize: 13, color: dt.muted, textAlign: 'center', marginBottom: 20 }}>Select all that apply</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginBottom: 24 }}>
                  {SPECIALTIES.slice(0, 12).map(s => {
                    const sel = qmAnswers.struggles.includes(s.id);
                    return (
                      <button key={s.id} onClick={() => setQmAnswers(p => ({ ...p, struggles: sel ? p.struggles.filter(x => x !== s.id) : [...p.struggles, s.id] }))}
                        style={{ padding: '8px 16px', borderRadius: 50, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: `1.5px solid ${sel ? dt.accentRaw + '50' : 'var(--hs-border)'}`, background: sel ? dt.accentSoft : 'transparent', color: sel ? dt.accentRaw : dt.mutedHi, fontFamily: dt.fontBody, transition: 'all .15s', display: 'flex', alignItems: 'center', gap: 5 }}>
                        <span style={{ fontSize: 14 }}>{s.emoji}</span> {s.label}
                      </button>
                    );
                  })}
                </div>
                <button className="tc-btn-primary" style={{ width: '100%' }} disabled={qmAnswers.struggles.length === 0}
                  onClick={() => setQmStep(2)}>Continue</button>
              </div>
            )}
            {qmStep === 2 && (
              <div style={{ animation: 'tc-up .3s ease both' }}>
                <h3 style={{ fontSize: 18, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, marginBottom: 6, textAlign: 'center' }}>Preferred therapist gender?</h3>
                <p style={{ fontSize: 13, color: dt.muted, textAlign: 'center', marginBottom: 20 }}>This is optional</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 24 }}>
                  {[{ v: '', l: 'No preference' }, { v: 'female', l: 'Female' }, { v: 'male', l: 'Male' }].map(g => (
                    <button key={g.v} onClick={() => setQmAnswers(p => ({ ...p, gender: g.v }))}
                      style={{ padding: '14px 20px', borderRadius: 14, border: `1.5px solid ${qmAnswers.gender === g.v ? dt.accentRaw + '50' : 'var(--hs-border)'}`, background: qmAnswers.gender === g.v ? dt.accentSoft : 'transparent', color: qmAnswers.gender === g.v ? dt.accentRaw : dt.text, fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: dt.fontBody, textAlign: 'left', transition: 'all .15s' }}>
                      {g.l}
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button className="tc-btn-ghost" style={{ flex: 1 }} onClick={() => setQmStep(1)}>← Back</button>
                  <button className="tc-btn-primary" style={{ flex: 2 }} onClick={() => setQmStep(3)}>Continue</button>
                </div>
              </div>
            )}
            {qmStep === 3 && (
              <div style={{ animation: 'tc-up .3s ease both' }}>
                <h3 style={{ fontSize: 18, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, marginBottom: 6, textAlign: 'center' }}>What's your budget per session?</h3>
                <p style={{ fontSize: 13, color: dt.muted, textAlign: 'center', marginBottom: 20 }}>We'll find therapists within your range</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 24 }}>
                  {[{ v: '1000', l: 'Under ₹1,000' }, { v: '2000', l: 'Under ₹2,000' }, { v: '3000', l: 'Under ₹3,000' }, { v: '', l: 'No budget limit' }].map(b => (
                    <button key={b.v} onClick={() => setQmAnswers(p => ({ ...p, budget: b.v }))}
                      style={{ padding: '14px 20px', borderRadius: 14, border: `1.5px solid ${qmAnswers.budget === b.v ? dt.accentRaw + '50' : 'var(--hs-border)'}`, background: qmAnswers.budget === b.v ? dt.accentSoft : 'transparent', color: qmAnswers.budget === b.v ? dt.accentRaw : dt.text, fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: dt.fontBody, textAlign: 'left', transition: 'all .15s' }}>
                      {b.l}
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button className="tc-btn-ghost" style={{ flex: 1 }} onClick={() => setQmStep(2)}>← Back</button>
                  <button className="tc-btn-primary" style={{ flex: 2 }} onClick={runQuickMatch} disabled={qmLoading}>
                    {qmLoading ? 'Finding matches...' : '✨ Find my matches'}
                  </button>
                </div>
              </div>
            )}
            {qmStep === 4 && (
              <div style={{ animation: 'tc-up .3s ease both' }}>
                <h3 style={{ fontSize: 18, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, marginBottom: 6, textAlign: 'center' }}>Your top matches</h3>
                <p style={{ fontSize: 13, color: dt.muted, textAlign: 'center', marginBottom: 20 }}>Based on your needs</p>
                {qmResults.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 20, color: dt.muted, fontSize: 13 }}>No matches found. Try broadening your criteria.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
                    {qmResults.map((t, i) => (
                      <div key={i} style={{ padding: '14px 16px', borderRadius: 14, border: `1px solid var(--hs-border)`, background: dt.card, cursor: 'pointer', transition: 'border-color .2s' }}
                        onClick={() => { setShowQuickMatch(false); loadProfile(t.id); }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div style={{ width: 40, height: 40, borderRadius: '50%', background: dt.accentSoft, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 700, color: dt.accentRaw }}>{(t.full_name || '')[0]}</div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 14, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text }}>{t.full_name}</div>
                            <div style={{ fontSize: 11, color: dt.muted }}>{t.title}</div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: 13, fontWeight: 800, color: dt.accentRaw }}>⭐ {t.avg_rating?.toFixed(1)}</div>
                            <div style={{ fontSize: 11, color: dt.muted }}>₹{t.price_per_session}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <button className="tc-btn-ghost" style={{ width: '100%' }} onClick={() => setShowQuickMatch(false)}>Browse all therapists</button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Therapist Grid */}
      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
          {[1,2,3,4,5,6].map(i => (
            <div key={i} className="tc-card" style={{ height: 280 }}>
              <div className="tc-skel" style={{ height: 50, width: 50, borderRadius: '50%', marginBottom: 14 }} />
              <div className="tc-skel" style={{ height: 18, width: '60%', marginBottom: 8 }} />
              <div className="tc-skel" style={{ height: 14, width: '80%', marginBottom: 16 }} />
              <div className="tc-skel" style={{ height: 60, width: '100%' }} />
            </div>
          ))}
        </div>
      ) : therapists.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 60, color: dt.muted }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🔍</div>
          <div style={{ fontSize: 16, fontWeight: 700 }}>No therapists found</div>
          <div style={{ fontSize: 13, marginTop: 6 }}>Try adjusting your filters</div>
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
            {therapists.map((t, i) => (
              <div key={t.id} className="tc-card" style={{ cursor: 'pointer', animationDelay: `${i * .06}s` }}
                onClick={() => loadProfile(t.id)}>
                <div style={{ display: 'flex', gap: 14, marginBottom: 14 }}>
                  <div style={{
                    width: 56, height: 56, borderRadius: '50%', flexShrink: 0,
                    background: `linear-gradient(135deg, ${dt.accentRaw}30, ${dt.blueRaw}30)`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 24, border: `2px solid ${dt.accentRaw}30`,
                  }}>
                    {t.profile_image ? <img src={t.profile_image} alt="" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} /> : '🩺'}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <div style={{ fontSize: 15, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text }}>{t.full_name}</div>
                      {t.is_verified && <span className="tc-verified">✓ Verified</span>}
                    </div>
                    <div style={{ fontSize: 12, color: dt.muted, marginTop: 2 }}>{t.title}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                      <StarRating rating={Math.round(t.avg_rating)} size={13} />
                      <span style={{ fontSize: 12, fontWeight: 700, color: dt.goldRaw }}>{t.avg_rating}</span>
                      <span style={{ fontSize: 11, color: dt.muted }}>({t.total_reviews})</span>
                    </div>
                  </div>
                </div>

                <div style={{ fontSize: 13, color: dt.mutedHi, lineHeight: 1.6, marginBottom: 14,
                  display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {t.bio}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
                  {t.specialties?.slice(0, 4).map(s => {
                    const spec = SPECIALTIES.find(sp => sp.id === s);
                    return <span key={s} className="tc-chip" style={{ fontSize: 11 }}>{spec?.emoji} {spec?.label || s}</span>;
                  })}
                  {t.specialties?.length > 4 && <span className="tc-chip tc-chip-outline" style={{ fontSize: 11 }}>+{t.specialties.length - 4}</span>}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTop: `1px solid ${isDark ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.06)'}` }}>
                  <div>
                    <span style={{ fontSize: 18, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.accent }}>₹{t.price_per_session}</span>
                    <span style={{ fontSize: 11, color: dt.muted, marginLeft: 4 }}>/ session</span>
                  </div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    {(t.session_types === 'online' || t.session_types === 'both') &&
                      <span style={{ fontSize: 10, padding: '3px 8px', borderRadius: 6, background: `${dt.blueRaw}15`, color: dt.blueRaw, fontWeight: 700 }}>📹 Online</span>}
                  </div>
                </div>

                {t.location?.city && (
                  <div style={{ fontSize: 11, color: dt.muted, marginTop: 8 }}>📍 {t.location.city}, {t.location.state}</div>
                )}
              </div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 28 }}>
              <button className="tc-btn-ghost" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>← Prev</button>
              <span style={{ display: 'flex', alignItems: 'center', fontSize: 13, fontWeight: 700, color: dt.muted }}>
                Page {page} of {totalPages}
              </span>
              <button className="tc-btn-ghost" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next →</button>
            </div>
          )}
        </>
      )}
    </div>
  );

  // ══ RENDER: PROFILE + BOOKING ══════════════════════════════════════════════
  const ProfileView = () => {
    const t = selectedTherapist;
    if (profileLoading || !t) return (
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '40px 20px', textAlign: 'center' }}>
        <div style={{ width: 40, height: 40, border: '3px solid var(--hs-accent)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'tc-spin .8s linear infinite', margin: '0 auto' }} />
      </div>
    );

    return (
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '24px 20px' }}>
        {/* Profile Header */}
        <div className="tc-card" style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
            <div style={{
              width: 90, height: 90, borderRadius: '50%', flexShrink: 0,
              background: `linear-gradient(135deg, ${dt.accentRaw}30, ${dt.blueRaw}30)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36,
              border: `3px solid ${dt.accentRaw}40`,
            }}>
              {t.profile_image ? <img src={t.profile_image} alt="" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} /> : '🩺'}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 4 }}>
                <h2 style={{ fontSize: 22, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, margin: 0 }}>{t.full_name}</h2>
                {t.is_verified && <span className="tc-verified">✓ Verified Professional</span>}
              </div>
              <div style={{ fontSize: 14, color: dt.mutedHi, marginBottom: 6 }}>{t.title}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <StarRating rating={Math.round(t.avg_rating)} size={16} />
                <span style={{ fontSize: 14, fontWeight: 800, color: dt.goldRaw }}>{t.avg_rating}</span>
                <span style={{ fontSize: 13, color: dt.muted }}>({t.total_reviews} reviews)</span>
                <span style={{ fontSize: 13, color: dt.muted }}>• {t.total_sessions} sessions</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <span style={{ fontSize: 12, color: dt.muted }}>🎓 {t.education}</span>
                <span style={{ fontSize: 12, color: dt.muted }}>• {t.years_experience} yrs exp</span>
                {t.location?.city && <span style={{ fontSize: 12, color: dt.muted }}>• 📍 {t.location.city}, {t.location.state}</span>}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 28, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.accent }}>₹{t.price_per_session}</div>
              <div style={{ fontSize: 12, color: dt.muted }}>per {t.session_duration} min session</div>
              {t.accepts_insurance && <div style={{ fontSize: 11, color: dt.tealRaw, marginTop: 6, fontWeight: 700 }}>🛡️ Insurance accepted</div>}
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 20, alignItems: 'start' }}>
          {/* Left column — details */}
          <div>
            {/* Bio */}
            <div className="tc-card" style={{ marginBottom: 16 }}>
              <h3 style={{ fontSize: 15, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, marginBottom: 10 }}>About</h3>
              <p style={{ fontSize: 14, color: dt.mutedHi, lineHeight: 1.8, margin: 0 }}>{t.bio}</p>
            </div>

            {/* Specialties + Approaches */}
            <div className="tc-card" style={{ marginBottom: 16 }}>
              <h3 style={{ fontSize: 15, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, marginBottom: 10 }}>Specialties</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                {t.specialties?.map(s => {
                  const spec = SPECIALTIES.find(sp => sp.id === s);
                  return <span key={s} className="tc-chip">{spec?.emoji} {spec?.label || s}</span>;
                })}
              </div>
              <h3 style={{ fontSize: 15, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, marginBottom: 10 }}>Therapeutic Approaches</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                {t.approaches?.map(a => <span key={a} className="tc-chip tc-chip-outline">{APPROACHES_MAP[a] || a}</span>)}
              </div>
              <h3 style={{ fontSize: 15, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, marginBottom: 10 }}>Languages</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {t.languages?.map(l => <span key={l} className="tc-chip tc-chip-outline">🗣️ {l}</span>)}
              </div>
            </div>

            {/* Reviews */}
            <div className="tc-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ fontSize: 15, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, margin: 0 }}>Reviews ({t.total_reviews})</h3>
                <button className="tc-btn-ghost" onClick={() => setShowReviewForm(!showReviewForm)}>
                  ✍️ Write Review
                </button>
              </div>

              {/* Review Form */}
              {showReviewForm && (
                <div style={{ padding: 20, background: isDark ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.02)', borderRadius: 14, marginBottom: 16, border: `1px solid ${isDark ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.06)'}` }}>
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: dt.muted, marginBottom: 6 }}>Your Rating</div>
                    <StarRating rating={reviewRating} size={24} interactive onChange={setReviewRating} />
                  </div>
                  <input className="tc-input" placeholder="Review title (optional)" value={reviewTitle}
                    onChange={e => setReviewTitle(e.target.value)} style={{ marginBottom: 10 }} />
                  <textarea className="tc-input" placeholder="Share your experience..." value={reviewContent}
                    onChange={e => setReviewContent(e.target.value)}
                    style={{ minHeight: 100, resize: 'vertical', marginBottom: 10 }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: dt.muted, cursor: 'pointer' }}>
                      <input type="checkbox" checked={reviewAnonymous} onChange={e => setReviewAnonymous(e.target.checked)} />
                      Post anonymously
                    </label>
                    <button className="tc-btn-primary" onClick={submitReview} disabled={reviewSubmitting}>
                      {reviewSubmitting ? 'Submitting...' : 'Submit Review'}
                    </button>
                  </div>
                  {reviewError && <div style={{ color: dt.roseRaw, fontSize: 12, marginTop: 8 }}>⚠️ {reviewError}</div>}
                </div>
              )}

              {/* Review List */}
              {reviews.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 30, color: dt.muted, fontSize: 13 }}>No reviews yet</div>
              ) : reviews.map((r, i) => (
                <div key={r.id} style={{ padding: '14px 0', borderBottom: i < reviews.length - 1 ? `1px solid ${isDark ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.05)'}` : 'none',
                  animation: `tc-up .4s ease ${i * .05}s both` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <StarRating rating={r.rating} size={13} />
                      {r.title && <span style={{ fontSize: 13, fontWeight: 700, color: dt.text }}>{r.title}</span>}
                    </div>
                    <span style={{ fontSize: 11, color: dt.muted }}>{new Date(r.created_at).toLocaleDateString()}</span>
                  </div>
                  <p style={{ fontSize: 13, color: dt.mutedHi, lineHeight: 1.7, margin: '0 0 4px' }}>{r.content}</p>
                  <span style={{ fontSize: 11, color: dt.muted }}>— {r.reviewer}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right column — Booking */}
          <div style={{ position: 'sticky', top: 84 }}>
            <div className="tc-card" style={{ background: isDark ? 'rgba(0,229,160,.03)' : 'rgba(0,158,109,.03)', border: `1.5px solid ${isDark ? 'rgba(0,229,160,.12)' : 'rgba(0,158,109,.12)'}` }}>
              <h3 style={{ fontSize: 16, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, marginBottom: 16 }}>📅 Book a Session</h3>

              {bookingSuccess ? (
                <div style={{ textAlign: 'center', padding: 20 }}>
                  <div style={{ fontSize: 48, marginBottom: 12, animation: 'tc-pop .5s ease both' }}>✅</div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: dt.accent, marginBottom: 8 }}>Booking Confirmed!</div>
                  <div style={{ fontSize: 13, color: dt.muted, marginBottom: 4 }}>ID: {bookingSuccess.booking_id}</div>
                  <div style={{ fontSize: 13, color: dt.mutedHi }}>{bookingSuccess.date} at {bookingSuccess.start_time}</div>
                  {bookingSuccess.meeting_link && (
                    <div style={{ fontSize: 12, color: dt.blueRaw, marginTop: 8, wordBreak: 'break-all' }}>🔗 {bookingSuccess.meeting_link}</div>
                  )}
                  <button className="tc-btn-primary" style={{ marginTop: 16, width: '100%' }}
                    onClick={() => onJoinSession?.(bookingSuccess, 'patient')}>
                    📹 Join session now
                  </button>
                  <button className="tc-btn-ghost" style={{ marginTop: 8, width: '100%' }}
                    onClick={() => { setView('appointments'); loadAppointments(); setBookingSuccess(null); }}>
                    View My Appointments
                  </button>
                </div>
              ) : (
                <>
                  {/* Session Type */}
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: dt.muted, marginBottom: 8 }}>Session Type</div>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <button className={`tc-chip-outline active`}
                          style={{ flex: 1, padding: '10px', justifyContent: 'center', cursor: 'default', borderRadius: 12, fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, border: `1.5px solid ${dt.accentRaw}60`, background: isDark ? 'rgba(0,229,160,.08)' : 'rgba(0,158,109,.06)', color: dt.accentRaw }}>
                          📹 Online Video
                        </button>
                    </div>
                  </div>

                  {/* Date Picker */}
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: dt.muted, marginBottom: 8 }}>Select Date</div>
                    <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 6 }}>
                      {next14.map(d => (
                        <button key={d.dateStr} onClick={() => handleDateSelect(d.dateStr)}
                          style={{
                            minWidth: 56, padding: '10px 6px', borderRadius: 12, border: `1.5px solid ${selectedDate === d.dateStr ? dt.accentRaw + '60' : isDark ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.06)'}`,
                            background: selectedDate === d.dateStr ? (isDark ? 'rgba(0,229,160,.1)' : 'rgba(0,158,109,.06)') : 'transparent',
                            cursor: 'pointer', textAlign: 'center', flexShrink: 0, transition: 'all .2s',
                          }}>
                          <div style={{ fontSize: 10, fontWeight: 700, color: selectedDate === d.dateStr ? dt.accentRaw : dt.muted }}>{d.day}</div>
                          <div style={{ fontSize: 18, fontWeight: 800, fontFamily: dt.fontDisplay, color: selectedDate === d.dateStr ? dt.accentRaw : dt.text }}>{d.date}</div>
                          <div style={{ fontSize: 9, color: dt.muted }}>{d.month}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Time Slots */}
                  {selectedDate && (
                    <div style={{ marginBottom: 16 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: dt.muted, marginBottom: 8 }}>Available Times</div>
                      {availability.length === 0 ? (
                        <div style={{ fontSize: 13, color: dt.muted, textAlign: 'center', padding: 16 }}>No slots available on this date</div>
                      ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                          {availability.map((slot, i) => (
                            <button key={i} onClick={() => setSelectedSlot(slot)}
                              style={{
                                padding: '10px 8px', borderRadius: 10, fontSize: 13, fontWeight: 600,
                                border: `1.5px solid ${selectedSlot?.start === slot.start ? dt.accentRaw + '60' : isDark ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.06)'}`,
                                background: selectedSlot?.start === slot.start ? (isDark ? 'rgba(0,229,160,.1)' : 'rgba(0,158,109,.06)') : 'transparent',
                                color: selectedSlot?.start === slot.start ? dt.accentRaw : dt.mutedHi,
                                cursor: 'pointer', transition: 'all .2s', fontFamily: dt.fontMono,
                              }}>
                              {slot.start}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Notes */}
                  <textarea className="tc-input" placeholder="Any notes for the therapist (optional)..."
                    value={bookingNotes} onChange={e => setBookingNotes(e.target.value)}
                    style={{ minHeight: 60, resize: 'vertical', marginBottom: 16, fontSize: 13 }} />

                  {/* Confirm */}
                  <button className="tc-btn-primary" style={{ width: '100%', padding: 14, fontSize: 15 }}
                    disabled={!selectedSlot || !selectedDate || bookingLoading}
                    onClick={handleBook}>
                    {bookingLoading ? '⏳ Booking...' : `Book for ₹${t.price_per_session}`}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ══ RENDER: APPOINTMENTS ═══════════════════════════════════════════════════
  const AppointmentsView = () => (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '24px 20px' }}>
      <h2 style={{ fontSize: 20, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, marginBottom: 20 }}>📅 Your Appointments</h2>
      {appointmentsLoading ? (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <div style={{ width: 32, height: 32, border: '3px solid var(--hs-accent)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'tc-spin .8s linear infinite', margin: '0 auto' }} />
        </div>
      ) : appointments.length === 0 ? (
        <div className="tc-card" style={{ textAlign: 'center', padding: 40 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>📋</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: dt.text }}>No appointments yet</div>
          <div style={{ fontSize: 13, color: dt.muted, marginTop: 6 }}>Browse therapists to book your first session</div>
          <button className="tc-btn-primary" style={{ marginTop: 16 }} onClick={() => setView('directory')}>
            Find a Therapist
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {appointments.map((b, i) => {
            const isPast = new Date(b.date) < new Date();
            const statusColors = {
              confirmed: { bg: `${dt.accentRaw}15`, color: dt.accentRaw, label: '✅ Confirmed' },
              pending: { bg: `${dt.goldRaw}15`, color: dt.goldRaw, label: '⏳ Pending' },
              completed: { bg: `${dt.blueRaw}15`, color: dt.blueRaw, label: '✓ Completed' },
              cancelled: { bg: `${dt.roseRaw}15`, color: dt.roseRaw, label: '✕ Cancelled' },
              no_show: { bg: `${dt.roseRaw}15`, color: dt.roseRaw, label: '⊘ No Show' },
            };
            const s = statusColors[b.status] || statusColors.pending;

            return (
              <div key={b.id} className="tc-card" style={{ animationDelay: `${i * .06}s` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text }}>{b.therapist_name}</div>
                    <div style={{ fontSize: 12, color: dt.muted }}>{b.therapist_title}</div>
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 50, background: s.bg, color: s.color }}>{s.label}</span>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginTop: 12, fontSize: 13, color: dt.mutedHi }}>
                  <span>📅 {new Date(b.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                  <span style={{ fontFamily: dt.fontMono }}>🕐 {b.start_time} – {b.end_time}</span>
                  <span>📹 Online</span>
                  <span style={{ fontWeight: 700, color: dt.accent }}>₹{b.price}</span>
                </div>

                {b.meeting_link && b.status === 'confirmed' && !isPast && (
                  <div style={{ marginTop: 10, padding: '10px 14px', background: `${dt.blueRaw}10`, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 12, color: dt.blueRaw }}>🔗 Online session ready</span>
                    <button className="tc-btn-primary" style={{ padding: '8px 16px', fontSize: 12, background: `linear-gradient(135deg, ${dt.blueRaw}, #2d7acc)` }}
                      onClick={() => onJoinSession?.(b, 'patient')}>
                      📹 Join session
                    </button>
                  </div>
                )}

                {b.notes && <div style={{ marginTop: 8, fontSize: 12, color: dt.muted, fontStyle: 'italic' }}>Notes: {b.notes}</div>}

                <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                  {b.status === 'confirmed' && !isPast && (
                    <button className="tc-btn-ghost" style={{ fontSize: 12, color: dt.roseRaw, borderColor: `${dt.roseRaw}30` }}
                      onClick={() => cancelBooking(b.booking_id)}>
                      Cancel Appointment
                    </button>
                  )}
                  {b.status === 'completed' && (
                    <button className="tc-btn-ghost" style={{ fontSize: 12 }}
                      onClick={() => { loadProfile(b.therapist_id); setShowReviewForm(true); }}>
                      ✍️ Write Review
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  // ══ USER SESSION HISTORY VIEW ═════════════════════════════════════════════
  const UserHistoryView = () => (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '24px 20px' }}>
      <h2 style={{ fontSize: 20, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, marginBottom: 20 }}>📜 Session history</h2>
      {userHistoryLoading ? (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <div style={{ width: 32, height: 32, border: '3px solid var(--hs-accent)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'tc-spin .8s linear infinite', margin: '0 auto' }} />
        </div>
      ) : userHistory.length === 0 ? (
        <div className="tc-card" style={{ textAlign: 'center', padding: 40 }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>📜</div>
          <div style={{ fontSize: 15, fontWeight: 700, color: dt.text }}>No session history yet</div>
          <div style={{ fontSize: 13, color: dt.muted, marginTop: 6 }}>Your completed sessions and reports will appear here</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {userHistory.map((h, i) => (
            <div key={i} className="tc-card" style={{ animationDelay: `${i * .05}s` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text }}>{h.therapist_name}</div>
                  <div style={{ fontSize: 12, color: dt.muted }}>{h.therapist_title}</div>
                </div>
                <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 50,
                  background: h.status === 'completed' ? `${dt.blueRaw}15` : h.status === 'confirmed' ? `${dt.accentRaw}15` : `${dt.roseRaw}15`,
                  color: h.status === 'completed' ? dt.blueRaw : h.status === 'confirmed' ? dt.accentRaw : dt.roseRaw,
                }}>{h.status}</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 10, fontSize: 13, color: dt.mutedHi }}>
                <span>📅 {h.date}</span>
                <span style={{ fontFamily: dt.fontMono }}>🕐 {h.start_time} – {h.end_time}</span>
                <span>📹 Online</span>
                {h.duration_display && <span>⏱ {h.duration_display}</span>}
                <span style={{ fontWeight: 700, color: dt.accent }}>₹{h.price}</span>
              </div>
              {/* Report section */}
              {h.has_report && h.report ? (
                <div style={{ marginTop: 12, padding: '12px 14px', background: isDark ? 'rgba(255,255,255,.02)' : 'rgba(0,0,0,.02)', borderRadius: 12, border: `1px solid var(--hs-border)` }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: dt.accentRaw, marginBottom: 6 }}>📋 Session report (approved)</div>
                  <p style={{ fontSize: 13, color: dt.mutedHi, lineHeight: 1.6, margin: '0 0 8px' }}>{h.report.summary}</p>
                  {h.report.detected_emotions?.length > 0 && (
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 6 }}>
                      {h.report.detected_emotions.map((e, j) => (
                        <span key={j} style={{ fontSize: 10, padding: '2px 8px', borderRadius: 50, background: `${dt.blueRaw}12`, color: dt.blueRaw }}>{e}</span>
                      ))}
                      <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 50,
                        background: (h.report.risk_level === 'high' || h.report.risk_level === 'critical') ? `${dt.roseRaw}12` : h.report.risk_level === 'moderate' ? `${dt.goldRaw}12` : `${dt.accentRaw}12`,
                        color: (h.report.risk_level === 'high' || h.report.risk_level === 'critical') ? dt.roseRaw : h.report.risk_level === 'moderate' ? dt.goldRaw : dt.accentRaw,
                      }}>Risk: {h.report.risk_level}</span>
                    </div>
                  )}
                  {h.report.recommendations?.length > 0 && (
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: dt.muted, marginBottom: 4 }}>Recommendations</div>
                      {h.report.recommendations.map((r, j) => (
                        <div key={j} style={{ display: 'flex', gap: 6, alignItems: 'flex-start', marginBottom: 3 }}>
                          <span style={{ color: dt.accentRaw, fontSize: 11 }}>•</span>
                          <span style={{ fontSize: 12, color: dt.mutedHi, lineHeight: 1.5 }}>{r}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : h.status === 'completed' && !h.has_report ? (
                <div style={{ marginTop: 10, fontSize: 12, color: dt.muted, fontStyle: 'italic' }}>
                  📋 Report pending — your therapist is reviewing it
                </div>
              ) : null}
              {/* Actions */}
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                {h.status === 'completed' && (
                  <button className="tc-btn-ghost" style={{ fontSize: 11 }}
                    onClick={() => loadProfile(h.therapist_id)}>
                    🔁 Rebook with this therapist
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  // ══ THERAPIST PORTAL VIEWS ═══════════════════════════════════════════════
  // These only render when isTherapistPortal === true

  const TpBookings = () => (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '24px 20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ fontSize: 18, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, margin: 0 }}>📋 My bookings</h2>
        <button className="tc-btn-ghost" style={{ fontSize: 12 }} onClick={loadTpBookings}>Refresh</button>
      </div>
      {tpBookingsLoading ? (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <div style={{ width: 32, height: 32, border: `3px solid ${dt.blueRaw}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'tc-spin .8s linear infinite', margin: '0 auto' }} />
        </div>
      ) : tpBookings.length === 0 ? (
        <div className="tc-card" style={{ textAlign: 'center', padding: 40 }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>📋</div>
          <div style={{ fontSize: 15, fontWeight: 700, color: dt.text }}>No bookings yet</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {tpBookings.map((b, i) => {
            const statusStyle = {
              confirmed: { bg: `${dt.accentRaw}15`, color: dt.accentRaw, label: '✓ Confirmed' },
              pending: { bg: `${dt.goldRaw}15`, color: dt.goldRaw, label: '⏳ Pending' },
              completed: { bg: `${dt.blueRaw}15`, color: dt.blueRaw, label: '✓ Completed' },
              cancelled: { bg: `${dt.roseRaw}15`, color: dt.roseRaw, label: '✕ Cancelled' },
            };
            const ss = statusStyle[b.status] || statusStyle.pending;
            return (
              <div key={i} className="tc-card" style={{ animationDelay: `${i * .04}s` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text }}>{b.patient_name || b.patient_username}</div>
                    <div style={{ fontSize: 12, color: dt.muted }}>@{b.patient_username}</div>
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 50, background: ss.bg, color: ss.color }}>{ss.label}</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 10, fontSize: 13, color: dt.mutedHi }}>
                  <span>📅 {b.date}</span>
                  <span style={{ fontFamily: dt.fontMono }}>🕐 {b.start_time} – {b.end_time}</span>
                  <span>📹 Online</span>
                  <span style={{ fontWeight: 700, color: dt.accent }}>₹{b.price}</span>
                </div>
                {b.notes && <div style={{ marginTop: 6, fontSize: 12, color: dt.muted, fontStyle: 'italic' }}>Patient note: {b.notes}</div>}
                <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                  {b.can_start && (
                    <button className="tc-btn-primary" style={{ padding: '8px 18px', fontSize: 12, background: `linear-gradient(135deg, ${dt.accentRaw}, ${dt.accentDkRaw})` }}
                      onClick={() => startSessionNow(b.booking_id)}>
                      ▶ Start session now
                    </button>
                  )}
                  {b.session_active && (
                    <button className="tc-btn-primary" style={{ padding: '8px 18px', fontSize: 12, background: `linear-gradient(135deg, ${dt.blueRaw}, #2d7acc)` }}
                      onClick={() => onJoinSession?.(b, 'therapist')}>
                      📹 Rejoin session
                    </button>
                  )}
                  <button className="tc-btn-ghost" style={{ fontSize: 12 }}
                    onClick={() => { loadPatientHistory(b.patient_username, b.patient_name); setTpView('patients'); }}>
                    👤 View patient
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const TpPatientDetail = () => (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '24px 20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <button className="tc-btn-ghost" style={{ fontSize: 12 }} onClick={() => setTpPatientDetail(null)}>← Back to patients</button>
        <h2 style={{ fontSize: 18, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, margin: 0 }}>
          Sessions with {tpPatientDetail?.name || tpPatientDetail?.username}
        </h2>
      </div>
      {tpPatientLoading ? (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <div style={{ width: 32, height: 32, border: `3px solid ${dt.blueRaw}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'tc-spin .8s linear infinite', margin: '0 auto' }} />
        </div>
      ) : tpPatientSessions.length === 0 ? (
        <div className="tc-card" style={{ textAlign: 'center', padding: 40 }}>
          <div style={{ fontSize: 13, color: dt.muted }}>No sessions found with this patient</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {tpPatientSessions.map((s, i) => (
            <div key={i} className="tc-card" style={{ animationDelay: `${i * .04}s` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: dt.text }}>{s.date} · {s.start_time}</div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span style={{ fontSize: 11, color: dt.muted }}>{s.duration_display} · {s.messages_count} msgs</span>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 50, background: s.status === 'completed' ? `${dt.accentRaw}15` : `${dt.goldRaw}15`, color: s.status === 'completed' ? dt.accentRaw : dt.goldRaw }}>{s.status}</span>
                </div>
              </div>
              {/* Notes */}
              {s.notes?.length > 0 && (
                <div style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: dt.muted, marginBottom: 4 }}>📝 Your notes</div>
                  {s.notes.map((n, j) => (
                    <div key={j} style={{ fontSize: 12, color: dt.mutedHi, lineHeight: 1.6, padding: '6px 10px', background: isDark ? 'rgba(255,255,255,.02)' : 'rgba(0,0,0,.02)', borderRadius: 8, marginBottom: 4, borderLeft: `3px solid ${dt.blueRaw}30` }}>
                      {n.note}
                      {n.tags?.length > 0 && <span style={{ fontSize: 10, color: dt.muted, marginLeft: 8 }}>[{n.tags.join(', ')}]</span>}
                    </div>
                  ))}
                </div>
              )}
              {/* Report */}
              {s.report && (
                <div style={{ padding: '10px 14px', background: isDark ? 'rgba(255,255,255,.02)' : 'rgba(0,0,0,.02)', borderRadius: 10, border: `1px solid var(--hs-border)` }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: dt.muted, marginBottom: 4 }}>📋 Report ({s.report.status})</div>
                  <p style={{ fontSize: 12, color: dt.mutedHi, lineHeight: 1.6, margin: '0 0 6px' }}>{s.report.therapist_final?.summary}</p>
                  {s.report.therapist_final?.detected_emotions?.length > 0 && (
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      {s.report.therapist_final.detected_emotions.map((e, k) => (
                        <span key={k} style={{ fontSize: 10, padding: '2px 8px', borderRadius: 50, background: `${dt.blueRaw}12`, color: dt.blueRaw }}>{e}</span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const TpHistory = () => (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '24px 20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ fontSize: 18, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, margin: 0 }}>📜 Session history</h2>
        <button className="tc-btn-ghost" style={{ fontSize: 12 }} onClick={loadTpHistory}>Refresh</button>
      </div>
      {tpHistoryLoading ? (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <div style={{ width: 32, height: 32, border: '3px solid var(--hs-blue)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'tc-spin .8s linear infinite', margin: '0 auto' }} />
        </div>
      ) : tpHistory.length === 0 ? (
        <div className="tc-card" style={{ textAlign: 'center', padding: 40 }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>📜</div>
          <div style={{ fontSize: 15, fontWeight: 700, color: dt.text }}>No sessions yet</div>
          <div style={{ fontSize: 13, color: dt.muted, marginTop: 6 }}>Completed sessions will appear here with reports</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {tpHistory.map((s, i) => {
            const rptStatus = s.report_status || 'none';
            const statusMap = {
              pending_review: { bg: dt.goldRaw + '15', color: dt.goldRaw, label: '⏳ Pending review' },
              approved: { bg: dt.accentRaw + '15', color: dt.accentRaw, label: '✓ Approved' },
              none: { bg: isDark ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.03)', color: dt.muted, label: 'No report' },
            };
            const rs = statusMap[rptStatus] || statusMap.none;

            return (
              <div key={i} className="tc-card" style={{ animationDelay: i * .04 + 's' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text }}>{s.patient_name || s.patient_username}</div>
                    <div style={{ fontSize: 12, color: dt.muted }}>{s.date} · {s.duration_display} · 📹 · {s.messages_count} messages · {s.notes_count} notes</div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 50, background: rs.bg, color: rs.color }}>{rs.label}</span>
                    {rptStatus === 'pending_review' && (
                      <button className="tc-btn-primary" style={{ padding: '6px 14px', fontSize: 11 }}
                        onClick={() => onJoinSession?.({ ...s, booking_id: s.booking_id, session_type: s.session_type, price: s.price }, 'therapist')}>
                        Review report
                      </button>
                    )}
                  </div>
                </div>
                {s.report && s.report.therapist_final && (
                  <div style={{ marginTop: 12, padding: '12px 14px', background: isDark ? 'rgba(255,255,255,.02)' : 'rgba(0,0,0,.02)', borderRadius: 10, border: '1px solid var(--hs-border)' }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: dt.muted, marginBottom: 4 }}>Report summary</div>
                    <p style={{ fontSize: 12, color: dt.mutedHi, lineHeight: 1.6, margin: '0 0 8px' }}>{s.report.therapist_final.summary}</p>
                    {s.report.therapist_final.detected_emotions?.length > 0 && (
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {s.report.therapist_final.detected_emotions.map((e, j) => (
                          <span key={j} style={{ fontSize: 10, padding: '2px 8px', borderRadius: 50, background: dt.blueRaw + '12', color: dt.blueRaw }}>{e}</span>
                        ))}
                        <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 50,
                          background: (s.report.therapist_final.risk_level === 'high' || s.report.therapist_final.risk_level === 'critical') ? dt.roseRaw + '12' : s.report.therapist_final.risk_level === 'moderate' ? dt.goldRaw + '12' : dt.accentRaw + '12',
                          color: (s.report.therapist_final.risk_level === 'high' || s.report.therapist_final.risk_level === 'critical') ? dt.roseRaw : s.report.therapist_final.risk_level === 'moderate' ? dt.goldRaw : dt.accentRaw,
                        }}>Risk: {s.report.therapist_final.risk_level}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
  // ════════════════════════════════════════════════════════════════════════

  const TpTopBar = () => (
    <div className="tc-topbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: `linear-gradient(135deg, ${dt.blueRaw}, #2d7acc)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, color: '#fff' }}>🩺</div>
        <div>
          <div style={{ fontSize: 15, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, letterSpacing: '-.3px' }}>Therapist portal</div>
          <div style={{ fontSize: 11, color: dt.muted }}>Welcome back, {username}</div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        {['overview', 'bookings', 'patients', 'schedule', 'history'].map(tab => (
          <button key={tab} className={tpView === tab ? 'tc-btn-primary' : 'tc-btn-ghost'}
            style={tpView === tab ? { padding: '8px 16px', fontSize: 12, background: `linear-gradient(135deg, ${dt.blueRaw}, #2d7acc)` } : { fontSize: 12 }}
            onClick={() => setTpView(tab)}>
            {tab === 'overview' ? '📊 Overview' : tab === 'bookings' ? '📋 Bookings' : tab === 'patients' ? '👥 My patients' : tab === 'schedule' ? '📅 Schedule' : '📜 History'}
          </button>
        ))}
        <button className="tc-btn-ghost" style={{ fontSize: 12 }} onClick={onLogout}>Logout</button>
      </div>
    </div>
  );

  const TpOverview = () => {
    if (tpDashLoading || !tpDash) return (
      <div style={{ padding: 40, textAlign: 'center' }}>
        <div style={{ width: 32, height: 32, border: `3px solid ${dt.blueRaw}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'tc-spin .8s linear infinite', margin: '0 auto' }} />
      </div>
    );

    const d = tpDash;
    return (
      <div style={{ maxWidth: 960, margin: '0 auto', padding: '24px 20px' }}>
        {/* Stat cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 24 }}>
          {[
            { label: 'My patients', value: d.total_patients, color: dt.blueRaw, icon: '👥' },
            { label: 'This week', value: d.week_count, color: dt.accentRaw, icon: '📅' },
            { label: 'Completed', value: d.completed_sessions, color: dt.goldRaw, icon: '✅' },
            { label: 'Pending', value: d.pending_count, color: dt.roseRaw, icon: '⏳' },
            { label: 'Revenue', value: `₹${(d.total_revenue || 0).toLocaleString()}`, color: dt.accentRaw, icon: '💰' },
          ].map((s, i) => (
            <div key={i} className="tc-card" style={{ padding: '16px 18px', animationDelay: `${i * .06}s` }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 20 }}>{s.icon}</span>
                <span style={{ fontSize: 11, color: dt.muted, fontWeight: 600 }}>{s.label}</span>
              </div>
              <div style={{ fontSize: 24, fontWeight: 800, fontFamily: dt.fontDisplay, color: s.color }}>{s.value}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          {/* Today's schedule */}
          <div className="tc-card" style={{ padding: '20px 22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 15, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, margin: 0 }}>Today's schedule</h3>
              <span style={{ fontSize: 11, color: dt.muted }}>{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</span>
            </div>
            {d.todays_schedule.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 24, color: dt.muted, fontSize: 13 }}>No sessions today</div>
            ) : d.todays_schedule.map((b, i) => {
              const isNow = b.status === 'confirmed';
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: i < d.todays_schedule.length - 1 ? `1px solid ${isDark ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.06)'}` : 'none' }}>
                  <div style={{ fontSize: 13, fontFamily: dt.fontMono, color: dt.mutedHi, minWidth: 90 }}>
                    {b.start_time} – {b.end_time}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: dt.text }}>{b.patient_name}</div>
                    <div style={{ fontSize: 11, color: dt.muted }}>📹 Online</div>
                  </div>
                  {isNow && (
                    <button className="tc-btn-primary" style={{ padding: '6px 14px', fontSize: 11, background: `linear-gradient(135deg, ${dt.blueRaw}, #2d7acc)` }}
                      onClick={() => onJoinSession?.(b, 'therapist')}>
                      Join
                    </button>
                  )}
                  {b.status === 'completed' && <span style={{ fontSize: 11, color: dt.accentRaw, fontWeight: 700 }}>✓ Done</span>}
                </div>
              );
            })}
          </div>

          {/* Upcoming sessions */}
          <div className="tc-card" style={{ padding: '20px 22px' }}>
            <h3 style={{ fontSize: 15, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, margin: '0 0 16px' }}>Upcoming sessions</h3>
            {d.upcoming_bookings.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 24, color: dt.muted, fontSize: 13 }}>No upcoming sessions</div>
            ) : d.upcoming_bookings.slice(0, 8).map((b, i) => {
              const isToday = b.date === new Date().toISOString().split('T')[0];
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: i < Math.min(d.upcoming_bookings.length, 8) - 1 ? `1px solid ${isDark ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.06)'}` : 'none' }}>
                  <div style={{ minWidth: 44, textAlign: 'center', padding: '6px 0', borderRadius: 10, background: isToday ? `${dt.accentRaw}15` : dt.card, border: `1px solid ${isToday ? `${dt.accentRaw}30` : 'var(--hs-border)'}` }}>
                    <div style={{ fontSize: 14, fontWeight: 800, fontFamily: dt.fontDisplay, color: isToday ? dt.accentRaw : dt.text }}>
                      {new Date(b.date + 'T00:00:00').getDate()}
                    </div>
                    <div style={{ fontSize: 9, color: dt.muted }}>{new Date(b.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short' })}</div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: dt.text }}>{b.patient_name}</div>
                    <div style={{ fontSize: 11, color: dt.muted }}>
                      {b.start_time} · 📹 · ₹{b.price}
                    </div>
                  </div>
                  {isToday && (
                    <button className="tc-btn-primary" style={{ padding: '6px 12px', fontSize: 11, background: `linear-gradient(135deg, ${dt.blueRaw}, #2d7acc)` }}
                      onClick={() => onJoinSession?.(b, 'therapist')}>
                      Join
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const TpPatients = () => (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '24px 20px' }}>
      <h2 style={{ fontSize: 18, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, marginBottom: 20 }}>👥 My patients</h2>
      {tpPatientsLoading ? (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <div style={{ width: 32, height: 32, border: `3px solid ${dt.blueRaw}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'tc-spin .8s linear infinite', margin: '0 auto' }} />
        </div>
      ) : tpPatients.length === 0 ? (
        <div className="tc-card" style={{ textAlign: 'center', padding: 40 }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>👥</div>
          <div style={{ fontSize: 15, fontWeight: 700, color: dt.text }}>No patients yet</div>
          <div style={{ fontSize: 13, color: dt.muted, marginTop: 6 }}>Patients who book sessions with you will appear here</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {tpPatients.map((p, i) => (
            <div key={p.username} className="tc-card" style={{ animationDelay: `${i * .05}s` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 48, height: 48, borderRadius: '50%', background: `${dt.blueRaw}18`, border: `2px solid ${dt.blueRaw}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>
                  {p.name?.[0]?.toUpperCase() || '👤'}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 15, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text }}>{p.name || p.username}</div>
                  <div style={{ fontSize: 12, color: dt.muted }}>@{p.username}</div>
                </div>
                <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 18, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.blueRaw }}>{p.completed_sessions}</div>
                    <div style={{ fontSize: 10, color: dt.muted }}>Completed</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 18, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.accentRaw }}>{p.upcoming_sessions}</div>
                    <div style={{ fontSize: 10, color: dt.muted }}>Upcoming</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 18, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.goldRaw }}>₹{(p.total_spent || 0).toLocaleString()}</div>
                    <div style={{ fontSize: 10, color: dt.muted }}>Revenue</div>
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 12, fontSize: 11, color: dt.muted }}>
                <span>First session: {p.first_session || 'N/A'}</span>
                <span>·</span>
                <span>Last session: {p.last_session || 'N/A'}</span>
                <span>·</span>
                <span>{p.total_bookings} total bookings</span>
                {p.cancelled_sessions > 0 && <span>· {p.cancelled_sessions} cancelled</span>}
              </div>
              <div style={{ marginTop: 8 }}>
                <button className="tc-btn-ghost" style={{ fontSize: 11, padding: '6px 14px' }}
                  onClick={() => loadPatientHistory(p.username, p.name)}>
                  📜 View full session history
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  // ── Availability Modal (weekly schedule editor) ────────────────────────────
  const AvailabilityModal = () => {
    const [localSlots, setLocalSlots] = useState(() => {
      const base = {};
      DAYS_ORDER.forEach(d => { base[d] = (tpWeeklySlots[d] || []).map(s => ({ ...s })); });
      return base;
    });
    const [saving, setSaving] = useState(false);
    const DAY_LABELS = { monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday', thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday', sunday: 'Sunday' };

    const addSlot = (day) => {
      setLocalSlots(prev => ({
        ...prev,
        [day]: [...prev[day], { start: '09:00', end: '17:00' }],
      }));
    };

    const removeSlot = (day, idx) => {
      setLocalSlots(prev => ({
        ...prev,
        [day]: prev[day].filter((_, i) => i !== idx),
      }));
    };

    const updateSlot = (day, idx, field, value) => {
      setLocalSlots(prev => {
        const daySlots = prev[day].map((s, i) => i === idx ? { ...s, [field]: value } : s);
        return { ...prev, [day]: daySlots };
      });
    };

    const handleSave = async () => {
      setSaving(true);
      await saveTpAvailability(localSlots);
      setSaving(false);
    };

    return (
      <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,.55)', backdropFilter: 'blur(6px)', padding: 16 }}>
        <div style={{ background: isDark ? '#1a1f2e' : '#fff', border: `1px solid ${isDark ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.08)'}`, borderRadius: 24, padding: 28, width: '100%', maxWidth: 620, maxHeight: '90vh', overflowY: 'auto', animation: 'tc-up .3s ease both' }}>
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <div>
              <div style={{ fontSize: 17, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text }}>⚙️ Manage Weekly Schedule</div>
              <div style={{ fontSize: 12, color: dt.muted, marginTop: 3 }}>Set recurring availability for each day of the week</div>
            </div>
            <button onClick={() => setTpShowAvailModal(false)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: dt.muted, lineHeight: 1, padding: 4 }}>✕</button>
          </div>

          {/* Day rows */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {DAYS_ORDER.map(day => (
              <div key={day} style={{ background: isDark ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.02)', border: `1px solid ${isDark ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.06)'}`, borderRadius: 14, padding: '14px 16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: localSlots[day].length > 0 ? 10 : 0 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: dt.text }}>{DAY_LABELS[day]}</span>
                  <button onClick={() => addSlot(day)}
                    style={{ background: `${dt.accentRaw}18`, border: `1px solid ${dt.accentRaw}40`, borderRadius: 8, color: dt.accentRaw, fontSize: 11, fontWeight: 700, cursor: 'pointer', padding: '4px 10px', fontFamily: dt.fontBody }}>
                    + Add slot
                  </button>
                </div>

                {localSlots[day].length === 0 && (
                  <div style={{ fontSize: 12, color: dt.muted, fontStyle: 'italic' }}>No availability — day off</div>
                )}

                {localSlots[day].map((slot, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: idx > 0 ? 8 : 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, background: isDark ? 'rgba(255,255,255,.05)' : '#fff', border: `1.5px solid ${isDark ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.1)'}`, borderRadius: 10, padding: '6px 10px' }}>
                      <input type="time" value={slot.start}
                        onChange={e => updateSlot(day, idx, 'start', e.target.value)}
                        style={{ border: 'none', background: 'transparent', color: dt.text, fontSize: 13, fontFamily: dt.fontMono, outline: 'none', cursor: 'pointer' }} />
                      <span style={{ color: dt.muted, fontSize: 12 }}>→</span>
                      <input type="time" value={slot.end}
                        onChange={e => updateSlot(day, idx, 'end', e.target.value)}
                        style={{ border: 'none', background: 'transparent', color: dt.text, fontSize: 13, fontFamily: dt.fontMono, outline: 'none', cursor: 'pointer' }} />
                    </div>
                    <button onClick={() => removeSlot(day, idx)}
                      style={{ background: 'rgba(255,80,80,.12)', border: '1px solid rgba(255,80,80,.25)', borderRadius: 8, color: '#ff5050', fontSize: 13, cursor: 'pointer', padding: '5px 10px', fontFamily: dt.fontBody, lineHeight: 1 }}>
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            ))}
          </div>

          {/* Footer */}
          <div style={{ display: 'flex', gap: 10, marginTop: 20, justifyContent: 'flex-end' }}>
            <button className="tc-btn-ghost" onClick={() => setTpShowAvailModal(false)} disabled={saving}>Cancel</button>
            <button className="tc-btn-primary" onClick={handleSave} disabled={saving}
              style={{ minWidth: 120 }}>
              {saving ? '⏳ Saving…' : '✓ Save schedule'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  const TpSchedule = () => {
    const next14 = useMemo(() => {
      const days = [];
      for (let i = -1; i <= 13; i++) {
        const d = new Date(); d.setDate(d.getDate() + i);
        days.push({ dateStr: d.toISOString().split('T')[0], day: d.toLocaleDateString('en-US', { weekday: 'short' }), date: d.getDate(), month: d.toLocaleDateString('en-US', { month: 'short' }), isToday: i === 0 });
      }
      return days;
    }, []);

    return (
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '24px 20px' }}>
        {/* Availability modal */}
        {tpShowAvailModal && <AvailabilityModal />}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 style={{ fontSize: 18, fontWeight: 800, fontFamily: dt.fontDisplay, color: dt.text, margin: 0 }}>📅 My schedule</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {tpScheduleInfo && (
              <div style={{ display: 'flex', gap: 10 }}>
                <span style={{ fontSize: 12, color: dt.accentRaw, fontWeight: 700 }}>{tpScheduleInfo.available_count} available</span>
                <span style={{ fontSize: 12, color: dt.blueRaw, fontWeight: 700 }}>{tpScheduleInfo.booked_count} booked</span>
              </div>
            )}
            {/* ── Manage Schedule button ── */}
            <button className="tc-btn-primary"
              style={{ padding: '8px 16px', fontSize: 12 }}
              onClick={() => { loadTpWeeklyAvailability(); setTpShowAvailModal(true); }}>
              ⚙️ Manage schedule
            </button>
          </div>
        </div>

        {/* Date picker */}
        <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 8, marginBottom: 20 }}>
          {next14.map(d => (
            <button key={d.dateStr} onClick={() => handleTpDateChange(d.dateStr)}
              style={{
                minWidth: 58, padding: '10px 6px', borderRadius: 12, textAlign: 'center', cursor: 'pointer', flexShrink: 0,
                border: `1.5px solid ${tpScheduleDate === d.dateStr ? `${dt.blueRaw}60` : isDark ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.06)'}`,
                background: tpScheduleDate === d.dateStr ? `${dt.blueRaw}12` : d.isToday ? `${dt.accentRaw}06` : 'transparent',
                transition: 'all .2s',
              }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: tpScheduleDate === d.dateStr ? dt.blueRaw : dt.muted }}>{d.day}</div>
              <div style={{ fontSize: 18, fontWeight: 800, fontFamily: dt.fontDisplay, color: tpScheduleDate === d.dateStr ? dt.blueRaw : d.isToday ? dt.accentRaw : dt.text }}>{d.date}</div>
              <div style={{ fontSize: 9, color: dt.muted }}>{d.month}</div>
              {d.isToday && <div style={{ fontSize: 8, color: dt.accentRaw, fontWeight: 700, marginTop: 2 }}>TODAY</div>}
            </button>
          ))}
        </div>

        {/* Schedule slots */}
        {tpScheduleLoading ? (
          <div style={{ textAlign: 'center', padding: 40 }}>
            <div style={{ width: 32, height: 32, border: `3px solid ${dt.blueRaw}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'tc-spin .8s linear infinite', margin: '0 auto' }} />
          </div>
        ) : tpSchedule.length === 0 ? (
          <div className="tc-card" style={{ textAlign: 'center', padding: 40 }}>
            <div style={{ fontSize: 36, marginBottom: 10 }}>🗓️</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: dt.text }}>No availability set for this day</div>
            <div style={{ fontSize: 13, color: dt.muted, marginTop: 4 }}>Click <strong>⚙️ Manage schedule</strong> to set your weekly availability</div>
            <button className="tc-btn-primary" style={{ marginTop: 16, fontSize: 13 }}
              onClick={() => { loadTpWeeklyAvailability(); setTpShowAvailModal(true); }}>
              ⚙️ Set up my schedule
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {tpSchedule.map((slot, i) => (
              <div key={i} className="tc-card" style={{
                padding: '14px 18px', animationDelay: `${i * .04}s`,
                borderLeft: `4px solid ${slot.status === 'booked' ? dt.blueRaw : isDark ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.06)'}`,
                borderRadius: 0,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{ fontSize: 15, fontFamily: dt.fontMono, fontWeight: 500, color: dt.text, minWidth: 110 }}>
                    {slot.start} – {slot.end}
                  </div>
                  {slot.status === 'booked' ? (
                    <>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 14, fontWeight: 700, color: dt.text }}>{slot.booking.patient_name}</div>
                        <div style={{ fontSize: 11, color: dt.muted }}>
                          📹 Online
                          {' · '}₹{slot.booking.price}
                          {slot.booking.notes ? ` · "${slot.booking.notes}"` : ''}
                        </div>
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 50, background: `${dt.blueRaw}15`, color: dt.blueRaw }}>
                        {slot.booking.status === 'confirmed' ? '✓ Booked' : slot.booking.status === 'completed' ? '✓ Done' : slot.booking.status}
                      </span>
                      {slot.booking.status === 'confirmed' && slot.booking.date === new Date().toISOString().split('T')[0] && (
                        <button className="tc-btn-primary" style={{ padding: '6px 14px', fontSize: 11, background: `linear-gradient(135deg, ${dt.blueRaw}, #2d7acc)` }}
                          onClick={() => onJoinSession?.(slot.booking, 'therapist')}>
                          Join session
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <div style={{ flex: 1 }}>
                        <span style={{ fontSize: 13, color: dt.muted, fontStyle: 'italic' }}>Available — no booking</span>
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 50, background: isDark ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.03)', color: dt.muted }}>
                        Open
                      </span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // ══ MAIN RENDER ════════════════════════════════════════════════════════════
  if (isTherapistPortal) {
    return (
      <div className="tc-root">
        <TpTopBar />
        <div style={{ position: 'relative', zIndex: 1, flex: 1 }}>
          {tpView === 'overview' && <TpOverview />}
          {tpView === 'bookings' && <TpBookings />}
          {tpView === 'patients' && (tpPatientDetail ? <TpPatientDetail /> : <TpPatients />)}
          {tpView === 'schedule' && <TpSchedule />}
          {tpView === 'history' && <TpHistory />}
        </div>
      </div>
    );
  }

  // ══ USER VIEW (existing — completely untouched) ═════════════════════════
  return (
    <div className="tc-root">
      <TopBar />
      <div style={{ position: 'relative', zIndex: 1, flex: 1 }}>
        {view === 'directory' && <DirectoryView />}
        {view === 'profile' && <ProfileView />}
        {view === 'appointments' && <AppointmentsView />}
        {view === 'history' && <UserHistoryView />}
      </div>
    </div>
  );
};

export default TherapistConnect;