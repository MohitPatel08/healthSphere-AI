import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';

const Journaling = ({ username, onNavigate, onLogout, onUpdate }) => {
  const [entry, setEntry] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [savedEntries, setSavedEntries] = useState([]);
  const [viewMode, setViewMode] = useState('write');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);
  const [selectedMoods, setSelectedMoods] = useState([]);
  const [selectedTags, setSelectedTags] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTag, setFilterTag] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [copingStrategies, setCopingStrategies] = useState([]);
  const [gratitudeItems, setGratitudeItems] = useState(['', '', '']);
  const [expandedEntry, setExpandedEntry] = useState(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [diaryDate, setDiaryDate] = useState(new Date().toISOString().split('T')[0]);
  const [sentimentFilter, setSentimentFilter] = useState('all');
  const [pageFlip, setPageFlip] = useState('');
  const [hoveredEntry, setHoveredEntry] = useState(null);
  const [viewKey, setViewKey] = useState(0);
  const [diaryFont, setDiaryFont] = useState('caveat');
  const [showFontPicker, setShowFontPicker] = useState(false);
  const [goToPageInput, setGoToPageInput] = useState('');
  const [showGoToPage, setShowGoToPage] = useState(false);
  const [entryImage, setEntryImage] = useState(null);
  const [entryImagePreview, setEntryImagePreview] = useState(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  // ── Calendar state ────────────────────────────────────────────────────
  const [showCalendar, setShowCalendar] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  // ── Edit entry state ──────────────────────────────────────────────────
  const [editingEntryId, setEditingEntryId] = useState(null);
  const [editContent, setEditContent] = useState('');
  const [isEditSaving, setIsEditSaving] = useState(false);

  // ── Add-more-for-date state ───────────────────────────────────────────
  const [addingForDate, setAddingForDate] = useState(null);
  const [addContent, setAddContent] = useState('');
  const [addMoods, setAddMoods] = useState([]);
  const [addTags, setAddTags] = useState([]);
  const [isAddSaving, setIsAddSaving] = useState(false);
  
  const recognitionRef = useRef(null);
  const textareaRef = useRef(null);
  const goToPageRef = useRef(null);
  const imageInputRef = useRef(null);

  const API_BASE = 'http://localhost:5000';

  const moodOptions = [
    { id: 'happy', emoji: '😊', label: 'Happy', color: '#7dd3a3' },
    { id: 'grateful', emoji: '🙏', label: 'Grateful', color: '#c4a7e7' },
    { id: 'calm', emoji: '😌', label: 'Calm', color: '#93c5fd' },
    { id: 'hopeful', emoji: '🌟', label: 'Hopeful', color: '#fcd34d' },
    { id: 'anxious', emoji: '😰', label: 'Anxious', color: '#f9a8d4' },
    { id: 'sad', emoji: '😢', label: 'Sad', color: '#a5b4c8' },
    { id: 'stressed', emoji: '😫', label: 'Stressed', color: '#fca5a5' },
    { id: 'tired', emoji: '😴', label: 'Tired', color: '#d4d4d4' },
  ];

  const tagOptions = [
    { id: 'work', label: 'Work', emoji: '💼', color: '#93c5fd' },
    { id: 'family', label: 'Family', emoji: '👨‍👩‍👧', color: '#7dd3a3' },
    { id: 'health', label: 'Health', emoji: '🏥', color: '#fca5a5' },
    { id: 'relationships', label: 'Love', emoji: '❤️', color: '#f9a8d4' },
    { id: 'personal', label: 'Personal', emoji: '🌱', color: '#a5b4c8' },
    { id: 'sleep', label: 'Sleep', emoji: '🌙', color: '#c4a7e7' },
  ];
  const fontOptions = [
    { id: 'caveat',             label: 'Casual',      fontFamily: '"Caveat", cursive',                sample: 'Dear Diary...' },
    { id: 'kalam',              label: 'Handwritten', fontFamily: '"Kalam", cursive',                 sample: 'Dear Diary...' },
    { id: 'indie-flower',       label: 'Bubbly',      fontFamily: '"Indie Flower", cursive',          sample: 'Dear Diary...' },
    { id: 'dancing',            label: 'Elegant',     fontFamily: '"Dancing Script", cursive',        sample: 'Dear Diary...' },
    { id: 'patrick-hand',       label: 'Neat',        fontFamily: '"Patrick Hand", cursive',          sample: 'Dear Diary...' },
    { id: 'shadows-into-light', label: 'Dreamy',      fontFamily: '"Shadows Into Light", cursive',    sample: 'Dear Diary...' },
  ];

  const journalPrompts = [
    "What's weighing on your mind?",
    "Describe your events today...",
    "What are you feeling right now?",
    "How are you really feeling?",
  ];

  const [currentPrompt, setCurrentPrompt] = useState('');

  useEffect(() => {
    loadJournalEntries();
    initVoiceRecognition();
    setCurrentPrompt(journalPrompts[Math.floor(Math.random() * journalPrompts.length)]);
    setTimeout(() => setIsLoaded(true), 100);
  }, [username]);

  // Close font picker & go-to-page on outside click
  useEffect(() => {
    if (!showFontPicker && !showGoToPage) return;
    const handleOutside = (e) => {
      if (!e.target.closest('.diary-font-picker-panel') &&
          !e.target.closest('.diary-font-picker-btn') &&
          !e.target.closest('.diary-goto-popup') &&
          !e.target.closest('.diary-goto-btn')) {
        setShowFontPicker(false);
        setShowGoToPage(false);
        setGoToPageInput('');
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [showFontPicker, showGoToPage]);

  const initVoiceRecognition = () => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';
      
      recognitionRef.current.onresult = (event) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setEntry(prev => prev + ' ' + transcript);
      };
      
      recognitionRef.current.onend = () => setIsRecording(false);
      setVoiceSupported(true);
    }
  };

  const toggleVoiceRecording = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
    } else {
      recognitionRef.current?.start();
      setIsRecording(true);
    }
  };

  const loadJournalEntries = async () => {
    try {
      let url = `${API_BASE}/api/journal/${username}`;
      const params = new URLSearchParams();
      if (searchQuery) params.append('search', searchQuery);
      if (filterTag) params.append('tag', filterTag);
      if (params.toString()) url += '?' + params.toString();
      
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        setSavedEntries(data);
      }
    } catch (error) {
      console.error('Error loading entries:', error);
    }
  };

  useEffect(() => {
    const delaySearch = setTimeout(() => loadJournalEntries(), 300);
    return () => clearTimeout(delaySearch);
  }, [searchQuery, filterTag]);

  // ═══ ANIMATION ENGINE — Injected CSS ═══
  useEffect(() => {
    if (document.getElementById('_jAnim')) return;
    const el = document.createElement('style');
    el.id = '_jAnim';
    el.textContent = `
      @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;1,400&family=Caveat:wght@400;500;600;700&family=Kalam:wght@300;400;700&family=Indie+Flower&family=Dancing+Script:wght@400;600;700&family=Patrick+Hand&family=Shadows+Into+Light&display=swap');

      /* ── KEYFRAMES ── */
      @keyframes jRiseIn {
        from { opacity:0; transform:translateY(28px) scale(0.97); }
        to   { opacity:1; transform:translateY(0) scale(1); }
      }
      @keyframes jFadeSlide {
        from { opacity:0; transform:translateY(16px); }
        to   { opacity:1; transform:translateY(0); }
      }
      @keyframes jPopIn {
        0%   { opacity:0; transform:scale(0.6); }
        60%  { opacity:1; transform:scale(1.08); }
        100% { opacity:1; transform:scale(1); }
      }
      @keyframes jDiaryPageIn {
        from { opacity:0; transform:perspective(1000px) rotateY(4deg) translateX(30px) scale(0.96); }
        to   { opacity:1; transform:perspective(1000px) rotateY(0deg) translateX(0) scale(1); }
      }
      @keyframes jEntrySlide {
        from { opacity:0; transform:translateX(-20px); }
        to   { opacity:1; transform:translateX(0); }
      }
      @keyframes jAccentGrow {
        from { transform:scaleY(0); opacity:0; }
        to   { transform:scaleY(1); opacity:1; }
      }
      @keyframes jBannerDrop {
        from { opacity:0; transform:translateY(-20px) scale(0.96); }
        to   { opacity:1; transform:translateY(0) scale(1); }
      }
      @keyframes jOverlayFade {
        from { opacity:0; }
        to   { opacity:1; }
      }
      @keyframes jModalPop {
        from { opacity:0; transform:scale(0.85) translateY(30px); }
        to   { opacity:1; transform:scale(1) translateY(0); }
      }
      @keyframes jPulseRing {
        0%,100% { box-shadow: 0 0 0 0 rgba(125,211,163,0.3); }
        50%     { box-shadow: 0 0 0 12px rgba(125,211,163,0); }
      }
      @keyframes jShimmer {
        from { background-position:-200% center; }
        to   { background-position:200% center; }
      }
      @keyframes jBounce {
        0%  { transform:scale(1); }
        30% { transform:scale(1.15); }
        60% { transform:scale(0.95); }
        100%{ transform:scale(1.05); }
      }
      @keyframes jFloat {
        0%,100% { transform:translateY(0); }
        50%     { transform:translateY(-4px); }
      }
      @keyframes jGlow {
        0%,100% { box-shadow: 0 8px 24px rgba(125,211,163,0.3); }
        50%     { box-shadow: 0 12px 36px rgba(125,211,163,0.5); }
      }
      @keyframes jSpinEmoji {
        from { transform: rotate(0deg); }
        to   { transform: rotate(360deg); }
      }
      @keyframes jStaggerItem {
        from { opacity:0; transform:translateY(12px) scale(0.95); }
        to   { opacity:1; transform:translateY(0) scale(1); }
      }
      @keyframes jGratSlide {
        from { opacity:0; transform:translateX(-16px); }
        to   { opacity:1; transform:translateX(0); }
      }

      /* ── VIEW TRANSITIONS ── */
      .ja-view { animation: jRiseIn 0.5s cubic-bezier(0.16,1,0.3,1) both; }
      .ja-diary { animation: jDiaryPageIn 0.55s cubic-bezier(0.16,1,0.3,1) both; }

      /* ── HEADER / NAV ── */
      .ja-header { animation: jFadeSlide 0.4s ease 0.1s both; }
      .ja-nav-tab { transition: all 0.3s cubic-bezier(0.16,1,0.3,1) !important; }
      .ja-nav-tab:hover { transform:translateY(-2px); box-shadow:0 4px 16px rgba(0,0,0,0.08); }
      .ja-nav-tab:active { transform:translateY(0) scale(0.96); transition-duration:0.1s !important; }
      .ja-nav-active { position:relative; }
      .ja-nav-active::after {
        content:''; position:absolute; bottom:-2px; left:20%; right:20%; height:3px;
        background:linear-gradient(90deg, transparent, #7dd3a3, transparent);
        border-radius:2px; animation: jFadeSlide 0.3s ease both;
      }

      /* ── BANNERS ── */
      .ja-banner { animation: jBannerDrop 0.4s cubic-bezier(0.16,1,0.3,1) both; }

      /* ── COPING MODAL ── */
      .ja-overlay { animation: jOverlayFade 0.3s ease both; }
      .ja-modal { animation: jModalPop 0.45s cubic-bezier(0.16,1,0.3,1) 0.1s both; }

      /* ── MOOD BUTTONS ── */
      .ja-mood { transition: all 0.25s cubic-bezier(0.16,1,0.3,1) !important; }
      .ja-mood:hover { transform:scale(1.1) translateY(-3px) !important; box-shadow:0 8px 24px rgba(0,0,0,0.08); z-index:2; }
      .ja-mood:active { transform:scale(0.95) !important; transition-duration:0.1s !important; }
      .ja-mood-selected { animation: jBounce 0.4s cubic-bezier(0.16,1,0.3,1) both !important; }

      /* ── TAG BUTTONS ── */
      .ja-tag { transition: all 0.2s cubic-bezier(0.16,1,0.3,1) !important; }
      .ja-tag:hover { transform:translateY(-2px) scale(1.04); box-shadow:0 4px 14px rgba(0,0,0,0.06); }
      .ja-tag:active { transform:scale(0.95); }

      /* ── TEXTAREA ── */
      .ja-textarea { transition: border-color 0.3s ease, box-shadow 0.4s ease, transform 0.3s ease !important; }
      .ja-textarea:focus {
        border-color: rgba(125,211,163,0.5) !important;
        box-shadow: 0 0 0 4px rgba(125,211,163,0.1), 0 8px 32px rgba(125,211,163,0.12) !important;
        transform: scale(1.005);
      }

      /* ── SAVE BUTTON ── */
      .ja-save { transition: all 0.3s cubic-bezier(0.16,1,0.3,1) !important; }
      .ja-save:hover:not(:disabled) {
        transform:translateY(-3px) scale(1.02);
        box-shadow:0 14px 36px rgba(125,211,163,0.45) !important;
      }
      .ja-save:active:not(:disabled) { transform:translateY(0) scale(0.97); transition-duration:0.1s !important; }
      .ja-save-pulse { animation: jGlow 1.5s ease infinite, jFloat 2s ease infinite !important; }

      /* ── GRATITUDE INPUT ── */
      .ja-grat-input { transition: border-color 0.3s ease, box-shadow 0.3s ease, transform 0.25s ease !important; }
      .ja-grat-input:focus {
        border-color: rgba(196,167,231,0.6) !important;
        box-shadow: 0 0 0 4px rgba(196,167,231,0.1), 0 6px 20px rgba(196,167,231,0.1) !important;
        transform: translateX(6px) scale(1.01);
      }

      /* ── GRATITUDE SAVE ── */
      .ja-grat-save { transition: all 0.3s cubic-bezier(0.16,1,0.3,1) !important; }
      .ja-grat-save:hover:not(:disabled) { transform:translateY(-3px); box-shadow:0 14px 36px rgba(196,167,231,0.45) !important; }
      .ja-grat-save:active:not(:disabled) { transform:translateY(0) scale(0.97); }

      /* ── ADD MORE ── */
      .ja-add-btn { transition: all 0.25s ease !important; }
      .ja-add-btn:hover { border-color:rgba(196,167,231,0.7) !important; background:rgba(196,167,231,0.06) !important; transform:translateY(-1px); }

      /* ── DIARY FILTER TABS ── */
      .ja-filter { transition: all 0.25s cubic-bezier(0.16,1,0.3,1) !important; }
      .ja-filter:hover { transform:translateY(-2px); box-shadow:0 4px 14px rgba(90,74,58,0.08); background:rgba(90,74,58,0.06) !important; }
      .ja-filter:active { transform:translateY(0) scale(0.95); }

      /* ── DIARY ENTRY BLOCKS ── */
      .ja-entry {
        position: relative;
        transition: all 0.3s cubic-bezier(0.16,1,0.3,1) !important;
        border-radius: 2px;
      }
      .ja-entry:hover {
        transform: translateY(-1px);
      }
      .ja-entry:hover .ja-del { opacity: 0.8 !important; transform: translateX(0) !important; }

      /* ── DIARY LEAF LAYOUT ── */
      .diary-leaf {
        display: flex;
        gap: 0;
        position: relative;
        padding-top: 0;
      }
      .diary-margin-col {
        width: 64px;
        min-width: 64px;
        display: flex;
        flex-direction: column;
        align-items: center;
        padding-top: 4px;
        gap: 6px;
        position: relative;
        flex-shrink: 0;
      }
      .diary-time-stamp {
        font-family: var(--diary-font, 'Caveat', cursive);
        font-size: 13px;
        color: #b09880;
        writing-mode: horizontal-tb;
        text-align: center;
        line-height: 1.2;
        font-weight: 600;
      }
      .diary-mood-marginalia {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 3px;
        margin-top: 4px;
      }
      .diary-mood-icon {
        font-size: 15px;
        opacity: 0.75;
        transition: opacity 0.2s;
        filter: drop-shadow(0 1px 2px rgba(0,0,0,0.1));
      }
      .diary-entry-num {
        font-family: var(--diary-font, 'Caveat', cursive);
        font-size: 11px;
        color: #c4a882;
        margin-top: auto;
        opacity: 0.7;
        letter-spacing: 0.5px;
      }
      .diary-main-col {
        flex: 1;
        min-width: 0;
        padding: 0 0 0 12px;
        border-left: 1.5px solid rgba(210,120,120,0.2);
      }
      .diary-entry-top {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        margin-bottom: 0;
        min-height: 32px;
        align-items: center;
      }
      .diary-dear {
        font-family: var(--diary-font, 'Caveat', cursive);
        font-size: 16px;
        line-height: 32px;
        color: #8a7060;
        font-weight: 400;
        margin: 0 0 0 0;
        opacity: 0.85;
        letter-spacing: 0.3px;
      }
      .diary-body-text {
        font-family: var(--diary-font, 'Caveat', cursive);
        font-size: 18px !important;
        line-height: 32px !important;
        color: #3a3028 !important;
        letter-spacing: 0.2px;
        white-space: pre-wrap;
        background-image: repeating-linear-gradient(
          to bottom,
          transparent 0px,
          transparent 31px,
          rgba(155,128,95,0.13) 31px,
          rgba(155,128,95,0.13) 32px
        );
        background-size: 100% 32px;
        background-position-y: 30px;
        padding-bottom: 2px;
      }
      .diary-sentiment-stamp {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        width: 38px;
        height: 38px;
        border-radius: 50%;
        font-size: 17px;
        flex-shrink: 0;
        position: relative;
        margin-left: 8px;
        box-shadow: inset 0 1px 3px rgba(0,0,0,0.08), 0 1px 4px rgba(0,0,0,0.06);
        transition: transform 0.3s ease;
      }
      .diary-sentiment-stamp:hover { transform: rotate(-8deg) scale(1.1); }
      .diary-tags-row {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
        margin-top: 6px;
        margin-bottom: 2px;
      }
      .diary-tag-sticker {
        font-family: var(--diary-font, 'Caveat', cursive);
        font-size: 12px;
        padding: 3px 9px 3px 7px;
        border-radius: 3px;
        border-left: 3px solid transparent;
        font-weight: 600;
        letter-spacing: 0.2px;
        transition: transform 0.2s ease;
        transform: rotate(-0.5deg);
      }
      .diary-tag-sticker:nth-child(2n) { transform: rotate(0.5deg); }
      .diary-tag-sticker:nth-child(3n) { transform: rotate(-1deg); }
      .diary-tag-sticker:hover { transform: rotate(0deg) scale(1.05) !important; }
      .grat-entry-leaf {
        background: linear-gradient(to right, rgba(196,167,231,0.06), transparent) !important;
      }
      .diary-grat-seal {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-family: var(--diary-font, 'Caveat', cursive);
        font-size: 12px;
        color: #8a6aaa;
        background: rgba(196,167,231,0.15);
        border: 1px solid rgba(196,167,231,0.3);
        border-radius: 20px;
        padding: 2px 10px 2px 6px;
        font-weight: 600;
        letter-spacing: 0.3px;
      }
      .diary-entry-flourish {
        font-family: 'Caveat', cursive;
        font-size: 18px;
        color: rgba(180,160,130,0.4);
        text-align: center;
        letter-spacing: 4px;
        margin: 10px 0 4px;
        line-height: 1;
        user-select: none;
      }
      .diary-entry-sep {
        height: 1px;
        background: linear-gradient(to right, transparent, rgba(180,160,140,0.25) 20%, rgba(180,160,140,0.25) 80%, transparent);
        margin: 14px 0;
      }
      .diary-read-btn {
        font-family: var(--diary-font, 'Caveat', cursive);
        font-size: 14px !important;
        color: #9a8878 !important;
        background: none !important;
        border: none !important;
        padding: 0 !important;
        cursor: pointer !important;
        text-decoration: underline;
        text-decoration-style: dotted;
        text-underline-offset: 3px;
        transition: color 0.2s ease !important;
      }
      .diary-read-btn:hover { color: #5a4a3a !important; }
      .diary-footer-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: 4px;
        height: 32px;
      }

      /* ── DIARY DATE HEADER ── */
      .diary-date-block {
        display: flex;
        align-items: flex-end;
        gap: 16px;
        margin-bottom: 6px;
      }
      .diary-date-big-num {
        font-family: 'Playfair Display', serif;
        font-size: 72px;
        font-weight: 600;
        color: rgba(90,74,58,0.12);
        line-height: 1;
        letter-spacing: -3px;
        user-select: none;
      }
      .diary-date-text-col {
        display: flex;
        flex-direction: column;
        padding-bottom: 6px;
      }
      .diary-date-weekday {
        font-family: 'Playfair Display', Georgia, serif;
        font-size: 30px;
        font-weight: 600;
        color: #5a4a3a;
        line-height: 1.1;
        letter-spacing: -0.5px;
      }
      .diary-date-full {
        font-family: 'Caveat', cursive;
        font-size: 15px;
        color: #9a8878;
        letter-spacing: 0.3px;
        margin-top: 2px;
      }
      .diary-date-icon {
        margin-left: auto;
        font-size: 28px;
        opacity: 0.45;
        align-self: center;
      }
      .diary-date-rule {
        height: 2px;
        background: linear-gradient(to right, rgba(210,120,120,0.25) 0%, rgba(140,110,70,0.15) 40%, transparent 100%);
        margin-bottom: 18px;
        margin-top: 8px;
        border-radius: 1px;
      }

      /* ── SEARCH IN MARGIN ── */
      .diary-search-field {
        font-family: 'Caveat', cursive !important;
        font-size: 15px !important;
        background: transparent !important;
        border: none !important;
        border-bottom: 1.5px solid rgba(180,160,130,0.35) !important;
        border-radius: 0 !important;
        padding: 4px 8px 4px 4px !important;
        color: #5a4a3a !important;
        outline: none !important;
        width: 100%;
        transition: border-color 0.3s ease !important;
        letter-spacing: 0.2px;
      }
      .diary-search-field::placeholder { color: #b0a090; font-style: italic; }
      .diary-search-field:focus { border-bottom-color: rgba(140,100,70,0.6) !important; }

      /* ── PAGE NAV ── */
      .diary-pnav-btn {
        font-family: 'Caveat', cursive !important;
        font-size: 15px !important;
        background: none !important;
        border: none !important;
        color: #8a7a6a !important;
        cursor: pointer !important;
        padding: 8px 14px !important;
        border-radius: 6px !important;
        transition: all 0.2s ease !important;
        letter-spacing: 0.3px;
      }
      .diary-pnav-btn:hover:not(:disabled) {
        background: rgba(140,110,70,0.07) !important;
        color: #4a3a2a !important;
      }
      .diary-pnav-btn:disabled { opacity: 0.3 !important; cursor: default !important; }
      .diary-page-label {
        font-family: 'Caveat', cursive;
        font-size: 15px;
        color: #a09080;
        letter-spacing: 0.5px;
      }

      /* ── DIARY DELETE ── */
      .ja-del {
        opacity:0 !important; transform:translateX(8px) !important;
        transition: all 0.3s ease !important;
      }
      .ja-del:hover { opacity:1 !important; color:#c05050 !important; border-color:rgba(200,80,80,0.3) !important; transform:translateX(0) scale(1.05) !important; }

      /* ── DIARY EDIT ── */
      .ja-edit {
        opacity:0 !important; transform:translateX(8px) !important;
        transition: all 0.3s ease !important;
      }
      .ja-edit:hover { opacity:1 !important; color:#6a8a5a !important; border-color:rgba(100,160,80,0.35) !important; transform:translateX(0) scale(1.05) !important; }
      .ja-entry:hover .ja-edit { opacity: 0.75 !important; transform: translateX(0) !important; }

      /* ── INLINE EDIT PANEL ── */
      .ja-edit-panel {
        margin-top: 6px;
        background: rgba(248,244,236,0.85);
        border: 1.5px solid rgba(180,160,120,0.3);
        border-radius: 10px;
        padding: 12px 14px;
        animation: jFadeSlide 0.25s ease both;
      }
      .ja-edit-textarea {
        font-family: var(--diary-font, 'Caveat', cursive) !important;
        font-size: 17px !important;
        line-height: 1.7 !important;
        width: 100%;
        border: none;
        background: transparent;
        outline: none;
        resize: vertical;
        color: #3a3028;
        min-height: 80px;
      }
      .ja-edit-actions { display: flex; gap: 8px; justify-content: flex-end; margin-top: 8px; }
      .ja-edit-save {
        font-family: 'Caveat', cursive;
        font-size: 14px;
        padding: 4px 16px;
        background: rgba(100,160,80,0.12);
        border: 1px solid rgba(100,160,80,0.3);
        border-radius: 7px;
        color: #5a8a4a;
        cursor: pointer;
        transition: all 0.2s ease;
      }
      .ja-edit-save:hover:not(:disabled) { background: rgba(100,160,80,0.22); transform: translateY(-1px); }
      .ja-edit-save:disabled { opacity: 0.4; cursor: default; }
      .ja-edit-cancel {
        font-family: 'Caveat', cursive;
        font-size: 14px;
        padding: 4px 14px;
        background: transparent;
        border: 1px solid rgba(160,140,110,0.25);
        border-radius: 7px;
        color: #9a8a7a;
        cursor: pointer;
        transition: all 0.2s ease;
      }
      .ja-edit-cancel:hover { background: rgba(160,140,110,0.08); color: #6a5a4a; }

      /* ── ADD-FOR-DATE BUTTON & PANEL ── */
      .ja-add-day-btn {
        font-family: 'Caveat', cursive;
        font-size: 15px;
        padding: 6px 18px;
        background: rgba(125,211,163,0.1);
        border: 1.5px dashed rgba(125,180,140,0.4);
        border-radius: 8px;
        color: #6a9a7a;
        cursor: pointer;
        transition: all 0.25s ease;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        margin-left: 72px;
        margin-top: 10px;
      }
      .ja-add-day-btn:hover { background: rgba(125,211,163,0.2); border-color: rgba(100,180,120,0.6); transform: translateY(-1px); color: #4a7a5a; }
      .ja-add-day-panel {
        margin: 14px 0 6px 72px;
        background: rgba(245,250,244,0.9);
        border: 1.5px solid rgba(125,180,140,0.3);
        border-radius: 12px;
        padding: 16px 18px;
        animation: jFadeSlide 0.3s ease both;
      }
      .ja-add-day-label {
        font-family: 'Caveat', cursive;
        font-size: 14px;
        color: #8a9a80;
        margin-bottom: 8px;
        display: block;
        letter-spacing: 0.3px;
      }
      .ja-add-day-textarea {
        font-family: var(--diary-font, 'Caveat', cursive) !important;
        font-size: 17px !important;
        line-height: 1.7 !important;
        width: 100%;
        border: none;
        border-bottom: 1.5px solid rgba(140,180,130,0.35);
        background: transparent;
        outline: none;
        resize: vertical;
        color: #3a3028;
        min-height: 70px;
        padding-bottom: 4px;
      }
      .ja-add-day-mood-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
      .ja-add-day-mood-chip {
        font-size: 15px;
        padding: 3px 10px;
        border-radius: 6px;
        border: 1.5px solid transparent;
        cursor: pointer;
        transition: all 0.18s ease;
        background: rgba(255,255,255,0.6);
        font-family: 'Nunito', sans-serif;
        font-size: 12px;
        display: inline-flex; align-items: center; gap: 4px;
      }
      .ja-add-day-mood-chip:hover { transform: scale(1.05); }
      .ja-add-day-mood-chip.selected { transform: scale(1.05); }
      .ja-add-day-actions { display: flex; gap: 8px; justify-content: flex-end; margin-top: 12px; }
      .ja-add-day-save {
        font-family: 'Caveat', cursive;
        font-size: 15px;
        padding: 5px 20px;
        background: rgba(100,180,130,0.15);
        border: 1px solid rgba(100,180,130,0.35);
        border-radius: 8px;
        color: #4a8a5a;
        cursor: pointer;
        transition: all 0.2s ease;
      }
      .ja-add-day-save:hover:not(:disabled) { background: rgba(100,180,130,0.28); transform: translateY(-1px); }
      .ja-add-day-save:disabled { opacity: 0.4; cursor: default; }
      .ja-add-day-cancel {
        font-family: 'Caveat', cursive;
        font-size: 15px;
        padding: 5px 16px;
        background: transparent;
        border: 1px solid rgba(160,140,110,0.25);
        border-radius: 8px;
        color: #9a8a7a;
        cursor: pointer;
        transition: all 0.2s ease;
      }
      .ja-add-day-cancel:hover { background: rgba(160,140,110,0.07); color: #6a5a4a; }

      /* ── DIARY READ MORE ── */
      .ja-read { transition: all 0.2s ease !important; }
      .ja-read:hover { color:#5a4a3a !important; border-color:rgba(140,120,90,0.4) !important; background:rgba(140,120,90,0.04) !important; }

      /* ── PAGE NAV ── */
      .ja-pnav { transition: all 0.25s cubic-bezier(0.16,1,0.3,1) !important; }
      .ja-pnav:hover:not(:disabled) { background:rgba(140,120,90,0.08) !important; color:#4a3a2a !important; transform:translateY(-2px); box-shadow:0 4px 12px rgba(140,110,70,0.06); }
      .ja-pnav:active:not(:disabled) { transform:translateY(0) scale(0.96); }

      /* ── HEADER BUTTONS ── */
      .ja-back { transition: all 0.25s ease !important; }
      .ja-back:hover { background:white !important; box-shadow:0 4px 18px rgba(0,0,0,0.08); transform:translateY(-2px); }
      .ja-logout { transition: all 0.25s ease !important; }
      .ja-logout:hover { background:rgba(0,0,0,0.03) !important; border-color:#aaa !important; color:#5a4a40 !important; }

      /* ── VOICE ── */
      .ja-voice { transition: all 0.2s ease !important; }
      .ja-voice:hover { transform:scale(1.06); box-shadow:0 4px 14px rgba(0,0,0,0.08); }

      /* ── IMAGE ATTACH ── */
      .ja-img-attach {
        display: flex; align-items: center; gap: 8px;
        background: rgba(255,255,255,0.65); border: 1.5px dashed rgba(125,180,140,0.4);
        border-radius: 12px; padding: 10px 18px; cursor: pointer;
        font-family: "Nunito", sans-serif; font-size: 13px; font-weight: 600;
        color: #7a9a7a; transition: all 0.25s ease !important; width: 100%;
        justify-content: center;
      }
      .ja-img-attach:hover {
        border-color: rgba(125,211,163,0.7) !important;
        background: rgba(125,211,163,0.08) !important;
        color: #5a8a5a !important; transform: translateY(-1px);
        box-shadow: 0 4px 14px rgba(125,211,163,0.12);
      }
      .ja-img-attach:active { transform: translateY(0) scale(0.98); }

      /* ── COPING DISMISS ── */
      .ja-coping-btn { transition: all 0.25s ease !important; }
      .ja-coping-btn:hover { transform:translateY(-2px); box-shadow:0 10px 28px rgba(125,211,163,0.45) !important; }
      .ja-coping-btn:active { transform:translateY(0) scale(0.97); }

      /* ── DISMISS X ── */
      .ja-dismiss { transition: all 0.15s ease !important; cursor:pointer; }
      .ja-dismiss:hover { transform:scale(1.3) rotate(90deg); }

      /* ── LEFT PAGE & PHOTO FRAMES ── */
      @keyframes photoSlideIn {
        from { opacity:0; transform: rotate(var(--r, -1.5deg)) scale(0.88) translateY(12px); }
        to   { opacity:1; transform: rotate(var(--r, -1.5deg)) scale(1) translateY(0); }
      }
      .diary-photo-frame {
        animation: photoSlideIn 0.45s cubic-bezier(0.16,1,0.3,1) both;
        transition: transform 0.3s cubic-bezier(0.16,1,0.3,1), box-shadow 0.3s ease !important;
      }
      .diary-photo-frame:hover {
        transform: rotate(0deg) scale(1.03) !important;
        z-index: 20 !important;
        box-shadow: 0 16px 40px rgba(80,60,30,0.26), 0 4px 12px rgba(0,0,0,0.1) !important;
      }

      /* ── DIARY CORNER FOLD ── */
      .diary-corner-fold {
        position: absolute;
        bottom: 0;
        right: 0;
        width: 28px;
        height: 28px;
        background: linear-gradient(225deg, #e8dfc8 45%, rgba(200,180,140,0.35) 45%);
        border-top-left-radius: 4px;
        border-bottom-right-radius: 14px;
        z-index: 3;
        pointer-events: none;
        box-shadow: -2px -2px 6px rgba(140,110,70,0.08);
      }

      /* ── FONT PICKER ── */
      .diary-font-picker-btn {
        position: absolute;
        top: 14px;
        right: 52px;
        background: none;
        border: none;
        cursor: pointer;
        padding: 6px 8px;
        border-radius: 8px;
        transition: all 0.2s ease;
        z-index: 10;
        display: flex;
        align-items: center;
        gap: 5px;
        font-family: 'Caveat', cursive;
        font-size: 13px;
        color: #a09080;
        opacity: 0.7;
      }
      .diary-font-picker-btn:hover {
        background: rgba(140,110,70,0.06);
        opacity: 1;
        transform: scale(1.05);
      }
      .diary-font-picker-panel {
        position: absolute;
        top: 44px;
        right: 14px;
        background: linear-gradient(160deg, #fefdf9, #faf6ee);
        border: 1px solid rgba(200,180,150,0.4);
        border-radius: 12px;
        box-shadow: 0 8px 32px rgba(100,80,50,0.14), 0 2px 8px rgba(100,80,50,0.08);
        padding: 10px 8px;
        z-index: 20;
        min-width: 200px;
        animation: jModalPop 0.25s cubic-bezier(0.16,1,0.3,1) both;
      }
      .diary-font-option {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 9px 12px;
        border-radius: 8px;
        cursor: pointer;
        border: none;
        background: transparent;
        width: 100%;
        text-align: left;
        transition: background 0.15s ease;
      }
      .diary-font-option:hover { background: rgba(140,110,70,0.07); }
      .diary-font-option.active { background: rgba(140,110,70,0.11); }
      .diary-font-option-name {
        font-family: 'Nunito', sans-serif;
        font-size: 11px;
        font-weight: 700;
        color: #8a7a6a;
        text-transform: uppercase;
        letter-spacing: 0.6px;
        min-width: 70px;
      }
      .diary-font-option-sample {
        font-size: 17px;
        color: #5a4a3a;
        flex: 1;
        text-align: right;
      }
      .diary-font-option-check {
        font-size: 12px;
        opacity: 0;
        transition: opacity 0.2s;
        color: #7dd3a3;
      }
      .diary-font-option.active .diary-font-option-check { opacity: 1; }
      .diary-font-panel-title {
        font-family: 'Caveat', cursive;
        font-size: 13px;
        color: #b0a090;
        padding: 4px 12px 8px;
        border-bottom: 1px solid rgba(180,160,130,0.2);
        margin-bottom: 4px;
        letter-spacing: 0.3px;
      }

      /* ── GO TO PAGE ── */
      .diary-goto-btn {
        background: none;
        border: none;
        cursor: pointer;
        font-family: 'Caveat', cursive;
        font-size: 15px;
        color: #a09080;
        padding: 4px 8px;
        border-radius: 6px;
        transition: all 0.2s ease;
        text-decoration: underline;
        text-decoration-style: dotted;
        text-underline-offset: 3px;
      }
      .diary-goto-btn:hover { color: #5a4a3a; background: rgba(140,110,70,0.06); }
      .diary-goto-popup {
        position: absolute;
        bottom: 52px;
        left: 50%;
        transform: translateX(-50%);
        background: linear-gradient(160deg, #fefdf9, #faf6ee);
        border: 1px solid rgba(200,180,150,0.4);
        border-radius: 12px;
        box-shadow: 0 8px 32px rgba(100,80,50,0.14);
        padding: 14px 16px;
        z-index: 20;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
        min-width: 200px;
        animation: jModalPop 0.25s cubic-bezier(0.16,1,0.3,1) both;
      }
      .diary-goto-label {
        font-family: 'Caveat', cursive;
        font-size: 14px;
        color: #8a7a6a;
        letter-spacing: 0.3px;
      }
      .diary-goto-input {
        font-family: 'Caveat', cursive;
        font-size: 22px;
        width: 80px;
        text-align: center;
        background: transparent;
        border: none;
        border-bottom: 2px solid rgba(140,110,70,0.3);
        outline: none;
        color: #4a3a2a;
        padding: 2px 0;
        transition: border-color 0.2s ease;
      }
      .diary-goto-input:focus { border-bottom-color: rgba(140,110,70,0.7); }
      .diary-goto-go-btn {
        font-family: 'Caveat', cursive;
        font-size: 15px;
        background: rgba(140,110,70,0.1);
        border: 1px solid rgba(140,110,70,0.2);
        border-radius: 8px;
        padding: 5px 18px;
        color: #6a5a4a;
        cursor: pointer;
        transition: all 0.2s ease;
      }
      .diary-goto-go-btn:hover { background: rgba(140,110,70,0.18); transform: translateY(-1px); }

      /* ── DIARY TOP RULE ── */
      .diary-top-rule {
        position: absolute;
        top: 148px;
        left: 0;
        right: 0;
        height: 2px;
        background: linear-gradient(to right, transparent 0%, rgba(200,120,120,0.22) 8%, rgba(200,120,120,0.22) 92%, transparent 100%);
        pointer-events: none;
        z-index: 1;
      }

      /* ── CALENDAR MODAL ── */
      .jcal-overlay {
        position: fixed; inset: 0; z-index: 1000;
        background: rgba(60,45,30,0.45);
        backdrop-filter: blur(3px);
        display: flex; align-items: center; justify-content: center;
        animation: jOverlayFade 0.25s ease both;
      }
      .jcal-modal {
        background: linear-gradient(160deg, #fefdf9 0%, #f8f3e8 100%);
        border: 1px solid rgba(200,180,150,0.4);
        border-radius: 20px;
        box-shadow: 0 20px 60px rgba(80,60,30,0.22), 0 4px 16px rgba(0,0,0,0.1);
        padding: 24px 28px 28px;
        width: min(440px, 95vw);
        animation: jModalPop 0.35s cubic-bezier(0.16,1,0.3,1) both;
        position: relative;
      }
      .jcal-header {
        display: flex; align-items: center; justify-content: space-between;
        margin-bottom: 20px;
      }
      .jcal-title {
        font-family: 'Playfair Display', Georgia, serif;
        font-size: 22px; font-weight: 600; color: #5a4a3a;
        letter-spacing: -0.3px;
      }
      .jcal-nav-btn {
        width: 36px; height: 36px;
        border-radius: 50%;
        border: 1.5px solid rgba(180,155,120,0.35);
        background: rgba(255,255,255,0.7);
        cursor: pointer;
        display: flex; align-items: center; justify-content: center;
        font-size: 16px; color: #7a6a5a;
        transition: all 0.2s ease;
        flex-shrink: 0;
      }
      .jcal-nav-btn:hover {
        background: white; color: #3a2a1a;
        border-color: rgba(140,110,70,0.5);
        box-shadow: 0 4px 14px rgba(140,110,70,0.14);
        transform: scale(1.08);
      }
      .jcal-weekdays {
        display: grid; grid-template-columns: repeat(7, 1fr);
        gap: 2px; margin-bottom: 6px;
      }
      .jcal-weekday {
        text-align: center;
        font-family: 'Nunito', sans-serif;
        font-size: 11px; font-weight: 700;
        color: #a09080; text-transform: uppercase; letter-spacing: 0.5px;
        padding: 4px 0;
      }
      .jcal-days {
        display: grid; grid-template-columns: repeat(7, 1fr);
        gap: 4px;
      }
      .jcal-day {
        aspect-ratio: 1;
        border-radius: 10px;
        display: flex; align-items: center; justify-content: center;
        font-family: 'Caveat', cursive;
        font-size: 17px; font-weight: 600;
        position: relative;
        transition: transform 0.15s ease, box-shadow 0.15s ease;
        cursor: default;
        border: 1.5px solid transparent;
      }
      .jcal-day.has-entry {
        background: rgba(80,180,120,0.18);
        border-color: rgba(80,180,120,0.35);
        color: #2a6a3a;
      }
      .jcal-day.has-entry:hover {
        transform: scale(1.1);
        box-shadow: 0 4px 14px rgba(80,180,120,0.3);
        background: rgba(80,180,120,0.28);
        z-index: 2;
      }
      .jcal-day.no-entry {
        background: rgba(220,80,80,0.1);
        border-color: rgba(220,80,80,0.22);
        color: #8a3a3a;
      }
      .jcal-day.no-entry:hover {
        transform: scale(1.06);
        background: rgba(220,80,80,0.16);
        z-index: 2;
      }
      .jcal-day.empty {
        background: transparent;
        border-color: transparent;
        cursor: default;
      }
      .jcal-day.today-marker {
        box-shadow: 0 0 0 2.5px rgba(125,211,163,0.7);
      }
      .jcal-day.future {
        background: rgba(200,190,175,0.1);
        border-color: transparent;
        color: #c0b8a8;
      }
      .jcal-dot {
        position: absolute; bottom: 4px; left: 50%; transform: translateX(-50%);
        width: 5px; height: 5px; border-radius: 50%;
        background: rgba(40,140,80,0.6);
      }
      .jcal-legend {
        display: flex; gap: 18px; justify-content: center;
        margin-top: 18px; padding-top: 14px;
        border-top: 1px solid rgba(180,160,130,0.2);
      }
      .jcal-legend-item {
        display: flex; align-items: center; gap: 7px;
        font-family: 'Caveat', cursive; font-size: 14px; color: #8a7a6a;
      }
      .jcal-legend-swatch {
        width: 16px; height: 16px; border-radius: 5px;
        border: 1.5px solid transparent;
      }
      .jcal-close {
        position: absolute; top: 14px; right: 16px;
        background: none; border: none; cursor: pointer;
        font-size: 18px; color: #b0a090; padding: 4px;
        border-radius: 6px; transition: all 0.15s ease;
        line-height: 1;
      }
      .jcal-close:hover { color: #5a4a3a; background: rgba(140,110,70,0.08); transform: scale(1.15) rotate(90deg); }
      .jcal-month-stat {
        text-align: center; margin-top: 12px;
        font-family: 'Caveat', cursive; font-size: 15px; color: #a09080;
        letter-spacing: 0.3px;
      }
      .jcal-btn {
        font-family: 'Caveat', cursive;
        font-size: 14px;
        padding: 7px 16px;
        border-radius: 9px;
        border: 1.5px solid rgba(125,180,150,0.4);
        background: rgba(125,211,163,0.12);
        color: #4a8a5a;
        cursor: pointer;
        display: flex; align-items: center; gap: 6px;
        transition: all 0.2s ease;
        white-space: nowrap;
      }
      .jcal-btn:hover {
        background: rgba(125,211,163,0.22);
        border-color: rgba(100,180,130,0.6);
        transform: translateY(-2px);
        box-shadow: 0 6px 18px rgba(125,211,163,0.2);
      }

      /* ── MOBILE ── */
      @media (max-width: 760px) {
        .ja-diary-page { min-height:auto !important; }
        .ja-ruled { display:none !important; }
        .ja-margin { display:none !important; }
        .ja-punch { display:none !important; }
        .diary-margin-col { display:none !important; }
        .diary-main-col { border-left: none !important; padding-left: 0 !important; }
        .diary-date-big-num { font-size: 40px !important; }
      }
    `;
    document.head.appendChild(el);
  }, []);

  // Jump to the most recent entry date when switching to entries view
  useEffect(() => {
    if (viewMode === 'entries' && savedEntries.length > 0) {
      const dates = [...new Set(savedEntries.map(e => new Date(e.timestamp).toISOString().split('T')[0]))].sort((a, b) => b.localeCompare(a));
      if (dates.length > 0 && !dates.includes(diaryDate)) {
        setDiaryDate(dates[0]);
      }
    }
  }, [viewMode, savedEntries.length]);

  const toggleMood = (moodId) => {
    setSelectedMoods(prev => 
      prev.includes(moodId) 
        ? prev.filter(m => m !== moodId)
        : prev.length < 3 ? [...prev, moodId] : prev
    );
  };

  const toggleTag = (tagId) => {
    setSelectedTags(prev => 
      prev.includes(tagId) ? prev.filter(t => t !== tagId) : [...prev, tagId]
    );
  };

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Please select an image file.'); return; }
    if (file.size > 8 * 1024 * 1024) { setError('Image must be under 8 MB.'); return; }
    setEntryImage(file);
    setEntryImagePreview(URL.createObjectURL(file));
  };

  const uploadImageToServer = async (file) => {
    const formData = new FormData();
    formData.append('image', file);
    const res = await fetch(`${API_BASE}/api/journal/upload-image`, { method: 'POST', body: formData });
    if (!res.ok) throw new Error('Image upload failed');
    const data = await res.json();
    return data.image_url;
  };

  const handleSave = async () => {
    if (!entry.trim()) {
      setError('Please write something before saving.');
      return;
    }
    
    setIsSaving(true);
    setError('');
    setCopingStrategies([]);
    
    try {
      let imageUrl = '';
      if (entryImage) {
        setIsUploadingImage(true);
        try { imageUrl = await uploadImageToServer(entryImage); }
        catch (imgErr) { setError('Image upload failed. Saving entry without image.'); }
        finally { setIsUploadingImage(false); }
      }

      const response = await fetch(`${API_BASE}/api/journal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          entry: entry,
          moods: selectedMoods,
          tags: selectedTags,
          type: 'regular',
          image_url: imageUrl,
        })
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess({ message: 'Your thoughts have been saved 🌿', sentiment: data.sentiment });
        
        if (data.coping_strategies && (data.sentiment === 'negative' || data.sentiment === 'crisis')) {
          setCopingStrategies(data.coping_strategies);
        }

        // ── Notify Dashboard via ALL strategies ──────────────────────────────
        // Strategy A: localStorage timestamp (Dashboard polls on focus/visibility)
        localStorage.setItem('hs_journal_last_saved', Date.now().toString());
        // Strategy B: CustomEvent (works if Dashboard is mounted in background)
        window.dispatchEvent(new CustomEvent('journalSaved'));
        // Strategy C: parent callback (updates refreshTrigger prop if App.js wires it)
        if (onUpdate) onUpdate();
        // ─────────────────────────────────────────────────────────────────────

        setTimeout(() => {
          setEntry('');
          setSelectedMoods([]);
          setSelectedTags([]);
          setEntryImage(null);
          setEntryImagePreview(null);
          setSuccess(null);
          loadJournalEntries();
          setCurrentPrompt(journalPrompts[Math.floor(Math.random() * journalPrompts.length)]);
        }, 2000);

      } else {
        throw new Error(data.error || 'Failed to save');
      }
    } catch (error) {
      setError('Could not save your entry. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveGratitude = async () => {
    const filledItems = gratitudeItems.filter(item => item.trim());
    if (filledItems.length === 0) {
      setError('Add at least one thing you\'re grateful for.');
      return;
    }
    
    setIsSaving(true);
    const content = `🙏 Gratitude\n\n${filledItems.map((item, i) => `${i + 1}. ${item}`).join('\n')}`;
    
    try {
      const response = await fetch(`${API_BASE}/api/journal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, entry: content, moods: ['grateful'], tags: selectedTags, type: 'gratitude' })
      });

      if (response.ok) {
        setSuccess({ message: 'Gratitude saved 💜', sentiment: 'positive' });
        setGratitudeItems(['', '', '']);
        setSelectedTags([]);
        loadJournalEntries();
        localStorage.setItem('hs_journal_last_saved', Date.now().toString());
        window.dispatchEvent(new CustomEvent('journalSaved'));
        if (onUpdate) onUpdate();
        setTimeout(() => setSuccess(null), 2000);
      }
    } catch (error) {
      setError('Could not save. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this entry?')) return;
    
    try {
      await fetch(`${API_BASE}/api/journal/${id}`, { method: 'DELETE' });
      setSavedEntries(prev => prev.filter(e => e.id !== id));
      localStorage.setItem('hs_journal_last_saved', Date.now().toString());
      window.dispatchEvent(new CustomEvent('journalSaved'));
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Delete error:', error);
    }
  };

  const handleEditStart = (entryObj) => {
    setEditingEntryId(entryObj.id);
    setEditContent(entryObj.content || entryObj.entry || '');
  };

  const handleEditCancel = () => {
    setEditingEntryId(null);
    setEditContent('');
  };

  const handleEditSave = async (id) => {
    if (!editContent.trim()) return;
    setIsEditSaving(true);
    try {
      const response = await fetch(`${API_BASE}/api/journal/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entry: editContent }),
      });
      if (response.ok) {
        setSavedEntries(prev =>
          prev.map(e => e.id === id ? { ...e, content: editContent, entry: editContent } : e)
        );
        setEditingEntryId(null);
        setEditContent('');
        localStorage.setItem('hs_journal_last_saved', Date.now().toString());
        window.dispatchEvent(new CustomEvent('journalSaved'));
        if (onUpdate) onUpdate();
      } else {
        throw new Error('Update failed');
      }
    } catch (err) {
      setError('Could not update entry. Please try again.');
    } finally {
      setIsEditSaving(false);
    }
  };

  const handleAddForDate = async (dateStr) => {
    if (!addContent.trim()) return;
    setIsAddSaving(true);
    try {
      const response = await fetch(`${API_BASE}/api/journal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          entry: addContent,
          moods: addMoods,
          tags: addTags,
          type: 'regular',
          custom_date: dateStr,
        }),
      });
      if (response.ok) {
        setAddContent('');
        setAddMoods([]);
        setAddTags([]);
        setAddingForDate(null);
        loadJournalEntries();
        localStorage.setItem('hs_journal_last_saved', Date.now().toString());
        window.dispatchEvent(new CustomEvent('journalSaved'));
        if (onUpdate) onUpdate();
      } else {
        throw new Error('Failed to save');
      }
    } catch (err) {
      setError('Could not save entry. Please try again.');
    } finally {
      setIsAddSaving(false);
    }
  };

  const getSentimentInfo = (sentiment) => {
    const info = {
      positive: { color: '#7dd3a3', bg: 'linear-gradient(135deg, #d4f5e2, #e8f5ec)', emoji: '🌱', label: 'Positive' },
      negative: { color: '#e8a0a0', bg: 'linear-gradient(135deg, #fde8e8, #f5e0e0)', emoji: '🌧️', label: 'Difficult' },
      neutral: { color: '#c4b5a0', bg: 'linear-gradient(135deg, #f5f0e8, #ebe5dc)', emoji: '🌤️', label: 'Neutral' },
      crisis: { color: '#d4a5a5', bg: 'linear-gradient(135deg, #f5e0e0, #ebe0e0)', emoji: '💙', label: 'Crisis' }
    };
    return info[sentiment] || info.neutral;
  };

  const formatDate = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return date.toLocaleDateString('en-US', { weekday: 'long' });
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  };

  const getMoodEmoji = (moodId) => moodOptions.find(m => m.id === moodId)?.emoji || '';
  const getTagInfo = (tagId) => tagOptions.find(t => t.id === tagId) || { emoji: '🏷️', label: tagId };

  // ── Diary page helpers ────────────────────────────────────────────────
  const getUniqueDates = () => {
    const dates = [...new Set(savedEntries.map(e => {
      const d = new Date(e.timestamp);
      return d.toISOString().split('T')[0];
    }))].sort((a, b) => b.localeCompare(a));
    return dates;
  };

  const getEntriesForDate = (dateStr) => {
    return savedEntries.filter(e => {
      const d = new Date(e.timestamp);
      return d.toISOString().split('T')[0] === dateStr;
    });
  };

  const getFilteredDiaryEntries = () => {
    const dayEntries = getEntriesForDate(diaryDate);
    if (sentimentFilter === 'all') return dayEntries;
    return dayEntries.filter(e => e.sentiment === sentimentFilter);
  };

  const navigateDiary = (direction) => {
    const dates = getUniqueDates();
    if (dates.length === 0) return;
    const currentIdx = dates.indexOf(diaryDate);
    let newIdx;
    if (direction === 'prev') {
      newIdx = currentIdx === -1 ? 0 : Math.min(currentIdx + 1, dates.length - 1);
    } else {
      newIdx = currentIdx <= 0 ? 0 : currentIdx - 1;
    }
    if (dates[newIdx] === diaryDate) return;
    setPageFlip(direction);
    setTimeout(() => {
      setDiaryDate(dates[newIdx]);
      setSentimentFilter('all');
      setExpandedEntry(null);
      setHoveredEntry(null);
      setAddingForDate(null);
      setAddContent('');
      setEditingEntryId(null);
      setEditContent('');
      setPageFlip('');
    }, 280);
  };

  const handleGoToPage = (pageNumStr) => {
    const dates = getUniqueDates();
    if (dates.length === 0) return;
    const pageNum = parseInt(pageNumStr, 10);
    if (isNaN(pageNum) || pageNum < 1 || pageNum > dates.length) return;
    // pages displayed as 1=most recent (dates[0]), last=oldest
    const newIdx = dates.length - pageNum;
    const newDate = dates[newIdx];
    if (newDate === diaryDate) return;
    setPageFlip('prev');
    setTimeout(() => {
      setDiaryDate(newDate);
      setSentimentFilter('all');
      setExpandedEntry(null);
      setHoveredEntry(null);
      setAddingForDate(null);
      setAddContent('');
      setEditingEntryId(null);
      setEditContent('');
      setPageFlip('');
    }, 280);
    setShowGoToPage(false);
    setGoToPageInput('');
  };

  const formatDiaryDate = (dateStr) => {
    const d = new Date(dateStr + 'T12:00:00');
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];
    
    if (dateStr === todayStr) return { day: 'Today', full: d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) };
    if (dateStr === yesterdayStr) return { day: 'Yesterday', full: d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) };
    return { day: d.toLocaleDateString('en-US', { weekday: 'long' }), full: d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) };
  };

  const canGoNext = () => {
    const dates = getUniqueDates();
    const idx = dates.indexOf(diaryDate);
    return idx > 0;
  };

  const canGoPrev = () => {
    const dates = getUniqueDates();
    const idx = dates.indexOf(diaryDate);
    return idx < dates.length - 1;
  };

  const diaryPageEntries = getFilteredDiaryEntries();
  const diaryDateInfo = formatDiaryDate(diaryDate);
  // ─────────────────────────────────────────────────────────────────────

  const totalEntries = savedEntries.length;
  const positiveCount = savedEntries.filter(e => e.sentiment === 'positive').length;

  return (
    <div style={styles.container}>
      {/* Background Elements */}
      <div style={styles.bgShape1} />
      <div style={styles.bgShape2} />
      
      <div style={{...(viewMode === 'entries' ? styles.contentWide : styles.content), opacity: isLoaded ? 1 : 0, transform: isLoaded ? 'translateY(0)' : 'translateY(20px)'}}>
        
        {/* Header */}
        <header className="ja-header" style={styles.header}>
          <div style={styles.headerLeft}>
            <span style={styles.logo}>✍️</span>
            <div>
              <h1 style={styles.title}>Journal</h1>
              <p style={styles.subtitle}>A safe space for your thoughts</p>
            </div>
          </div>
          
          <nav style={styles.nav}>
            <button onClick={() => { setViewMode('write'); setViewKey(k => k+1); }} className={`ja-nav-tab${viewMode==='write'?' ja-nav-active':''}`} style={{...styles.navTab, ...(viewMode === 'write' ? styles.navTabActive : {})}}>
              <span>✏️</span> Write
            </button>
            <button onClick={() => { setViewMode('gratitude'); setViewKey(k => k+1); }} className={`ja-nav-tab${viewMode==='gratitude'?' ja-nav-active':''}`} style={{...styles.navTab, ...(viewMode === 'gratitude' ? styles.navTabGratitude : {})}}>
              <span>🙏</span> Gratitude
            </button>
            <button onClick={() => { setViewMode('entries'); setViewKey(k => k+1); }} className={`ja-nav-tab${viewMode==='entries'?' ja-nav-active':''}`} style={{...styles.navTab, ...(viewMode === 'entries' ? styles.navTabActive : {})}}>
              <span>📚</span> Entries
              {totalEntries > 0 && <span style={styles.badge}>{totalEntries}</span>}
            </button>
          </nav>

          <div style={styles.headerRight}>
            {viewMode === 'entries' && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  // Set calendar to month of the current diary date
                  const d = new Date(diaryDate + 'T00:00:00');
                  setCalendarMonth(new Date(d.getFullYear(), d.getMonth(), 1));
                  setShowCalendar(true);
                }}
                className="jcal-btn"
                title="View journal calendar"
              >
                <span>📅</span> Calendar
              </button>
            )}
            <button onClick={() => onNavigate('dashboard')} className="ja-back" style={styles.backBtn}>
              <span>🏠</span> Dashboard
            </button>
            <button onClick={onLogout} className="ja-logout" style={styles.logoutBtn}>Sign out</button>
          </div>
        </header>

        {/* Messages */}
        {error && (
          <div className="ja-banner" style={styles.errorBanner}>
            <span>⚠️</span> {error}
            <button onClick={() => setError('')} className="ja-dismiss" style={styles.dismissBtn}>×</button>
          </div>
        )}
        
        {success && (
          <div className="ja-banner" style={styles.successBanner}>
            <span style={{...styles.successCheck, animation: 'jSpinEmoji 0.5s ease'}}>✓</span>
            <div>
              <strong>{success.message}</strong>
              <p style={{margin: '4px 0 0', fontSize: '13px', opacity: 0.8}}>
                Mood detected: {
                  success.sentiment === 'positive' ? '🌱 Positive' :
                  success.sentiment === 'negative' ? '🌧️ Difficult' :
                  success.sentiment === 'crisis' ? '💙 Crisis — please reach out' :
                  '🌤️ Neutral'
                }
              </p>
            </div>
          </div>
        )}

        {/* Coping Strategies Modal */}
        {copingStrategies.length > 0 && (
          <div className="ja-overlay" style={styles.copingOverlay}>
            <div className="ja-modal" style={styles.copingCard}>
              <div style={styles.copingHeader}>
                <span style={{fontSize: '32px'}}>💙</span>
                <div>
                  <h3 style={{margin: 0, color: '#5a6c7a'}}>We noticed you might be having a hard time</h3>
                  <p style={{margin: '4px 0 0', color: '#7a8a97', fontSize: '14px'}}>Here are some things that might help</p>
                </div>
              </div>
              <div style={styles.copingList}>
                {copingStrategies.map((s, i) => (
                  <div key={i} style={{...styles.copingItem, animation: `jStaggerItem 0.35s ease ${i * 0.1 + 0.2}s both`}}>
                    <div style={styles.copingItemTitle}>{s.title}</div>
                    <p style={styles.copingItemDesc}>{s.description}</p>
                    <span style={styles.copingDuration}>{s.duration}</span>
                  </div>
                ))}
              </div>
              <button onClick={() => setCopingStrategies([])} className="ja-coping-btn" style={styles.copingDismiss}>
                Thank you, I'll try these 💚
              </button>
            </div>
          </div>
        )}

        {/* Main Content */}
        <main style={styles.main}>
          
          {/* Write Mode */}
          {viewMode === 'write' && (
            <div className="ja-view" key={'write-'+viewKey} style={styles.writeContainer}>
              <div style={styles.writeCard}>
                {/* Mood Selection */}
                <div style={styles.section}>
                  <h3 style={{...styles.sectionTitle, animation: 'jFadeSlide 0.3s ease 0.1s both'}}>How are you feeling?</h3>
                  <div style={styles.moodGrid}>
                    {moodOptions.map((mood, i) => (
                      <button
                        key={mood.id}
                        onClick={() => toggleMood(mood.id)}
                        className={`ja-mood${selectedMoods.includes(mood.id) ? ' ja-mood-selected' : ''}`}
                        style={{
                          ...styles.moodBtn,
                          background: selectedMoods.includes(mood.id) 
                            ? `linear-gradient(135deg, ${mood.color}40, ${mood.color}20)` 
                            : 'rgba(255,255,255,0.6)',
                          borderColor: selectedMoods.includes(mood.id) ? mood.color : 'transparent',
                          transform: selectedMoods.includes(mood.id) ? 'scale(1.05)' : 'scale(1)',
                          animation: `jPopIn 0.35s cubic-bezier(0.16,1,0.3,1) ${i * 0.05 + 0.15}s both`,
                        }}
                      >
                        <span style={styles.moodEmoji}>{mood.emoji}</span>
                        <span style={{...styles.moodLabel, color: selectedMoods.includes(mood.id) ? mood.color : '#7a8a87'}}>{mood.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tags */}
                <div style={styles.section}>
                  <h3 style={{...styles.sectionTitle, animation: 'jFadeSlide 0.3s ease 0.55s both'}}>What's this about? <span style={styles.optional}>(optional)</span></h3>
                  <div style={styles.tagGrid}>
                    {tagOptions.map((tag, i) => (
                      <button
                        key={tag.id}
                        onClick={() => toggleTag(tag.id)}
                        className="ja-tag"
                        style={{
                          ...styles.tagBtn,
                          background: selectedTags.includes(tag.id) ? `${tag.color}30` : 'rgba(255,255,255,0.6)',
                          borderColor: selectedTags.includes(tag.id) ? tag.color : 'transparent',
                          color: selectedTags.includes(tag.id) ? tag.color : '#7a8a87',
                          animation: `jStaggerItem 0.3s ease ${i * 0.05 + 0.6}s both`,
                        }}
                      >
                        {tag.emoji} {tag.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Writing Area */}
                <div style={{...styles.section, animation: 'jFadeSlide 0.4s ease 0.8s both'}}>
                  <div style={styles.textareaHeader}>
                    <h3 style={styles.sectionTitle}>{currentPrompt}</h3>
                    {voiceSupported && (
                      <button onClick={toggleVoiceRecording} className="ja-voice" style={{...styles.voiceBtn, background: isRecording ? '#fca5a5' : 'rgba(255,255,255,0.8)'}}>
                        {isRecording ? '🔴 Recording...' : '🎤 Voice'}
                      </button>
                    )}
                  </div>
                  <textarea
                    ref={textareaRef}
                    value={entry}
                    onChange={(e) => setEntry(e.target.value)}
                    placeholder="Start writing... let your thoughts flow freely"
                    className="ja-textarea"
                    style={styles.textarea}
                    rows={8}
                  />

                  {/* ── Image Attach Area ── */}
                  <div style={styles.imageAttachArea}>
                    {entryImagePreview ? (
                      <div style={styles.imagePreviewWrap}>
                        <img
                          src={entryImagePreview}
                          alt="Entry attachment"
                          style={styles.imagePreviewThumb}
                        />
                        <div style={styles.imagePreviewInfo}>
                          <span style={styles.imagePreviewName}>📎 {entryImage?.name}</span>
                          <span style={styles.imagePreviewSize}>
                            {(entryImage?.size / 1024).toFixed(0)} KB
                          </span>
                        </div>
                        <button
                          onClick={() => { setEntryImage(null); setEntryImagePreview(null); if(imageInputRef.current) imageInputRef.current.value=''; }}
                          style={styles.imageRemoveBtn}
                          title="Remove image"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => imageInputRef.current?.click()}
                        style={styles.imageAttachBtn}
                        className="ja-img-attach"
                      >
                        <span style={{fontSize:'18px'}}>🖼️</span>
                        <span>Attach a photo</span>
                      </button>
                    )}
                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/*"
                      style={{display:'none'}}
                      onChange={handleImageSelect}
                    />
                  </div>

                  <div style={styles.textareaFooter}>
                    <span style={styles.wordCount}>
                      {entry.trim().split(/\s+/).filter(Boolean).length} words
                    </span>
                    <button
                      onClick={handleSave}
                      disabled={!entry.trim() || isSaving || isUploadingImage}
                      className={`ja-save${isSaving ? ' ja-save-pulse' : ''}`}
                      style={{...styles.saveBtn, opacity: !entry.trim() || isSaving ? 0.5 : 1}}
                    >
                      {isUploadingImage ? '📤 Uploading...' : isSaving ? 'Saving...' : '🌿 Save Entry'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Gratitude Mode */}
          {viewMode === 'gratitude' && (
            <div className="ja-view" key={'grat-'+viewKey} style={styles.gratitudeContainer}>
              <div style={styles.gratitudeCard}>
                <div style={{...styles.gratitudeHeader, animation: 'jFadeSlide 0.35s ease 0.1s both'}}>
                  <span style={{...styles.gratitudeIcon, animation: 'jPopIn 0.4s ease 0.2s both'}}>🙏</span>
                  <div>
                    <h2 style={styles.gratitudeTitle}>Gratitude Practice</h2>
                    <p style={styles.gratitudeSubtitle}>Take a moment to appreciate the good things</p>
                  </div>
                </div>

                <div style={styles.gratitudeList}>
                  {gratitudeItems.map((item, index) => (
                    <div key={index} style={{...styles.gratitudeInputRow, animation: `jGratSlide 0.35s ease ${index * 0.08 + 0.25}s both`}}>
                      <span style={{...styles.gratitudeNum, animation: `jPopIn 0.3s ease ${index * 0.08 + 0.3}s both`}}>{index + 1}</span>
                      <input
                        type="text"
                        value={item}
                        onChange={(e) => {
                          const newItems = [...gratitudeItems];
                          newItems[index] = e.target.value;
                          setGratitudeItems(newItems);
                        }}
                        placeholder={index === 0 ? "Something that brought me joy..." : index === 1 ? "Someone I appreciate..." : "A small blessing..."}
                        className="ja-grat-input"
                        style={styles.gratitudeInput}
                      />
                    </div>
                  ))}
                </div>

                <button onClick={() => setGratitudeItems([...gratitudeItems, ''])} className="ja-add-btn" style={{...styles.addMoreBtn, animation: 'jFadeSlide 0.3s ease 0.55s both'}}>
                  + Add another
                </button>

                <button
                  onClick={handleSaveGratitude}
                  disabled={gratitudeItems.every(i => !i.trim()) || isSaving}
                  className="ja-grat-save"
                  style={{...styles.gratitudeSaveBtn, opacity: gratitudeItems.every(i => !i.trim()) ? 0.5 : 1, animation: 'jFadeSlide 0.35s ease 0.6s both'}}
                >
                  {isSaving ? 'Saving...' : '💜 Save Gratitude'}
                </button>
              </div>
            </div>
          )}

          {/* Entries View — Diary Page */}
          {viewMode === 'entries' && (
            <div style={ds.diaryOuter}>
              {/* Search in margin style */}
              <div style={{display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px', paddingLeft: '12px', animation: 'jFadeSlide 0.3s ease 0.05s both'}}>
                <span style={{fontFamily: '"Caveat", cursive', fontSize: '14px', color: '#b0a090', flexShrink: 0}}>🔍 search</span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="search my entries..."
                  className="diary-search-field"
                />
                <select
                  value={filterTag}
                  onChange={e => setFilterTag(e.target.value)}
                  style={{
                    fontFamily: '"Caveat", cursive',
                    fontSize: '14px',
                    background: 'transparent',
                    border: 'none',
                    borderBottom: '1.5px solid rgba(180,160,130,0.35)',
                    color: filterTag ? '#5a4a3a' : '#b0a090',
                    outline: 'none',
                    padding: '4px 4px',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <option value="">all topics</option>
                  {tagOptions.map(t => (
                    <option key={t.id} value={t.id}>{t.emoji} {t.label}</option>
                  ))}
                </select>
              </div>

              {/* ── ALWAYS-ON Two-Page Diary Spread ── */}
              {(() => {
                const dayImages = diaryPageEntries.filter(e => e.image_url);
                const hasRealImages = dayImages.length > 0;

                // One deterministic placeholder image per day (seeded by date)
                const allPlaceholders = [
                  { url: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=600&q=70', label: 'mountains' },
                  { url: 'https://images.unsplash.com/photo-1490730141103-6cac27aaab94?w=600&q=70', label: 'sunrise' },
                  { url: 'https://images.unsplash.com/photo-1501854140801-50d01698950b?w=600&q=70', label: 'meadow' },
                  { url: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=600&q=70', label: 'forest' },
                  { url: 'https://images.unsplash.com/photo-1518173946687-a4c8892bbd9f?w=600&q=70', label: 'flowers' },
                  { url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&q=70', label: 'ocean' },
                  { url: 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=600&q=70', label: 'lake' },
                  { url: 'https://images.unsplash.com/photo-1465146344425-f00d5f5c8f07?w=600&q=70', label: 'wildflowers' },
                  { url: 'https://images.unsplash.com/photo-1540390769625-2fc3f8b1d50c?w=600&q=70', label: 'stars' },
                ];
                const seed = diaryDate.split('-').reduce((a,v)=>a+parseInt(v),0);
                const singlePlaceholder = allPlaceholders[seed % allPlaceholders.length];

                return (
                <div
                  className="ja-diary"
                  key={'diary-'+diaryDate}
                  style={{
                    ...ds.diarySpread,
                    opacity: pageFlip ? 0 : 1,
                    transform: pageFlip === 'prev'
                      ? 'perspective(1200px) rotateY(-4deg) translateX(-20px)'
                      : pageFlip === 'next'
                      ? 'perspective(1200px) rotateY(4deg) translateX(20px)'
                      : 'perspective(1200px) rotateY(0deg)',
                    transition: 'opacity 0.25s ease, transform 0.25s ease',
                  }}
                >
                  {/* ── LEFT PAGE — blank, no lines ── */}
                  <div style={ds.leftPage}>
                    {/* Corner fold only — no lines, no punches */}
                    <div style={{position:'absolute',bottom:0,right:0,width:'28px',height:'28px',background:'linear-gradient(225deg,#e8dfc8 45%,rgba(200,180,140,0.3) 45%)',borderTopLeftRadius:'4px',borderBottomRightRadius:'12px',zIndex:3,pointerEvents:'none'}} />

                    <div style={ds.leftPageContent}>
                      <div style={ds.leftPageLabel}>
                        {hasRealImages ? '📸 memories' : ''}
                      </div>

                      <div style={ds.photoGrid}>
                        {hasRealImages ? (
                          /* ── Real photos — size adapts to count ── */
                          (() => {
                            const n = dayImages.length;
                            const rotations = [-1.8, 1.3, -0.7, 2.1, -1.4, 0.9];

                            // Layout configs per count
                            if (n === 1) {
                              // Single image: large, centred, slight tilt
                              return (
                                <div style={{position:'absolute',inset:'24px',display:'flex',alignItems:'center',justifyContent:'center'}}>
                                  <div className="diary-photo-frame" style={{...ds.photoFrame, transform:'rotate(-1.2deg)', width:'88%', boxShadow:'0 8px 36px rgba(80,60,30,0.22), 0 2px 8px rgba(0,0,0,0.1)'}}>
                                    <img src={`${API_BASE}${dayImages[0].image_url}`} alt="diary memory"
                                      style={{...ds.photoImg, width:'100%', height:'360px'}}
                                      onError={ev=>{ev.target.style.display='none'}} />
                                    <div style={ds.photoCaption}>
                                      <span style={{fontFamily:'var(--diary-font,"Caveat",cursive)',fontSize:'12px',color:'#8a7a6a'}}>
                                        {new Date(dayImages[0].timestamp).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              );
                            }
                            if (n === 2) {
                              // Two images: stacked vertically, slight opposing tilts
                              return (
                                <div style={{position:'absolute',inset:'20px',display:'flex',flexDirection:'column',gap:'18px',alignItems:'center',justifyContent:'center'}}>
                                  {dayImages.map((item, i) => (
                                    <div key={item.id||i} className="diary-photo-frame" style={{...ds.photoFrame, transform:`rotate(${i===0?-1.5:1.4}deg)`, width:'84%', boxShadow:'0 6px 28px rgba(80,60,30,0.2), 0 2px 6px rgba(0,0,0,0.09)'}}>
                                      <img src={`${API_BASE}${item.image_url}`} alt="diary memory"
                                        style={{...ds.photoImg, width:'100%', height:'220px'}}
                                        onError={ev=>{ev.target.style.display='none'}} />
                                      <div style={ds.photoCaption}>
                                        <span style={{fontFamily:'var(--diary-font,"Caveat",cursive)',fontSize:'11px',color:'#8a7a6a'}}>
                                          {new Date(item.timestamp).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}
                                        </span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              );
                            }
                            if (n === 3) {
                              // Three: one large on top, two small below
                              return (
                                <div style={{position:'absolute',inset:'20px',display:'flex',flexDirection:'column',gap:'14px',alignItems:'center',justifyContent:'center'}}>
                                  <div className="diary-photo-frame" style={{...ds.photoFrame, transform:'rotate(-1.0deg)', width:'82%', boxShadow:'0 6px 28px rgba(80,60,30,0.2)'}}>
                                    <img src={`${API_BASE}${dayImages[0].image_url}`} alt="diary memory"
                                      style={{...ds.photoImg, width:'100%', height:'210px'}}
                                      onError={ev=>{ev.target.style.display='none'}} />
                                    <div style={ds.photoCaption}><span style={{fontFamily:'var(--diary-font,"Caveat",cursive)',fontSize:'11px',color:'#8a7a6a'}}>{new Date(dayImages[0].timestamp).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}</span></div>
                                  </div>
                                  <div style={{display:'flex',gap:'12px',width:'82%'}}>
                                    {dayImages.slice(1).map((item, i) => (
                                      <div key={item.id||i} className="diary-photo-frame" style={{...ds.photoFrame, transform:`rotate(${i===0?1.6:-1.3}deg)`, flex:1, boxShadow:'0 4px 18px rgba(80,60,30,0.18)'}}>
                                        <img src={`${API_BASE}${item.image_url}`} alt="diary memory"
                                          style={{...ds.photoImg, width:'100%', height:'150px'}}
                                          onError={ev=>{ev.target.style.display='none'}} />
                                        <div style={ds.photoCaption}><span style={{fontFamily:'var(--diary-font,"Caveat",cursive)',fontSize:'10px',color:'#8a7a6a'}}>{new Date(item.timestamp).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}</span></div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              );
                            }
                            // 4+ photos: 2×2 grid with slight rotations
                            const rows = [dayImages.slice(0,2), dayImages.slice(2,4)];
                            return (
                              <div style={{position:'absolute',inset:'20px',display:'flex',flexDirection:'column',gap:'12px',alignItems:'center',justifyContent:'center'}}>
                                {rows.map((row, ri) => (
                                  <div key={ri} style={{display:'flex',gap:'10px',width:'90%'}}>
                                    {row.map((item, ci) => (
                                      <div key={item.id||ci} className="diary-photo-frame" style={{...ds.photoFrame, transform:`rotate(${rotations[(ri*2+ci)%rotations.length]}deg)`, flex:1, boxShadow:'0 4px 16px rgba(80,60,30,0.16)'}}>
                                        <img src={`${API_BASE}${item.image_url}`} alt="diary memory"
                                          style={{...ds.photoImg, width:'100%', height:'148px'}}
                                          onError={ev=>{ev.target.style.display='none'}} />
                                        <div style={ds.photoCaption}><span style={{fontFamily:'var(--diary-font,"Caveat",cursive)',fontSize:'10px',color:'#8a7a6a'}}>{new Date(item.timestamp).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}</span></div>
                                      </div>
                                    ))}
                                  </div>
                                ))}
                                {n > 4 && (
                                  <div style={{fontFamily:'"Caveat",cursive',fontSize:'13px',color:'rgba(140,118,90,0.55)'}}>+{n-4} more</div>
                                )}
                              </div>
                            );
                          })()
                        ) : (
                          /* ── Single faded placeholder — centred, large ── */
                          <div style={ds.placeholderWrap}>
                            <img
                              src={singlePlaceholder.url}
                              alt={singlePlaceholder.label}
                              style={ds.placeholderImg}
                              onError={ev => { ev.target.style.display='none'; }}
                            />
                            <div style={ds.placeholderHint}>
                              📷 attach a photo to your entry
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* ── CENTRE SPINE ── */}
                  <div style={ds.centreSpine} />

                  {/* ── RIGHT PAGE ── */}
                  <div className="ja-diary-page" style={{...ds.rightPage, '--diary-font': fontOptions.find(f=>f.id===diaryFont)?.fontFamily || '\'Caveat\', cursive'}}>
                  {/* Ruled lines background */}
                  <div className="ja-ruled" style={ds.ruledLines} />
                  {/* Red margin line */}
                  <div className="ja-margin" style={ds.marginLine} />
                  {/* Hole punches */}
                  <div className="ja-punch" style={ds.holePunch1} />
                  <div className="ja-punch" style={ds.holePunch2} />
                  <div className="ja-punch" style={ds.holePunch3} />

                  {/* Page content wrapper */}
                  <div style={{...ds.pageContent, position: 'relative'}}>
                  {/* Top double rule under date area */}
                  <div className="diary-top-rule" />
                  {/* Page corner fold */}
                  <div className="diary-corner-fold" />

                  {/* ── FONT PICKER ── */}
                  <button
                    className="diary-font-picker-btn"
                    onClick={() => { setShowFontPicker(p => !p); setShowGoToPage(false); }}
                    title="Change handwriting font"
                  >
                    <span style={{fontSize: '16px'}}>✒️</span>
                    <span>Aa</span>
                  </button>
                  {showFontPicker && (
                    <div className="diary-font-picker-panel" onClick={e => e.stopPropagation()}>
                      <div className="diary-font-panel-title">Choose your handwriting</div>
                      {fontOptions.map(f => (
                        <button
                          key={f.id}
                          className={`diary-font-option${diaryFont === f.id ? ' active' : ''}`}
                          onClick={() => { setDiaryFont(f.id); setShowFontPicker(false); }}
                        >
                          <span className="diary-font-option-name">{f.label}</span>
                          <span className="diary-font-option-sample" style={{fontFamily: f.fontFamily}}>{f.sample}</span>
                          <span className="diary-font-option-check">✓</span>
                        </button>
                      ))}
                    </div>
                  )}

                    {/* Date header */}
                    <div style={{animation: 'jFadeSlide 0.35s ease 0.1s both'}}>
                      <div className="diary-date-block">
                        <span className="diary-date-big-num">
                          {new Date(diaryDate + 'T12:00:00').getDate()}
                        </span>
                        <div className="diary-date-text-col">
                          <span className="diary-date-weekday">{diaryDateInfo.day}</span>
                          <span className="diary-date-full">{diaryDateInfo.full}</span>
                        </div>
                        <span className="diary-date-icon">🖋️</span>
                      </div>
                      <div className="diary-date-rule" />
                    </div>

                    {/* Sentiment filter tabs */}
                    <div style={{display: 'flex', gap: '6px', marginBottom: '20px', flexWrap: 'wrap', animation: 'jFadeSlide 0.3s ease 0.25s both'}}>
                      {[
                        { key: 'all', label: 'All entries', icon: '📋' },
                        { key: 'positive', label: 'Positive', icon: '🌱' },
                        { key: 'neutral', label: 'Neutral', icon: '🌤️' },
                        { key: 'negative', label: 'Difficult', icon: '🌧️' },
                      ].map(f => (
                        <button
                          key={f.key}
                          className="ja-filter"
                          onClick={() => setSentimentFilter(f.key)}
                          style={{
                            fontFamily: '"Caveat", cursive',
                            fontSize: '14px',
                            fontWeight: sentimentFilter === f.key ? '700' : '600',
                            padding: '5px 13px',
                            borderRadius: '4px',
                            border: sentimentFilter === f.key ? '1px solid rgba(90,74,58,0.2)' : '1px solid transparent',
                            background: sentimentFilter === f.key ? 'rgba(90,74,58,0.07)' : 'transparent',
                            color: sentimentFilter === f.key ? '#5a4a3a' : '#9a8a7a',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            transition: 'all 0.2s ease',
                            letterSpacing: '0.2px',
                          }}
                        >
                          <span>{f.icon}</span> {f.label}
                        </button>
                      ))}
                    </div>

                    {/* Entries for this day */}
                    <div style={ds.entriesArea}>
                      {diaryPageEntries.length === 0 ? (
                        <div style={{...ds.emptyDiary, animation: 'jRiseIn 0.45s ease 0.3s both'}}>
                          <span style={{...ds.emptyDiaryIcon, animation: 'jPopIn 0.4s ease 0.4s both'}}>
                            {getEntriesForDate(diaryDate).length === 0 ? '✨' : '🔍'}
                          </span>
                          <p style={ds.emptyDiaryText}>
                            {getEntriesForDate(diaryDate).length === 0
                              ? 'No entries on this day. A blank page is full of possibility.'
                              : `No ${sentimentFilter} entries on this day.`
                            }
                          </p>
                          {getEntriesForDate(diaryDate).length === 0 && (
                            <button onClick={() => setViewMode('write')} className="ja-empty-btn" style={ds.writeNewBtn}>
                              ✏️ Start writing
                            </button>
                          )}
                        </div>
                      ) : (
                        diaryPageEntries.map((entry, idx) => {
                          const content = entry.content || entry.entry || '';
                          const sentimentInfo = getSentimentInfo(entry.sentiment);
                          const isExpanded = expandedEntry === entry.id;
                          const isGratitude = entry.type === 'gratitude';

                          return (
                            <div
                              key={entry.id || idx}
                              className={`ja-entry diary-leaf${isGratitude ? ' grat-entry-leaf' : ''}`}
                              onMouseEnter={() => setHoveredEntry(entry.id)}
                              onMouseLeave={() => setHoveredEntry(null)}
                              style={{
                                animation: `jEntrySlide 0.4s cubic-bezier(0.16,1,0.3,1) ${idx * 0.08 + 0.2}s both`,
                                padding: '0',
                              }}
                            >
                              {/* Left margin column — time + mood icons */}
                              <div className="diary-margin-col">
                                <span className="diary-time-stamp" >{formatTime(entry.timestamp)}</span>
                                <div className="diary-mood-marginalia">
                                  {entry.moods?.slice(0, 3).map(m => (
                                    <span key={m} className="diary-mood-icon" title={moodOptions.find(mo => mo.id === m)?.label}>
                                      {getMoodEmoji(m)}
                                    </span>
                                  ))}
                                </div>
                                <span className="diary-entry-num" >#{idx + 1}</span>
                              </div>

                              {/* Main content column */}
                              <div className={`diary-main-col`}>
                                {/* Top row: gratitude badge + sentiment stamp */}
                                <div className="diary-entry-top">
                                  <div>
                                    {isGratitude && (
                                      <span className="diary-grat-seal" style={{animation: `jPopIn 0.35s ease ${idx * 0.08 + 0.3}s both`}}>
                                        🙏 Gratitude
                                      </span>
                                    )}
                                    {entry.image_url && (
                                      <span style={{
                                        fontFamily: 'var(--diary-font,"Caveat",cursive)',
                                        fontSize: '12px',
                                        color: '#8a7a9a',
                                        background: 'rgba(180,160,200,0.12)',
                                        border: '1px solid rgba(180,160,200,0.25)',
                                        borderRadius: '20px',
                                        padding: '2px 10px 2px 6px',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                        animation: `jPopIn 0.35s ease ${idx * 0.08 + 0.35}s both`,
                                      }}>
                                        📸 photo
                                      </span>
                                    )}
                                  </div>
                                  <div
                                    className="diary-sentiment-stamp"
                                    title={sentimentInfo.label}
                                    style={{
                                      background: `${sentimentInfo.color}20`,
                                      border: `1.5px solid ${sentimentInfo.color}45`,
                                      animation: `jPopIn 0.4s ease ${idx * 0.08 + 0.25}s both`,
                                    }}
                                  >
                                    {sentimentInfo.emoji}
                                  </div>
                                </div>

                                {/* Dear Diary opener */}
                                <p className="diary-dear" style={{fontSize: '16px'}}>Dear Diary,</p>

                                {/* Entry body in handwriting font */}
                                <p className="diary-body-text" style={{margin: '0 0 4px'}}>
                                  {isExpanded ? content : (content.length > 240 ? content.slice(0, 240) + '…' : content)}
                                </p>

                                {/* Read more / less */}
                                {content.length > 240 && (
                                  <button
                                    className="diary-read-btn"
                                    onClick={() => setExpandedEntry(isExpanded ? null : entry.id)}
                                  >
                                    {isExpanded ? '↑ close' : 'read more…'}
                                  </button>
                                )}

                                {/* Tags as stickers */}
                                {entry.tags?.length > 0 && (
                                  <div className="diary-tags-row">
                                    {entry.tags.map(tagId => {
                                      const tag = getTagInfo(tagId);
                                      const tagColors = {
                                        work: { bg: 'rgba(147,197,253,0.18)', border: '#93c5fd' },
                                        family: { bg: 'rgba(125,211,163,0.18)', border: '#7dd3a3' },
                                        health: { bg: 'rgba(252,165,165,0.18)', border: '#fca5a5' },
                                        relationships: { bg: 'rgba(249,168,212,0.18)', border: '#f9a8d4' },
                                        personal: { bg: 'rgba(165,180,200,0.18)', border: '#a5b4c8' },
                                        sleep: { bg: 'rgba(196,167,231,0.18)', border: '#c4a7e7' },
                                      };
                                      const tc = tagColors[tagId] || { bg: 'rgba(200,190,170,0.18)', border: '#c8bfaa' };
                                      return (
                                        <span
                                          key={tagId}
                                          className="diary-tag-sticker"
                                          style={{
                                            background: tc.bg,
                                            borderLeftColor: tc.border,
                                            color: '#6a6050',
                                          }}
                                        >
                                          {tag.emoji} {tag.label}
                                        </span>
                                      );
                                    })}
                                  </div>
                                )}

                                {/* Footer row with edit + delete */}
                                <div className="diary-footer-row">
                                  <span style={{fontFamily: 'inherit', fontSize: '15px', color: 'rgba(120,100,80,0.5)', fontStyle: 'italic', letterSpacing: '0.3px'}}>
                                    — {username}
                                  </span>
                                  <div style={{display: 'flex', gap: '6px', alignItems: 'center'}}>
                                    <button
                                      className="ja-edit"
                                      onClick={() => handleEditStart(entry)}
                                      style={{
                                        fontFamily: '"Caveat", cursive',
                                        fontSize: '13px',
                                        color: '#6a9a5a',
                                        background: 'none',
                                        border: 'none',
                                        cursor: 'pointer',
                                        padding: '2px 6px',
                                        opacity: 0,
                                        transition: 'opacity 0.3s ease',
                                      }}
                                    >
                                      ✏ edit
                                    </button>
                                    <button
                                      className="ja-del"
                                      onClick={() => handleDelete(entry.id)}
                                      style={{
                                        fontFamily: '"Caveat", cursive',
                                        fontSize: '13px',
                                        color: '#b08080',
                                        background: 'none',
                                        border: 'none',
                                        cursor: 'pointer',
                                        padding: '2px 6px',
                                        opacity: 0,
                                        transition: 'opacity 0.3s ease',
                                      }}
                                    >
                                      ✕ remove
                                    </button>
                                  </div>
                                </div>

                                {/* Inline edit panel */}
                                {editingEntryId === entry.id && (
                                  <div className="ja-edit-panel">
                                    <textarea
                                      className="ja-edit-textarea"
                                      value={editContent}
                                      onChange={e => setEditContent(e.target.value)}
                                      rows={4}
                                      autoFocus
                                    />
                                    <div className="ja-edit-actions">
                                      <button className="ja-edit-cancel" onClick={handleEditCancel}>cancel</button>
                                      <button
                                        className="ja-edit-save"
                                        onClick={() => handleEditSave(entry.id)}
                                        disabled={!editContent.trim() || isEditSaving}
                                      >
                                        {isEditSaving ? 'saving…' : '✓ save changes'}
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                      {/* Hand-drawn separators between entries */}
                      {diaryPageEntries.length > 0 && diaryPageEntries.map((_, idx) =>
                        idx < diaryPageEntries.length - 1 ? (
                          <div key={`sep-${idx}`} style={{marginLeft: '72px', marginTop: '8px', marginBottom: '8px', opacity: 0.45}}>
                            <svg width="100%" height="12" viewBox="0 0 400 12" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M0,6 Q20,3 40,6 Q60,9 80,6 Q100,3 120,6 Q140,9 160,6 Q180,3 200,6 Q220,9 240,6 Q260,3 280,6 Q300,9 320,6 Q340,3 360,6 Q380,9 400,6" stroke="rgba(160,130,90,0.5)" strokeWidth="1.2" fill="none" strokeLinecap="round"/>
                            </svg>
                          </div>
                        ) : null
                      )}

                      {/* ── Add-more-for-this-day button & inline panel ── */}
                      {addingForDate === diaryDate ? (
                        <div className="ja-add-day-panel" style={{'--diary-font': fontOptions.find(f=>f.id===diaryFont)?.fontFamily || '\'Caveat\', cursive'}}>
                          <span className="ja-add-day-label">✍️ Add another entry for {diaryDateInfo.day.toLowerCase()}</span>
                          <textarea
                            className="ja-add-day-textarea"
                            value={addContent}
                            onChange={e => setAddContent(e.target.value)}
                            placeholder="Continue writing for this day…"
                            rows={4}
                            autoFocus
                          />
                          {/* Quick mood selector */}
                          <div className="ja-add-day-mood-row">
                            {moodOptions.map(mood => (
                              <button
                                key={mood.id}
                                className={`ja-add-day-mood-chip${addMoods.includes(mood.id) ? ' selected' : ''}`}
                                onClick={() => setAddMoods(prev =>
                                  prev.includes(mood.id)
                                    ? prev.filter(m => m !== mood.id)
                                    : prev.length < 3 ? [...prev, mood.id] : prev
                                )}
                                style={{
                                  background: addMoods.includes(mood.id) ? `${mood.color}30` : 'rgba(255,255,255,0.6)',
                                  borderColor: addMoods.includes(mood.id) ? mood.color : 'transparent',
                                }}
                              >
                                {mood.emoji} {mood.label}
                              </button>
                            ))}
                          </div>
                          <div className="ja-add-day-actions">
                            <button className="ja-add-day-cancel" onClick={() => { setAddingForDate(null); setAddContent(''); setAddMoods([]); setAddTags([]); }}>
                              cancel
                            </button>
                            <button
                              className="ja-add-day-save"
                              onClick={() => handleAddForDate(diaryDate)}
                              disabled={!addContent.trim() || isAddSaving}
                            >
                              {isAddSaving ? 'saving…' : '🌿 add entry'}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          className="ja-add-day-btn"
                          onClick={() => { setAddingForDate(diaryDate); setAddContent(''); setAddMoods([]); setAddTags([]); }}
                        >
                          <span>＋</span> add entry for this day
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Page navigation */}
                  <div style={{...ds.pageNav, animation: 'jFadeSlide 0.3s ease 0.4s both', position: 'relative'}}>
                    <button
                      className="diary-pnav-btn"
                      onClick={() => navigateDiary('prev')}
                      disabled={!canGoPrev()}
                    >
                      ← Previous Day
                    </button>

                    {/* Go-to-page centre */}
                    <div style={{position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
                      <button
                        className="diary-goto-btn"
                        onClick={() => { setShowGoToPage(p => !p); setShowFontPicker(false); }}
                        title="Jump to a page number"
                      >
                        {(() => {
                          const dates = getUniqueDates();
                          const idx = dates.indexOf(diaryDate);
                          return dates.length > 0 ? `page ${dates.length - idx} of ${dates.length}` : '';
                        })()}
                      </button>

                      {showGoToPage && (
                        <div className="diary-goto-popup" ref={goToPageRef}>
                          <span className="diary-goto-label">✍️ jump to page</span>
                          <input
                            className="diary-goto-input"
                            type="number"
                            min="1"
                            max={getUniqueDates().length}
                            value={goToPageInput}
                            autoFocus
                            onChange={e => setGoToPageInput(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') handleGoToPage(goToPageInput);
                              if (e.key === 'Escape') { setShowGoToPage(false); setGoToPageInput(''); }
                            }}
                            placeholder={String((() => {
                              const dates = getUniqueDates();
                              const idx = dates.indexOf(diaryDate);
                              return dates.length > 0 ? dates.length - idx : '';
                            })())}
                          />
                          <span style={{fontFamily: '"Caveat", cursive', fontSize: '12px', color: '#b0a090'}}>
                            1 – {getUniqueDates().length}
                          </span>
                          <button
                            className="diary-goto-go-btn"
                            onClick={() => handleGoToPage(goToPageInput)}
                          >
                            Go →
                          </button>
                        </div>
                      )}
                    </div>

                    <button
                      className="diary-pnav-btn"
                      onClick={() => navigateDiary('next')}
                      disabled={!canGoNext()}
                    >
                      Next Day →
                    </button>
                  </div>
                </div>
              </div>
              ); })()}

              {/* Footer */}
              <div style={{textAlign: 'center', padding: '14px 0 0', animation: 'jFadeSlide 0.3s ease 0.5s both'}}>
                <span style={{fontFamily: '"Caveat", cursive', fontSize: '15px', color: '#a09a90', letterSpacing: '0.5px'}}>
                  📚 {totalEntries} {totalEntries === 1 ? 'entry' : 'entries'} written &nbsp;·&nbsp; {positiveCount} positive {positiveCount === 1 ? 'day' : 'days'}
                </span>
              </div>
            </div>
          )}

        </main>

        {/* Footer */}
        <footer style={styles.footer}>
          <div style={styles.crisisBox}>
            <span>💙</span>
            <span>Need support? You're not alone. </span>
            <strong>988</strong> (call/text) · <strong>741741</strong> (text HELLO)
          </div>
        </footer>
        
      </div>
      {/* ── CALENDAR MODAL ── */}
      {showCalendar && ReactDOM.createPortal((() => {
        const year = calendarMonth.getFullYear();
        const month = calendarMonth.getMonth();
        const monthName = calendarMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

        // Build a set of dates that have entries (YYYY-MM-DD)
        const entryDates = new Set(
          savedEntries.map(e => new Date(e.timestamp).toISOString().split('T')[0])
        );

        // First day of month (0=Sun ... 6=Sat), days in month
        const firstDow = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const todayStr = new Date().toISOString().split('T')[0];

        // Build cells: leading blanks + day cells
        const cells = [];
        for (let i = 0; i < firstDow; i++) cells.push(null);
        for (let d = 1; d <= daysInMonth; d++) cells.push(d);

        // Month stats
        const monthPrefix = `${String(year)}-${String(month + 1).padStart(2, '0')}`;
        const daysWithEntry = [...entryDates].filter(d => d.startsWith(monthPrefix)).length;

        const prevMonth = () => setCalendarMonth(new Date(year, month - 1, 1));
        const nextMonth = () => setCalendarMonth(new Date(year, month + 1, 1));
        const isNextDisabled = new Date(year, month + 1, 1) > new Date();

        return (
          <div className="jcal-overlay" onClick={() => setShowCalendar(false)}>
            <div className="jcal-modal" onClick={e => e.stopPropagation()}>
              <button className="jcal-close" onClick={() => setShowCalendar(false)} title="Close">✕</button>

              {/* Header row */}
              <div className="jcal-header">
                <button className="jcal-nav-btn" onClick={prevMonth} title="Previous month">‹</button>
                <div className="jcal-title">{monthName}</div>
                <button className="jcal-nav-btn" onClick={nextMonth} disabled={isNextDisabled} title="Next month"
                  style={isNextDisabled ? {opacity: 0.35, cursor: 'default'} : {}}>›</button>
              </div>

              {/* Weekday labels */}
              <div className="jcal-weekdays">
                {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => (
                  <div key={d} className="jcal-weekday">{d}</div>
                ))}
              </div>

              {/* Day cells */}
              <div className="jcal-days">
                {cells.map((day, i) => {
                  if (day === null) return <div key={`blank-${i}`} className="jcal-day empty" />;
                  const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
                  const isFuture = dateStr > todayStr;
                  const isToday = dateStr === todayStr;
                  const hasEntry = entryDates.has(dateStr);
                  let cls = 'jcal-day';
                  if (isFuture) cls += ' future';
                  else if (hasEntry) cls += ' has-entry';
                  else cls += ' no-entry';
                  if (isToday) cls += ' today-marker';
                  return (
                    <div key={dateStr} className={cls} title={
                      isFuture ? dateStr :
                      hasEntry ? `${dateStr} — entry written ✓` :
                      `${dateStr} — no entry`
                    }>
                      {day}
                      {hasEntry && !isFuture && <span className="jcal-dot" />}
                    </div>
                  );
                })}
              </div>

              {/* Month stat */}
              <div className="jcal-month-stat">
                📖 {daysWithEntry} {daysWithEntry === 1 ? 'day' : 'days'} journaled this month
              </div>

              {/* Legend */}
              <div className="jcal-legend">
                <div className="jcal-legend-item">
                  <div className="jcal-legend-swatch" style={{background:'rgba(80,180,120,0.2)', borderColor:'rgba(80,180,120,0.4)'}} />
                  Entry written
                </div>
                <div className="jcal-legend-item">
                  <div className="jcal-legend-swatch" style={{background:'rgba(220,80,80,0.12)', borderColor:'rgba(220,80,80,0.25)'}} />
                  No entry
                </div>
                <div className="jcal-legend-item">
                  <div className="jcal-legend-swatch" style={{background:'rgba(200,190,175,0.12)', borderColor:'rgba(180,170,155,0.2)'}} />
                  Future
                </div>
              </div>
            </div>
          </div>
        );
      })(), document.body)}
    </div>
  );
};

const styles = {
  container: {
    minHeight: '100vh',
    background: 'linear-gradient(160deg, #f9f7f4 0%, #f0ebe4 30%, #e8f0e8 70%, #f5f0e8 100%)',
    position: 'relative',
    overflow: 'hidden',
    fontFamily: '"Nunito", "Segoe UI", sans-serif',
  },
  bgShape1: {
    position: 'absolute',
    top: '-5%',
    right: '-10%',
    width: '500px',
    height: '500px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(196,167,231,0.12) 0%, transparent 70%)',
    pointerEvents: 'none',
  },
  bgShape2: {
    position: 'absolute',
    bottom: '10%',
    left: '-15%',
    width: '600px',
    height: '600px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(125,211,163,0.1) 0%, transparent 70%)',
    pointerEvents: 'none',
  },
  content: {
    position: 'relative',
    zIndex: 1,
    maxWidth: '900px',
    margin: '0 auto',
    padding: '24px',
    transition: 'all 0.6s ease-out',
  },
  contentWide: {
    position: 'relative',
    zIndex: 1,
    maxWidth: '1380px',
    margin: '0 auto',
    padding: '24px',
    transition: 'all 0.6s ease-out',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '32px',
    flexWrap: 'wrap',
    gap: '16px',
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
  },
  logo: {
    fontSize: '32px',
  },
  title: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#4a5a47',
    margin: 0,
  },
  subtitle: {
    fontSize: '13px',
    color: '#8a9a87',
    margin: '2px 0 0',
  },
  nav: {
    display: 'flex',
    gap: '8px',
    background: 'rgba(255,255,255,0.6)',
    padding: '6px',
    borderRadius: '50px',
  },
  navTab: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 18px',
    border: 'none',
    borderRadius: '50px',
    background: 'transparent',
    fontSize: '14px',
    fontWeight: '600',
    color: '#7a8a77',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
  },
  navTabActive: {
    background: 'white',
    color: '#4a5a47',
    boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
  },
  navTabGratitude: {
    background: 'linear-gradient(135deg, #c4a7e7 0%, #b794d4 100%)',
    color: 'white',
    boxShadow: '0 4px 15px rgba(196,167,231,0.4)',
  },
  badge: {
    background: '#7dd3a3',
    color: 'white',
    fontSize: '11px',
    fontWeight: '700',
    padding: '2px 8px',
    borderRadius: '20px',
    marginLeft: '4px',
  },
  headerRight: {
    display: 'flex',
    gap: '10px',
  },
  backBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '10px 18px',
    background: 'rgba(255,255,255,0.8)',
    border: 'none',
    borderRadius: '50px',
    fontSize: '13px',
    fontWeight: '600',
    color: '#5a6c57',
    cursor: 'pointer',
  },
  logoutBtn: {
    padding: '10px 18px',
    background: 'transparent',
    border: '1.5px solid #d4cfc8',
    borderRadius: '50px',
    fontSize: '13px',
    color: '#8a7a70',
    cursor: 'pointer',
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '14px 20px',
    background: 'linear-gradient(135deg, #fde8e8, #f5e0e0)',
    borderRadius: '16px',
    color: '#8a5a5a',
    fontSize: '14px',
    marginBottom: '20px',
  },
  dismissBtn: {
    marginLeft: 'auto',
    background: 'none',
    border: 'none',
    fontSize: '20px',
    cursor: 'pointer',
    color: 'inherit',
  },
  successBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    padding: '16px 20px',
    background: 'linear-gradient(135deg, #d4f5e2, #e8f5ec)',
    borderRadius: '16px',
    color: '#4a6a4a',
    marginBottom: '20px',
  },
  successCheck: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '32px',
    height: '32px',
    background: '#7dd3a3',
    color: 'white',
    borderRadius: '50%',
    fontSize: '18px',
    fontWeight: 'bold',
  },
  copingOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(74,90,71,0.4)',
    backdropFilter: 'blur(8px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: '24px',
  },
  copingCard: {
    background: '#faf8f5',
    borderRadius: '28px',
    padding: '32px',
    maxWidth: '500px',
    width: '100%',
    boxShadow: '0 24px 48px rgba(0,0,0,0.15)',
  },
  copingHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    marginBottom: '24px',
  },
  copingList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    marginBottom: '24px',
  },
  copingItem: {
    padding: '16px 20px',
    background: 'rgba(255,255,255,0.8)',
    borderRadius: '16px',
  },
  copingItemTitle: {
    fontWeight: '700',
    color: '#4a5a57',
    marginBottom: '6px',
  },
  copingItemDesc: {
    fontSize: '14px',
    color: '#6a7a77',
    margin: '0 0 8px',
    lineHeight: '1.5',
  },
  copingDuration: {
    fontSize: '12px',
    color: '#93c5fd',
    fontWeight: '600',
  },
  copingDismiss: {
    width: '100%',
    padding: '16px',
    background: 'linear-gradient(135deg, #7dd3a3, #5cb88a)',
    border: 'none',
    borderRadius: '16px',
    color: 'white',
    fontSize: '15px',
    fontWeight: '700',
    cursor: 'pointer',
  },
  main: {
    minHeight: '50vh',
  },
  writeContainer: {
    maxWidth: '700px',
    margin: '0 auto',
  },
  writeCard: {
    background: 'rgba(255,255,255,0.85)',
    backdropFilter: 'blur(10px)',
    borderRadius: '28px',
    padding: '32px',
    boxShadow: '0 8px 32px rgba(0,0,0,0.06)',
    border: '1px solid rgba(255,255,255,0.5)',
  },
  section: {
    marginBottom: '28px',
  },
  sectionTitle: {
    fontSize: '16px',
    fontWeight: '700',
    color: '#4a5a47',
    margin: '0 0 14px',
  },
  optional: {
    fontWeight: '400',
    color: '#a0a090',
    fontSize: '13px',
  },
  moodGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '10px',
  },
  moodBtn: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '6px',
    padding: '14px 10px',
    borderRadius: '16px',
    border: '2px solid transparent',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
  },
  moodEmoji: {
    fontSize: '26px',
  },
  moodLabel: {
    fontSize: '11px',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: '0.3px',
  },
  tagGrid: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
  },
  tagBtn: {
    padding: '10px 16px',
    borderRadius: '50px',
    border: '2px solid transparent',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  textareaHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '14px',
  },
  voiceBtn: {
    padding: '8px 16px',
    borderRadius: '50px',
    border: 'none',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
    color: '#5a6c57',
  },
  textarea: {
    width: '100%',
    padding: '20px',
    borderRadius: '20px',
    border: '2px solid #e8e0d8',
    background: 'rgba(255,255,255,0.8)',
    fontSize: '16px',
    lineHeight: '1.7',
    resize: 'vertical',
    fontFamily: 'inherit',
    outline: 'none',
    minHeight: '180px',
    boxSizing: 'border-box',
    color: '#4a5a47',
  },
  textareaFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: '16px',
  },
  wordCount: {
    fontSize: '13px',
    color: '#a0a090',
  },
  saveBtn: {
    padding: '14px 32px',
    borderRadius: '50px',
    border: 'none',
    background: 'linear-gradient(135deg, #7dd3a3, #5cb88a)',
    color: 'white',
    fontSize: '15px',
    fontWeight: '700',
    cursor: 'pointer',
    boxShadow: '0 8px 24px rgba(125,211,163,0.35)',
    transition: 'all 0.3s ease',
  },
  imageAttachArea: {
    marginTop: '12px',
    marginBottom: '4px',
  },
  imageAttachBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    background: 'rgba(255,255,255,0.65)',
    border: '1.5px dashed rgba(125,180,140,0.4)',
    borderRadius: '12px',
    padding: '10px 18px',
    cursor: 'pointer',
    fontFamily: '"Nunito", sans-serif',
    fontSize: '13px',
    fontWeight: '600',
    color: '#7a9a7a',
    width: '100%',
    justifyContent: 'center',
    transition: 'all 0.25s ease',
  },
  imagePreviewWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    background: 'rgba(255,255,255,0.7)',
    border: '1px solid rgba(125,180,140,0.3)',
    borderRadius: '12px',
    padding: '10px 14px',
  },
  imagePreviewThumb: {
    width: '52px',
    height: '52px',
    objectFit: 'cover',
    borderRadius: '8px',
    border: '1px solid rgba(0,0,0,0.08)',
    flexShrink: 0,
  },
  imagePreviewInfo: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '3px',
    minWidth: 0,
  },
  imagePreviewName: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#5a6a57',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  imagePreviewSize: {
    fontSize: '11px',
    color: '#9aaa97',
  },
  imageRemoveBtn: {
    background: 'rgba(200,100,100,0.08)',
    border: '1px solid rgba(200,100,100,0.15)',
    borderRadius: '6px',
    color: '#c07070',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '700',
    padding: '4px 9px',
    flexShrink: 0,
    transition: 'all 0.2s ease',
  },
  gratitudeContainer: {
    maxWidth: '600px',
    margin: '0 auto',
  },
  gratitudeCard: {
    background: 'linear-gradient(135deg, rgba(196,167,231,0.15), rgba(255,255,255,0.9))',
    backdropFilter: 'blur(10px)',
    borderRadius: '28px',
    padding: '36px',
    boxShadow: '0 8px 32px rgba(196,167,231,0.2)',
    border: '1px solid rgba(196,167,231,0.3)',
  },
  gratitudeHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '18px',
    marginBottom: '32px',
    textAlign: 'left',
  },
  gratitudeIcon: {
    fontSize: '48px',
  },
  gratitudeTitle: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#6a5a7a',
    margin: 0,
  },
  gratitudeSubtitle: {
    fontSize: '14px',
    color: '#8a7a9a',
    margin: '4px 0 0',
  },
  gratitudeList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
    marginBottom: '20px',
  },
  gratitudeInputRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
  },
  gratitudeNum: {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #c4a7e7, #b794d4)',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '700',
    fontSize: '15px',
    flexShrink: 0,
  },
  gratitudeInput: {
    flex: 1,
    padding: '16px 20px',
    borderRadius: '16px',
    border: '2px solid rgba(196,167,231,0.3)',
    background: 'rgba(255,255,255,0.8)',
    fontSize: '15px',
    outline: 'none',
    color: '#4a4a5a',
  },
  addMoreBtn: {
    padding: '12px 20px',
    borderRadius: '12px',
    border: '2px dashed rgba(196,167,231,0.5)',
    background: 'transparent',
    color: '#8a7a9a',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    marginBottom: '24px',
  },
  gratitudeSaveBtn: {
    width: '100%',
    padding: '18px',
    borderRadius: '50px',
    border: 'none',
    background: 'linear-gradient(135deg, #c4a7e7, #b794d4)',
    color: 'white',
    fontSize: '16px',
    fontWeight: '700',
    cursor: 'pointer',
    boxShadow: '0 8px 24px rgba(196,167,231,0.4)',
  },
  footer: {
    marginTop: '40px',
    textAlign: 'center',
  },
  crisisBox: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    padding: '14px 28px',
    background: 'rgba(255,255,255,0.7)',
    borderRadius: '50px',
    fontSize: '13px',
    color: '#6a5a5a',
    border: '1px solid rgba(201,168,184,0.3)',
  },
};

// ── Diary Page Styles ──────────────────────────────────────────────────
const ds = {
  diaryOuter: {
    maxWidth: '100%',
    margin: '0 auto',
    padding: '0',
  },
  /* ── Spread = left + spine + right, always equal halves ── */
  diarySpread: {
    display: 'flex',
    alignItems: 'stretch',
    position: 'relative',
    transition: 'transform 0.3s ease, opacity 0.3s ease',
    transformOrigin: 'center center',
  },
  leftPage: {
    position: 'relative',
    flex: '1 1 0',
    minWidth: 0,
    background: 'linear-gradient(160deg, #fdf9f3 0%, #f8f2e8 50%, #f3ece0 100%)',
    borderRadius: '14px 3px 3px 14px',
    boxShadow: `
      0 2px 4px rgba(140,110,70,0.07),
      0 8px 28px rgba(140,110,70,0.1),
      0 24px 56px rgba(100,80,50,0.07),
      inset 0 0 80px rgba(160,120,70,0.04)
    `,
    border: '1px solid rgba(200,180,150,0.3)',
    minHeight: '680px',
    overflow: 'hidden',
  },
  centreSpine: {
    flexShrink: 0,
    width: '14px',
    background: 'linear-gradient(to right, #b89565, #e0c89a, #d4b882, #b89565)',
    boxShadow: '2px 0 8px rgba(100,75,40,0.18), -2px 0 8px rgba(100,75,40,0.12)',
    zIndex: 3,
    position: 'relative',
  },
  rightPage: {
    position: 'relative',
    flex: '1 1 0',
    minWidth: 0,
    background: 'linear-gradient(170deg, #fefdfa 0%, #fbf8f1 35%, #f8f3ea 70%, #f4efe3 100%)',
    borderRadius: '3px 14px 14px 3px',
    boxShadow: `
      0 2px 4px rgba(140,110,70,0.07),
      0 8px 28px rgba(140,110,70,0.12),
      0 24px 56px rgba(100,80,50,0.08),
      inset 0 0 80px rgba(180,150,100,0.03),
      inset 0 0 120px rgba(200,170,120,0.04)
    `,
    border: '1px solid rgba(200,180,150,0.35)',
    minHeight: '680px',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  /* kept for ruledLines / holePunch references on right page */
  diaryBook: {
    position: 'relative',
    transition: 'transform 0.3s ease, opacity 0.3s ease',
    transformOrigin: 'center center',
  },
  diaryPage: {
    position: 'relative',
    background: 'linear-gradient(170deg, #fefdfa 0%, #fbf8f1 35%, #f8f3ea 70%, #f4efe3 100%)',
    borderRadius: '3px 14px 14px 3px',
    minHeight: '620px',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  leftPageContent: {
    position: 'relative',
    zIndex: 1,
    padding: '28px 24px 40px 28px',
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
  },
  leftPageLabel: {
    fontFamily: '"Caveat", cursive',
    fontSize: '15px',
    color: 'rgba(160,138,110,0.65)',
    letterSpacing: '0.8px',
    marginBottom: '12px',
    position: 'relative',
    zIndex: 11,
  },
  photoGrid: {
    position: 'relative',
    flex: 1,
  },
  photoPositions: [
    { top: '8%',  left: '12%' },
    { top: '22%', right: '8%' },
    { top: '40%', left: '6%'  },
    { top: '54%', right: '12%'},
    { top: '68%', left: '18%' },
    { top: '78%', right: '6%' },
  ],
  photoFrame: {
    background: '#fffef8',
    padding: '7px 7px 26px 7px',
    boxShadow: '0 6px 20px rgba(80,60,30,0.18), 0 2px 6px rgba(0,0,0,0.08)',
    borderRadius: '2px',
    display: 'inline-block',
    position: 'relative',
  },
  photoImg: {
    objectFit: 'cover',
    borderRadius: '1px',
    display: 'block',
  },
  photoCaption: {
    position: 'absolute',
    bottom: '4px',
    left: 0,
    right: 0,
    textAlign: 'center',
  },
  placeholderWrap: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '14px',
    width: '88%',
  },
  placeholderImg: {
    width: '100%',
    height: '420px',
    objectFit: 'cover',
    borderRadius: '6px',
    opacity: 0.38,
    display: 'block',
    filter: 'brightness(0.96) saturate(0.85)',
    boxShadow: '0 4px 24px rgba(100,80,50,0.12)',
  },
  placeholderHint: {
    fontFamily: '"Caveat", cursive',
    fontSize: '14px',
    color: 'rgba(140,118,90,0.55)',
    letterSpacing: '0.5px',
    textAlign: 'center',
  },
  bookSpine: {
    position: 'absolute',
    left: '0',
    top: '8px',
    bottom: '8px',
    width: '10px',
    background: 'linear-gradient(to right, #a8895c, #d4b892, #c4a882, #b89060)',
    borderRadius: '4px 0 0 4px',
    boxShadow: '3px 0 10px rgba(100,75,40,0.2)',
    zIndex: 2,
  },
  ruledLines: {
    position: 'absolute',
    top: '0',
    left: '0',
    right: '0',
    bottom: '0',
    backgroundImage: `repeating-linear-gradient(
      to bottom,
      transparent,
      transparent 31px,
      rgba(160,135,100,0.09) 31px,
      rgba(160,135,100,0.09) 32px
    )`,
    backgroundSize: '100% 32px',
    backgroundPositionY: '0px',
    pointerEvents: 'none',
    zIndex: 0,
  },
  marginLine: {
    position: 'absolute',
    top: '0',
    bottom: '0',
    left: '74px',
    width: '1px',
    background: 'rgba(210,100,100,0.18)',
    pointerEvents: 'none',
    zIndex: 0,
  },
  holePunch1: {
    position: 'absolute',
    left: '18px',
    top: '90px',
    width: '16px',
    height: '16px',
    borderRadius: '50%',
    background: 'radial-gradient(circle at 40% 35%, #e0d5c5, #c8bcaa)',
    boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.15), 0 1px 2px rgba(255,255,255,0.5)',
    zIndex: 1,
  },
  holePunch2: {
    position: 'absolute',
    left: '18px',
    top: '50%',
    transform: 'translateY(-50%)',
    width: '16px',
    height: '16px',
    borderRadius: '50%',
    background: 'radial-gradient(circle at 40% 35%, #e0d5c5, #c8bcaa)',
    boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.15), 0 1px 2px rgba(255,255,255,0.5)',
    zIndex: 1,
  },
  holePunch3: {
    position: 'absolute',
    left: '18px',
    bottom: '90px',
    width: '16px',
    height: '16px',
    borderRadius: '50%',
    background: 'radial-gradient(circle at 40% 35%, #e0d5c5, #c8bcaa)',
    boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.15), 0 1px 2px rgba(255,255,255,0.5)',
    zIndex: 1,
  },
  pageContent: {
    position: 'relative',
    zIndex: 1,
    flex: 1,
    padding: '24px 32px 20px 90px',
    display: 'flex',
    flexDirection: 'column',
  },
  dateHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '4px',
  },
  dateLeft: {
    display: 'flex',
    flexDirection: 'column',
  },
  dateDayName: {
    fontFamily: '"Georgia", "Palatino Linotype", serif',
    fontSize: '28px',
    fontWeight: '700',
    color: '#5a4a3a',
    letterSpacing: '-0.5px',
    lineHeight: '1.2',
  },
  dateFullStr: {
    fontFamily: '"Georgia", "Palatino Linotype", serif',
    fontSize: '13px',
    color: '#9a8a7a',
    marginTop: '4px',
    fontStyle: 'italic',
    letterSpacing: '0.3px',
  },
  dateDecor: {
    fontSize: '32px',
    opacity: 0.5,
  },
  dateDivider: {
    height: '2px',
    background: 'linear-gradient(to right, rgba(140,110,70,0.2), rgba(140,110,70,0.05), transparent)',
    marginBottom: '18px',
    marginTop: '10px',
    borderRadius: '1px',
  },
  filterRow: {
    display: 'flex',
    gap: '6px',
    marginBottom: '22px',
    flexWrap: 'wrap',
  },
  filterTab: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    padding: '7px 14px',
    borderRadius: '8px',
    border: '1px solid rgba(180,160,140,0.25)',
    background: 'rgba(255,255,255,0.5)',
    fontSize: '12px',
    fontWeight: '600',
    color: '#8a7a6a',
    cursor: 'pointer',
    fontFamily: '"Nunito", sans-serif',
    transition: 'all 0.2s ease',
  },
  filterTabActive: {
    background: 'rgba(90,74,58,0.08)',
    color: '#5a4a3a',
    borderColor: 'rgba(90,74,58,0.25)',
    boxShadow: '0 1px 4px rgba(90,74,58,0.08)',
  },
  entriesArea: {
    flex: 1,
  },
  emptyDiary: {
    textAlign: 'center',
    padding: '60px 20px',
  },
  emptyDiaryIcon: {
    fontSize: '48px',
    display: 'block',
    marginBottom: '16px',
    opacity: 0.6,
  },
  emptyDiaryText: {
    fontFamily: '"Georgia", "Palatino Linotype", serif',
    fontSize: '15px',
    color: '#9a8a7a',
    fontStyle: 'italic',
    lineHeight: '1.7',
    margin: '0 0 20px',
  },
  writeNewBtn: {
    padding: '10px 24px',
    borderRadius: '8px',
    border: '1px solid rgba(125,180,140,0.3)',
    background: 'rgba(125,211,163,0.1)',
    color: '#5a8a5a',
    fontSize: '13px',
    fontWeight: '700',
    cursor: 'pointer',
    fontFamily: '"Nunito", sans-serif',
  },
  diaryEntry: {
    marginBottom: '8px',
  },
  entryTopRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '8px',
    flexWrap: 'wrap',
    gap: '8px',
  },
  entryTimestamp: {
    fontFamily: '"Georgia", "Palatino Linotype", serif',
    fontSize: '13px',
    color: '#a09080',
    fontStyle: 'italic',
    fontWeight: '600',
  },
  entryBadges: {
    display: 'flex',
    gap: '6px',
    flexWrap: 'wrap',
  },
  gratBadge: {
    padding: '3px 10px',
    background: 'rgba(196,167,231,0.15)',
    color: '#7a6a8a',
    borderRadius: '6px',
    fontSize: '11px',
    fontWeight: '700',
    border: '1px solid rgba(196,167,231,0.2)',
    fontFamily: '"Nunito", sans-serif',
  },
  sentBadge: {
    padding: '3px 10px',
    borderRadius: '6px',
    fontSize: '11px',
    fontWeight: '700',
    border: '1px solid transparent',
    fontFamily: '"Nunito", sans-serif',
  },
  moodRow: {
    display: 'flex',
    gap: '6px',
    marginBottom: '8px',
    flexWrap: 'wrap',
  },
  moodChip: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '3px 10px',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: '600',
    border: '1px solid transparent',
    fontFamily: '"Nunito", sans-serif',
    color: '#6a6a5a',
  },
  tagRow: {
    display: 'flex',
    gap: '6px',
    marginBottom: '8px',
    flexWrap: 'wrap',
  },
  tagChip: {
    padding: '3px 9px',
    background: 'rgba(140,130,110,0.06)',
    borderRadius: '5px',
    fontSize: '11px',
    color: '#7a7a6a',
    fontWeight: '600',
    fontFamily: '"Nunito", sans-serif',
    border: '1px solid rgba(140,130,110,0.1)',
  },
  entryBody: {
    fontFamily: '"Georgia", "Palatino Linotype", serif',
    fontSize: '15px',
    lineHeight: '2.05',
    color: '#4a4035',
    margin: '4px 0 12px',
    whiteSpace: 'pre-wrap',
    letterSpacing: '0.15px',
  },
  entryActions: {
    display: 'flex',
    gap: '8px',
    justifyContent: 'flex-end',
  },
  readMoreBtn: {
    padding: '5px 12px',
    background: 'transparent',
    border: '1px solid rgba(140,120,90,0.2)',
    borderRadius: '6px',
    fontSize: '11px',
    color: '#8a7a6a',
    cursor: 'pointer',
    fontWeight: '700',
    fontFamily: '"Nunito", sans-serif',
    transition: 'all 0.2s ease',
  },
  deleteBtn: {
    padding: '5px 12px',
    background: 'transparent',
    border: '1px solid rgba(200,100,100,0.15)',
    borderRadius: '6px',
    fontSize: '11px',
    color: '#b08080',
    cursor: 'pointer',
    fontWeight: '700',
    fontFamily: '"Nunito", sans-serif',
    transition: 'all 0.2s ease',
  },
  entrySep: {
    height: '1px',
    background: 'linear-gradient(to right, transparent, rgba(180,160,140,0.2), rgba(180,160,140,0.2), transparent)',
    margin: '12px 0 16px',
  },
  pageNav: {
    position: 'relative',
    zIndex: 1,
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 40px 20px 96px',
    borderTop: '1px solid rgba(170,148,120,0.15)',
  },
  pageNavBtn: {
    padding: '8px 18px',
    border: '1px solid rgba(140,110,70,0.2)',
    borderRadius: '8px',
    background: 'rgba(255,255,255,0.5)',
    fontSize: '12px',
    fontWeight: '700',
    color: '#7a6a5a',
    fontFamily: '"Nunito", sans-serif',
    transition: 'all 0.2s ease',
  },
  pageNum: {
    fontFamily: '"Georgia", "Palatino Linotype", serif',
    fontSize: '12px',
    color: '#a09080',
    fontStyle: 'italic',
  },
  diaryFooterInfo: {
    textAlign: 'center',
    padding: '16px 0 0',
  },
  totalEntriesNote: {
    fontSize: '12px',
    color: '#a09a90',
    fontWeight: '600',
    fontFamily: '"Nunito", sans-serif',
  },
};

// Add Nunito font
const fontLink = document.createElement('link');
fontLink.href = 'https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700&display=swap';
fontLink.rel = 'stylesheet';
document.head.appendChild(fontLink);

export default Journaling;