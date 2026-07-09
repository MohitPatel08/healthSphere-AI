import React, { useState, useEffect, useRef, useCallback, createContext, useContext } from 'react';

// ============================================================================
// STORAGE UTILITIES
// ============================================================================
const Storage = {
  get: (key, defaultVal = null) => {
    try { const v = localStorage.getItem(`helpzone_${key}`); return v ? JSON.parse(v) : defaultVal; }
    catch { return defaultVal; }
  },
  set: (key, val) => {
    try { localStorage.setItem(`helpzone_${key}`, JSON.stringify(val)); } catch {}
  }
};

// ============================================================================
// USER PREFERENCES CONTEXT
// ============================================================================
const PrefsContext = createContext(null);

const defaultPrefs = {
  theme: 'night',
  voicePersonality: 'therapist',
  voiceGender: 'female',
  speedAdjust: 0,        // -0.3 to +0.5 offset on personality base rate
  selectedVoiceId: null,  // null = auto-select, or specific voice name
  bgImage: 'none',
  dynamicColorEnabled: true,
  autoBinaural: true,         // Auto-play binaural beats during exercises
  favorites: [],
  recentHistory: [],
  moodHistory: [],
  routines: [],
  reviews: [],
  stats: { totalMinutes: 0, sessionsCompleted: 0, currentStreak: 0, lastPractice: null }
};

const PrefsProvider = ({ children }) => {
  const [prefs, setPrefs] = useState(() => {
    const saved = Storage.get('prefs', {});
    return { ...defaultPrefs, ...saved };
  });

  useEffect(() => { Storage.set('prefs', prefs); }, [prefs]);

  const updatePrefs = useCallback((updates) => {
    setPrefs(p => ({ ...p, ...updates }));
  }, []);

  const toggleFavorite = useCallback((id) => {
    setPrefs(p => ({
      ...p,
      favorites: p.favorites.includes(id) ? p.favorites.filter(f => f !== id) : [...p.favorites, id]
    }));
  }, []);

  const addToHistory = useCallback((id) => {
    setPrefs(p => {
      const history = [{ id, timestamp: Date.now() }, ...p.recentHistory.filter(h => h.id !== id)].slice(0, 10);
      return { ...p, recentHistory: history };
    });
  }, []);

  const addMoodEntry = useCallback((before, after, techniqueId) => {
    setPrefs(p => ({
      ...p,
      moodHistory: [...p.moodHistory, { before, after, techniqueId, timestamp: Date.now() }].slice(-100)
    }));
  }, []);

  const addReview = useCallback((review) => {
    setPrefs(p => ({
      ...p,
      reviews: [{ ...review, id: Date.now() }, ...p.reviews].slice(0, 200)
    }));
  }, []);

  const addRoutine = useCallback((routine) => {
    setPrefs(p => ({ ...p, routines: [...p.routines, { ...routine, id: Date.now() }] }));
  }, []);

  const deleteRoutine = useCallback((id) => {
    setPrefs(p => ({ ...p, routines: p.routines.filter(r => r.id !== id) }));
  }, []);

  const updateStats = useCallback((minutes) => {
    setPrefs(p => {
      const today = new Date().toDateString();
      const lastDate = p.stats.lastPractice ? new Date(p.stats.lastPractice).toDateString() : null;
      const yesterday = new Date(Date.now() - 86400000).toDateString();
      let streak = p.stats.currentStreak;
      if (lastDate !== today) {
        streak = lastDate === yesterday ? streak + 1 : 1;
      }
      return {
        ...p,
        stats: {
          totalMinutes: p.stats.totalMinutes + minutes,
          sessionsCompleted: p.stats.sessionsCompleted + 1,
          currentStreak: streak,
          lastPractice: Date.now()
        }
      };
    });
  }, []);

  return (
    <PrefsContext.Provider value={{ prefs, updatePrefs, toggleFavorite, addToHistory, addMoodEntry, addRoutine, deleteRoutine, updateStats, addReview }}>
      {children}
    </PrefsContext.Provider>
  );
};

const usePrefs = () => useContext(PrefsContext);

// ============================================================================
// THEMES
// ============================================================================
const themes = {
  night: { name: 'Night Mode', bg: '#0a0e1a', bgGradient: 'radial-gradient(ellipse at 50% 0%, rgba(102, 126, 234, 0.15) 0%, rgba(15, 23, 42, 0.8) 40%, #0a0e1a 100%)', card: 'rgba(255, 255, 255, 0.06)', cardHover: 'rgba(255, 255, 255, 0.1)', accent: '#8b9dff', accentGlow: 'rgba(139, 157, 255, 0.3)', text: '#ffffff', textMuted: '#94a3b8', shadow: '0 8px 32px rgba(0, 0, 0, 0.3)', glow: '0 0 20px rgba(139, 157, 255, 0.2)' },
  calm: { name: 'Calm Blue', bg: '#0a1420', bgGradient: 'radial-gradient(ellipse at 50% 0%, rgba(79, 172, 254, 0.12) 0%, rgba(12, 25, 41, 0.8) 40%, #0a1420 100%)', card: 'rgba(79, 172, 254, 0.08)', cardHover: 'rgba(79, 172, 254, 0.15)', accent: '#5cb8ff', accentGlow: 'rgba(92, 184, 255, 0.3)', text: '#ffffff', textMuted: '#7dd3fc', shadow: '0 8px 32px rgba(0, 0, 0, 0.3)', glow: '0 0 20px rgba(92, 184, 255, 0.2)' },
  forest: { name: 'Forest Green', bg: '#0d1912', bgGradient: 'radial-gradient(ellipse at 50% 0%, rgba(34, 197, 94, 0.1) 0%, rgba(15, 31, 23, 0.8) 40%, #0d1912 100%)', card: 'rgba(34, 197, 94, 0.08)', cardHover: 'rgba(34, 197, 94, 0.15)', accent: '#34d399', accentGlow: 'rgba(52, 211, 153, 0.3)', text: '#ffffff', textMuted: '#86efac', shadow: '0 8px 32px rgba(0, 0, 0, 0.3)', glow: '0 0 20px rgba(52, 211, 153, 0.2)' },
  sunset: { name: 'Sunset Warm', bg: '#1a0f0d', bgGradient: 'radial-gradient(ellipse at 50% 0%, rgba(251, 146, 60, 0.12) 0%, rgba(31, 20, 16, 0.8) 40%, #1a0f0d 100%)', card: 'rgba(251, 146, 60, 0.08)', cardHover: 'rgba(251, 146, 60, 0.15)', accent: '#ffa968', accentGlow: 'rgba(255, 169, 104, 0.3)', text: '#ffffff', textMuted: '#fdba74', shadow: '0 8px 32px rgba(0, 0, 0, 0.3)', glow: '0 0 20px rgba(255, 169, 104, 0.2)' }
};

const mkPalette = (bg, accentRgb, mutedHex, gradientStrength = 0.14) => {
  const [r, g, b] = accentRgb;
  return {
    bg, bgGradient: `radial-gradient(ellipse at 50% 0%, rgba(${r},${g},${b},${gradientStrength}) 0%, rgba(${r},${g},${b},0.04) 50%, ${bg} 100%)`,
    card: `rgba(${r},${g},${b},0.08)`, cardHover: `rgba(${r},${g},${b},0.15)`,
    accent: `rgb(${r},${g},${b})`, accentGlow: `rgba(${r},${g},${b},0.32)`,
    text: '#ffffff', textMuted: `rgba(${Math.min(r+40,255)},${Math.min(g+40,255)},${Math.min(b+40,255)},0.75)`,
    shadow: '0 8px 32px rgba(0,0,0,0.35)', glow: `0 0 20px rgba(${r},${g},${b},0.22)`
  };
};

const moodPalettes = {
  anxious: { ...mkPalette('#080f1e', [110,170,240], '#a8d4f0', 0.16), name: 'Calm Blue', moodLabel: '💙 Calming blue for anxiety', animSpeed: 'slow' },
  stressed: { ...mkPalette('#0a1510', [100,190,140], '#a0dcb8', 0.13), name: 'Sage Green', moodLabel: '🌿 Grounding green for stress', animSpeed: 'slow' },
  sad: { ...mkPalette('#1a1006', [230,168,80], '#f5cc8a', 0.15), name: 'Amber Warmth', moodLabel: '🌤️ Warm amber for sadness', animSpeed: 'medium' },
  angry: { ...mkPalette('#071414', [60,200,185], '#80e8de', 0.14), name: 'Cool Jade', moodLabel: '🌊 Cooling teal for anger', animSpeed: 'slow' },
  overwhelmed: { ...mkPalette('#0e0b1a', [170,145,240], '#c8aaff', 0.14), name: 'Soft Lavender', moodLabel: '💜 Spacious lavender for overwhelm', animSpeed: 'slow' },
  cant_sleep: { ...mkPalette('#060810', [88,108,200], '#8898d8', 0.09), name: 'Midnight Indigo', moodLabel: '🌑 Deep indigo for sleep', animSpeed: 'veryslow' },
  unfocused: { ...mkPalette('#160f04', [220,175,55], '#f0cc70', 0.14), name: 'Honey Gold', moodLabel: '✨ Warm gold to focus', animSpeed: 'medium' },
  low_energy: { ...mkPalette('#1a0c0a', [245,128,108], '#ffc4b0', 0.15), name: 'Sunrise Coral', moodLabel: '🌅 Energising coral for low energy', animSpeed: 'medium' },
  panic: { ...mkPalette('#08120e', [90,195,155], '#90e0be', 0.12), name: 'Mint Sage', moodLabel: '🍃 Softest mint for panic', animSpeed: 'veryslow' }
};

const timePalettes = {
  morning: { ...mkPalette('#150e06', [240,175,85], '#f5cc8a', 0.17), name: 'Sunrise', timeLabel: '🌅 Morning warmth', animSpeed: 'medium' },
  afternoon: { ...mkPalette('#07101c', [75,185,245], '#a0d8f8', 0.14), name: 'Daylight', timeLabel: '☀️ Afternoon clarity', animSpeed: 'medium' },
  evening: { ...mkPalette('#140a10', [225,120,115], '#f0b0a8', 0.15), name: 'Golden Hour', timeLabel: '🌇 Evening warmth', animSpeed: 'medium' },
  night: { ...mkPalette('#060a16', [100,120,210], '#9098e0', 0.10), name: 'Deep Night', timeLabel: '🌙 Night calm', animSpeed: 'slow' }
};

const ANIM_SPEEDS = {
  veryslow: { orb: '8s', ring1: '12s', ring2: '9s' },
  slow: { orb: '5s', ring1: '8s', ring2: '6s' },
  medium: { orb: '4s', ring1: '6s', ring2: '5s' },
  fast: { orb: '3s', ring1: '4s', ring2: '3.5s' }
};

const getDetailedTimeOfDay = () => {
  const h = new Date().getHours();
  if (h >= 5 && h < 10) return 'morning';
  if (h >= 10 && h < 17) return 'afternoon';
  if (h >= 17 && h < 21) return 'evening';
  return 'night';
};

const useDynamicTheme = (prefs, activeMoodState) => {
  const timeKey = getDetailedTimeOfDay();
  if (!prefs.dynamicColorEnabled) {
    const base = themes[prefs.theme] || themes.night;
    return { theme: base, source: 'manual', label: null, animSpeed: 'medium' };
  }
  if (activeMoodState && moodPalettes[activeMoodState]) {
    const p = moodPalettes[activeMoodState];
    return { theme: p, source: 'mood', label: p.moodLabel, animSpeed: p.animSpeed || 'slow' };
  }
  const p = timePalettes[timeKey] || timePalettes.night;
  return { theme: p, source: 'time', label: p.timeLabel, animSpeed: p.animSpeed || 'medium' };
};

const bgImages = {
  none: { name: 'None', url: null },
  mountains: { name: 'Mountains', url: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&q=80' },
  ocean: { name: 'Ocean', url: 'https://images.unsplash.com/photo-1505142468610-359e7d316be0?w=1200&q=80' },
  forest: { name: 'Forest', url: 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=1200&q=80' },
  stars: { name: 'Stars', url: 'https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?w=1200&q=80' }
};

// ============================================================================
// MOOD & RECOMMENDATION SYSTEM
// ============================================================================
const moodEmojis = [
  { emoji: '😫', label: 'Awful', value: 1 },
  { emoji: '😟', label: 'Bad', value: 2 },
  { emoji: '😐', label: 'Okay', value: 3 },
  { emoji: '🙂', label: 'Good', value: 4 },
  { emoji: '😊', label: 'Great', value: 5 }
];

const moodRecommendations = {
  anxious: ['physiological-sigh','box-breathing','54321-grounding','butterfly-hug','stop-technique'],
  stressed: ['478-breathing','pmr','body-scan','cooling-breath','safe-place'],
  sad: ['loving-kindness','gratitude-practice','daily-affirmations','gentle-stretching','guided-meditation'],
  angry: ['cooling-breath','lions-breath','pmr','walking-meditation','rain-technique'],
  overwhelmed: ['immediate-calm','physiological-sigh','54321-grounding','stop-technique'],
  cant_sleep: ['478-breathing','sleep-story','yoga-nidra','body-scan','rain-sounds'],
  unfocused: ['focus-meditation','coherent-breathing','alternate-nostril','walking-meditation','box-breathing'],
  low_energy: ['lions-breath','gentle-stretching','walking-meditation','daily-affirmations','alternate-nostril'],
  panic: ['panic-helper','immediate-calm','physiological-sigh','54321-grounding']
};

const feelingOptions = [
  { id: 'anxious', label: 'Anxious', emoji: '😰', color: '#f59e0b' },
  { id: 'stressed', label: 'Stressed', emoji: '😤', color: '#ef4444' },
  { id: 'sad', label: 'Sad', emoji: '😢', color: '#6366f1' },
  { id: 'angry', label: 'Angry', emoji: '😠', color: '#dc2626' },
  { id: 'overwhelmed', label: 'Overwhelmed', emoji: '🤯', color: '#f97316' },
  { id: 'cant_sleep', label: "Can't Sleep", emoji: '😴', color: '#8b5cf6' },
  { id: 'unfocused', label: 'Unfocused', emoji: '🌀', color: '#06b6d4' },
  { id: 'low_energy', label: 'Low Energy', emoji: '😩', color: '#84cc16' },
  { id: 'panic', label: 'Panicking', emoji: '😱', color: '#ef4444' }
];

// ============================================================================
// AMBIENT CONTEXT
// ============================================================================
const AmbientContext = createContext(null);

const AmbientProvider = ({ children }) => {
  const [activeAmbient, setActiveAmbient] = useState(null);
  const [ambientVolume, setAmbientVolume] = useState(30);
  const [binauralEnabled, setBinauralEnabled] = useState(false);
  const [binauralFreq, setBinauralFreq] = useState(10);
  const [healingEnabled, setHealingEnabled] = useState(false);
  const [healingFreq, setHealingFreq] = useState(432);
  const audioCtxRef = useRef(null);
  const noiseRef = useRef(null);
  const noiseGainRef = useRef(null);
  const binauralRef = useRef({ left: null, right: null });
  const healingRef = useRef(null);

  const getCtx = useCallback(() => {
    if (!audioCtxRef.current) audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    return audioCtxRef.current;
  }, []);

  const startAmbient = useCallback((type) => {
    if (noiseRef.current) { try { noiseRef.current.stop(); } catch(e){} }
    const ctx = getCtx();
    const size = 2 * ctx.sampleRate;
    const buf = ctx.createBuffer(1, size, ctx.sampleRate);
    const data = buf.getChannelData(0);
    if (type === 'rain' || type === 'ocean') {
      let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;
      for (let i = 0; i < size; i++) {
        const w = Math.random()*2-1;
        b0=0.99886*b0+w*0.0555179;b1=0.99332*b1+w*0.0750759;b2=0.969*b2+w*0.153852;
        b3=0.8665*b3+w*0.3104856;b4=0.55*b4+w*0.5329522;b5=-0.7616*b5-w*0.016898;
        data[i]=(b0+b1+b2+b3+b4+b5+b6+w*0.5362)*0.11;b6=w*0.115926;
      }
    } else if (type === 'forest') {
      let last = 0;
      for (let i = 0; i < size; i++) { const w = Math.random()*2-1; data[i]=(last+0.02*w)/1.02; last=data[i]; data[i]*=3.5; }
    } else {
      for (let i = 0; i < size; i++) data[i] = Math.random()*2-1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf; noise.loop = true;
    const gain = ctx.createGain();
    gain.gain.value = ambientVolume / 100;
    noise.connect(gain); gain.connect(ctx.destination);
    noiseRef.current = noise; noiseGainRef.current = gain;
    noise.start();
    setActiveAmbient(type);
  }, [getCtx, ambientVolume]);

  const stopAmbient = useCallback(() => {
    if (noiseRef.current) { try { noiseRef.current.stop(); } catch(e){} noiseRef.current = null; }
    setActiveAmbient(null);
  }, []);

  useEffect(() => { if (noiseGainRef.current) noiseGainRef.current.gain.value = ambientVolume / 100; }, [ambientVolume]);

  const startBinaural = useCallback(() => {
    if (binauralRef.current.left) { try { binauralRef.current.left.stop(); binauralRef.current.right.stop(); } catch(e){} }
    const ctx = getCtx();
    const left = ctx.createOscillator(); left.frequency.value = 200;
    const right = ctx.createOscillator(); right.frequency.value = 200 + binauralFreq;
    const lGain = ctx.createGain(); lGain.gain.value = 0.1;
    const rGain = ctx.createGain(); rGain.gain.value = 0.1;
    const lPan = ctx.createStereoPanner(); lPan.pan.value = -1;
    const rPan = ctx.createStereoPanner(); rPan.pan.value = 1;
    left.connect(lGain).connect(lPan).connect(ctx.destination);
    right.connect(rGain).connect(rPan).connect(ctx.destination);
    left.start(); right.start();
    binauralRef.current = { left, right };
    setBinauralEnabled(true);
  }, [getCtx, binauralFreq]);

  const stopBinaural = useCallback(() => {
    if (binauralRef.current.left) { try { binauralRef.current.left.stop(); binauralRef.current.right.stop(); } catch(e){} }
    binauralRef.current = { left: null, right: null };
    setBinauralEnabled(false);
  }, []);

  const startHealing = useCallback(() => {
    if (healingRef.current) { try { healingRef.current.stop(); } catch(e){} }
    const ctx = getCtx();
    const osc = ctx.createOscillator(); osc.frequency.value = healingFreq; osc.type = 'sine';
    const gain = ctx.createGain(); gain.gain.value = 0.08;
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    healingRef.current = osc;
    setHealingEnabled(true);
  }, [getCtx, healingFreq]);

  const stopHealing = useCallback(() => {
    if (healingRef.current) { try { healingRef.current.stop(); } catch(e){} healingRef.current = null; }
    setHealingEnabled(false);
  }, []);

  useEffect(() => () => { stopAmbient(); stopBinaural(); stopHealing(); }, []);

  return (
    <AmbientContext.Provider value={{ activeAmbient, ambientVolume, setAmbientVolume, startAmbient, stopAmbient, binauralEnabled, binauralFreq, setBinauralFreq, startBinaural, stopBinaural, healingEnabled, healingFreq, setHealingFreq, startHealing, stopHealing }}>
      {children}
    </AmbientContext.Provider>
  );
};

const useAmbient = () => useContext(AmbientContext);

// ============================================================================
// CALM MODE CONTEXT
// ============================================================================
const CalmModeContext = createContext({ calmMode: true, theme: null, animSpeed: 'slow' });
const useCalmMode = () => useContext(CalmModeContext);

// ============================================================================
// VOICE PERSONALITY SYSTEM
// Three distinct personas that change HOW content is spoken:
//  • Calm Therapist — slow, warm, validating, therapeutic language
//  • Friendly Coach  — upbeat, encouraging, motivational energy
//  • Neutral Guide   — clean, steady, instructional clarity
// Each personality modifies: speech rate, pitch, voice selection,
// transition phrases, encouragements, and completion messages.
// ============================================================================
const VOICE_PERSONALITIES = {
  therapist: {
    id: 'therapist',
    name: 'Calm Therapist',
    emoji: '🧘',
    icon: '🩺',
    color: '#a78bfa',
    description: 'Warm, gentle and validating — like a supportive therapist guiding you through each moment',
    shortDesc: 'Slow, warm & validating',
    // Speech synthesis parameters
    rate: 0.78,
    pitch: 0.95,
    volume: 0.9,
    // Preferred voice patterns (tried in order)
    femaleVoices: ['Samantha', 'Karen', 'Moira', 'Google UK English Female', 'Microsoft Zira'],
    maleVoices: ['Daniel', 'Google UK English Male', 'Microsoft David'],
    // Personality-specific phrases
    sessionStart: {
      breathing: "Let's take this moment together. There's no rush at all.",
      meditation: "I'm right here with you. Let's begin gently, at your own pace.",
      grounding: "You're doing something really brave by being here. Let's start together.",
      crisis: "You're safe right now. I'm here with you. We'll get through this together.",
      default: "Take a moment to settle in. There's no right or wrong here."
    },
    sessionEnd: {
      breathing: "You did beautifully. Notice how your body feels right now.",
      meditation: "That took real courage. Be gentle with yourself as you return.",
      grounding: "You showed real strength just now. Well done.",
      crisis: "You made it through. That took so much bravery. I'm proud of you.",
      default: "Wonderful work. Take this feeling of calm with you."
    },
    // Phase transition encouragements (randomly selected during exercises)
    encouragements: [
      "You're doing wonderfully.",
      "That's perfect. Just like that.",
      "Take all the time you need.",
      "You're exactly where you need to be.",
      "Notice how that feels. There's no judgment here.",
      "Beautiful. Just keep going at your pace.",
      "You're being so kind to yourself right now.",
      "That's it. Gently and softly.",
    ],
    // Text transformer — wraps generic text in personality voice
    transform: (text, context) => {
      const replacements = {
        'Breathe in': 'Gently breathe in',
        'Breathe out': 'Softly let it go',
        'Hold': 'Hold gently',
        'Inhale': 'Breathe in slowly',
        'Exhale': 'Let it all flow out',
        'Long exhale': 'And let it all go, slowly',
        'Sip more': 'A little more air, gently',
        'Begin': "Whenever you're ready, begin",
        'Complete.': 'You did beautifully.',
        'Complete. Well done.': "That was wonderful. You should feel proud.",
        'Focus on the sensation.': "Notice the sensations in your body. There's no right or wrong way to feel.",
      };
      return replacements[text] || text;
    }
  },

  coach: {
    id: 'coach',
    name: 'Friendly Coach',
    emoji: '💪',
    icon: '🏋️',
    color: '#f59e0b',
    description: 'Upbeat, warm and encouraging — like a friend cheering you on to feel your best',
    shortDesc: 'Upbeat & encouraging',
    rate: 0.92,
    pitch: 1.05,
    volume: 1.0,
    femaleVoices: ['Victoria', 'Google US English Female', 'Microsoft Zira', 'Samantha'],
    maleVoices: ['Alex', 'Google US English Male', 'Microsoft Mark', 'Daniel'],
    sessionStart: {
      breathing: "Alright, let's do this! You're going to feel amazing after.",
      meditation: "Great choice! Let's take a few minutes to recharge your mind.",
      grounding: "Hey, you showed up — that's already a win! Let's ground you.",
      crisis: "I've got you. We're going to work through this together, step by step.",
      default: "Let's go! Every session makes you stronger."
    },
    sessionEnd: {
      breathing: "Awesome work! Feel that difference? You crushed it!",
      meditation: "Amazing! Your mind just got a real workout. Great job!",
      grounding: "You did it! That takes real guts. Be proud of yourself!",
      crisis: "You made it through! You're tougher than you think. Seriously.",
      default: "Fantastic job! Keep that momentum going!"
    },
    encouragements: [
      "You're doing great!",
      "That's it! Keep going!",
      "Awesome! Just like that!",
      "You've totally got this!",
      "Crushing it! Keep it up!",
      "Nice work! Almost there!",
      "Look at you go!",
      "Perfect! One more round!",
    ],
    transform: (text, context) => {
      const replacements = {
        'Breathe in': 'Big breath in!',
        'Breathe out': 'And push it out!',
        'Hold': 'Hold it right there!',
        'Inhale': 'Breathe in, deep!',
        'Exhale': 'And let it go!',
        'Long exhale': 'Long breath out, nice and slow!',
        'Sip more': 'Sip in a little more!',
        'Begin': "Let's do this!",
        'Complete.': 'Great job!',
        'Complete. Well done.': "Amazing work! You should feel proud!",
        'Focus on the sensation.': "Focus on what you're feeling. You're doing great!",
      };
      return replacements[text] || text;
    }
  },

  guide: {
    id: 'guide',
    name: 'Neutral Guide',
    emoji: '🧭',
    icon: '📘',
    color: '#5cb8ff',
    description: 'Clear, steady and calm — minimal-fuss instructions that let you focus on the practice',
    shortDesc: 'Clear & instructional',
    rate: 0.85,
    pitch: 1.0,
    volume: 0.95,
    femaleVoices: ['Karen', 'Google UK English Female', 'Microsoft Zira', 'Samantha'],
    maleVoices: ['Daniel', 'Fred', 'Google UK English Male', 'Microsoft David'],
    sessionStart: {
      breathing: "Beginning breathing exercise.",
      meditation: "Starting meditation. Find a comfortable position.",
      grounding: "Starting grounding exercise.",
      crisis: "Starting calming protocol. Follow each step.",
      default: "Starting exercise."
    },
    sessionEnd: {
      breathing: "Breathing exercise complete.",
      meditation: "Meditation complete. Return when you're ready.",
      grounding: "Grounding complete.",
      crisis: "Calming protocol complete.",
      default: "Exercise complete."
    },
    encouragements: [
      "Continue.",
      "Good.",
      "Next.",
      "Steady.",
      "Keep going.",
      "That's it.",
      "On track.",
      "Well done.",
    ],
    transform: (text, context) => text // No transformation — uses original text as-is
  }
};

// Helper: get the active personality object
const getPersonality = (prefs) => VOICE_PERSONALITIES[prefs.voicePersonality] || VOICE_PERSONALITIES.therapist;

// Helper: get a random encouragement for the active personality
const getEncouragement = (personality) => {
  const list = personality.encouragements;
  return list[Math.floor(Math.random() * list.length)];
};

// Helper: get session start/end phrase based on exercise category
const getSessionPhrase = (personality, category, type = 'start') => {
  const phrases = type === 'start' ? personality.sessionStart : personality.sessionEnd;
  return phrases[category] || phrases.default;
};

// Helper: get the technique category from its id
const getTechCategory = (techniqueId) => {
  const tech = allTechniques?.find(t => t.id === techniqueId);
  return tech?.category || 'default';
};

// ============================================================================
// PERSONALITY-AWARE MEDITATION SCRIPTS
// Each script entry can have { text, therapist, coach } overrides.
// If a personality key is missing, `text` is used as fallback,
// then personality.transform() is applied on top.
// ============================================================================
const buildMeditationScripts = (personality) => {
  const raw = {
    'guided-meditation': [
      { text:"Find a comfortable position. Close your eyes.", therapist:"Find a comfortable position. Allow your eyes to gently close.", coach:"Get comfortable! Close your eyes, and let's do this.", dur:12 },
      { text:"Take a slow, deep breath in... and release.", therapist:"Take a slow, nourishing breath in... and let it go whenever you're ready.", coach:"Take a big, deep breath in... and blow it all out!", dur:12 },
      { text:"Let go of any tension in your body.", therapist:"If there's any tension you're holding, you can let it soften now. There's no rush.", coach:"Shake off any tension. Let your muscles relax. You deserve this.", dur:15 },
      { text:"Imagine a warm, peaceful light surrounding you.", therapist:"Imagine a warm, healing light, gently wrapping around you like a blanket.", coach:"Picture a warm glow all around you. Feel it recharging you.", dur:18 },
      { text:"This light brings calm to every part of you.", therapist:"This light is healing, reaching every part of you that needs care.", coach:"That light is filling you up with calm. Soak it in!", dur:15 },
      { text:"You are safe. You are calm. You are at peace.", therapist:"You are safe, exactly as you are. You are enough. You are at peace.", coach:"You're safe. You're calm. And you're getting stronger every second.", dur:15 },
      { text:"Rest here in this tranquility.", therapist:"Rest here as long as you need. There's nowhere you need to be.", coach:"Enjoy this feeling. You've earned this peace.", dur:20 },
      { text:"Slowly bring awareness back. Open your eyes.", therapist:"When you feel ready, and only when you feel ready, slowly open your eyes.", coach:"Alright, slowly bring it back. Open your eyes. Welcome back, champion!", dur:12 },
    ],
    'body-scan': [
      { text:"Lie down or sit comfortably. Close your eyes.", therapist:"Find a position that feels safe and comfortable. Allow your eyes to close.", coach:"Get comfy! Lie down or sit back. Close those eyes.", dur:12 },
      { text:"Bring attention to your feet. Notice any sensations.", therapist:"Gently bring your awareness down to your feet. Whatever you notice there is perfectly okay.", coach:"Start at your feet. What do you feel down there? Just notice.", dur:15 },
      { text:"Slowly move awareness up to your calves and knees.", therapist:"Let your attention drift upward, like warm water, to your calves and knees.", coach:"Move up to your calves and knees. Check in with them.", dur:15 },
      { text:"Scan your thighs and hips. Release any tension.", therapist:"Notice your thighs and hips. If there's tension there, you can invite it to soften.", coach:"Now your thighs and hips. If they're tight, let that go!", dur:15 },
      { text:"Move to your lower back and abdomen.", therapist:"Bring gentle awareness to your lower back and belly. This area often holds so much for us.", coach:"Check in with your lower back and stomach. Breathe into any tightness.", dur:18 },
      { text:"Notice your chest and upper back. Feel your breath.", therapist:"Feel your chest rising and falling. Your breath is taking care of you, just as it always does.", coach:"Feel your chest moving. Your breath is working hard for you. Appreciate it!", dur:15 },
      { text:"Scan your shoulders, arms, and hands. Let them soften.", therapist:"Notice your shoulders, your arms, your hands. Let them be heavy. Let them be held.", coach:"Shoulders, arms, hands. Drop them. Let gravity do the work.", dur:15 },
      { text:"Bring awareness to your neck and face. Relax your jaw.", therapist:"Soften your jaw. Unclench. Let your face be as gentle as a sleeping child's.", coach:"Relax your jaw. Smooth out your forehead. Let your face chill out.", dur:15 },
      { text:"Feel your whole body. Notice the calm.", therapist:"Feel your whole body now, as one. This calm — you created this. It belongs to you.", coach:"Feel your whole body. That calm? You built that. Nice work!", dur:18 },
      { text:"Take a deep breath. Slowly open your eyes.", therapist:"Take one more nourishing breath. And whenever you're ready, gently return.", coach:"Big breath in, and open your eyes! You crushed that body scan!", dur:12 },
    ],
    'panic-helper': [
      { text:"You are safe. I'm here with you.", therapist:"You are safe right now. I am right here with you. You are not alone in this.", coach:"Hey, I'm right here. You're safe. We're going to get through this together.", dur:10 },
      { text:"Take one slow breath with me. In through your nose.", therapist:"Let's breathe together. Just one breath. In through your nose, as slowly as feels okay.", coach:"Let's take one breath. In through your nose. Nice and slow.", dur:8 },
      { text:"Hold for a moment.", therapist:"Hold it gently. You're doing so well.", coach:"Hold it. Good. You've got this.", dur:5 },
      { text:"Slowly out through your mouth.", therapist:"And whenever you're ready, let it flow out through your mouth. No rush at all.", coach:"Now push it out through your mouth. Steady.", dur:8 },
      { text:"Again. Breathe in slowly.", therapist:"One more. You're being so brave. Breathe in gently.", coach:"Again. Breathe in. You're doing great.", dur:8 },
      { text:"Hold.", therapist:"Hold. You are strong enough for this.", coach:"Hold it. You're stronger than this feeling.", dur:5 },
      { text:"Breathe out. Release.", therapist:"Breathe out. Let the fear leave with the air. You don't have to carry it.", coach:"And release. Let it all go. You're doing awesome.", dur:8 },
      { text:"You're doing great. Another breath.", therapist:"You're doing something incredibly courageous right now. One more breath for me.", coach:"You're killing it! One more breath. Keep that momentum.", dur:8 },
      { text:"This feeling will pass. You are safe.", therapist:"I know this feels overwhelming, but feelings always pass. You are safe. This will pass too.", coach:"This feeling is temporary. It will pass. You are safe and you are strong.", dur:12 },
      { text:"Ground yourself. Feel your feet on the floor.", therapist:"Can you feel your feet on the floor? Push down gently. You are here. You are present.", coach:"Feel your feet on the ground. Press down. You're here. You're solid.", dur:12 },
      { text:"Notice five things you can see.", therapist:"Look around gently. Name five things you can see. Take your time.", coach:"Look around. Name five things you see. Quick, go!", dur:15 },
      { text:"You are here. You are present. You are safe.", therapist:"You are right here. In this moment. And in this moment, you are safe. You always were.", coach:"You're here. You're present. You're safe. And you're tougher than you know.", dur:15 },
      { text:"The panic is passing. You're in control.", therapist:"Can you feel it? The wave is receding. You rode it. You're still here.", coach:"Feel that? It's fading. You took control. That's amazing.", dur:15 },
      { text:"Breathe. You've got this.", therapist:"Just breathe. You got through it. I'm so proud of you.", coach:"Breathe easy. You absolutely crushed that. Incredible.", dur:12 },
    ],
  };

  // For scripts not in the override map, use original text with transform applied
  const baseScripts = {
    'loving-kindness': [{ text:"Sit comfortably. Place your hand on your heart.", dur:12 },{ text:"Think of yourself. Say: May I be happy.", dur:15 },{ text:"May I be healthy. May I be safe.", dur:15 },{ text:"May I live with ease.", dur:12 },{ text:"Now think of someone you love. Send them kindness.", dur:15 },{ text:"May they be happy. May they be healthy.", dur:15 },{ text:"May they be safe. May they live with ease.", dur:15 },{ text:"Expand this to all beings everywhere.", dur:18 },{ text:"May all beings be happy and free.", dur:15 },{ text:"Rest in this loving kindness. Open your eyes.", dur:12 }],
    'walking-meditation': [{ text:"Stand still. Feel your feet on the ground.", dur:12 },{ text:"Begin walking slowly. Notice your left foot lifting.", dur:15 },{ text:"Feel it moving forward. Notice it placing down.", dur:15 },{ text:"Now notice your right foot.", dur:15 },{ text:"Stay present with each step.", dur:18 },{ text:"Feel the rhythm of your walking.", dur:15 },{ text:"Notice your breath as you walk.", dur:18 },{ text:"If your mind wanders, gently return to your steps.", dur:15 },{ text:"Continue at your own pace.", dur:20 },{ text:"When ready, slowly come to a stop.", dur:12 }],
    'sleep-story': [{ text:"Settle into your bed. Get comfortable.", dur:12 },{ text:"Close your eyes. Take a deep breath.", dur:12 },{ text:"Imagine a peaceful forest. Soft moonlight filters through trees.", dur:18 },{ text:"You're walking on a soft path.", dur:18 },{ text:"You come to a clearing. A peaceful pond reflects the moon.", dur:20 },{ text:"You sit by the water. Completely safe.", dur:20 },{ text:"The gentle sounds of night surround you.", dur:25 },{ text:"Your body feels heavy. Relaxed. Ready for sleep.", dur:20 },{ text:"Let yourself drift. Rest deeply.", dur:30 }],
    'yoga-nidra': [{ text:"Lie on your back. Arms at your sides. Palms up.", dur:15 },{ text:"Close your eyes. Take three deep breaths.", dur:12 },{ text:"Become aware of your right hand.", dur:12 },{ text:"Now your right arm. Your right shoulder.", dur:12 },{ text:"Left hand. Left arm. Left shoulder.", dur:12 },{ text:"Both legs. Feeling heavy. Relaxed.", dur:15 },{ text:"Your back touching the surface. Your head. Your face.", dur:15 },{ text:"Your whole body. Aware. Relaxed. At peace.", dur:18 },{ text:"Rest here. Between sleep and waking.", dur:25 },{ text:"Slowly wiggle your fingers and toes.", dur:15 }],
    'focus-meditation': [{ text:"Sit comfortably. Close your eyes.", dur:12 },{ text:"Choose a point of focus.", dur:15 },{ text:"Gently place your attention there.", dur:12 },{ text:"When your mind wanders, notice it without judgment.", dur:15 },{ text:"Gently return to your focus point.", dur:12 },{ text:"Again and again. This is the practice.", dur:15 },{ text:"Your focus strengthens each time you return.", dur:15 },{ text:"Continue with patience and kindness.", dur:18 },{ text:"Your mind is training. Growing stronger.", dur:15 },{ text:"Take a final breath. Slowly open your eyes.", dur:12 }],
    'pmr': [{ text:"Sit or lie comfortably. Close your eyes.", dur:12 },{ text:"Tense your fists. Hold. Release.", dur:15 },{ text:"Tense your arms. Hold. Release.", dur:15 },{ text:"Tense your shoulders up to your ears. Hold. Drop.", dur:15 },{ text:"Squeeze your face tight. Hold. Relax.", dur:15 },{ text:"Tense your stomach. Hold. Let go.", dur:15 },{ text:"Tense your legs. Point your toes. Hold. Release.", dur:15 },{ text:"Tense your whole body. Hold.", dur:12 },{ text:"Release everything. Feel the deep relaxation.", dur:20 },{ text:"Rest in this relaxed state.", dur:15 }],
    'gentle-stretching': [{ text:"Stand or sit comfortably. Take a deep breath.", dur:12 },{ text:"Roll your shoulders back. Then forward.", dur:15 },{ text:"Gently tilt your head to the right. Hold.", dur:15 },{ text:"Now to the left. Hold.", dur:15 },{ text:"Reach your arms up high. Stretch.", dur:15 },{ text:"Slowly bend forward. Let your body hang.", dur:18 },{ text:"Roll up slowly.", dur:15 },{ text:"Twist gently to the right. Then to the left.", dur:15 },{ text:"Take a final stretch.", dur:15 },{ text:"Return to stillness.", dur:12 }],
    'safe-place': [{ text:"Close your eyes. Take a deep breath.", dur:12 },{ text:"Imagine a place where you feel completely safe.", dur:15 },{ text:"It can be real or imaginary.", dur:15 },{ text:"See the colors. The light.", dur:18 },{ text:"Notice any sounds. Gentle. Comforting.", dur:15 },{ text:"Feel the temperature. Perfect for you.", dur:15 },{ text:"You are completely safe here.", dur:18 },{ text:"Stay in this safe place. Rest here.", dur:25 },{ text:"Know you can return here anytime.", dur:15 },{ text:"Take a deep breath. Open your eyes.", dur:12 }],
  };

  const pid = personality.id;
  const result = {};

  // Process scripts with personality overrides
  for (const [key, steps] of Object.entries(raw)) {
    result[key] = steps.map(s => ({
      text: s[pid] || personality.transform(s.text),
      dur: pid === 'therapist' ? Math.round(s.dur * 1.15) : pid === 'coach' ? Math.round(s.dur * 0.95) : s.dur
    }));
  }

  // Process base scripts (no overrides — use transform only)
  for (const [key, steps] of Object.entries(baseScripts)) {
    if (!result[key]) {
      result[key] = steps.map(s => ({
        text: personality.transform(s.text),
        dur: pid === 'therapist' ? Math.round(s.dur * 1.15) : pid === 'coach' ? Math.round(s.dur * 0.95) : s.dur
      }));
    }
  }

  return result;
};

// ============================================================================
// SESSION DEPTH SYSTEM — Quick / Medium / Deep for all voiced exercises
// ============================================================================
const SESSION_DEPTHS = {
  quick: { label: 'Quick', icon: '⚡', desc: '2-3 min · Instant relief', color: '#f59e0b' },
  medium: { label: 'Medium', icon: '🌿', desc: '5-8 min · Balanced session', color: '#22c55e' },
  deep: { label: 'Deep', icon: '🌊', desc: '12-20 min · Full immersion', color: '#8b5cf6' },
};

const buildDepthScripts = (personality) => {
  const t = personality.transform.bind(personality);
  const pid = personality.id;
  const dur = (base) => pid === 'therapist' ? Math.round(base * 1.15) : pid === 'coach' ? Math.round(base * 0.95) : base;

  return {
    'guided-meditation': {
      quick: [
        { text: t("Close your eyes. Take one deep breath in... and let it all go."), dur: dur(10) },
        { text: t("Feel your body soften. Let your shoulders drop."), dur: dur(12) },
        { text: t("Imagine a warm light filling your chest with each breath."), dur: dur(15) },
        { text: t("You are calm. You are safe. You are enough."), dur: dur(12) },
        { text: t("Take one final breath. Open your eyes when ready."), dur: dur(10) },
      ],
      deep: [
        { text: t("Find a comfortable position. Allow your body to settle completely."), dur: dur(15) },
        { text: t("Close your eyes. Take three slow, deep breaths."), dur: dur(18) },
        { text: t("With each exhale, let go of something you've been carrying."), dur: dur(20) },
        { text: t("Scan your body from head to toe. Notice without judging."), dur: dur(25) },
        { text: t("Imagine yourself in a place of absolute peace. See every detail."), dur: dur(30) },
        { text: t("Feel the warmth of the sun on your skin. A gentle breeze."), dur: dur(25) },
        { text: t("Let your breathing slow to its natural rhythm."), dur: dur(25) },
        { text: t("There's nothing to do. Nothing to fix. Just be."), dur: dur(30) },
        { text: t("A warm golden light fills your body from within."), dur: dur(25) },
        { text: t("This light dissolves any remaining tension or worry."), dur: dur(25) },
        { text: t("You are deeply, profoundly at peace."), dur: dur(30) },
        { text: t("Rest here. There is no rush. Time has paused for you."), dur: dur(40) },
        { text: t("When you're ready, take a deep breath. Wiggle your fingers."), dur: dur(15) },
        { text: t("Slowly return. Carry this peace with you."), dur: dur(12) },
      ],
    },
    'body-scan': {
      quick: [
        { text: t("Close your eyes. Notice your body as a whole."), dur: dur(10) },
        { text: t("Scan from your head down to your feet. Notice any tightness."), dur: dur(15) },
        { text: t("Breathe into any area that feels tense. Let it soften."), dur: dur(15) },
        { text: t("Feel your whole body relax. Heavy and calm."), dur: dur(15) },
        { text: t("Take a deep breath. Open your eyes."), dur: dur(8) },
      ],
      deep: [
        { text: t("Lie down comfortably. Close your eyes. Take three deep breaths."), dur: dur(15) },
        { text: t("Bring your awareness to the top of your head. Feel any sensation there."), dur: dur(20) },
        { text: t("Slowly move down to your forehead. Your temples. Let them soften."), dur: dur(20) },
        { text: t("Notice your eyes. Your cheeks. Your jaw. Unclench completely."), dur: dur(20) },
        { text: t("Feel your neck. The muscles that hold your head all day. Release them."), dur: dur(22) },
        { text: t("Your shoulders. They carry so much. Let them drop. Let gravity hold them."), dur: dur(25) },
        { text: t("Move down each arm. Your upper arms. Elbows. Forearms. Wrists. Fingers."), dur: dur(25) },
        { text: t("Feel your chest expand and contract. Your breath — constant and faithful."), dur: dur(25) },
        { text: t("Your stomach. Your lower back. Allow them to soften completely."), dur: dur(22) },
        { text: t("Your hips. Your thighs. These muscles work so hard for you. Let them rest."), dur: dur(25) },
        { text: t("Your knees. Your calves. Your shins. Feel the weight of them."), dur: dur(22) },
        { text: t("Your ankles. Your feet. Each toe. Send gratitude to every part."), dur: dur(22) },
        { text: t("Feel your entire body now. One unified field of deep relaxation."), dur: dur(30) },
        { text: t("Stay here. There is nowhere else you need to be."), dur: dur(35) },
        { text: t("When ready, gently wiggle your fingers and toes. Take a breath."), dur: dur(15) },
        { text: t("Slowly open your eyes. Welcome back."), dur: dur(12) },
      ],
    },
    'loving-kindness': {
      quick: [
        { text: t("Place your hand on your heart. Feel its warmth."), dur: dur(10) },
        { text: t("Say to yourself: May I be happy. May I be at peace."), dur: dur(12) },
        { text: t("Think of someone you love. Send them the same wish."), dur: dur(15) },
        { text: t("Expand this warmth to everyone around you."), dur: dur(12) },
        { text: t("Open your eyes. Carry this kindness forward."), dur: dur(8) },
      ],
      deep: [
        { text: t("Sit comfortably. Place both hands on your heart. Close your eyes."), dur: dur(15) },
        { text: t("Feel your heartbeat. This heart has been beating for you since before you were born."), dur: dur(20) },
        { text: t("Say: May I be truly happy. Feel the words."), dur: dur(20) },
        { text: t("May I be healthy in body and mind."), dur: dur(18) },
        { text: t("May I be safe from inner and outer harm."), dur: dur(18) },
        { text: t("May I live with ease and joy."), dur: dur(20) },
        { text: t("Now bring to mind someone you love deeply. See their face."), dur: dur(20) },
        { text: t("May they be happy. May they be healthy. May they be safe."), dur: dur(22) },
        { text: t("Think of someone neutral — a stranger you saw today."), dur: dur(18) },
        { text: t("May they be happy. May they find peace."), dur: dur(20) },
        { text: t("Now — and this is the hardest part — think of someone difficult."), dur: dur(22) },
        { text: t("Even for them: May they find happiness. May they heal."), dur: dur(25) },
        { text: t("Expand your heart to all beings everywhere. Every living thing."), dur: dur(25) },
        { text: t("May all beings be happy. May all beings be free from suffering."), dur: dur(25) },
        { text: t("Rest in this boundless love. It's always been inside you."), dur: dur(30) },
        { text: t("Open your eyes. You are love."), dur: dur(12) },
      ],
    },
    'sleep-story': {
      quick: [
        { text: t("Settle in. Close your eyes. Your day is done."), dur: dur(10) },
        { text: t("Imagine lying in a meadow under soft stars."), dur: dur(15) },
        { text: t("A warm breeze. The scent of flowers. Total peace."), dur: dur(20) },
        { text: t("Your body grows heavy. Warm. Safe."), dur: dur(20) },
        { text: t("Let yourself drift into sleep."), dur: dur(25) },
      ],
      deep: [
        { text: t("Get comfortable in bed. Pull the covers close. Close your eyes."), dur: dur(15) },
        { text: t("Take a slow breath. Let your whole body sink into the mattress."), dur: dur(15) },
        { text: t("Imagine you're in a small wooden cabin in the mountains."), dur: dur(20) },
        { text: t("Rain is falling softly on the roof. You're wrapped in a warm blanket."), dur: dur(25) },
        { text: t("A fireplace crackles gently. Orange light dances on the walls."), dur: dur(25) },
        { text: t("Through the window, you see mist-covered mountains and tall pines."), dur: dur(25) },
        { text: t("The rain grows softer. A gentle drumming. Like nature's lullaby."), dur: dur(30) },
        { text: t("Your breathing slows. Your body grows heavier with each breath."), dur: dur(25) },
        { text: t("The fire dims to glowing embers. Warm and safe."), dur: dur(30) },
        { text: t("You're drifting now. Between waking and dreaming."), dur: dur(30) },
        { text: t("The rain. The warmth. The silence. Pure peace."), dur: dur(35) },
        { text: t("Let go completely. Sleep is here. You are safe."), dur: dur(40) },
      ],
    },
    'yoga-nidra': {
      quick: [
        { text: t("Lie still. Close your eyes. Become aware of your whole body."), dur: dur(12) },
        { text: t("Feel heaviness spreading through your limbs."), dur: dur(15) },
        { text: t("You are between sleep and waking. Rest here."), dur: dur(20) },
        { text: t("Slowly return. Wiggle your fingers and toes."), dur: dur(12) },
      ],
      deep: [
        { text: t("Lie on your back. Arms at your sides, palms facing up. Close your eyes."), dur: dur(15) },
        { text: t("Set an intention. Something simple. 'I am at peace' or 'I release fear.'"), dur: dur(20) },
        { text: t("Take three slow breaths. Each one deeper than the last."), dur: dur(18) },
        { text: t("Feel your right thumb. Index finger. Middle finger. Ring finger. Little finger."), dur: dur(22) },
        { text: t("Your right palm. Wrist. Forearm. Upper arm. Shoulder."), dur: dur(22) },
        { text: t("Your left thumb. Index finger. Middle. Ring. Little."), dur: dur(22) },
        { text: t("Left palm. Wrist. Forearm. Upper arm. Shoulder."), dur: dur(22) },
        { text: t("Feel your right foot. Each toe. The sole. The ankle."), dur: dur(22) },
        { text: t("Right calf. Knee. Thigh. Hip."), dur: dur(18) },
        { text: t("Left foot. Each toe. Sole. Ankle. Calf. Knee. Thigh. Hip."), dur: dur(22) },
        { text: t("Your abdomen. Chest. Both rising and falling."), dur: dur(22) },
        { text: t("Your throat. Face. The crown of your head."), dur: dur(20) },
        { text: t("Your whole body. A single field of awareness. Heavy. Still."), dur: dur(30) },
        { text: t("You are awake but your body sleeps. Rest in this space."), dur: dur(40) },
        { text: t("Return to your intention. Feel its truth."), dur: dur(25) },
        { text: t("Begin to deepen your breath. Gently move your fingers and toes."), dur: dur(15) },
        { text: t("Roll to one side. Take your time. Slowly sit up."), dur: dur(15) },
      ],
    },
    'walking-meditation': {
      quick: [
        { text: t("Stand still. Feel both feet on the ground."), dur: dur(10) },
        { text: t("Walk slowly. Notice each foot lifting, moving, placing."), dur: dur(20) },
        { text: t("Be here with each step. Nothing else matters."), dur: dur(20) },
        { text: t("Slowly come to a stop. Take a breath."), dur: dur(10) },
      ],
      deep: [
        { text: t("Stand still and tall. Feel the earth supporting you."), dur: dur(15) },
        { text: t("Take three deep breaths. Root yourself here."), dur: dur(15) },
        { text: t("Begin walking. Slower than you've ever walked."), dur: dur(20) },
        { text: t("Lift your left foot. Feel the muscles work. The air under your sole."), dur: dur(22) },
        { text: t("Place it down. Feel the heel, then the ball, then the toes."), dur: dur(22) },
        { text: t("Now your right foot. The same careful attention."), dur: dur(22) },
        { text: t("Match your breath to your steps. Inhale as you lift. Exhale as you place."), dur: dur(25) },
        { text: t("Feel the rhythm. Step. Breathe. Step. Breathe."), dur: dur(25) },
        { text: t("Notice the ground beneath you. Its texture. Its temperature."), dur: dur(22) },
        { text: t("If your mind wanders — and it will — return to your feet."), dur: dur(20) },
        { text: t("There is nowhere to go. The journey is each step."), dur: dur(25) },
        { text: t("Continue walking. Each step a meditation."), dur: dur(30) },
        { text: t("Slowly reduce your pace even further. Almost still."), dur: dur(25) },
        { text: t("Come to a stop. Stand. Feel the stillness inside you."), dur: dur(20) },
        { text: t("Take a deep breath. You walked with full presence. That is rare."), dur: dur(15) },
      ],
    },
    'focus-meditation': {
      quick: [
        { text: t("Sit tall. Close your eyes. Pick one thing to focus on — your breath."), dur: dur(10) },
        { text: t("Follow each breath. In and out. Nothing else."), dur: dur(20) },
        { text: t("Mind wandered? Good — you noticed. Return to breath."), dur: dur(20) },
        { text: t("Open your eyes. Your focus muscle just got stronger."), dur: dur(10) },
      ],
      deep: [
        { text: t("Sit comfortably. Spine tall but not rigid. Close your eyes."), dur: dur(15) },
        { text: t("Choose your anchor: your breath at the nostrils, or the rise of your chest."), dur: dur(18) },
        { text: t("Place your full attention there. Like a spotlight."), dur: dur(18) },
        { text: t("Breathe. Just notice. Don't change anything."), dur: dur(22) },
        { text: t("Your mind will pull you away. A thought. A sound. A feeling."), dur: dur(20) },
        { text: t("Notice the pull. Label it: 'thinking' or 'planning' or 'worrying'."), dur: dur(22) },
        { text: t("Then return. No judgment. This returning IS the practice."), dur: dur(22) },
        { text: t("Each return strengthens your attention. Like lifting a weight."), dur: dur(22) },
        { text: t("Stay with your breath. Count if it helps. 1 on inhale, 2 on exhale."), dur: dur(25) },
        { text: t("If you reach 10, start again at 1. If you lose count, start at 1."), dur: dur(25) },
        { text: t("There's no failing here. Only training."), dur: dur(25) },
        { text: t("Continue. Breath by breath. Moment by moment."), dur: dur(30) },
        { text: t("Notice how the quality of your attention has changed."), dur: dur(22) },
        { text: t("Take a deep breath. Release your focus. Open your eyes."), dur: dur(15) },
      ],
    },
    'pmr': {
      quick: [
        { text: t("Close your eyes. Tense your whole body. Hold for 5 seconds."), dur: dur(10) },
        { text: t("Release everything at once. Feel the contrast."), dur: dur(15) },
        { text: t("Tense again. Fists, arms, shoulders, face. Hold tight."), dur: dur(10) },
        { text: t("Release. Let everything go completely."), dur: dur(15) },
        { text: t("Notice the deep relaxation. This is your body's natural state."), dur: dur(12) },
      ],
      deep: [
        { text: t("Lie down or sit back. Close your eyes. Take three breaths."), dur: dur(15) },
        { text: t("Curl your toes tight. Hold... hold... and release."), dur: dur(18) },
        { text: t("Point your feet. Tense your calves. Hold... and release."), dur: dur(18) },
        { text: t("Squeeze your thighs together. Tight. Hold... and let go."), dur: dur(18) },
        { text: t("Tense your glutes. Press them together. Hold... release."), dur: dur(18) },
        { text: t("Pull your belly in tight. Like bracing for impact. Hold... soften."), dur: dur(20) },
        { text: t("Make fists. Squeeze hard. Feel your forearms tense. Hold... open."), dur: dur(18) },
        { text: t("Bend your arms. Flex your biceps. Hold them tight... drop."), dur: dur(18) },
        { text: t("Shrug your shoulders to your ears. High as they'll go. Hold... drop."), dur: dur(20) },
        { text: t("Scrunch your face. Eyes, nose, mouth, everything tight. Hold... release."), dur: dur(18) },
        { text: t("Now tense everything at once. Your whole body rigid. Hold... 5... 4... 3... 2... 1..."), dur: dur(18) },
        { text: t("Release completely. Feel the wave of relaxation."), dur: dur(25) },
        { text: t("Scan your body. Notice how different it feels from when you started."), dur: dur(25) },
        { text: t("Rest in this profound relaxation. Your muscles are liquid."), dur: dur(30) },
        { text: t("Take a deep breath. Slowly open your eyes."), dur: dur(15) },
      ],
    },
    'gentle-stretching': {
      quick: [
        { text: t("Roll your neck in a circle. Slowly. Both directions."), dur: dur(12) },
        { text: t("Shrug your shoulders up, hold, drop them."), dur: dur(10) },
        { text: t("Reach your arms overhead. Stretch tall. Release."), dur: dur(12) },
        { text: t("Twist gently left, then right. Breathe."), dur: dur(12) },
        { text: t("Return to center. Notice how your body feels."), dur: dur(8) },
      ],
      deep: [
        { text: t("Stand or sit. Take three deep breaths to arrive in your body."), dur: dur(15) },
        { text: t("Drop your right ear toward your right shoulder. Hold. Breathe into the stretch."), dur: dur(20) },
        { text: t("Slowly return to center. Now left ear toward left shoulder. Hold."), dur: dur(20) },
        { text: t("Roll your shoulders back in big, slow circles. Five times."), dur: dur(20) },
        { text: t("Now forward. Five slow circles."), dur: dur(18) },
        { text: t("Interlace your fingers. Push palms to the ceiling. Stretch tall."), dur: dur(22) },
        { text: t("Lean gently to the right. Feel the left side open. Hold."), dur: dur(20) },
        { text: t("Lean to the left. The right side stretches. Hold."), dur: dur(20) },
        { text: t("Fold forward from the hips. Let your head hang. Arms dangle."), dur: dur(25) },
        { text: t("Sway gently side to side. Like a pendulum."), dur: dur(20) },
        { text: t("Roll up slowly. One vertebra at a time. Head comes up last."), dur: dur(20) },
        { text: t("Twist your torso right. Hold. Breathe. Then left. Hold. Breathe."), dur: dur(22) },
        { text: t("Take one more big stretch in any direction your body wants."), dur: dur(20) },
        { text: t("Return to stillness. Feel the aliveness in your body."), dur: dur(15) },
      ],
    },
    'safe-place': {
      quick: [
        { text: t("Close your eyes. Think of one place where you feel completely safe."), dur: dur(12) },
        { text: t("See it clearly. The colors, the light, the feeling."), dur: dur(15) },
        { text: t("You are there now. Safe. Protected. At peace."), dur: dur(18) },
        { text: t("Open your eyes. You can return anytime."), dur: dur(8) },
      ],
      deep: [
        { text: t("Close your eyes. Take three slow, grounding breaths."), dur: dur(15) },
        { text: t("Imagine a place where you feel completely, utterly safe."), dur: dur(18) },
        { text: t("It can be real — a room, a beach, a forest. Or entirely imagined."), dur: dur(20) },
        { text: t("Begin to see it. What colors surround you? Light or shadow?"), dur: dur(22) },
        { text: t("What's the temperature? Warm sun? Cool breeze? Perfect comfort."), dur: dur(22) },
        { text: t("What do you hear? Waves? Birdsong? Silence? Music?"), dur: dur(22) },
        { text: t("What textures can you feel? Soft grass? Warm sand? Smooth sheets?"), dur: dur(22) },
        { text: t("Is there a scent? Flowers? Ocean salt? Fresh rain? Pine?"), dur: dur(22) },
        { text: t("You are completely alone here — unless you want someone with you."), dur: dur(22) },
        { text: t("Nothing can reach you here. No worries. No demands. No fear."), dur: dur(25) },
        { text: t("This place is yours. It exists inside you. Always accessible."), dur: dur(25) },
        { text: t("Rest here. Stay as long as you need."), dur: dur(35) },
        { text: t("When you're ready, take a deep breath. Remember: this place waits for you."), dur: dur(18) },
        { text: t("Open your eyes slowly. Carry that safety with you."), dur: dur(12) },
      ],
    },
    'panic-helper': {
      quick: [
        { text: t("You are safe. This will pass. I'm here."), dur: dur(8) },
        { text: t("One breath. In through your nose. Out through your mouth."), dur: dur(10) },
        { text: t("Feel your feet on the floor. You are here."), dur: dur(10) },
        { text: t("Another breath. Slower this time. You're doing great."), dur: dur(10) },
        { text: t("The wave is passing. You are safe."), dur: dur(10) },
      ],
    },
  };
};

// ============================================================================
// SPEECH HOOK — Personality-Aware
// ============================================================================
const useSpeech = () => {
  const { prefs } = usePrefs();
  const synthRef = useRef(null);
  const voicesRef = useRef([]);
  const personality = getPersonality(prefs);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      synthRef.current = window.speechSynthesis;
      const loadVoices = () => { voicesRef.current = synthRef.current.getVoices(); };
      loadVoices();
      if (synthRef.current) synthRef.current.addEventListener('voiceschanged', loadVoices);
      return () => { if (synthRef.current) { synthRef.current.cancel(); synthRef.current.removeEventListener('voiceschanged', loadVoices); } };
    }
  }, []);

  const speak = useCallback((text, rateOverride = null) => {
    if (!synthRef.current) return;
    synthRef.current.cancel();

    // Apply personality text transformation
    const transformedText = personality.transform(text);
    const utt = new SpeechSynthesisUtterance(transformedText);

    // Apply personality voice parameters + user speed adjustment
    const baseRate = personality.rate;
    const userOffset = prefs.speedAdjust || 0;
    utt.rate = rateOverride || Math.max(0.3, Math.min(2.0, baseRate + userOffset));
    utt.pitch = personality.pitch;
    utt.volume = personality.volume;

    // Select voice: user-chosen specific voice > auto-select by gender
    const voices = voicesRef.current.length > 0 ? voicesRef.current : synthRef.current.getVoices();
    if (voices.length > 0) {
      let voice = null;

      // Priority 1: User has picked a specific voice
      if (prefs.selectedVoiceId) {
        voice = voices.find(v => v.name === prefs.selectedVoiceId);
      }

      // Priority 2: Auto-select from personality preferred list
      if (!voice) {
        const preferredList = prefs.voiceGender === 'male' ? personality.maleVoices : personality.femaleVoices;
        for (const vName of preferredList) {
          voice = voices.find(v => v.name.includes(vName));
          if (voice) break;
        }
      }

      // Priority 3: Fallback by gender hint
      if (!voice) {
        const genderHint = prefs.voiceGender === 'male' ? 'male' : prefs.voiceGender === 'female' ? 'female' : '';
        if (genderHint) {
          voice = voices.find(v => v.lang.startsWith('en') && v.name.toLowerCase().includes(genderHint));
        }
      }

      // Final fallback
      if (!voice) voice = voices.find(v => v.lang.startsWith('en'));
      if (!voice && voices.length > 0) voice = voices[0];
      if (voice) utt.voice = voice;
    }

    synthRef.current.speak(utt);
  }, [prefs.voiceGender, prefs.speedAdjust, prefs.selectedVoiceId, personality]);

  const stop = useCallback(() => { if (synthRef.current) synthRef.current.cancel(); }, []);

  // Expose personality + available voices for settings UI
  const getVoices = useCallback(() => {
    if (synthRef.current) return synthRef.current.getVoices();
    return voicesRef.current;
  }, []);

  return { speak, stop, personality, getVoices };
};

// ============================================================================
// AUDIO HOOK
// ============================================================================
const useAudio = () => {
  const ctxRef = useRef(null);
  const getContext = useCallback(() => { if (!ctxRef.current) ctxRef.current = new (window.AudioContext || window.webkitAudioContext)(); return ctxRef.current; }, []);
  const playTone = useCallback((freq = 440, dur = 0.2) => {
    try { const ctx = getContext(); const o = ctx.createOscillator(); const g = ctx.createGain(); o.connect(g); g.connect(ctx.destination); o.frequency.value = freq; g.gain.setValueAtTime(0.15, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + dur); o.start(); o.stop(ctx.currentTime + dur); } catch(e){}
  }, [getContext]);
  const playChime = useCallback(() => { playTone(523, 0.3); setTimeout(() => playTone(659, 0.3), 150); setTimeout(() => playTone(784, 0.4), 300); }, [playTone]);
  return { playTone, playChime, getContext };
};

// ============================================================================
// AUTO-BINAURAL HOOK — starts/stops binaural per exercise type
// ============================================================================
const useAutoBinaural = (exerciseId, isActive) => {
  const ambient = useAmbient();
  const { prefs } = usePrefs();
  const startedRef = useRef(false);

  useEffect(() => {
    if (!prefs.autoBinaural || !exerciseId) return;
    const freq = EXERCISE_BINAURAL_MAP[exerciseId];
    if (!freq) return;

    if (isActive && !startedRef.current) {
      // Don't override if user already has binaural running from mixer at a different freq
      if (!ambient.binauralEnabled) {
        ambient.setBinauralFreq(freq);
        setTimeout(() => ambient.startBinaural(), 200);
        startedRef.current = true;
      }
    } else if (!isActive && startedRef.current) {
      ambient.stopBinaural();
      startedRef.current = false;
    }

    return () => {
      if (startedRef.current) {
        ambient.stopBinaural();
        startedRef.current = false;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, exerciseId, prefs.autoBinaural]);
};

// ============================================================================
// TECHNIQUES DATA
// ============================================================================
const allTechniques = [
  { id: 'box-breathing', name: 'Box Breathing', category: 'breathing', icon: '📦', color: '#4facfe', duration: '4 min', description: 'Navy SEAL calm technique', minutes: 4 },
  { id: '478-breathing', name: '4-7-8 Breathing', category: 'breathing', icon: '🌙', color: '#667eea', duration: '3 min', description: 'Deep sleep relaxation', minutes: 3 },
  { id: 'physiological-sigh', name: 'Physiological Sigh', category: 'breathing', icon: '😮‍💨', color: '#43e97b', duration: '1 min', description: 'Fastest calm (Stanford)', minutes: 1 },
  { id: 'alternate-nostril', name: 'Alternate Nostril', category: 'breathing', icon: '👃', color: '#f472b6', duration: '5 min', description: 'Balance left & right brain', minutes: 5 },
  { id: 'cooling-breath', name: 'Cooling Breath', category: 'breathing', icon: '❄️', color: '#06b6d4', duration: '3 min', description: 'Cool down anger', minutes: 3 },
  { id: 'lions-breath', name: "Lion's Breath", category: 'breathing', icon: '🦁', color: '#f59e0b', duration: '2 min', description: 'Release tension', minutes: 2 },
  { id: 'coherent-breathing', name: 'Coherent Breathing', category: 'breathing', icon: '💓', color: '#ec4899', duration: '5 min', description: 'Heart-brain harmony', minutes: 5 },
  { id: 'guided-meditation', name: 'Guided Meditation', category: 'meditation', icon: '🧘', color: '#a78bfa', duration: '5-15 min', description: 'Peaceful guided journey', minutes: 10 },
  { id: 'body-scan', name: 'Body Scan', category: 'meditation', icon: '🫂', color: '#f472b6', duration: '8-12 min', description: 'Full body awareness', minutes: 10 },
  { id: 'loving-kindness', name: 'Loving Kindness', category: 'meditation', icon: '💗', color: '#fb7185', duration: '6-10 min', description: 'Cultivate compassion', minutes: 8 },
  { id: 'sleep-story', name: 'Sleep Story', category: 'meditation', icon: '🌙', color: '#6366f1', duration: '15-20 min', description: 'Drift off to sleep', minutes: 15 },
  { id: 'yoga-nidra', name: 'Yoga Nidra', category: 'meditation', icon: '🛏️', color: '#8b5cf6', duration: '15-20 min', description: 'Yogic sleep practice', minutes: 15 },
  { id: 'walking-meditation', name: 'Walking Meditation', category: 'meditation', icon: '🚶', color: '#10b981', duration: '10 min', description: 'Mindful movement', minutes: 10 },
  { id: 'focus-meditation', name: 'Focus Meditation', category: 'meditation', icon: '🎯', color: '#f97316', duration: '10 min', description: 'Sharpen concentration', minutes: 10 },
  { id: 'rain-sounds', name: 'Rain & Thunder', category: 'sounds', icon: '🌧️', color: '#64748b', duration: 'Loop', description: 'Calming rain', minutes: 5 },
  { id: 'ocean-waves', name: 'Ocean Waves', category: 'sounds', icon: '🌊', color: '#06b6d4', duration: 'Loop', description: 'Peaceful ocean', minutes: 5 },
  { id: 'forest-sounds', name: 'Forest Ambience', category: 'sounds', icon: '🌲', color: '#22c55e', duration: 'Loop', description: 'Nature sounds', minutes: 5 },
  { id: 'white-noise', name: 'White Noise', category: 'sounds', icon: '📻', color: '#94a3b8', duration: 'Loop', description: 'Focus aid', minutes: 5 },
  { id: '54321-grounding', name: '5-4-3-2-1 Grounding', category: 'grounding', icon: '🖐️', color: '#f59e0b', duration: '5 min', description: 'Sensory grounding', minutes: 5 },
  { id: 'safe-place', name: 'Safe Place', category: 'grounding', icon: '🏡', color: '#8b5cf6', duration: '5-7 min', description: 'Mental sanctuary', minutes: 6 },
  { id: 'rain-technique', name: 'RAIN Technique', category: 'grounding', icon: '🌈', color: '#06b6d4', duration: '10 min', description: 'Process emotions', minutes: 10 },
  { id: 'butterfly-hug', name: 'Butterfly Hug', category: 'grounding', icon: '🦋', color: '#f472b6', duration: '3 min', description: 'Self-soothing bilateral', minutes: 3 },
  { id: 'ice-cube', name: 'Ice Cube Method', category: 'grounding', icon: '🧊', color: '#0ea5e9', duration: '2 min', description: 'Intense sensory reset', minutes: 2 },
  { id: 'pmr', name: 'Muscle Relaxation', category: 'relaxation', icon: '💪', color: '#ec4899', duration: '10-15 min', description: 'Tense and release', minutes: 12 },
  { id: 'gentle-stretching', name: 'Gentle Stretching', category: 'relaxation', icon: '🤸', color: '#14b8a6', duration: '6-8 min', description: 'Release tension', minutes: 7 },
  { id: 'worry-time', name: 'Worry Time Box', category: 'anxiety', icon: '📦', color: '#f59e0b', duration: '10 min', description: 'Contain worries', minutes: 10 },
  { id: 'thought-defusion', name: 'Thought Defusion', category: 'anxiety', icon: '💭', color: '#8b5cf6', duration: '5 min', description: 'Unhook from thoughts', minutes: 5 },
  { id: 'stop-technique', name: 'STOP Technique', category: 'anxiety', icon: '🛑', color: '#ef4444', duration: '2 min', description: 'Interrupt anxiety', minutes: 2 },
  { id: 'panic-helper', name: 'Panic Attack Helper', category: 'crisis', icon: '🆘', color: '#ef4444', duration: '5-10 min', description: 'Calm a panic attack', minutes: 7 },
  { id: 'immediate-calm', name: 'Immediate Calm', category: 'crisis', icon: '⚡', color: '#f97316', duration: '2 min', description: 'Emergency protocol', minutes: 2 },
  { id: 'daily-affirmations', name: 'Daily Affirmations', category: 'affirmations', icon: '🌟', color: '#f97316', duration: '3 min', description: 'Positive self-talk', minutes: 3 },
  { id: 'gratitude-practice', name: 'Gratitude Practice', category: 'affirmations', icon: '🙏', color: '#84cc16', duration: '5 min', description: 'Focus on the good', minutes: 5 },
];

// ============================================================================
// SMART ORDERING ENGINE
// ============================================================================
// ============================================================================
// AUTO-BINAURAL MAP — frequency per exercise type (Hz)
// Delta (1-4Hz) = deep relaxation/sleep, Theta (4-8Hz) = meditation,
// Alpha (8-12Hz) = calm awareness, Beta (12-30Hz) = focus
// ============================================================================
const EXERCISE_BINAURAL_MAP = {
  // Breathing — 4Hz Delta (deep relaxation)
  'box-breathing': 4, '478-breathing': 4, 'physiological-sigh': 4,
  'coherent-breathing': 4, 'alternate-nostril': 4, 'cooling-breath': 4, 'lions-breath': 4,
  // Meditation — 6Hz Theta (meditative state)
  'guided-meditation': 6, 'body-scan': 6, 'loving-kindness': 6,
  'walking-meditation': 8, // Alpha — needs awareness for walking
  'focus-meditation': 20,  // Beta — concentration (already wired via withBinaural)
  // Sleep — 2Hz Delta (deep sleep induction)
  'sleep-story': 2, 'yoga-nidra': 2,
  // Sounds — 10Hz Alpha (background calm)
  'rain-sounds': 10, 'ocean-waves': 10, 'forest-sounds': 10, 'white-noise': 10,
  // Grounding — 10Hz Alpha (present-moment awareness)
  '54321-grounding': 10, 'safe-place': 8, 'rain-technique': 8,
  'butterfly-hug': 10, 'ice-cube': 10,
  // Relaxation — 4Hz Delta
  'pmr': 4, 'gentle-stretching': 8,
  // Anxiety — 6Hz Theta (calming)
  'worry-time': 6, 'thought-defusion': 6, 'stop-technique': 10,
  // Crisis — 4Hz Delta (immediate calm)
  'panic-helper': 4, 'immediate-calm': 4,
  // Affirmations — 10Hz Alpha
  'daily-affirmations': 10, 'gratitude-practice': 10,
};

const TIME_BOOSTS = {
  morning: ['daily-affirmations','gratitude-practice','gentle-stretching','alternate-nostril','coherent-breathing','physiological-sigh'],
  afternoon: ['box-breathing','focus-meditation','478-breathing','walking-meditation','stop-technique','thought-defusion'],
  evening: ['body-scan','sleep-story','yoga-nidra','478-breathing','loving-kindness','pmr','rain-sounds','ocean-waves']
};

const getTimeOfDay = () => { const h = new Date().getHours(); return h < 10 ? 'morning' : h < 17 ? 'afternoon' : 'evening'; };

const useSmartOrder = (techniques, prefs) => {
  return React.useMemo(() => {
    const timeOfDay = getTimeOfDay();
    const successMap = {};
    prefs.moodHistory.forEach(m => {
      if (!successMap[m.techniqueId]) successMap[m.techniqueId] = [];
      successMap[m.techniqueId].push(m.after - m.before);
    });
    const recentMoods = prefs.moodHistory.slice(-3);
    const avgRecentMood = recentMoods.length > 0 ? recentMoods.reduce((s, m) => s + m.before, 0) / recentMoods.length : 3;

    const scored = techniques.map(tech => {
      let score = 0;
      const reasons = [];
      const history = successMap[tech.id];
      if (history && history.length >= 2) {
        const avg = history.reduce((a, b) => a + b, 0) / history.length;
        score += avg * 3;
        if (avg > 0.8) reasons.push({ label: 'Works well for you', icon: '🏆' });
      }
      if (prefs.favorites.includes(tech.id)) { score += 4; reasons.push({ label: 'Your favourite', icon: '⭐' }); }
      if (TIME_BOOSTS[timeOfDay]?.includes(tech.id)) {
        score += 3;
        reasons.push({ label: timeOfDay === 'morning' ? 'Great for mornings' : timeOfDay === 'afternoon' ? 'Perfect for afternoons' : 'Ideal for evenings', icon: timeOfDay === 'morning' ? '🌅' : timeOfDay === 'afternoon' ? '☀️' : '🌙' });
      }
      if (avgRecentMood <= 2 && ['crisis','grounding','breathing'].includes(tech.category)) { score += 5; reasons.push({ label: 'Helps when feeling low', icon: '💙' }); }
      else if (avgRecentMood <= 3 && ['breathing','meditation','relaxation'].includes(tech.category)) { score += 3; reasons.push({ label: 'Calming for right now', icon: '🌿' }); }
      else if (avgRecentMood > 3 && ['affirmations','meditation'].includes(tech.category)) { score += 2; reasons.push({ label: 'Builds on good energy', icon: '✨' }); }
      const recIdx = prefs.recentHistory.findIndex(h => h.id === tech.id);
      if (recIdx === 0) score -= 4; else if (recIdx === 1) score -= 2; else if (recIdx >= 2) score -= 1;
      score += Math.random() * 0.4;
      return { ...tech, _score: score, _reasons: reasons };
    });
    return scored.sort((a, b) => b._score - a._score);
  }, [techniques, prefs.moodHistory, prefs.favorites, prefs.recentHistory]);
};

// ============================================================================
// GREETING GENERATOR
// ============================================================================
const getGreeting = (username) => {
  const h = new Date().getHours();
  const name = username ? `, ${username}` : '';
  if (h >= 5 && h < 12) return { greeting: `Good morning${name}`, sub: 'Start your day with intention', icon: '🌅' };
  if (h >= 12 && h < 17) return { greeting: `Good afternoon${name}`, sub: 'A moment of calm in your day', icon: '☀️' };
  if (h >= 17 && h < 21) return { greeting: `Good evening${name}`, sub: 'Time to wind down gently', icon: '🌇' };
  return { greeting: `Hey${name}`, sub: 'A peaceful space, just for you', icon: '🌙' };
};

// ============================================================================
// INJECT GLOBAL STYLES
// ============================================================================
const styleId = 'helpzone-redesign-styles';
if (typeof document !== 'undefined' && !document.getElementById(styleId)) {
  const s = document.createElement('style');
  s.id = styleId;
  s.innerHTML = `
    @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;0,9..40,800&family=Playfair+Display:wght@400;500;600;700&display=swap');

    @keyframes hz-fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes hz-slideUp { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes hz-slideDown { from { opacity: 0; transform: translateY(-20px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
    @keyframes hz-breathe { 0%, 100% { transform: scale(1); opacity: 0.6; } 50% { transform: scale(1.08); opacity: 1; } }
    @keyframes hz-ring { 0%, 100% { transform: scale(1); opacity: 0.4; } 50% { transform: scale(1.05); opacity: 0.8; } }
    @keyframes hz-dot { 0%, 100% { transform: scale(1); opacity: 0.4; } 50% { transform: scale(1.5); opacity: 0.7; } }
    @keyframes hz-pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.04); opacity: 0.85; } }
    @keyframes hz-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
    @keyframes hz-shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
    @keyframes hz-gradientShift { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
    @keyframes hz-confetti-fall {
      0% { transform: translateY(0) rotate(0deg) scale(1); opacity: 1; }
      25% { transform: translateY(25vh) rotate(180deg) translateX(var(--drift, 20px)) scale(0.9); opacity: 1; }
      75% { transform: translateY(75vh) rotate(540deg) translateX(calc(var(--drift, 20px) * -0.5)) scale(0.7); opacity: 0.7; }
      100% { transform: translateY(110vh) rotate(720deg) scale(0.3); opacity: 0; }
    }

    .hz-root * { box-sizing: border-box; }
    .hz-root { font-family: 'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif; }
    .hz-root *::-webkit-scrollbar { width: 6px; }
    .hz-root *::-webkit-scrollbar-track { background: transparent; }
    .hz-root *::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.12); border-radius: 10px; }
    .hz-root *::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.2); }
    .hz-card-hover { transition: all 0.35s cubic-bezier(0.4,0,0.2,1) !important; }
    .hz-card-hover:hover { transform: translateY(-3px) !important; }
    .hz-btn { transition: all 0.25s cubic-bezier(0.4,0,0.2,1) !important; cursor: pointer !important; }
    .hz-btn:hover { transform: translateY(-1px) !important; }
    .hz-btn:active { transform: translateY(0) scale(0.98) !important; }
    .hz-nav-item { position: relative; }
    .hz-nav-item::after { content: ''; position: absolute; bottom: -2px; left: 50%; width: 0; height: 2px; border-radius: 1px; transition: all 0.3s ease; transform: translateX(-50%); }
    .hz-nav-item.active::after { width: 20px; }
    .hz-stagger > * { animation: hz-slideUp 0.5s cubic-bezier(0.4,0,0.2,1) both; }
    .hz-stagger > *:nth-child(1) { animation-delay: 0.05s; }
    .hz-stagger > *:nth-child(2) { animation-delay: 0.1s; }
    .hz-stagger > *:nth-child(3) { animation-delay: 0.15s; }
    .hz-stagger > *:nth-child(4) { animation-delay: 0.2s; }
    .hz-stagger > *:nth-child(5) { animation-delay: 0.25s; }
    .hz-stagger > *:nth-child(6) { animation-delay: 0.3s; }
    .hz-stagger > *:nth-child(7) { animation-delay: 0.35s; }
    .hz-stagger > *:nth-child(8) { animation-delay: 0.4s; }
    .hz-stagger > *:nth-child(9) { animation-delay: 0.45s; }
    .hz-stagger > *:nth-child(10) { animation-delay: 0.5s; }
    .hz-cat-scroll { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 8px; scroll-behavior: smooth; -webkit-overflow-scrolling: touch; }
    .hz-cat-scroll::-webkit-scrollbar { height: 0; }
  `;
  document.head.appendChild(s);
}

// ============================================================================
// MAIN HELPZONE INNER COMPONENT — REDESIGNED
// ============================================================================
const HelpZoneInner = ({ username, onBack }) => {
  const { prefs, toggleFavorite, addToHistory, updateStats } = usePrefs();
  const [activeTab, setActiveTab] = useState('home');
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeTechnique, setActiveTechnique] = useState(null);
  const [showMixer, setShowMixer] = useState(false);
  const [moodCheckIn, setMoodCheckIn] = useState(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [calmMode, setCalmMode] = useState(() => Storage.get('calmMode', true));
  const [activeMoodState, setActiveMoodState] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const ambient = useAmbient();

  useEffect(() => { Storage.set('calmMode', calmMode); }, [calmMode]);

  const { theme, source, label: paletteLabel, animSpeed } = useDynamicTheme(prefs, activeMoodState);
  const bgImg = bgImages[prefs.bgImage];
  useEffect(() => { setTimeout(() => setIsLoaded(true), 80); }, []);

  const smartOrdered = useSmartOrder(allTechniques, prefs);
  const favoriteTechniques = smartOrdered.filter(t => prefs.favorites.includes(t.id));
  const recentTechniques = prefs.recentHistory.map(h => allTechniques.find(t => t.id === h.id)).filter(Boolean).slice(0, 5);

  const categories = [
    { id: 'all', label: 'All', icon: '✨' },
    { id: 'breathing', label: 'Breathing', icon: '🌬️' },
    { id: 'meditation', label: 'Meditation', icon: '🧘' },
    { id: 'sounds', label: 'Sounds', icon: '🎵' },
    { id: 'grounding', label: 'Grounding', icon: '🌿' },
    { id: 'relaxation', label: 'Relaxation', icon: '💆' },
    { id: 'anxiety', label: 'Anxiety', icon: '🫂' },
    { id: 'crisis', label: 'Crisis', icon: '🆘' },
    { id: 'affirmations', label: 'Affirmations', icon: '💜' },
  ];

  const filtered = activeCategory === 'all' ? smartOrdered : smartOrdered.filter(t => t.category === activeCategory);

  const startTechnique = (id, withMoodCheck = true) => {
    if (withMoodCheck) setMoodCheckIn({ before: null, techniqueId: id });
    else { addToHistory(id); setActiveTechnique(id); }
  };

  const onMoodBefore = (mood) => {
    setMoodCheckIn(prev => ({ ...prev, before: mood }));
    addToHistory(moodCheckIn.techniqueId);
    setActiveTechnique(moodCheckIn.techniqueId);
  };

  const onTechniqueComplete = (afterMood = null) => {
    const tech = allTechniques.find(t => t.id === activeTechnique);
    if (tech) updateStats(tech.minutes);
    setActiveTechnique(null);
    setMoodCheckIn(null);
  };

  const { greeting, sub, icon: greetIcon } = getGreeting(username);

  // Bottom nav tabs
  const navTabs = [
    { id: 'home', icon: '🏠', label: 'Home' },
    { id: 'explore', icon: '🧭', label: 'Explore' },
    { id: 'support', icon: '💙', label: 'Support' },
    { id: 'insights', icon: '📊', label: 'Insights' },
    { id: 'community', icon: '💬', label: 'Community' },
  ];

  return (
    <div className="hz-root" style={{
      minHeight: '100vh',
      position: 'relative',
      overflow: 'hidden',
      background: theme.bg,
      transition: 'background 1.2s ease',
      display: 'flex',
      flexDirection: 'column',
    }}>
      {/* Background layers */}
      {bgImg?.url && <div style={{ position:'absolute', inset:0, backgroundImage:`url(${bgImg.url})`, backgroundSize:'cover', backgroundPosition:'center', opacity:0.12, pointerEvents:'none' }} />}
      <div style={{ position:'absolute', inset:0, background: theme.bgGradient, pointerEvents:'none', transition:'background 1.2s ease', opacity:0.9 }} />

      {/* ── TOP BAR ─────────────────────────────────────────── */}
      <header style={{
        position: 'relative', zIndex: 10,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 20px 12px',
        background: `linear-gradient(180deg, ${theme.bg} 60%, transparent 100%)`,
      }}>
        <button onClick={onBack} className="hz-btn" style={{
          background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: '12px', padding: '8px 14px', color: theme.textMuted, fontSize: '13px', fontWeight: 500,
          backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
        }}>
          ← Back
        </button>
        <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
          {paletteLabel && (
            <div style={{
              padding: '4px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 600,
              background: `${theme.accent}18`, border: `1px solid ${theme.accent}30`, color: theme.accent,
              display: 'flex', alignItems: 'center', gap: '6px',
              transition: 'all 1s ease',
            }}>
              {paletteLabel}
              {source === 'mood' && (
                <span onClick={() => setActiveMoodState(null)} style={{ cursor:'pointer', opacity:0.7, fontSize:'10px' }}>✕</span>
              )}
            </div>
          )}
        </div>
        <div style={{ display:'flex', gap:'6px' }}>
          <button onClick={() => setShowMixer(true)} className="hz-btn" style={{
            width: '38px', height: '38px', borderRadius: '12px', border: 'none', fontSize: '16px',
            background: ambient?.activeAmbient ? `linear-gradient(135deg, ${theme.accent}, ${theme.accent}aa)` : 'rgba(255,255,255,0.06)',
            color: theme.text, display:'flex', alignItems:'center', justifyContent:'center',
            boxShadow: ambient?.activeAmbient ? `0 0 16px ${theme.accentGlow}` : 'none',
          }}>🎵</button>
          <button onClick={() => setCalmMode(c => !c)} className="hz-btn" title={calmMode ? 'Calm Mode ON' : 'Calm Mode OFF'} style={{
            width: '38px', height: '38px', borderRadius: '12px', border: 'none', fontSize: '16px',
            background: calmMode ? `linear-gradient(135deg, ${theme.accent}cc, ${theme.accent}77)` : 'rgba(255,255,255,0.06)',
            color: theme.text, display:'flex', alignItems:'center', justifyContent:'center',
            boxShadow: calmMode ? `0 0 16px ${theme.accentGlow}` : 'none',
          }}>🌙</button>
          <button onClick={() => setShowSettings(true)} className="hz-btn" style={{
            width: '38px', height: '38px', borderRadius: '12px', border: 'none', fontSize: '16px',
            background: 'rgba(255,255,255,0.06)', color: theme.text,
            display:'flex', alignItems:'center', justifyContent:'center',
          }}>⚙️</button>
        </div>
      </header>

      {/* ── SCROLLABLE CONTENT ──────────────────────────────── */}
      <main style={{
        flex: 1, overflowY: 'auto', position: 'relative', zIndex: 1,
        padding: '0 20px 100px',
        opacity: isLoaded ? 1 : 0, transform: isLoaded ? 'translateY(0)' : 'translateY(16px)',
        transition: 'all 0.6s cubic-bezier(0.4,0,0.2,1)',
      }}>
        {activeTab === 'home' && <HomeTab theme={theme} greeting={greeting} sub={sub} greetIcon={greetIcon} prefs={prefs} smartOrdered={smartOrdered} recentTechniques={recentTechniques} favoriteTechniques={favoriteTechniques} startTechnique={startTechnique} toggleFavorite={toggleFavorite} setActiveTab={setActiveTab} />}
        {activeTab === 'explore' && <ExploreTab theme={theme} categories={categories} activeCategory={activeCategory} setActiveCategory={setActiveCategory} filtered={filtered} prefs={prefs} startTechnique={startTechnique} toggleFavorite={toggleFavorite} />}
        {activeTab === 'support' && <SupportTab theme={theme} startTechnique={startTechnique} onMoodStateChange={setActiveMoodState} />}
        {activeTab === 'insights' && <InsightsTab theme={theme} prefs={prefs} startTechnique={startTechnique} toggleFavorite={toggleFavorite} />}
        {activeTab === 'community' && <CommunityTab theme={theme} username={username} prefs={prefs} />}

        {/* Crisis Footer — always present */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px',
          padding: '14px 24px', margin: '32px auto 0', maxWidth: '400px',
          borderRadius: '16px', fontSize: '13px',
          background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.15)',
          color: '#fca5a5',
        }}>
          <span>🆘</span>
          <span>Crisis? Call <strong>988</strong> · Text HOME to <strong>741741</strong></span>
        </div>
      </main>

      {/* ── BOTTOM NAVIGATION ──────────────────────────────── */}
      <nav style={{
        position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 50,
        display: 'flex', justifyContent: 'space-around', alignItems: 'center',
        padding: '8px 12px 12px',
        background: `linear-gradient(180deg, transparent 0%, ${theme.bg}ee 20%, ${theme.bg} 100%)`,
        backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)',
        borderTop: '1px solid rgba(255,255,255,0.06)',
      }}>
        {navTabs.map(tab => {
          const isActive = activeTab === tab.id;
          return (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`hz-nav-item hz-btn ${isActive ? 'active' : ''}`}
              style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px',
                background: 'none', border: 'none', padding: '6px 16px',
                color: isActive ? theme.accent : theme.textMuted,
                fontSize: '10px', fontWeight: isActive ? 700 : 500,
                transition: 'all 0.25s ease',
                '--after-bg': theme.accent,
              }}>
              <span style={{
                fontSize: '20px',
                transform: isActive ? 'scale(1.15)' : 'scale(1)',
                transition: 'transform 0.25s cubic-bezier(0.4,0,0.2,1)',
                filter: isActive ? `drop-shadow(0 2px 8px ${theme.accentGlow})` : 'none',
              }}>{tab.icon}</span>
              <span>{tab.label}</span>
              {isActive && <div style={{
                width: '4px', height: '4px', borderRadius: '50%',
                background: theme.accent, marginTop: '2px',
                boxShadow: `0 0 8px ${theme.accent}`,
              }} />}
            </button>
          );
        })}
      </nav>

      {/* ── MODALS ─────────────────────────────────────────── */}
      {moodCheckIn && !activeTechnique && (
        <MoodBeforeModal onSelect={onMoodBefore} onSkip={() => { addToHistory(moodCheckIn.techniqueId); setActiveTechnique(moodCheckIn.techniqueId); setMoodCheckIn(prev => ({...prev, before: null})); }} theme={theme} />
      )}
      {activeTechnique && (
        <CalmModeContext.Provider value={{ calmMode, theme, animSpeed }}>
          <TechniqueModal id={activeTechnique} onClose={onTechniqueComplete} moodBefore={moodCheckIn?.before} theme={theme} username={username} />
        </CalmModeContext.Provider>
      )}
      {showMixer && <AmbientMixer onClose={() => setShowMixer(false)} theme={theme} />}
      {showSettings && <SettingsPanel theme={theme} onClose={() => setShowSettings(false)} />}
    </div>
  );
};

// ============================================================================
// HOME TAB — Hero + Quick Resume + Recommended + Stats
// ============================================================================
const HomeTab = ({ theme, greeting, sub, greetIcon, prefs, smartOrdered, recentTechniques, favoriteTechniques, startTechnique, toggleFavorite, setActiveTab }) => {
  const topRecommended = smartOrdered.slice(0, 10);

  return (
    <div className="hz-stagger">
      {/* Hero Greeting */}
      <div style={{ marginBottom: '28px', paddingTop: '4px' }}>
        <div style={{ display:'flex', alignItems:'center', gap:'12px', marginBottom:'8px' }}>
          <span style={{ fontSize:'36px', animation:'hz-float 3s ease-in-out infinite' }}>{greetIcon}</span>
          <div>
            <h1 style={{
              color: theme.text, fontSize: '26px', fontWeight: 700, margin: 0,
              fontFamily: "'Playfair Display', serif", letterSpacing: '-0.3px', lineHeight: 1.2,
            }}>{greeting}</h1>
            <p style={{ color: theme.textMuted, fontSize: '14px', margin: '4px 0 0', fontWeight: 400 }}>{sub}</p>
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px',
        marginBottom: '16px',
      }}>
        {[
          { icon: '🔥', val: prefs.stats.currentStreak, label: 'Day Streak' },
          { icon: '⏱️', val: prefs.stats.totalMinutes, label: 'Minutes' },
          { icon: '🌱', val: prefs.stats.sessionsCompleted, label: 'Sessions' },
        ].map((s, i) => (
          <div key={i} style={{
            background: theme.card, borderRadius: '16px', padding: '16px 12px',
            border: '1px solid rgba(255,255,255,0.06)', textAlign: 'center',
            backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
          }}>
            <div style={{ fontSize: '14px', marginBottom: '4px' }}>{s.icon}</div>
            <div style={{ color: theme.text, fontSize: '22px', fontWeight: 800, lineHeight: 1, letterSpacing: '-0.5px' }}>{s.val}</div>
            <div style={{ color: theme.textMuted, fontSize: '11px', marginTop: '4px', fontWeight: 500 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Weekly Progress Chart */}
      <WeeklyProgressChart theme={theme} prefs={prefs} compact />

      {/* SOS Quick Action */}
      <button onClick={() => setActiveTab('support')} className="hz-btn hz-card-hover" style={{
        width: '100%', padding: '18px 20px', marginBottom: '20px',
        background: `linear-gradient(135deg, ${theme.accent}22 0%, ${theme.accent}08 100%)`,
        border: `1px solid ${theme.accent}30`, borderRadius: '18px',
        display: 'flex', alignItems: 'center', gap: '14px',
        color: theme.text, textAlign: 'left',
      }}>
        <div style={{
          width: '44px', height: '44px', borderRadius: '14px',
          background: `linear-gradient(135deg, ${theme.accent}40, ${theme.accent}20)`,
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '22px',
          flexShrink: 0,
        }}>💙</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: '15px' }}>I need support right now</div>
          <div style={{ color: theme.textMuted, fontSize: '12px', marginTop: '2px' }}>Tell me how you feel, I'll find what helps</div>
        </div>
        <span style={{ color: theme.accent, fontSize: '18px', opacity: 0.7 }}>→</span>
      </button>

      {/* Continue Where You Left Off */}
      {recentTechniques.length > 0 && (
        <div style={{ marginBottom: '28px' }}>
          <SectionHeader title="Continue" icon="🔄" theme={theme} />
          <button onClick={() => startTechnique(recentTechniques[0].id)} className="hz-btn hz-card-hover" style={{
            width: '100%', display: 'flex', alignItems: 'center', gap: '14px',
            padding: '16px', background: theme.card, border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: '16px', color: theme.text, textAlign: 'left',
          }}>
            <div style={{
              width: '48px', height: '48px', borderRadius: '14px',
              background: `linear-gradient(135deg, ${recentTechniques[0].color}30, ${recentTechniques[0].color}10)`,
              border: `1.5px solid ${recentTechniques[0].color}40`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px',
            }}>{recentTechniques[0].icon}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: '15px' }}>{recentTechniques[0].name}</div>
              <div style={{ color: theme.textMuted, fontSize: '12px', marginTop: '2px' }}>{recentTechniques[0].description}</div>
            </div>
            <div style={{
              padding: '8px 16px', borderRadius: '12px', fontSize: '12px', fontWeight: 700,
              background: `linear-gradient(135deg, ${recentTechniques[0].color}, ${recentTechniques[0].color}cc)`,
              color: 'white',
            }}>Resume</div>
          </button>
        </div>
      )}

      {/* Recommended — Swipeable Card Stack */}
      <div style={{ marginBottom: '28px' }}>
        <SectionHeader title="Picked for you" icon="✨" theme={theme} action="Browse all" onAction={() => setActiveTab('explore')} />
        <SwipeableRecommendation techniques={topRecommended} theme={theme} prefs={prefs} onStart={startTechnique} onToggleFav={toggleFavorite} />
      </div>

      {/* Favorites Preview */}
      {favoriteTechniques.length > 0 && (
        <div style={{ marginBottom: '28px' }}>
          <SectionHeader title="Your favorites" icon="⭐" theme={theme} action="See all" onAction={() => setActiveTab('insights')} />
          <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '8px' }}>
            {favoriteTechniques.slice(0, 4).map(tech => (
              <button key={tech.id} onClick={() => startTechnique(tech.id)} className="hz-btn" style={{
                flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px',
                padding: '16px 18px', background: theme.card, border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: '16px', color: theme.text, minWidth: '90px',
              }}>
                <span style={{ fontSize: '28px' }}>{tech.icon}</span>
                <span style={{ fontSize: '11px', fontWeight: 600, color: theme.textMuted, textAlign: 'center' }}>{tech.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// EXPLORE TAB — Category Filtering + Full Technique Grid
// ============================================================================
const ExploreTab = ({ theme, categories, activeCategory, setActiveCategory, filtered, prefs, startTechnique, toggleFavorite }) => (
  <div>
    <div style={{ marginBottom: '24px', paddingTop: '4px' }}>
      <h2 style={{ color: theme.text, fontSize: '22px', fontWeight: 700, margin: '0 0 4px', fontFamily: "'Playfair Display', serif" }}>Explore Techniques</h2>
      <p style={{ color: theme.textMuted, fontSize: '13px', margin: 0 }}>Browse our full library of {allTechniques.length} practices</p>
    </div>

    {/* Category pills — horizontal scroll */}
    <div className="hz-cat-scroll" style={{ marginBottom: '20px' }}>
      {categories.map(cat => {
        const isActive = activeCategory === cat.id;
        return (
          <button key={cat.id} onClick={() => setActiveCategory(cat.id)} className="hz-btn" style={{
            flexShrink: 0, display: 'flex', alignItems: 'center', gap: '6px',
            padding: '10px 16px', borderRadius: '24px', fontSize: '13px', fontWeight: 600,
            background: isActive ? `linear-gradient(135deg, ${theme.accent}, ${theme.accent}cc)` : theme.card,
            border: isActive ? 'none' : '1px solid rgba(255,255,255,0.06)',
            color: isActive ? '#fff' : theme.textMuted,
            boxShadow: isActive ? `0 4px 16px ${theme.accentGlow}` : 'none',
          }}>
            <span style={{ fontSize: '14px' }}>{cat.icon}</span>
            <span>{cat.label}</span>
          </button>
        );
      })}
    </div>

    {activeCategory === 'all' && (
      <div style={{
        display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '14px',
        padding: '6px 14px', borderRadius: '12px', width: 'fit-content',
        background: `${theme.accent}12`, border: `1px solid ${theme.accent}20`,
      }}>
        <span style={{ fontSize: '11px' }}>✨</span>
        <span style={{ color: theme.accent, fontSize: '11px', fontWeight: 600 }}>Smart-ordered for you</span>
      </div>
    )}

    {/* Technique Grid */}
    <div className="hz-stagger" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
      {filtered.map(tech => (
        <TechniqueCard key={tech.id} tech={tech} theme={theme} onStart={() => startTechnique(tech.id)} isFav={prefs.favorites.includes(tech.id)} onToggleFav={() => toggleFavorite(tech.id)} smartReasons={tech._reasons} />
      ))}
    </div>
  </div>
);

// ============================================================================
// SUPPORT TAB — "I Need Help" Flow
// ============================================================================
const SupportTab = ({ theme, startTechnique, onMoodStateChange }) => {
  const [selected, setSelected] = useState(null);

  const handleSelect = (id) => {
    setSelected(id);
    if (onMoodStateChange) onMoodStateChange(id);
  };

  const recommendations = selected ? moodRecommendations[selected] || [] : [];
  const recTechniques = recommendations.map(id => allTechniques.find(t => t.id === id)).filter(Boolean);

  return (
    <div>
      <div style={{ marginBottom: '24px', paddingTop: '4px' }}>
        <h2 style={{ color: theme.text, fontSize: '22px', fontWeight: 700, margin: '0 0 6px', fontFamily: "'Playfair Display', serif" }}>💙 How are you feeling?</h2>
        <p style={{ color: theme.textMuted, fontSize: '14px', margin: 0, lineHeight: 1.6 }}>No judgment — just tell me where you're at and I'll find what might help</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '28px' }}>
        {feelingOptions.map(f => {
          const isSelected = selected === f.id;
          return (
            <button key={f.id} onClick={() => handleSelect(f.id)} className="hz-btn" style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px',
              padding: '16px 10px', borderRadius: '16px',
              background: isSelected ? `linear-gradient(135deg, ${f.color}40, ${f.color}20)` : theme.card,
              border: isSelected ? `2px solid ${f.color}80` : '1px solid rgba(255,255,255,0.06)',
              color: theme.text, fontSize: '12px', fontWeight: 600,
              transform: isSelected ? 'scale(1.02)' : 'scale(1)',
              boxShadow: isSelected ? `0 4px 20px ${f.color}30` : 'none',
            }}>
              <span style={{ fontSize: '28px', transition: 'transform 0.3s', transform: isSelected ? 'scale(1.2)' : 'scale(1)' }}>{f.emoji}</span>
              <span>{f.label}</span>
            </button>
          );
        })}
      </div>

      {selected && recTechniques.length > 0 && (
        <div style={{ animation: 'hz-slideUp 0.4s ease both' }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px',
            padding: '10px 16px', borderRadius: '14px',
            background: `${theme.accent}12`, border: `1px solid ${theme.accent}20`,
          }}>
            <span style={{ fontSize: '16px' }}>🌿</span>
            <span style={{ color: theme.accent, fontSize: '14px', fontWeight: 600, transition: 'color 1s ease' }}>These might help right now</span>
          </div>
          <div className="hz-stagger" style={{ display: 'grid', gap: '14px' }}>
            {recTechniques.map(tech => (
              <TechniqueCard key={tech.id} tech={tech} theme={theme} onStart={() => startTechnique(tech.id)} isFav={false} onToggleFav={() => {}} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// INSIGHTS TAB — Stats, Mood, Favorites, Routines, History
// ============================================================================
const InsightsTab = ({ theme, prefs, startTechnique, toggleFavorite }) => {
  const [section, setSection] = useState('overview');
  const recentTechniques = prefs.recentHistory.map(h => allTechniques.find(t => t.id === h.id)).filter(Boolean).slice(0, 5);
  const favoriteTechniques = allTechniques.filter(t => prefs.favorites.includes(t.id));

  const recentMoods = prefs.moodHistory.slice(-20);
  const avgImprovement = recentMoods.length > 0
    ? (recentMoods.reduce((sum, m) => sum + (m.after - m.before), 0) / recentMoods.length).toFixed(1)
    : 0;

  const moodsByTechnique = {};
  prefs.moodHistory.forEach(m => {
    if (!moodsByTechnique[m.techniqueId]) moodsByTechnique[m.techniqueId] = [];
    moodsByTechnique[m.techniqueId].push(m.after - m.before);
  });
  const bestTechniques = Object.entries(moodsByTechnique)
    .map(([id, imps]) => ({ technique: allTechniques.find(t => t.id === id), avg: (imps.reduce((a,b) => a+b, 0) / imps.length).toFixed(1), count: imps.length }))
    .filter(t => t.technique && t.count >= 2)
    .sort((a, b) => b.avg - a.avg)
    .slice(0, 5);

  const sections = [
    { id: 'overview', label: 'Overview', icon: '📊' },
    { id: 'digest', label: 'Weekly', icon: '📋' },
    { id: 'favorites', label: 'Favorites', icon: '⭐' },
    { id: 'routines', label: 'Routines', icon: '🌱' },
    { id: 'history', label: 'History', icon: '🕐' },
  ];

  return (
    <div>
      <div style={{ marginBottom: '20px', paddingTop: '4px' }}>
        <h2 style={{ color: theme.text, fontSize: '22px', fontWeight: 700, margin: '0 0 4px', fontFamily: "'Playfair Display', serif" }}>Your Journey</h2>
        <p style={{ color: theme.textMuted, fontSize: '13px', margin: 0 }}>Track your progress and see what works best</p>
      </div>

      {/* Section tabs */}
      <div className="hz-cat-scroll" style={{ marginBottom: '24px' }}>
        {sections.map(s => {
          const isActive = section === s.id;
          return (
            <button key={s.id} onClick={() => setSection(s.id)} className="hz-btn" style={{
              flexShrink: 0, display: 'flex', alignItems: 'center', gap: '6px',
              padding: '10px 18px', borderRadius: '24px', fontSize: '13px', fontWeight: 600,
              background: isActive ? theme.accent : theme.card,
              border: isActive ? 'none' : '1px solid rgba(255,255,255,0.06)',
              color: isActive ? '#fff' : theme.textMuted,
            }}>
              <span>{s.icon}</span><span>{s.label}</span>
            </button>
          );
        })}
      </div>

      {section === 'overview' && (
        <div className="hz-stagger">
          {/* Mood Stats Summary */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '20px' }}>
            <div style={{ background: theme.card, borderRadius: '16px', padding: '20px', textAlign: 'center', border: '1px solid rgba(255,255,255,0.06)' }}>
              <div style={{ fontSize: '28px', color: avgImprovement > 0 ? '#22c55e' : theme.textMuted, fontWeight: 800 }}>{avgImprovement > 0 ? '+' : ''}{avgImprovement}</div>
              <div style={{ color: theme.textMuted, fontSize: '11px', marginTop: '4px' }}>Mood Boost</div>
            </div>
            <div style={{ background: theme.card, borderRadius: '16px', padding: '20px', textAlign: 'center', border: '1px solid rgba(255,255,255,0.06)' }}>
              <div style={{ fontSize: '28px', color: theme.accent, fontWeight: 800 }}>{prefs.moodHistory.length}</div>
              <div style={{ color: theme.textMuted, fontSize: '11px', marginTop: '4px' }}>Check-ins</div>
            </div>
            <div style={{ background: theme.card, borderRadius: '16px', padding: '20px', textAlign: 'center', border: '1px solid rgba(255,255,255,0.06)' }}>
              <div style={{ fontSize: '28px', color: theme.accent, fontWeight: 800 }}>🔥 {prefs.stats.currentStreak}</div>
              <div style={{ color: theme.textMuted, fontSize: '11px', marginTop: '4px' }}>Streak</div>
            </div>
          </div>

          {/* Weekly Progress Chart — Full size */}
          <WeeklyProgressChart theme={theme} prefs={prefs} />

          {/* Mood Timeline — Visual emoji bubbles */}
          <div style={{ marginBottom: '24px' }}>
            <MoodTimeline theme={theme} prefs={prefs} maxItems={20} />
          </div>

          {bestTechniques.length > 0 && (
            <div style={{ marginBottom: '24px' }}>
              <SectionHeader title="Most Effective" icon="🏆" theme={theme} />
              <div style={{ display: 'grid', gap: '8px' }}>
                {bestTechniques.map((item, idx) => (
                  <div key={idx} style={{
                    display: 'flex', alignItems: 'center', gap: '14px',
                    background: theme.card, borderRadius: '16px', padding: '18px 20px',
                    border: '1px solid rgba(255,255,255,0.06)',
                  }}>
                    {/* Rank badge */}
                    <div style={{
                      width: '32px', height: '32px', borderRadius: '10px',
                      background: idx === 0 ? '#f59e0b20' : idx === 1 ? '#94a3b820' : '#cd7f3220',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '14px', fontWeight: 800,
                      color: idx === 0 ? '#f59e0b' : idx === 1 ? '#94a3b8' : '#cd7f32',
                    }}>{idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx+1}`}</div>
                    <span style={{ fontSize: '28px' }}>{item.technique.icon}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ color: theme.text, fontWeight: 700, fontSize: '15px' }}>{item.technique.name}</div>
                      <div style={{ color: theme.textMuted, fontSize: '12px', marginTop: '2px' }}>{item.count} sessions completed</div>
                    </div>
                    <div style={{
                      padding: '6px 14px', borderRadius: '12px',
                      background: '#22c55e18', color: '#22c55e',
                      fontWeight: 800, fontSize: '16px',
                    }}>+{item.avg}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {prefs.moodHistory.length === 0 && (
            <div style={{ textAlign: 'center', padding: '40px 20px' }}>
              <span style={{ fontSize: '40px', display: 'block', marginBottom: '12px' }}>💙</span>
              <p style={{ color: theme.textMuted, margin: 0, lineHeight: 1.6 }}>Each session builds a picture of what helps you most. Start one today.</p>
            </div>
          )}
        </div>
      )}

      {section === 'digest' && <WeeklyDigest theme={theme} prefs={prefs} startTechnique={startTechnique} />}

      {section === 'favorites' && (
        <div>
          {favoriteTechniques.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 20px' }}>
              <span style={{ fontSize: '40px', display: 'block', marginBottom: '12px' }}>⭐</span>
              <p style={{ color: theme.textMuted, margin: 0 }}>Nothing saved yet — tap ⭐ on techniques that help you</p>
            </div>
          ) : (
            <div className="hz-stagger" style={{ display: 'grid', gap: '10px' }}>
              {favoriteTechniques.map(tech => (
                <TechniqueCard key={tech.id} tech={tech} theme={theme} onStart={() => startTechnique(tech.id)} isFav={true} onToggleFav={() => toggleFavorite(tech.id)} />
              ))}
            </div>
          )}
        </div>
      )}

      {section === 'routines' && <RoutinesView theme={theme} onStartTechnique={startTechnique} />}

      {section === 'history' && (
        <div>
          {recentTechniques.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 20px' }}>
              <span style={{ fontSize: '40px', display: 'block', marginBottom: '12px' }}>🌱</span>
              <p style={{ color: theme.textMuted, margin: 0 }}>Your journey starts with one step — try anything below</p>
            </div>
          ) : (
            <div className="hz-stagger" style={{ display: 'grid', gap: '10px' }}>
              {recentTechniques.map(tech => (
                <TechniqueCard key={tech.id} tech={tech} theme={theme} onStart={() => startTechnique(tech.id)} isFav={prefs.favorites.includes(tech.id)} onToggleFav={() => toggleFavorite(tech.id)} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// COMMUNITY TAB — Reviews
// ============================================================================
const CommunityTab = ({ theme, username, prefs }) => {
  const [remoteReviews, setRemoteReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterTech, setFilterTech] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  useEffect(() => {
    const fetchReviews = async () => {
      try {
        const res = await fetch('/api/helpzone/reviews');
        if (res.ok) { const data = await res.json(); setRemoteReviews(data.reviews || []); }
      } catch {} finally { setLoading(false); }
    };
    fetchReviews();
  }, []);

  const localReviews = prefs.reviews || [];
  const allReviews = [...remoteReviews, ...localReviews].reduce((acc, r) => {
    const key = `${r.username}-${r.techniqueId}-${r.timestamp}`;
    if (!acc.seen.has(key)) { acc.seen.add(key); acc.list.push(r); }
    return acc;
  }, { seen: new Set(), list: [] }).list;

  const filtered = filterTech === 'all' ? allReviews : allReviews.filter(r => r.techniqueId === filterTech);
  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === 'newest') return (b.timestamp || 0) - (a.timestamp || 0);
    if (sortBy === 'highest') return b.rating - a.rating;
    return a.rating - b.rating;
  });

  const avgRating = allReviews.length > 0 ? (allReviews.reduce((s, r) => s + r.rating, 0) / allReviews.length).toFixed(1) : '—';
  const techniqueOptions = [...new Set(allReviews.map(r => r.techniqueId))].map(id => {
    const t = allTechniques.find(t => t.id === id);
    return { id, name: t?.name || id, icon: t?.icon || '🧘' };
  });

  const timeAgo = (ts) => {
    if (!ts) return '';
    const diff = Date.now() - new Date(ts).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  const renderStars = (rating) => [0,1,2,3,4].map(i => {
    const fill = rating >= i + 1 ? '#f59e0b' : rating >= i + 0.5 ? '#f59e0b' : 'rgba(255,255,255,0.15)';
    return <span key={i} style={{ color: fill, fontSize: '12px' }}>★</span>;
  });

  return (
    <div>
      <div style={{ marginBottom: '20px', paddingTop: '4px' }}>
        <h2 style={{ color: theme.text, fontSize: '22px', fontWeight: 700, margin: '0 0 4px', fontFamily: "'Playfair Display', serif" }}>Community</h2>
        <p style={{ color: theme.textMuted, fontSize: '13px', margin: 0 }}>Feedback from everyone who's tried these techniques</p>
      </div>

      {/* Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '20px' }}>
        <div style={{ background: theme.card, borderRadius: '16px', padding: '18px', textAlign: 'center', border: '1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ fontSize: '24px', color: '#f59e0b', fontWeight: 800 }}>{avgRating}</div>
          <div style={{ color: theme.textMuted, fontSize: '11px', marginTop: '4px' }}>Avg Rating</div>
        </div>
        <div style={{ background: theme.card, borderRadius: '16px', padding: '18px', textAlign: 'center', border: '1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ fontSize: '24px', color: theme.accent, fontWeight: 800 }}>{allReviews.length}</div>
          <div style={{ color: theme.textMuted, fontSize: '11px', marginTop: '4px' }}>Reviews</div>
        </div>
        <div style={{ background: theme.card, borderRadius: '16px', padding: '18px', textAlign: 'center', border: '1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ fontSize: '24px', color: theme.accent, fontWeight: 800 }}>{techniqueOptions.length}</div>
          <div style={{ color: theme.textMuted, fontSize: '11px', marginTop: '4px' }}>Reviewed</div>
        </div>
      </div>

      {/* Filters */}
      <div className="hz-cat-scroll" style={{ marginBottom: '16px' }}>
        <button onClick={() => setFilterTech('all')} className="hz-btn" style={{
          flexShrink:0, padding:'8px 14px', borderRadius:'20px', fontSize:'12px', fontWeight:600, border:'none',
          background: filterTech === 'all' ? theme.accent : theme.card, color: filterTech === 'all' ? '#fff' : theme.textMuted,
        }}>All</button>
        {techniqueOptions.slice(0,6).map(t => (
          <button key={t.id} onClick={() => setFilterTech(t.id)} className="hz-btn" style={{
            flexShrink:0, padding:'8px 14px', borderRadius:'20px', fontSize:'12px', fontWeight:600, border:'none',
            background: filterTech === t.id ? theme.accent : theme.card, color: filterTech === t.id ? '#fff' : theme.textMuted,
          }}>{t.icon} {t.name}</button>
        ))}
      </div>

      {/* Sort */}
      <div style={{ marginBottom: '16px' }}>
        <select value={sortBy} onChange={e => setSortBy(e.target.value)} style={{
          padding:'8px 14px', borderRadius:'12px', border:'1px solid rgba(255,255,255,0.1)',
          background: theme.card, color: theme.text, fontSize:'12px', outline:'none',
        }}>
          <option value="newest">Newest</option>
          <option value="highest">Highest</option>
          <option value="lowest">Lowest</option>
        </select>
      </div>

      {loading && <div style={{ textAlign:'center', padding:'40px', color:theme.textMuted }}>Loading...</div>}
      {!loading && sorted.length === 0 && (
        <div style={{ textAlign:'center', padding:'48px' }}>
          <span style={{ fontSize:'40px', display:'block', marginBottom:'12px' }}>💬</span>
          <p style={{ color: theme.textMuted, margin: 0 }}>No reviews yet. Complete an exercise to leave the first one!</p>
        </div>
      )}
      <div className="hz-stagger" style={{ display:'grid', gap:'10px' }}>
        {sorted.map((review, idx) => {
          const tech = allTechniques.find(t => t.id === review.techniqueId);
          const isOwn = review.username === username;
          return (
            <div key={review.id || idx} style={{
              background: theme.card, borderRadius: '16px', padding: '16px 18px',
              border: `1px solid ${isOwn ? theme.accent + '30' : 'rgba(255,255,255,0.06)'}`,
            }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'8px' }}>
                <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
                  <div style={{
                    width:'32px', height:'32px', borderRadius:'50%',
                    background: `linear-gradient(135deg, ${theme.accent}40, ${theme.accent}20)`,
                    display:'flex', alignItems:'center', justifyContent:'center',
                    fontSize:'14px', fontWeight:700, color: theme.accent,
                  }}>{(review.username || 'A')[0].toUpperCase()}</div>
                  <div>
                    <span style={{ color: theme.text, fontWeight:700, fontSize:'13px' }}>{isOwn ? 'You' : review.username}</span>
                    <div style={{ display:'flex', alignItems:'center', gap:'4px', marginTop:'1px' }}>
                      <span style={{ fontSize:'12px' }}>{tech?.icon || '🧘'}</span>
                      <span style={{ color: theme.textMuted, fontSize:'11px' }}>{tech?.name || review.techniqueId}</span>
                    </div>
                  </div>
                </div>
                <span style={{ color: theme.textMuted, fontSize:'11px' }}>{timeAgo(review.timestamp)}</span>
              </div>
              <div style={{ display:'flex', alignItems:'center', gap:'4px', marginBottom: review.feedback ? '8px' : 0 }}>
                {renderStars(review.rating)}
                <span style={{ color:'#f59e0b', fontSize:'12px', fontWeight:700, marginLeft:'4px' }}>{review.rating.toFixed(1)}</span>
              </div>
              {review.feedback && (
                <p style={{
                  color: theme.text, fontSize:'13px', lineHeight:1.6, margin:0,
                  padding:'10px 14px', background:'rgba(255,255,255,0.03)', borderRadius:'10px',
                  borderLeft: `3px solid ${theme.accent}40`,
                }}>"{review.feedback}"</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// WEEKLY DIGEST — computed from local prefs data
// ============================================================================
const WeeklyDigest = ({ theme, prefs, startTechnique }) => {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

  // This week's data
  const thisWeekMoods = prefs.moodHistory.filter(m => new Date(m.timestamp) >= weekAgo);
  const thisWeekSessions = (prefs.sessionLog || []).filter(s => new Date(s.timestamp) >= weekAgo);
  const thisWeekMinutes = thisWeekSessions.reduce((s, e) => s + (e.minutes || 0), 0);
  // Fallback: if no sessionLog, count from recentHistory
  const fallbackSessions = thisWeekSessions.length > 0 ? thisWeekSessions.length : prefs.recentHistory.filter(h => new Date(h.timestamp) >= weekAgo).length;
  const sessionCount = Math.max(thisWeekSessions.length, fallbackSessions);

  // Last week's data (for comparison)
  const lastWeekMoods = prefs.moodHistory.filter(m => { const d = new Date(m.timestamp); return d >= twoWeeksAgo && d < weekAgo; });
  const lastWeekSessions = (prefs.sessionLog || []).filter(s => { const d = new Date(s.timestamp); return d >= twoWeeksAgo && d < weekAgo; });
  const lastWeekMinutes = lastWeekSessions.reduce((s, e) => s + (e.minutes || 0), 0);

  // Mood improvement this week
  const avgMoodDelta = thisWeekMoods.length > 0
    ? (thisWeekMoods.reduce((s, m) => s + (m.after - m.before), 0) / thisWeekMoods.length)
    : 0;
  const lastWeekAvgDelta = lastWeekMoods.length > 0
    ? (lastWeekMoods.reduce((s, m) => s + (m.after - m.before), 0) / lastWeekMoods.length)
    : 0;

  // Most used technique this week
  const techCounts = {};
  thisWeekSessions.forEach(s => { techCounts[s.id] = (techCounts[s.id] || 0) + 1; });
  // Fallback from recentHistory
  if (Object.keys(techCounts).length === 0) {
    prefs.recentHistory.filter(h => new Date(h.timestamp) >= weekAgo).forEach(h => { techCounts[h.id] = (techCounts[h.id] || 0) + 1; });
  }
  const sortedTechs = Object.entries(techCounts).sort((a, b) => b[1] - a[1]);
  const topTech = sortedTechs.length > 0 ? allTechniques.find(t => t.id === sortedTechs[0][0]) : null;
  const topTechCount = sortedTechs.length > 0 ? sortedTechs[0][1] : 0;

  // Best technique by mood improvement this week
  const weekTechMoods = {};
  thisWeekMoods.forEach(m => {
    if (!weekTechMoods[m.techniqueId]) weekTechMoods[m.techniqueId] = [];
    weekTechMoods[m.techniqueId].push(m.after - m.before);
  });
  const bestMoodTech = Object.entries(weekTechMoods)
    .map(([id, deltas]) => ({ tech: allTechniques.find(t => t.id === id), avg: deltas.reduce((a,b) => a+b,0) / deltas.length }))
    .filter(t => t.tech)
    .sort((a, b) => b.avg - a.avg)[0] || null;

  // Active days this week
  const activeDays = new Set();
  thisWeekSessions.forEach(s => activeDays.add(new Date(s.timestamp).toDateString()));
  prefs.recentHistory.filter(h => new Date(h.timestamp) >= weekAgo).forEach(h => activeDays.add(new Date(h.timestamp).toDateString()));
  const activeDayCount = activeDays.size;

  // Trends
  const minutesTrend = thisWeekMinutes - lastWeekMinutes;
  const moodTrend = avgMoodDelta - lastWeekAvgDelta;

  // Days since last practice
  const lastPractice = prefs.stats.lastPractice;
  const daysSinceLast = lastPractice ? Math.floor((now.getTime() - new Date(lastPractice).getTime()) / (24*60*60*1000)) : null;

  // ════════════════════════════════════════════════════════════════════
  // CONTEXT-AWARE INTELLIGENCE ENGINE
  // ════════════════════════════════════════════════════════════════════
  const contextInsights = React.useMemo(() => {
    const insights = [];
    const allSessions = prefs.sessionLog || [];
    const allMoods = prefs.moodHistory || [];
    const allHistory = prefs.recentHistory || [];

    // ── 1. WEEKDAY vs WEEKEND PATTERN ─────────────────────────────
    const weekdaySessions = []; const weekendSessions = [];
    const weekdayMoods = []; const weekendMoods = [];
    [...allSessions, ...allHistory].forEach(s => {
      const day = new Date(s.timestamp).getDay();
      if (day === 0 || day === 6) weekendSessions.push(s); else weekdaySessions.push(s);
    });
    allMoods.forEach(m => {
      const day = new Date(m.timestamp).getDay();
      if (day === 0 || day === 6) weekendMoods.push(m); else weekdayMoods.push(m);
    });

    const weekdayAvgBefore = weekdayMoods.length >= 2 ? weekdayMoods.reduce((s, m) => s + m.before, 0) / weekdayMoods.length : null;
    const weekendAvgBefore = weekendMoods.length >= 2 ? weekendMoods.reduce((s, m) => s + m.before, 0) / weekendMoods.length : null;

    if (weekdayAvgBefore !== null && weekendAvgBefore !== null) {
      const diff = weekendAvgBefore - weekdayAvgBefore;
      if (diff > 0.5) {
        insights.push({
          icon: '🏢', type: 'pattern', title: 'Weekday stress detected',
          text: `You start sessions feeling worse on weekdays (avg ${weekdayAvgBefore.toFixed(1)}/5) than weekends (${weekendAvgBefore.toFixed(1)}/5). Consider scheduling a quick breathing exercise at the start of your workday.`,
          action: 'physiological-sigh', actionLabel: 'Try a morning sigh',
          color: '#f59e0b',
        });
      } else if (diff < -0.5) {
        insights.push({
          icon: '🏠', type: 'pattern', title: 'Weekend dip noticed',
          text: `Your mood tends to be lower on weekends. This can happen when routine drops. Try maintaining your practice on Saturday and Sunday.`,
          color: '#8b5cf6',
        });
      }
    }

    // ── 2. TIME-OF-DAY HABIT DETECTION ────────────────────────────
    const hourBuckets = { morning: 0, afternoon: 0, evening: 0, night: 0 };
    const hourLabels = { morning: '6am-12pm', afternoon: '12pm-5pm', evening: '5pm-9pm', night: '9pm-6am' };
    [...allSessions, ...allHistory].forEach(s => {
      const h = new Date(s.timestamp).getHours();
      if (h >= 6 && h < 12) hourBuckets.morning++;
      else if (h >= 12 && h < 17) hourBuckets.afternoon++;
      else if (h >= 17 && h < 21) hourBuckets.evening++;
      else hourBuckets.night++;
    });

    const totalSessions = Object.values(hourBuckets).reduce((a, b) => a + b, 0);
    if (totalSessions >= 4) {
      const sorted = Object.entries(hourBuckets).sort((a, b) => b[1] - a[1]);
      const [peakTime, peakCount] = sorted[0];
      const peakPct = Math.round((peakCount / totalSessions) * 100);

      if (peakPct >= 60) {
        insights.push({
          icon: peakTime === 'morning' ? '🌅' : peakTime === 'afternoon' ? '☀️' : peakTime === 'evening' ? '🌆' : '🌙',
          type: 'habit', title: `You're a ${peakTime} practitioner`,
          text: `${peakPct}% of your sessions happen in the ${peakTime} (${hourLabels[peakTime]}). This consistency is powerful — your brain is building a habit loop. Keep showing up at this time.`,
          color: '#22c55e',
        });
      } else if (peakPct < 35 && totalSessions >= 6) {
        insights.push({
          icon: '🔀', type: 'habit', title: 'Your practice time varies a lot',
          text: 'You practice at different times each day. While flexibility is fine, research shows a consistent time creates a stronger habit. Try picking one time slot and sticking to it for a week.',
          color: '#06b6d4',
        });
      }

      // Detect if they NEVER practice in a high-stress window
      const currentHour = now.getHours();
      if (hourBuckets.morning === 0 && currentHour < 12 && totalSessions >= 5) {
        insights.push({
          icon: '🌅', type: 'suggestion', title: 'Morning sessions could help',
          text: 'You\'ve never practiced in the morning. Starting your day with even 1 minute of breathing can set a calmer tone for the whole day.',
          action: 'box-breathing', actionLabel: 'Try a morning session',
          color: '#f97316',
        });
      }
    }

    // ── 3. SEASONAL AWARENESS ─────────────────────────────────────
    const month = now.getMonth(); // 0-11
    const isWinter = month === 11 || month === 0 || month === 1 || month === 2;
    const isSummer = month >= 5 && month <= 8;

    if (isWinter) {
      // Check if mood trend is declining in winter months
      const winterMoods = allMoods.filter(m => {
        const mMonth = new Date(m.timestamp).getMonth();
        return mMonth === 11 || mMonth === 0 || mMonth === 1 || mMonth === 2;
      });
      const nonWinterMoods = allMoods.filter(m => {
        const mMonth = new Date(m.timestamp).getMonth();
        return mMonth >= 3 && mMonth <= 10;
      });
      const winterAvg = winterMoods.length >= 3 ? winterMoods.reduce((s, m) => s + m.before, 0) / winterMoods.length : null;
      const nonWinterAvg = nonWinterMoods.length >= 3 ? nonWinterMoods.reduce((s, m) => s + m.before, 0) / nonWinterMoods.length : null;

      if (winterAvg !== null && nonWinterAvg !== null && nonWinterAvg - winterAvg > 0.4) {
        insights.push({
          icon: '❄️', type: 'seasonal', title: 'Winter mood pattern',
          text: `Your mood tends to dip in winter months. This is common (Seasonal Affective Disorder affects ~10% of people). Light exposure, movement, and consistent practice can help.`,
          action: 'gentle-stretching', actionLabel: 'Try gentle movement',
          color: '#64748b',
        });
      } else if (winterAvg === null) {
        // No winter data yet, just give a general tip
        insights.push({
          icon: '🧣', type: 'seasonal', title: 'Winter wellness tip',
          text: 'Shorter days can affect mood. Try adding Loving Kindness meditation — research shows it\'s particularly effective during darker months for boosting emotional warmth.',
          action: 'loving-kindness', actionLabel: 'Try Loving Kindness',
          color: '#8b5cf6',
        });
      }
    }

    if (isSummer && allMoods.length < 5) {
      insights.push({
        icon: '☀️', type: 'seasonal', title: 'Build your summer practice',
        text: 'Summer energy is perfect for building habits. Start now and you\'ll have a strong practice going into fall and winter when you\'ll need it most.',
        color: '#f59e0b',
      });
    }

    // ── 4. EXERCISE VARIETY / REPETITION DETECTION ────────────────
    const lifetimeTechCounts = {};
    [...allSessions, ...allHistory].forEach(s => {
      const id = s.id;
      lifetimeTechCounts[id] = (lifetimeTechCounts[id] || 0) + 1;
    });

    const totalLifetime = Object.values(lifetimeTechCounts).reduce((a, b) => a + b, 0);
    const uniqueTechniques = Object.keys(lifetimeTechCounts).length;
    const sortedLifetime = Object.entries(lifetimeTechCounts).sort((a, b) => b[1] - a[1]);

    if (sortedLifetime.length >= 1 && totalLifetime >= 6) {
      const [topId, topCount] = sortedLifetime[0];
      const topPct = Math.round((topCount / totalLifetime) * 100);
      const topExercise = allTechniques.find(t => t.id === topId);

      if (topPct >= 60 && topExercise) {
        // Find a similar alternative they haven't tried much
        const sameCat = allTechniques.filter(t => t.category === topExercise.category && t.id !== topId);
        const leastUsedAlt = sameCat.find(t => (lifetimeTechCounts[t.id] || 0) < 2);
        const altSuggestion = leastUsedAlt || sameCat[0];

        insights.push({
          icon: '🔄', type: 'variety', title: `You love ${topExercise.name}`,
          text: `${topPct}% of your sessions are ${topExercise.name} (${topCount} times). That's great if it works! But ${altSuggestion ? `have you tried ${altSuggestion.name}? It works similarly but activates a different response.` : 'trying different techniques can prevent habituation and keep results strong.'}`,
          action: altSuggestion?.id, actionLabel: altSuggestion ? `Try ${altSuggestion.name}` : null,
          color: topExercise.color,
        });
      }

      if (uniqueTechniques <= 2 && totalLifetime >= 8) {
        const unexplored = allTechniques.filter(t => !lifetimeTechCounts[t.id]);
        const randomNew = unexplored[Math.floor(Math.random() * unexplored.length)];
        insights.push({
          icon: '🗺️', type: 'variety', title: `${32 - uniqueTechniques} techniques unexplored`,
          text: `You've only tried ${uniqueTechniques} out of 32 techniques. Your perfect exercise might be one you haven't discovered yet. Each technique targets different aspects of wellbeing.`,
          action: randomNew?.id, actionLabel: randomNew ? `Discover ${randomNew.name}` : null,
          color: '#06b6d4',
        });
      } else if (uniqueTechniques >= 10) {
        insights.push({
          icon: '🌈', type: 'achievement', title: 'Wellness explorer!',
          text: `You've tried ${uniqueTechniques} different techniques — that's impressive. You're building a diverse toolkit for different situations.`,
          color: '#22c55e',
        });
      }
    }

    // ── 5. MOOD PATTERN DETECTION ─────────────────────────────────
    if (allMoods.length >= 5) {
      // Check if mood is consistently low before sessions
      const recentBefore = allMoods.slice(-10).map(m => m.before);
      const avgBefore = recentBefore.reduce((a, b) => a + b, 0) / recentBefore.length;
      const recentAfter = allMoods.slice(-10).map(m => m.after);
      const avgAfter = recentAfter.reduce((a, b) => a + b, 0) / recentAfter.length;

      if (avgBefore <= 2.0) {
        insights.push({
          icon: '💙', type: 'care', title: 'You\'ve been having a tough time',
          text: 'Your starting mood has been consistently low. The fact that you keep showing up despite that shows real strength. If this persists, consider talking to a professional — you don\'t have to do this alone.',
          color: '#6366f1',
        });
      }

      if (avgAfter - avgBefore >= 1.5) {
        insights.push({
          icon: '📈', type: 'achievement', title: 'Your practice is clearly working',
          text: `Your sessions improve your mood by an average of +${(avgAfter - avgBefore).toFixed(1)} points. That's a significant, measurable impact. Keep it up.`,
          color: '#22c55e',
        });
      }

      // Day-of-week mood pattern
      const dayMoods = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
      allMoods.forEach(m => dayMoods[new Date(m.timestamp).getDay()].push(m.before));
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      let worstDay = null; let worstAvg = 5;
      Object.entries(dayMoods).forEach(([day, moods]) => {
        if (moods.length >= 2) {
          const avg = moods.reduce((a, b) => a + b, 0) / moods.length;
          if (avg < worstAvg) { worstAvg = avg; worstDay = parseInt(day); }
        }
      });

      if (worstDay !== null && worstAvg < 2.5) {
        insights.push({
          icon: '📅', type: 'pattern', title: `${dayNames[worstDay]}s are your hardest day`,
          text: `Your mood before sessions is lowest on ${dayNames[worstDay]}s (avg ${worstAvg.toFixed(1)}/5). Try scheduling a preventive session on ${dayNames[worstDay]} mornings before the stress builds.`,
          action: 'box-breathing', actionLabel: `Set a ${dayNames[worstDay]} routine`,
          color: '#ef4444',
        });
      }
    }

    // ── 6. STREAK & CONSISTENCY INSIGHT ────────────────────────────
    const streak = prefs.stats.currentStreak || 0;
    if (streak >= 7) {
      insights.push({
        icon: '🔥', type: 'achievement', title: `${streak}-day streak!`,
        text: 'Research shows it takes 21-66 days to form a habit. You\'re well on your way. This streak is literally rewiring your brain\'s stress response.',
        color: '#f59e0b',
      });
    }

    // Limit to most relevant insights
    return insights.slice(0, 4);
  }, [prefs.sessionLog, prefs.moodHistory, prefs.recentHistory, prefs.stats.currentStreak, now.getMonth()]);

  // Recommendation for next week
  const getRecommendation = () => {
    if (sessionCount === 0) return { icon: '🌱', text: 'Start with just 1 minute of Physiological Sigh today. Small steps build lasting habits.', action: 'physiological-sigh' };
    if (activeDayCount <= 2) return { icon: '📅', text: `You practiced ${activeDayCount} day${activeDayCount !== 1 ? 's' : ''} this week. Try adding one more day — consistency matters more than duration.`, action: topTech?.id };
    if (avgMoodDelta < 0.5 && bestMoodTech) return { icon: '🎯', text: `${bestMoodTech.tech.name} gave you the best results (+${bestMoodTech.avg.toFixed(1)}). Try doing it more often next week.`, action: bestMoodTech.tech.id };
    if (thisWeekMinutes < 15) return { icon: '⏱', text: 'Try extending one session to the Deep level this week. Longer sessions have compounding benefits.', action: topTech?.id };
    if (activeDayCount >= 5) return { icon: '🏆', text: `Incredible consistency — ${activeDayCount} days! You're building a real practice. Keep this momentum going.`, action: null };
    return { icon: '💪', text: `Great week with ${sessionCount} sessions. Try a new technique you haven't explored yet to expand your toolkit.`, action: null };
  };
  const rec = getRecommendation();

  const hasData = sessionCount > 0 || thisWeekMoods.length > 0;
  const weekLabel = `${weekAgo.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} — ${now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;

  if (!hasData && daysSinceLast === null) {
    return (
      <div style={{ textAlign: 'center', padding: '48px 20px' }}>
        <span style={{ fontSize: '48px', display: 'block', marginBottom: '16px' }}>📋</span>
        <h3 style={{ color: theme.text, margin: '0 0 8px', fontSize: '18px', fontWeight: 700, fontFamily: "'Playfair Display', serif" }}>Your first digest is waiting</h3>
        <p style={{ color: theme.textMuted, margin: '0 0 20px', fontSize: '14px', lineHeight: 1.6 }}>Complete a session to see your weekly report here</p>
        <button onClick={() => startTechnique('physiological-sigh')} className="hz-btn" style={{
          padding: '12px 28px', borderRadius: '14px', fontSize: '14px', fontWeight: 700,
          background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent}cc)`,
          border: 'none', color: '#fff',
        }}>Try a 1-min exercise</button>
      </div>
    );
  }

  return (
    <div className="hz-stagger">
      {/* Header */}
      <div style={{
        padding: '22px', borderRadius: '20px', marginBottom: '16px',
        background: `linear-gradient(135deg, ${theme.accent}15 0%, ${theme.accent}05 100%)`,
        border: `1px solid ${theme.accent}20`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
          <span style={{ fontSize: '20px' }}>📋</span>
          <div>
            <div style={{ color: theme.text, fontSize: '18px', fontWeight: 700, fontFamily: "'Playfair Display', serif" }}>Weekly Digest</div>
            <div style={{ color: theme.textMuted, fontSize: '12px', marginTop: '2px' }}>{weekLabel}</div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', marginBottom: '16px' }}>
        {/* Sessions */}
        <div style={{ background: theme.card, borderRadius: '16px', padding: '18px', border: '1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ color: theme.text, fontSize: '28px', fontWeight: 800 }}>{sessionCount}</div>
              <div style={{ color: theme.textMuted, fontSize: '11px', marginTop: '2px' }}>Sessions</div>
            </div>
            <span style={{ fontSize: '24px' }}>🧘</span>
          </div>
        </div>
        {/* Minutes */}
        <div style={{ background: theme.card, borderRadius: '16px', padding: '18px', border: '1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ color: theme.text, fontSize: '28px', fontWeight: 800 }}>{thisWeekMinutes}<span style={{ fontSize: '14px', fontWeight: 500, color: theme.textMuted }}>m</span></div>
              <div style={{ color: theme.textMuted, fontSize: '11px', marginTop: '2px' }}>
                Practice time
                {minutesTrend !== 0 && lastWeekMinutes > 0 && (
                  <span style={{ color: minutesTrend > 0 ? '#22c55e' : '#ef4444', fontWeight: 700, marginLeft: '4px' }}>
                    {minutesTrend > 0 ? '↑' : '↓'}{Math.abs(minutesTrend)}m
                  </span>
                )}
              </div>
            </div>
            <span style={{ fontSize: '24px' }}>⏱</span>
          </div>
        </div>
        {/* Active days */}
        <div style={{ background: theme.card, borderRadius: '16px', padding: '18px', border: '1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ color: theme.text, fontSize: '28px', fontWeight: 800 }}>{activeDayCount}<span style={{ fontSize: '14px', fontWeight: 500, color: theme.textMuted }}>/7</span></div>
              <div style={{ color: theme.textMuted, fontSize: '11px', marginTop: '2px' }}>Active days</div>
            </div>
            <span style={{ fontSize: '24px' }}>📅</span>
          </div>
        </div>
        {/* Mood boost */}
        <div style={{ background: theme.card, borderRadius: '16px', padding: '18px', border: '1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ color: avgMoodDelta > 0 ? '#22c55e' : theme.textMuted, fontSize: '28px', fontWeight: 800 }}>
                {avgMoodDelta > 0 ? '+' : ''}{avgMoodDelta.toFixed(1)}
              </div>
              <div style={{ color: theme.textMuted, fontSize: '11px', marginTop: '2px' }}>
                Avg mood boost
                {moodTrend !== 0 && lastWeekMoods.length > 0 && (
                  <span style={{ color: moodTrend > 0 ? '#22c55e' : '#ef4444', fontWeight: 700, marginLeft: '4px' }}>
                    {moodTrend > 0 ? '↑' : '↓'}
                  </span>
                )}
              </div>
            </div>
            <span style={{ fontSize: '24px' }}>{avgMoodDelta >= 1 ? '😊' : avgMoodDelta > 0 ? '🙂' : '😐'}</span>
          </div>
        </div>
      </div>

      {/* Most Used Technique */}
      {topTech && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: '14px', padding: '18px 20px',
          borderRadius: '16px', background: theme.card, border: '1px solid rgba(255,255,255,0.06)',
          marginBottom: '12px',
        }}>
          <div style={{
            width: '48px', height: '48px', borderRadius: '14px',
            background: `linear-gradient(145deg, ${topTech.color}30, ${topTech.color}10)`,
            border: `1.5px solid ${topTech.color}30`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px',
          }}>{topTech.icon}</div>
          <div style={{ flex: 1 }}>
            <div style={{ color: theme.textMuted, fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '3px' }}>Most Used</div>
            <div style={{ color: theme.text, fontSize: '15px', fontWeight: 700 }}>{topTech.name}</div>
            <div style={{ color: theme.textMuted, fontSize: '12px', marginTop: '2px' }}>{topTechCount} session{topTechCount !== 1 ? 's' : ''} this week</div>
          </div>
          <button onClick={() => startTechnique(topTech.id)} className="hz-btn" style={{
            padding: '8px 16px', borderRadius: '12px', fontSize: '12px', fontWeight: 700,
            background: `${topTech.color}20`, border: `1px solid ${topTech.color}30`, color: topTech.color,
          }}>Do again</button>
        </div>
      )}

      {/* Best Mood Technique */}
      {bestMoodTech && bestMoodTech.tech.id !== topTech?.id && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: '14px', padding: '18px 20px',
          borderRadius: '16px', background: theme.card, border: '1px solid rgba(255,255,255,0.06)',
          marginBottom: '12px',
        }}>
          <div style={{
            width: '48px', height: '48px', borderRadius: '14px',
            background: `linear-gradient(145deg, ${bestMoodTech.tech.color}30, ${bestMoodTech.tech.color}10)`,
            border: `1.5px solid ${bestMoodTech.tech.color}30`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px',
          }}>{bestMoodTech.tech.icon}</div>
          <div style={{ flex: 1 }}>
            <div style={{ color: theme.textMuted, fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '3px' }}>Best Results</div>
            <div style={{ color: theme.text, fontSize: '15px', fontWeight: 700 }}>{bestMoodTech.tech.name}</div>
            <div style={{ color: '#22c55e', fontSize: '12px', fontWeight: 700, marginTop: '2px' }}>+{bestMoodTech.avg.toFixed(1)} avg mood boost</div>
          </div>
          <button onClick={() => startTechnique(bestMoodTech.tech.id)} className="hz-btn" style={{
            padding: '8px 16px', borderRadius: '12px', fontSize: '12px', fontWeight: 700,
            background: '#22c55e18', border: '1px solid #22c55e30', color: '#22c55e',
          }}>Try it</button>
        </div>
      )}

      {/* ── CONTEXT-AWARE INSIGHTS ──────────────────── */}
      {contextInsights.length > 0 && (
        <div style={{ marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <span style={{ fontSize: '16px' }}>🧠</span>
            <span style={{ color: theme.text, fontSize: '15px', fontWeight: 700 }}>Smart Insights</span>
            <span style={{
              padding: '2px 8px', borderRadius: '8px', fontSize: '10px', fontWeight: 700,
              background: `${theme.accent}15`, color: theme.accent,
            }}>{contextInsights.length}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {contextInsights.map((insight, idx) => (
              <div key={idx} style={{
                padding: '18px 20px', borderRadius: '18px',
                background: `${insight.color}08`,
                border: `1px solid ${insight.color}18`,
                position: 'relative', overflow: 'hidden',
              }}>
                {/* Accent strip */}
                <div style={{ position: 'absolute', left: 0, top: '15%', bottom: '15%', width: '3px', borderRadius: '0 3px 3px 0', background: insight.color, opacity: 0.6 }} />

                <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                  <span style={{ fontSize: '22px', flexShrink: 0, marginTop: '2px' }}>{insight.icon}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', flexWrap: 'wrap' }}>
                      <span style={{ color: theme.text, fontSize: '14px', fontWeight: 700 }}>{insight.title}</span>
                      <span style={{
                        padding: '2px 8px', borderRadius: '6px', fontSize: '9px', fontWeight: 700,
                        background: `${insight.color}15`, color: insight.color,
                        textTransform: 'uppercase', letterSpacing: '0.5px',
                      }}>
                        {insight.type === 'pattern' ? 'Pattern' : insight.type === 'habit' ? 'Habit' : insight.type === 'seasonal' ? 'Seasonal' : insight.type === 'variety' ? 'Variety' : insight.type === 'care' ? 'Wellbeing' : insight.type === 'suggestion' ? 'Tip' : 'Achievement'}
                      </span>
                    </div>
                    <p style={{ color: theme.textMuted, fontSize: '13px', lineHeight: 1.65, margin: 0 }}>{insight.text}</p>
                    {insight.action && insight.actionLabel && (
                      <button onClick={() => startTechnique(insight.action)} className="hz-btn" style={{
                        marginTop: '12px', padding: '8px 18px', borderRadius: '12px',
                        fontSize: '12px', fontWeight: 700,
                        background: `${insight.color}15`, border: `1px solid ${insight.color}25`,
                        color: insight.color,
                        display: 'inline-flex', alignItems: 'center', gap: '6px',
                      }}>
                        {insight.actionLabel} →
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Personalized Recommendation */}
      <div style={{
        padding: '20px', borderRadius: '18px', marginBottom: '12px',
        background: `linear-gradient(135deg, ${theme.accent}10 0%, rgba(255,255,255,0.02) 100%)`,
        border: `1px solid ${theme.accent}18`,
      }}>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
          <span style={{ fontSize: '22px', flexShrink: 0 }}>{rec.icon}</span>
          <div style={{ flex: 1 }}>
            <div style={{ color: theme.accent, fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '6px' }}>This week's suggestion</div>
            <p style={{ color: theme.text, fontSize: '14px', lineHeight: 1.7, margin: 0 }}>{rec.text}</p>
          </div>
        </div>
        {rec.action && (
          <button onClick={() => startTechnique(rec.action)} className="hz-btn" style={{
            marginTop: '14px', padding: '10px 22px', borderRadius: '12px',
            fontSize: '13px', fontWeight: 700,
            background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent}cc)`,
            border: 'none', color: '#fff', width: '100%',
          }}>Start recommended session →</button>
        )}
      </div>

      {/* Nudge for inactive users */}
      {daysSinceLast !== null && daysSinceLast >= 3 && sessionCount === 0 && (
        <div style={{
          padding: '20px', borderRadius: '16px',
          background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.12)',
          textAlign: 'center',
        }}>
          <span style={{ fontSize: '28px', display: 'block', marginBottom: '8px' }}>💙</span>
          <p style={{ color: theme.text, fontSize: '15px', fontWeight: 600, margin: '0 0 6px' }}>
            It's been {daysSinceLast} day{daysSinceLast !== 1 ? 's' : ''} since your last session
          </p>
          <p style={{ color: theme.textMuted, fontSize: '13px', margin: '0 0 14px', lineHeight: 1.6 }}>
            Even 1 minute of Physiological Sigh can help reset your nervous system. We're here when you're ready.
          </p>
          <button onClick={() => startTechnique('physiological-sigh')} className="hz-btn" style={{
            padding: '10px 24px', borderRadius: '12px', fontSize: '13px', fontWeight: 700,
            background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent}cc)`,
            border: 'none', color: '#fff',
          }}>Quick 1-min calm</button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// SHARED COMPONENTS
// ============================================================================
const SectionHeader = ({ title, icon, theme, action, onAction }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      <span style={{ fontSize: '16px' }}>{icon}</span>
      <h3 style={{ color: theme.text, fontSize: '16px', fontWeight: 700, margin: 0 }}>{title}</h3>
    </div>
    {action && (
      <button onClick={onAction} className="hz-btn" style={{
        background: 'none', border: 'none', color: theme.accent, fontSize: '12px', fontWeight: 600, padding: '4px 8px',
      }}>{action} →</button>
    )}
  </div>
);

// ============================================================================
// WEEKLY PROGRESS CHART — Visual bar chart of daily practice
// ============================================================================
const WeeklyProgressChart = ({ theme, prefs, compact }) => {
  // Build per-day practice data for the last 7 days
  const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const today = new Date();
  
  const weekData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (6 - i));
    const dateStr = d.toDateString();
    const dayName = days[d.getDay()];
    const isToday = d.toDateString() === today.toDateString();
    
    // Count minutes practiced on this day from recentHistory timestamps
    let minutes = 0;
    let sessions = 0;
    prefs.recentHistory.forEach(h => {
      const hDate = new Date(h.timestamp).toDateString();
      if (hDate === dateStr) {
        const tech = allTechniques.find(t => t.id === h.id);
        minutes += tech?.minutes || 3;
        sessions += 1;
      }
    });
    
    // Also count from mood history
    prefs.moodHistory.forEach(m => {
      const mDate = new Date(m.timestamp).toDateString();
      if (mDate === dateStr) {
        const tech = allTechniques.find(t => t.id === m.techniqueId);
        if (tech && sessions === 0) {
          minutes += tech.minutes || 5;
          sessions += 1;
        }
      }
    });
    
    return { dayName, isToday, minutes, sessions, date: d };
  });

  const maxMinutes = Math.max(...weekData.map(d => d.minutes), 10);
  const totalWeek = weekData.reduce((s, d) => s + d.minutes, 0);
  const activeDays = weekData.filter(d => d.sessions > 0).length;

  return (
    <div style={{
      padding: compact ? '16px 18px' : '22px 24px',
      borderRadius: '20px',
      background: theme.card,
      border: '1px solid rgba(255,255,255,0.06)',
      marginBottom: compact ? '16px' : '24px',
    }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: compact ? '14px' : '20px' }}>
        <div>
          <div style={{ color: theme.text, fontSize: compact ? '14px' : '16px', fontWeight: 700 }}>Weekly Calm Score</div>
          {!compact && <div style={{ color: theme.textMuted, fontSize: '12px', marginTop: '2px' }}>{activeDays}/7 active days · {totalWeek} min total</div>}
        </div>
        {!compact && (
          <div style={{
            padding: '6px 14px', borderRadius: '12px',
            background: activeDays >= 5 ? '#22c55e20' : activeDays >= 3 ? `${theme.accent}15` : 'rgba(255,255,255,0.05)',
            color: activeDays >= 5 ? '#22c55e' : activeDays >= 3 ? theme.accent : theme.textMuted,
            fontSize: '12px', fontWeight: 700,
          }}>
            {activeDays >= 5 ? '🔥 Amazing' : activeDays >= 3 ? '💪 Good' : activeDays >= 1 ? '🌱 Growing' : '🌙 Start today'}
          </div>
        )}
      </div>

      {/* Bar Chart */}
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: compact ? '6px' : '8px', height: compact ? '80px' : '120px', marginBottom: '8px' }}>
        {weekData.map((d, i) => {
          const barHeight = d.minutes > 0 ? Math.max(12, (d.minutes / maxMinutes) * 100) : 4;
          return (
            <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', height: '100%', justifyContent: 'flex-end' }}>
              {/* Minutes label on top of bar */}
              {d.minutes > 0 && !compact && (
                <span style={{ color: d.isToday ? theme.accent : theme.textMuted, fontSize: '10px', fontWeight: 700 }}>
                  {d.minutes}m
                </span>
              )}
              {/* Bar */}
              <div style={{
                width: '100%', maxWidth: compact ? '28px' : '36px',
                height: `${barHeight}%`, minHeight: d.minutes > 0 ? '12px' : '4px',
                borderRadius: compact ? '6px' : '8px',
                background: d.minutes > 0
                  ? d.isToday
                    ? `linear-gradient(180deg, ${theme.accent}, ${theme.accent}88)`
                    : `linear-gradient(180deg, ${theme.accent}70, ${theme.accent}30)`
                  : 'rgba(255,255,255,0.06)',
                transition: 'all 0.5s cubic-bezier(0.4,0,0.2,1)',
                transitionDelay: `${i * 0.05}s`,
                boxShadow: d.minutes > 0 && d.isToday ? `0 4px 16px ${theme.accentGlow}` : 'none',
                position: 'relative',
              }}>
                {/* Glow dot for active days */}
                {d.minutes > 0 && (
                  <div style={{
                    position: 'absolute', top: '-2px', left: '50%', transform: 'translateX(-50%)',
                    width: '6px', height: '6px', borderRadius: '50%',
                    background: d.isToday ? theme.accent : `${theme.accent}80`,
                    boxShadow: d.isToday ? `0 0 8px ${theme.accent}` : 'none',
                  }} />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Day labels */}
      <div style={{ display: 'flex', gap: compact ? '6px' : '8px' }}>
        {weekData.map((d, i) => (
          <div key={i} style={{
            flex: 1, textAlign: 'center',
            color: d.isToday ? theme.accent : d.minutes > 0 ? theme.text : theme.textMuted,
            fontSize: compact ? '9px' : '11px',
            fontWeight: d.isToday ? 800 : d.minutes > 0 ? 600 : 400,
            opacity: d.isToday ? 1 : 0.7,
          }}>
            {d.dayName}
            {d.isToday && !compact && <div style={{ width:'4px', height:'4px', borderRadius:'50%', background: theme.accent, margin:'3px auto 0', boxShadow:`0 0 6px ${theme.accent}` }} />}
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// MOOD TIMELINE — Visual emoji bubble timeline
// ============================================================================
const MoodTimeline = ({ theme, prefs, maxItems }) => {
  const moodEmojiMap = { 1: '😫', 2: '😟', 3: '😐', 4: '🙂', 5: '😊' };
  const moodColorMap = { 1: '#ef4444', 2: '#f59e0b', 3: '#94a3b8', 4: '#22c55e', 5: '#10b981' };
  const moodLabelMap = { 1: 'Awful', 2: 'Bad', 3: 'Okay', 4: 'Good', 5: 'Great' };

  // Get mood entries sorted by time
  const entries = [...prefs.moodHistory].sort((a, b) => a.timestamp - b.timestamp).slice(-(maxItems || 30));

  if (entries.length === 0) {
    return (
      <div style={{
        padding: '32px 20px', borderRadius: '20px', background: theme.card,
        border: '1px solid rgba(255,255,255,0.06)', textAlign: 'center',
      }}>
        <span style={{ fontSize: '36px', display: 'block', marginBottom: '10px' }}>📊</span>
        <div style={{ color: theme.textMuted, fontSize: '14px', lineHeight: 1.6 }}>
          Your mood timeline will appear here after your first check-in
        </div>
      </div>
    );
  }

  // Group by date
  const grouped = {};
  entries.forEach(e => {
    const dateKey = new Date(e.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    if (!grouped[dateKey]) grouped[dateKey] = [];
    grouped[dateKey].push(e);
  });

  // Calculate overall trend
  const recentBefore = entries.slice(-5).map(e => e.before);
  const recentAfter = entries.slice(-5).map(e => e.after);
  const avgBefore = recentBefore.length > 0 ? recentBefore.reduce((a,b) => a+b, 0) / recentBefore.length : 0;
  const avgAfter = recentAfter.length > 0 ? recentAfter.reduce((a,b) => a+b, 0) / recentAfter.length : 0;
  const trend = avgAfter - avgBefore;

  return (
    <div style={{
      padding: '22px 24px', borderRadius: '20px', background: theme.card,
      border: '1px solid rgba(255,255,255,0.06)',
    }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <div style={{ color: theme.text, fontSize: '16px', fontWeight: 700 }}>Mood Timeline</div>
          <div style={{ color: theme.textMuted, fontSize: '12px', marginTop: '2px' }}>{entries.length} check-ins recorded</div>
        </div>
        {entries.length >= 3 && (
          <div style={{
            padding: '6px 14px', borderRadius: '12px',
            background: trend > 0.3 ? '#22c55e18' : trend < -0.3 ? '#ef444418' : `${theme.accent}12`,
            color: trend > 0.3 ? '#22c55e' : trend < -0.3 ? '#ef4444' : theme.accent,
            fontSize: '12px', fontWeight: 700,
          }}>
            {trend > 0.3 ? '📈 Improving' : trend < -0.3 ? '📉 Dipping' : '➡️ Steady'}
          </div>
        )}
      </div>

      {/* Emoji bubble row — scrollable "Before" moods */}
      <div style={{ marginBottom: '16px' }}>
        <div style={{ color: theme.textMuted, fontSize: '10px', fontWeight: 700, marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>How you arrived</div>
        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
          {entries.map((e, i) => (
            <div key={i} title={`${moodLabelMap[e.before]} → ${moodLabelMap[e.after]} (${new Date(e.timestamp).toLocaleDateString()})`}
              style={{
                width: '38px', height: '38px', borderRadius: '50%',
                background: `${moodColorMap[e.before]}18`,
                border: `2px solid ${moodColorMap[e.before]}35`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '18px', transition: 'all 0.3s ease', cursor: 'default',
                boxShadow: `0 2px 8px ${moodColorMap[e.before]}15`,
                animation: 'hz-slideUp 0.3s ease both',
                animationDelay: `${i * 0.03}s`,
              }}>
              {moodEmojiMap[e.before]}
            </div>
          ))}
        </div>
      </div>

      {/* After moods — show the improvement */}
      <div style={{ marginBottom: '16px' }}>
        <div style={{ color: theme.textMuted, fontSize: '10px', fontWeight: 700, marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>How you left</div>
        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
          {entries.map((e, i) => (
            <div key={i} title={`${moodLabelMap[e.after]} after ${allTechniques.find(t => t.id === e.techniqueId)?.name || 'exercise'}`}
              style={{
                width: '38px', height: '38px', borderRadius: '50%',
                background: `${moodColorMap[e.after]}18`,
                border: `2px solid ${moodColorMap[e.after]}35`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '18px', cursor: 'default',
                boxShadow: `0 2px 8px ${moodColorMap[e.after]}15`,
                animation: 'hz-slideUp 0.3s ease both',
                animationDelay: `${i * 0.03 + 0.15}s`,
              }}>
              {moodEmojiMap[e.after]}
            </div>
          ))}
        </div>
      </div>

      {/* Improvement arrows for each entry */}
      <div>
        <div style={{ color: theme.textMuted, fontSize: '10px', fontWeight: 700, marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Change per session</div>
        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', alignItems: 'center' }}>
          {entries.map((e, i) => {
            const delta = e.after - e.before;
            const color = delta > 0 ? '#22c55e' : delta < 0 ? '#ef4444' : theme.textMuted;
            return (
              <div key={i} style={{
                width: '38px', height: '26px', borderRadius: '8px',
                background: `${color}15`, border: `1px solid ${color}25`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '11px', fontWeight: 800, color,
                animation: 'hz-slideUp 0.3s ease both',
                animationDelay: `${i * 0.03 + 0.3}s`,
              }}>
                {delta > 0 ? `+${delta}` : delta === 0 ? '=' : delta}
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginTop: '18px', paddingTop: '14px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        {Object.entries(moodEmojiMap).map(([val, emoji]) => (
          <div key={val} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ fontSize: '14px' }}>{emoji}</span>
            <span style={{ color: theme.textMuted, fontSize: '10px' }}>{moodLabelMap[val]}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// SWIPEABLE RECOMMENDATION CARD STACK (smooth two-phase animation)
// ============================================================================
const SwipeableRecommendation = ({ techniques, theme, prefs, onStart, onToggleFav }) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [phase, setPhase] = useState('idle');
  const [exitDir, setExitDir] = useState(null);
  const [isLocked, setIsLocked] = useState(false);
  const touchStartRef = useRef(null);
  const cardRef = useRef(null);
  const [dragX, setDragX] = useState(0);

  const navigate = useCallback((dir) => {
    if (isLocked) return;
    setIsLocked(true);
    setExitDir(dir);
    setPhase('exit');
    setTimeout(() => {
      setCurrentIdx(i => dir === 'left' ? (i + 1) % techniques.length : (i - 1 + techniques.length) % techniques.length);
      setPhase('enter');
      setDragX(0);
      setTimeout(() => { setPhase('idle'); setExitDir(null); setIsLocked(false); }, 350);
    }, 280);
  }, [isLocked, techniques.length]);

  // Enter animation via DOM ref (must run after content swap)
  useEffect(() => {
    if (phase === 'enter' && cardRef.current && exitDir) {
      const startX = exitDir === 'left' ? '60%' : '-60%';
      cardRef.current.style.transition = 'none';
      cardRef.current.style.transform = `translateX(${startX}) rotate(0deg) scale(0.95)`;
      cardRef.current.style.opacity = '0.3';
      void cardRef.current.offsetHeight; // force reflow
      cardRef.current.style.transition = 'transform 0.4s cubic-bezier(0.22,1,0.36,1), opacity 0.35s ease-in';
      cardRef.current.style.transform = 'translateX(0) rotate(0deg) scale(1)';
      cardRef.current.style.opacity = '1';
    }
  }, [phase, exitDir, currentIdx]);

  // ── ALL HOOKS ABOVE — safe to early-return below ──
  const tech = techniques[currentIdx];
  const nextIdx = (currentIdx + 1) % techniques.length;
  const peekTech = techniques[nextIdx];
  if (!tech) return null;

  const isFav = prefs.favorites.includes(tech.id);
  const topReason = tech._reasons?.length > 0 ? tech._reasons[0] : null;
  const goNext = () => navigate('left');
  const goPrev = () => navigate('right');

  // Touch handlers
  const onTouchStart = (e) => { if (!isLocked) touchStartRef.current = e.touches[0].clientX; };
  const onTouchMove = (e) => { if (touchStartRef.current != null && !isLocked) setDragX((e.touches[0].clientX - touchStartRef.current) * 0.45); };
  const onTouchEnd = () => { if (!isLocked) { if (dragX < -45) goNext(); else if (dragX > 45) goPrev(); else setDragX(0); } touchStartRef.current = null; };

  // Card transform based on phase
  const getCardStyle = () => {
    if (dragX !== 0 && phase === 'idle') {
      const pct = Math.min(1, Math.abs(dragX) / 150);
      return { transform: `translateX(${dragX}px) rotate(${dragX * 0.025}deg) scale(${1 - pct * 0.03})`, opacity: 1 - pct * 0.2, transition: 'none' };
    }
    if (phase === 'exit') {
      const x = exitDir === 'left' ? '-105%' : '105%';
      const r = exitDir === 'left' ? '-4deg' : '4deg';
      return { transform: `translateX(${x}) rotate(${r}) scale(0.92)`, opacity: 0, transition: 'transform 0.28s cubic-bezier(0.4,0,1,1), opacity 0.25s ease-out' };
    }
    return { transform: 'translateX(0) rotate(0deg) scale(1)', opacity: 1, transition: 'transform 0.4s cubic-bezier(0.22,1,0.36,1), opacity 0.3s ease' };
  };

  const peekScale = phase === 'exit' ? 0.98 : 0.95;
  const peekOpacity = phase === 'exit' ? 0.6 : 0.3;
  const cardAnim = getCardStyle();

  const arrowBtn = (side) => ({
    position: 'absolute', top: '50%', [side]: '-20px', zIndex: 10,
    transform: 'translateY(-50%)', width: '42px', height: '42px', borderRadius: '50%',
    background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)',
    color: '#ffffff', fontSize: '20px', fontWeight: 300,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    cursor: 'pointer', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
    boxShadow: '0 4px 20px rgba(0,0,0,0.35)',
    transition: 'all 0.2s ease', opacity: isLocked ? 0.4 : 0.8,
  });

  return (
    <div style={{ position: 'relative', overflow: 'visible' }}>
      {/* ◀ LEFT ARROW */}
      <button onClick={goPrev} className="hz-btn" style={arrowBtn('left')}
        onMouseEnter={e => { e.currentTarget.style.opacity = '1'; e.currentTarget.style.transform = 'translateY(-50%) scale(1.08)'; }}
        onMouseLeave={e => { e.currentTarget.style.opacity = '0.8'; e.currentTarget.style.transform = 'translateY(-50%) scale(1)'; }}
      >‹</button>
      {/* ▶ RIGHT ARROW */}
      <button onClick={goNext} className="hz-btn" style={arrowBtn('right')}
        onMouseEnter={e => { e.currentTarget.style.opacity = '1'; e.currentTarget.style.transform = 'translateY(-50%) scale(1.08)'; }}
        onMouseLeave={e => { e.currentTarget.style.opacity = '0.8'; e.currentTarget.style.transform = 'translateY(-50%) scale(1)'; }}
      >›</button>

      {/* Peek card behind */}
      <div style={{
        position: 'absolute', top: '10px', left: '10px', right: '10px', bottom: '0',
        borderRadius: '24px', background: `${peekTech?.color || theme.accent}08`,
        border: '1px solid rgba(255,255,255,0.04)',
        transform: `scale(${peekScale})`, opacity: peekOpacity,
        pointerEvents: 'none', transition: 'all 0.3s cubic-bezier(0.22,1,0.36,1)',
      }} />

      {/* ── MAIN CARD ──────────────────────────── */}
      <div ref={cardRef} onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}
        style={{
          position: 'relative', padding: '28px 24px 24px', borderRadius: '26px',
          background: `linear-gradient(165deg, ${tech.color}10 0%, rgba(255,255,255,0.03) 40%, ${tech.color}06 100%)`,
          border: `1px solid ${tech.color}20`, overflow: 'hidden',
          userSelect: 'none', cursor: 'grab', willChange: 'transform, opacity',
          ...(phase !== 'enter' ? cardAnim : {}),
        }}>
        {/* Ambient glow */}
        <div style={{ position:'absolute', top:'-30%', left:'50%', transform:'translateX(-50%)', width:'120%', height:'60%', borderRadius:'50%', background:`radial-gradient(ellipse, ${tech.color}0c 0%, transparent 70%)`, pointerEvents:'none' }} />

        {/* Top: badge + counter + fav */}
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'18px', position:'relative', zIndex:2 }}>
          <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
            {topReason && (
              <div style={{ display:'inline-flex', alignItems:'center', gap:'4px', padding:'5px 12px', borderRadius:'20px', background:`${tech.color}14`, border:`1px solid ${tech.color}22`, fontSize:'10px', fontWeight:700, color:tech.color }}>
                <span>{topReason.icon}</span><span>{topReason.label}</span>
              </div>
            )}
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
            <span style={{ color:theme.textMuted, fontSize:'11px', fontWeight:600 }}>{currentIdx+1} / {techniques.length}</span>
            <button onClick={e => { e.stopPropagation(); onToggleFav(tech.id); }} className="hz-btn" style={{
              background: isFav ? `${tech.color}20` : 'rgba(255,255,255,0.04)', border: isFav ? `1px solid ${tech.color}40` : '1px solid rgba(255,255,255,0.08)',
              borderRadius:'10px', padding:'6px 10px', cursor:'pointer', fontSize:'15px', opacity: isFav ? 1 : 0.35,
              filter: isFav ? `drop-shadow(0 2px 8px ${tech.color}50)` : 'none',
            }}>⭐</button>
          </div>
        </div>

        {/* Center: large icon + info */}
        <div style={{ textAlign:'center', position:'relative', zIndex:1, marginBottom:'22px' }}>
          <div style={{
            width:'88px', height:'88px', borderRadius:'28px', margin:'0 auto 18px',
            background:`linear-gradient(145deg, ${tech.color}22, ${tech.color}08)`, border:`2px solid ${tech.color}22`,
            display:'flex', alignItems:'center', justifyContent:'center', fontSize:'44px',
            boxShadow:`0 8px 30px ${tech.color}15`, animation:'hz-float 4s ease-in-out infinite',
          }}>{tech.icon}</div>
          <div style={{ color:theme.text, fontWeight:800, fontSize:'22px', letterSpacing:'-0.5px', lineHeight:1.2, marginBottom:'10px', fontFamily:"'Playfair Display', serif" }}>{tech.name}</div>
          <div style={{ color:theme.textMuted, fontSize:'14px', lineHeight:1.7, maxWidth:'320px', margin:'0 auto 14px' }}>{tech.description}</div>
          <div style={{ display:'inline-flex', alignItems:'center', gap:'6px', padding:'6px 16px', borderRadius:'12px', background:`${tech.color}0e`, border:`1px solid ${tech.color}18`, color:tech.color, fontSize:'13px', fontWeight:700 }}>⏱ {tech.duration}</div>
        </div>

        {/* Action buttons */}
        <div style={{ display:'flex', gap:'12px', position:'relative', zIndex:2 }}>
          <button onClick={goNext} className="hz-btn" style={{
            flex:1, padding:'14px', borderRadius:'16px', fontSize:'14px', fontWeight:700,
            background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.08)', color:theme.textMuted,
            display:'flex', alignItems:'center', justifyContent:'center', gap:'6px',
          }}>↻ Show another</button>
          <button onClick={() => onStart(tech.id)} className="hz-btn" style={{
            flex:1.3, padding:'14px', borderRadius:'16px', fontSize:'14px', fontWeight:700,
            background:`linear-gradient(135deg, ${tech.color}, ${tech.color}cc)`, border:'none', color:'#ffffff',
            boxShadow:`0 4px 20px ${tech.color}35`,
            display:'flex', alignItems:'center', justifyContent:'center', gap:'6px',
          }}>Try this ✨</button>
        </div>

        {/* Dot indicators */}
        <div style={{ display:'flex', justifyContent:'center', gap:'4px', marginTop:'16px' }}>
          {techniques.slice(0, Math.min(techniques.length, 10)).map((_, i) => (
            <div key={i} style={{
              width: i === currentIdx ? '18px' : '5px', height:'5px', borderRadius:'3px',
              background: i === currentIdx ? tech.color : 'rgba(255,255,255,0.12)',
              transition:'all 0.35s cubic-bezier(0.22,1,0.36,1)',
            }} />
          ))}
        </div>
      </div>
    </div>
  );
};

const CompactCard = ({ tech, theme, onStart, isFav, onToggleFav }) => {
  const [hovered, setHovered] = useState(false);
  return (
    <div className="hz-card-hover" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onClick={onStart} style={{
        position: 'relative', padding: '28px 22px 24px', borderRadius: '24px', cursor: 'pointer',
        background: hovered ? theme.cardHover : theme.card,
        border: `1px solid ${hovered ? `${tech.color}30` : 'rgba(255,255,255,0.06)'}`,
        transition: 'all 0.4s cubic-bezier(0.4,0,0.2,1)',
        overflow: 'hidden', textAlign: 'center',
        minHeight: '200px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
      }}>
      {/* Background glow */}
      <div style={{
        position:'absolute', top: '-30%', left: '50%', transform: 'translateX(-50%)',
        width: '140%', height: '70%', borderRadius: '50%',
        background: `radial-gradient(ellipse, ${tech.color}${hovered ? '18' : '08'} 0%, transparent 70%)`,
        transition: 'all 0.5s ease', pointerEvents: 'none',
      }} />
      {/* Fav */}
      <button onClick={e => { e.stopPropagation(); onToggleFav(); }} style={{
        position: 'absolute', top: '14px', right: '14px', background: 'none',
        border: 'none', fontSize: '16px', cursor: 'pointer', zIndex: 2,
        opacity: isFav ? 1 : 0.25, transition: 'opacity 0.2s',
        filter: isFav ? `drop-shadow(0 0 6px ${tech.color}60)` : 'none',
      }}>⭐</button>
      {/* Content */}
      <div style={{ position: 'relative', zIndex: 1 }}>
        <div style={{
          width: '64px', height: '64px', borderRadius: '20px', margin: '0 auto 16px',
          background: `linear-gradient(145deg, ${tech.color}25, ${tech.color}08)`,
          border: `2px solid ${tech.color}30`,
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '32px',
          transition: 'all 0.4s ease',
          transform: hovered ? 'scale(1.1)' : 'scale(1)',
          boxShadow: hovered ? `0 8px 28px ${tech.color}30` : `0 4px 12px ${tech.color}12`,
        }}>{tech.icon}</div>
        <div style={{
          color: theme.text, fontWeight: 700, fontSize: '16px', marginBottom: '8px',
          letterSpacing: '-0.2px', lineHeight: 1.3,
        }}>{tech.name}</div>
        <div style={{
          color: theme.textMuted, fontSize: '13px', lineHeight: 1.5, marginBottom: '16px',
          opacity: 0.85,
        }}>{tech.description}</div>
      </div>
      {/* Footer */}
      <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
        <span style={{
          color: tech.color, fontSize: '11px', fontWeight: 700,
          background: `${tech.color}12`, padding: '5px 12px', borderRadius: '10px',
          display: 'inline-flex', alignItems: 'center', gap: '4px',
        }}>⏱️ {tech.duration}</span>
        <span style={{
          padding: '5px 16px', borderRadius: '10px', fontSize: '11px', fontWeight: 700,
          background: `linear-gradient(135deg, ${tech.color}30, ${tech.color}18)`,
          color: tech.color, border: `1px solid ${tech.color}25`,
        }}>Start →</span>
      </div>
    </div>
  );
};

const TechniqueCard = ({ tech, theme, onStart, isFav, onToggleFav, smartReasons }) => {
  const [hovered, setHovered] = useState(false);
  const topReason = smartReasons && smartReasons.length > 0 ? smartReasons[0] : null;

  return (
    <div className="hz-card-hover" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onClick={onStart} style={{
        padding: '24px', borderRadius: '24px', cursor: 'pointer', position: 'relative',
        background: hovered ? theme.cardHover : theme.card,
        border: `1px solid ${hovered ? `${tech.color}30` : 'rgba(255,255,255,0.06)'}`,
        transition: 'all 0.4s cubic-bezier(0.4,0,0.2,1)',
        overflow: 'hidden',
      }}>
      {/* Background atmospheric glow */}
      <div style={{
        position:'absolute', top: '-20%', right: '-10%',
        width: '60%', height: '80%', borderRadius: '50%',
        background: `radial-gradient(ellipse, ${tech.color}${hovered ? '14' : '06'} 0%, transparent 70%)`,
        transition: 'all 0.5s ease', pointerEvents: 'none',
      }} />

      {/* Top row: badge + fav */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '18px', position: 'relative', zIndex: 2 }}>
        {topReason ? (
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '4px',
            padding: '4px 12px', borderRadius: '20px',
            background: `${tech.color}15`, border: `1px solid ${tech.color}25`,
            fontSize: '10px', fontWeight: 700, color: tech.color,
          }}>
            <span>{topReason.icon}</span><span>{topReason.label}</span>
          </div>
        ) : <div />}
        <button onClick={e => { e.stopPropagation(); onToggleFav(); }} style={{
          background: isFav ? `${tech.color}20` : 'rgba(255,255,255,0.04)',
          border: isFav ? `1px solid ${tech.color}45` : '1px solid rgba(255,255,255,0.08)',
          borderRadius: '10px', padding: '6px 10px', cursor: 'pointer', fontSize: '15px',
          opacity: isFav ? 1 : (hovered ? 0.6 : 0.25),
          transition: 'all 0.25s ease',
          filter: isFav ? `drop-shadow(0 2px 8px ${tech.color}40)` : 'none',
        }}>⭐</button>
      </div>

      {/* Icon + Title block */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', marginBottom: '18px', position: 'relative', zIndex: 1 }}>
        <div style={{
          width: '60px', height: '60px', borderRadius: '18px', flexShrink: 0,
          background: `linear-gradient(145deg, ${tech.color}28, ${tech.color}0a)`,
          border: `2px solid ${tech.color}30`,
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px',
          transition: 'all 0.4s ease',
          transform: hovered ? 'scale(1.08) rotate(3deg)' : 'scale(1)',
          boxShadow: hovered ? `0 8px 28px ${tech.color}25` : `0 4px 12px ${tech.color}10`,
        }}>{tech.icon}</div>
        <div style={{ flex: 1, paddingTop: '2px' }}>
          <div style={{ color: theme.text, fontWeight: 700, fontSize: '17px', marginBottom: '6px', letterSpacing: '-0.3px', lineHeight: 1.3 }}>{tech.name}</div>
          <div style={{ color: theme.textMuted, fontSize: '13px', lineHeight: 1.6, opacity: 0.85 }}>{tech.description}</div>
        </div>
      </div>

      {/* Bottom bar: duration + start CTA */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        paddingTop: '16px', borderTop: `1px solid ${hovered ? `${tech.color}15` : 'rgba(255,255,255,0.04)'}`,
        transition: 'border-color 0.3s ease',
        position: 'relative', zIndex: 1,
      }}>
        <span style={{
          color: tech.color, fontSize: '12px', fontWeight: 700,
          background: `${tech.color}10`, padding: '5px 14px', borderRadius: '10px',
          display: 'inline-flex', alignItems: 'center', gap: '5px',
        }}>⏱️ {tech.duration}</span>
        <div style={{
          display: 'flex', alignItems: 'center', gap: '8px',
          color: hovered ? tech.color : theme.textMuted,
          fontSize: '13px', fontWeight: 700,
          transition: 'all 0.3s ease',
        }}>
          <span>Start</span>
          <span style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: '28px', height: '28px', borderRadius: '50%',
            background: hovered ? `${tech.color}25` : 'rgba(255,255,255,0.06)',
            transition: 'all 0.3s ease',
            transform: hovered ? 'translateX(3px)' : 'translateX(0)',
          }}>→</span>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// ROUTINES VIEW
// ============================================================================
const RoutinesView = ({ theme, onStartTechnique }) => {
  const { prefs, addRoutine, deleteRoutine } = usePrefs();
  const [creating, setCreating] = useState(false);
  const [newRoutine, setNewRoutine] = useState({ name: '', time: 'morning', techniques: [] });

  const presetRoutines = [
    { name: 'Morning Calm', time: 'morning', techniques: ['478-breathing','daily-affirmations','gentle-stretching'], preset: true },
    { name: 'Stress Relief', time: 'anytime', techniques: ['physiological-sigh','54321-grounding','pmr'], preset: true },
    { name: 'Sleep Prep', time: 'evening', techniques: ['body-scan','sleep-story'], preset: true },
    { name: 'Quick Focus', time: 'anytime', techniques: ['box-breathing','focus-meditation'], preset: true }
  ];

  const allRoutines = [...presetRoutines, ...prefs.routines];

  const toggleTechnique = (id) => {
    setNewRoutine(prev => ({
      ...prev, techniques: prev.techniques.includes(id) ? prev.techniques.filter(t => t !== id) : [...prev.techniques, id]
    }));
  };

  const saveRoutine = () => {
    if (newRoutine.name && newRoutine.techniques.length > 0) {
      addRoutine(newRoutine);
      setNewRoutine({ name: '', time: 'morning', techniques: [] });
      setCreating(false);
    }
  };

  if (creating) {
    return (
      <div>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'20px' }}>
          <h3 style={{ color: theme.text, margin: 0, fontSize: '16px', fontWeight: 700 }}>🌱 Build your routine</h3>
          <button onClick={() => setCreating(false)} className="hz-btn" style={{
            padding:'8px 16px', borderRadius:'12px', border:'none',
            background:'rgba(255,255,255,0.08)', color:theme.textMuted, fontSize:'12px', fontWeight:600
          }}>Cancel</button>
        </div>

        <input type="text" placeholder="Routine name..." value={newRoutine.name}
          onChange={e => setNewRoutine(p => ({...p, name: e.target.value}))}
          style={{
            width:'100%', padding:'14px 16px', borderRadius:'14px',
            border:`2px solid ${theme.accent}40`, background: theme.card,
            color: theme.text, marginBottom:'14px', outline:'none', fontSize:'14px',
            fontFamily: 'inherit',
          }} />

        <div style={{ display:'flex', gap:'8px', marginBottom:'18px', flexWrap:'wrap' }}>
          {['morning','afternoon','evening','anytime'].map(t => (
            <button key={t} onClick={() => setNewRoutine(p => ({...p, time: t}))} className="hz-btn" style={{
              padding:'8px 16px', borderRadius:'20px', border:'none', fontSize:'12px', fontWeight: 600,
              background: newRoutine.time === t ? theme.accent : theme.card,
              color: newRoutine.time === t ? '#fff' : theme.textMuted,
            }}>{t.charAt(0).toUpperCase() + t.slice(1)}</button>
          ))}
        </div>

        <p style={{ color: theme.textMuted, marginBottom:'10px', fontSize:'13px' }}>Select techniques:</p>
        <div style={{ display:'flex', flexWrap:'wrap', gap:'6px', marginBottom:'20px', maxHeight:'180px', overflowY:'auto' }}>
          {allTechniques.map(t => (
            <button key={t.id} onClick={() => toggleTechnique(t.id)} className="hz-btn" style={{
              padding:'6px 12px', borderRadius:'16px', border:'none', fontSize:'11px', fontWeight: 600,
              background: newRoutine.techniques.includes(t.id) ? t.color : theme.card,
              color: newRoutine.techniques.includes(t.id) ? '#fff' : theme.textMuted,
            }}>{t.icon} {t.name}</button>
          ))}
        </div>

        <button onClick={saveRoutine} disabled={!newRoutine.name || !newRoutine.techniques.length} className="hz-btn" style={{
          width:'100%', padding:'14px', borderRadius:'14px', border:'none', fontSize:'14px', fontWeight:700,
          background: newRoutine.name && newRoutine.techniques.length ? theme.accent : 'rgba(255,255,255,0.08)',
          color: '#fff', opacity: newRoutine.name && newRoutine.techniques.length ? 1 : 0.5,
        }}>Save ({newRoutine.techniques.length} practices)</button>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'18px' }}>
        <div />
        <button onClick={() => setCreating(true)} className="hz-btn" style={{
          padding:'10px 18px', borderRadius:'14px', border:'none', fontSize:'12px', fontWeight:700,
          background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent}cc)`, color:'#fff',
          boxShadow: `0 4px 16px ${theme.accentGlow}`,
        }}>✨ New routine</button>
      </div>

      <div style={{ display:'grid', gap:'10px' }}>
        {allRoutines.map((routine, idx) => {
          const techs = routine.techniques.map(id => allTechniques.find(t => t.id === id)).filter(Boolean);
          const totalMins = techs.reduce((sum, t) => sum + t.minutes, 0);
          return (
            <div key={idx} style={{
              background: theme.card, borderRadius: '16px', padding: '16px 18px',
              border: '1px solid rgba(255,255,255,0.06)',
            }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'10px' }}>
                <div>
                  <div style={{ color: theme.text, fontWeight: 700, fontSize: '15px' }}>{routine.name}</div>
                  <div style={{ color: theme.textMuted, fontSize: '11px', marginTop: '3px' }}>
                    {routine.time} · {techs.length} techniques · ~{totalMins} min
                  </div>
                </div>
                <div style={{ display:'flex', gap:'6px' }}>
                  <button onClick={() => { if (techs.length > 0) onStartTechnique(techs[0].id); }} className="hz-btn" style={{
                    padding:'8px 16px', borderRadius:'12px', border:'none', fontSize:'12px', fontWeight:700,
                    background: theme.accent, color:'#fff',
                  }}>▶ Begin</button>
                  {!routine.preset && (
                    <button onClick={() => deleteRoutine(routine.id)} className="hz-btn" style={{
                      padding:'8px 12px', borderRadius:'12px', border:'none',
                      background:'rgba(239,68,68,0.12)', color:'#ef4444', fontSize:'12px',
                    }}>🗑️</button>
                  )}
                </div>
              </div>
              <div style={{ display:'flex', gap:'5px', flexWrap:'wrap' }}>
                {techs.map(t => (
                  <span key={t.id} style={{
                    padding:'3px 9px', borderRadius:'10px', fontSize:'10px', fontWeight:600,
                    background: `${t.color}15`, color: t.color,
                  }}>{t.icon} {t.name}</span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// SETTINGS PANEL (Slide-over)
// ============================================================================
const SettingsPanel = ({ theme, onClose }) => {
  const { prefs, updatePrefs } = usePrefs();

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 100, display: 'flex', justifyContent: 'flex-end',
      animation: 'hz-fadeIn 0.25s ease',
    }}>
      <div onClick={onClose} style={{ position:'absolute', inset:0, background:'rgba(0,0,0,0.6)', backdropFilter:'blur(4px)' }} />
      <div style={{
        position: 'relative', width: '100%', maxWidth: '400px',
        background: theme.bg, borderLeft: `1px solid rgba(255,255,255,0.08)`,
        overflowY: 'auto', padding: '24px',
        animation: 'hz-slideDown 0.35s cubic-bezier(0.4,0,0.2,1)',
      }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'28px' }}>
          <h2 style={{ color: theme.text, margin: 0, fontSize: '20px', fontWeight: 700, fontFamily: "'Playfair Display', serif" }}>Settings</h2>
          <button onClick={onClose} className="hz-btn" style={{
            width:'36px', height:'36px', borderRadius:'12px', border:'none',
            background:'rgba(255,255,255,0.08)', color: theme.text, fontSize:'18px',
            display:'flex', alignItems:'center', justifyContent:'center',
          }}>✕</button>
        </div>

        {/* Dynamic Colors Toggle */}
        <SettingSection title="🎨 Dynamic Colours" desc="Palette shifts with mood & time of day" theme={theme}>
          <div style={{ display:'flex', justifyContent:'flex-end', marginTop:'8px' }}>
            <ToggleSwitch isOn={prefs.dynamicColorEnabled} onToggle={() => updatePrefs({ dynamicColorEnabled: !prefs.dynamicColorEnabled })} theme={theme} />
          </div>
          {prefs.dynamicColorEnabled && (
            <div style={{ marginTop: '14px' }}>
              <p style={{ color: theme.textMuted, fontSize:'11px', marginBottom:'8px' }}>Mood palette map:</p>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(2, 1fr)', gap:'6px' }}>
                {Object.entries(moodPalettes).map(([id, p]) => {
                  const f = feelingOptions.find(f => f.id === id);
                  return (
                    <div key={id} style={{
                      display:'flex', alignItems:'center', gap:'8px', padding:'6px 10px', borderRadius:'10px',
                      background: p.card, border: `1px solid ${p.accent}25`,
                    }}>
                      <div style={{ width:'8px', height:'8px', borderRadius:'50%', background: p.accent, boxShadow:`0 0 6px ${p.accent}` }} />
                      <span style={{ color: theme.text, fontSize:'11px', fontWeight:600 }}>{f?.emoji} {f?.label || id}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </SettingSection>

        {/* Manual Theme */}
        <SettingSection title="🎨 Theme" desc="Manual theme (when dynamic is off)" theme={theme}>
          <div style={{ display:'flex', gap:'8px', flexWrap:'wrap', marginTop:'8px', opacity: prefs.dynamicColorEnabled ? 0.4 : 1 }}>
            {Object.entries(themes).map(([key, t]) => (
              <button key={key} disabled={prefs.dynamicColorEnabled} onClick={() => updatePrefs({ theme: key })} className="hz-btn" style={{
                padding:'10px 16px', borderRadius:'12px', fontSize:'12px', fontWeight:600,
                background: t.bg, color: t.text,
                border: prefs.theme === key ? `2px solid ${t.accent}` : '2px solid transparent',
                cursor: prefs.dynamicColorEnabled ? 'not-allowed' : 'pointer',
              }}>{t.name}</button>
            ))}
          </div>
        </SettingSection>

        {/* Background */}
        <SettingSection title="🖼️ Background" theme={theme}>
          <div style={{ display:'flex', gap:'8px', flexWrap:'wrap', marginTop:'8px' }}>
            {Object.entries(bgImages).map(([key, img]) => (
              <button key={key} onClick={() => updatePrefs({ bgImage: key })} className="hz-btn" style={{
                padding:'10px 16px', borderRadius:'12px', fontSize:'12px',
                background: theme.card, color: theme.text,
                border: prefs.bgImage === key ? `2px solid ${theme.accent}` : `2px solid transparent`,
              }}>{img.name}</button>
            ))}
          </div>
        </SettingSection>

        {/* Voice Personality */}
        <SettingSection title="🗣️ Voice Personality" desc="Changes how your guide speaks to you" theme={theme}>
          <VoicePersonalityPicker theme={theme} prefs={prefs} updatePrefs={updatePrefs} />
        </SettingSection>

        {/* Auto Binaural Beats */}
        <SettingSection title="🔊 Auto Binaural Beats" desc="Neuroscience-backed brainwave entrainment during exercises" theme={theme}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginTop:'8px' }}>
            <span style={{ color: theme.text, fontSize:'13px', fontWeight:500 }}>Activate automatically</span>
            <ToggleSwitch isOn={prefs.autoBinaural} onToggle={() => updatePrefs({ autoBinaural: !prefs.autoBinaural })} theme={theme} />
          </div>
          {prefs.autoBinaural && (
            <div style={{ marginTop:'14px' }}>
              <p style={{ color: theme.textMuted, fontSize:'11px', marginBottom:'10px', lineHeight:1.5 }}>Frequencies are matched to each exercise type for optimal effect. Use headphones for binaural beats to work.</p>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'6px' }}>
                {[
                  { label: 'Breathing', freq: '4 Hz Delta', desc: 'Deep relaxation', color: '#4facfe' },
                  { label: 'Meditation', freq: '6 Hz Theta', desc: 'Meditative state', color: '#a78bfa' },
                  { label: 'Sleep', freq: '2 Hz Delta', desc: 'Sleep induction', color: '#6366f1' },
                  { label: 'Grounding', freq: '10 Hz Alpha', desc: 'Calm awareness', color: '#f59e0b' },
                  { label: 'Focus', freq: '20 Hz Beta', desc: 'Concentration', color: '#f97316' },
                  { label: 'Crisis', freq: '4 Hz Delta', desc: 'Immediate calm', color: '#ef4444' },
                ].map((b, i) => (
                  <div key={i} style={{
                    padding:'8px 10px', borderRadius:'10px',
                    background: `${b.color}10`, border:`1px solid ${b.color}18`,
                    display:'flex', flexDirection:'column', gap:'2px',
                  }}>
                    <span style={{ color: b.color, fontSize:'11px', fontWeight:700 }}>{b.label}</span>
                    <span style={{ color: theme.text, fontSize:'10px', fontWeight:600 }}>{b.freq}</span>
                    <span style={{ color: theme.textMuted, fontSize:'9px' }}>{b.desc}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </SettingSection>

        {/* Reset */}
        <div style={{ marginTop:'32px', paddingTop:'20px', borderTop:'1px solid rgba(255,255,255,0.06)' }}>
          <button onClick={() => { if (window.confirm('Reset all data?')) { localStorage.removeItem('helpzone_prefs'); window.location.reload(); }}}
            className="hz-btn" style={{
              padding:'12px 20px', borderRadius:'12px', border:'none', fontSize:'13px', fontWeight:600,
              background:'rgba(239,68,68,0.12)', color:'#ef4444',
            }}>🗑️ Reset all data</button>
        </div>
      </div>
    </div>
  );
};

const SettingSection = ({ title, desc, theme, children }) => (
  <div style={{
    marginBottom: '20px', padding: '16px 18px', borderRadius: '16px',
    background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)',
  }}>
    <h3 style={{ color: theme.text, fontSize: '14px', fontWeight: 700, margin: '0 0 2px' }}>{title}</h3>
    {desc && <p style={{ color: theme.textMuted, fontSize: '12px', margin: 0 }}>{desc}</p>}
    {children}
  </div>
);

const ToggleSwitch = ({ isOn, onToggle, theme }) => (
  <button onClick={onToggle} className="hz-btn" style={{
    width:'48px', height:'26px', borderRadius:'13px', border:'none', padding:0,
    background: isOn ? theme.accent : 'rgba(255,255,255,0.15)', position:'relative',
  }}>
    <div style={{
      position:'absolute', top:'3px',
      left: isOn ? '25px' : '3px',
      width:'20px', height:'20px', borderRadius:'50%', background:'white',
      transition:'left 0.3s cubic-bezier(0.4,0,0.2,1)',
      boxShadow:'0 1px 4px rgba(0,0,0,0.3)',
    }} />
  </button>
);

// ============================================================================
// VOICE PERSONALITY PICKER — Rich card-based selector with preview
// ============================================================================
const VoicePersonalityPicker = ({ theme, prefs, updatePrefs }) => {
  const [previewing, setPreviewing] = useState(null);
  const [showVoiceBrowser, setShowVoiceBrowser] = useState(false);
  const [availableVoices, setAvailableVoices] = useState([]);
  const [previewingVoiceId, setPreviewingVoiceId] = useState(null);
  const currentPersonality = getPersonality(prefs);

  // Load available system voices
  useEffect(() => {
    const loadVoices = () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        const voices = window.speechSynthesis.getVoices();
        setAvailableVoices(voices);
      }
    };
    loadVoices();
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
      return () => window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
    }
  }, []);

  const previewPersonality = (personalityId) => {
    cancelAllPreviews();
    const p = VOICE_PERSONALITIES[personalityId];
    if (!p) return;
    setPreviewing(personalityId);
    speakWithSettings({
      text: { therapist: "You're doing wonderfully. Take all the time you need.", coach: "Hey, you've got this! Let's crush it together!", guide: "Breathe in for four counts. Hold. Breathe out." }[personalityId] || 'Hello.',
      rate: Math.max(0.3, Math.min(2.0, p.rate + (prefs.speedAdjust || 0))),
      pitch: p.pitch,
      volume: p.volume,
      voiceName: prefs.selectedVoiceId,
      fallbackList: prefs.voiceGender === 'male' ? p.maleVoices : p.femaleVoices,
      onEnd: () => setPreviewing(null),
    });
  };

  const previewSpecificVoice = (voiceName) => {
    cancelAllPreviews();
    setPreviewingVoiceId(voiceName);
    speakWithSettings({
      text: "Hello, this is how I sound when guiding you through your sessions.",
      rate: Math.max(0.3, Math.min(2.0, currentPersonality.rate + (prefs.speedAdjust || 0))),
      pitch: currentPersonality.pitch,
      volume: currentPersonality.volume,
      voiceName: voiceName,
      fallbackList: [],
      onEnd: () => setPreviewingVoiceId(null),
    });
  };

  const speakWithSettings = ({ text, rate, pitch, volume, voiceName, fallbackList, onEnd }) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.rate = rate;
    utt.pitch = pitch;
    utt.volume = volume;
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      let voice = null;
      if (voiceName) voice = voices.find(v => v.name === voiceName);
      if (!voice && fallbackList) {
        for (const vn of fallbackList) {
          voice = voices.find(v => v.name.includes(vn));
          if (voice) break;
        }
      }
      if (!voice) voice = voices.find(v => v.lang.startsWith('en'));
      if (!voice) voice = voices[0];
      if (voice) utt.voice = voice;
    }
    utt.onend = onEnd;
    utt.onerror = onEnd;
    window.speechSynthesis.speak(utt);
  };

  const cancelAllPreviews = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel();
    setPreviewing(null);
    setPreviewingVoiceId(null);
  };

  // Categorize available voices
  const categorizeVoices = () => {
    const english = availableVoices.filter(v => v.lang.startsWith('en'));
    const other = availableVoices.filter(v => !v.lang.startsWith('en'));

    // Try to guess gender from common voice names
    const femaleNames = ['samantha','victoria','karen','moira','fiona','tessa','veena','allison','ava','emma','susan','linda','heather','zira','hazel','jenny','aria','sara','female','woman'];
    const maleNames = ['daniel','alex','fred','thomas','oliver','james','lee','ralph','rishi','aaron','david','mark','guy','male','man'];

    const isFemale = (v) => femaleNames.some(fn => v.name.toLowerCase().includes(fn));
    const isMale = (v) => maleNames.some(mn => v.name.toLowerCase().includes(mn));

    const femaleVoices = english.filter(v => isFemale(v));
    const maleVoices = english.filter(v => isMale(v));
    const unknownEn = english.filter(v => !isFemale(v) && !isMale(v));

    return { femaleVoices, maleVoices, unknownEn, other };
  };

  const { femaleVoices, maleVoices, unknownEn, other } = categorizeVoices();

  // Get the effective speed for display
  const effectiveRate = Math.max(0.3, Math.min(2.0, currentPersonality.rate + (prefs.speedAdjust || 0)));

  // Get speed label
  const getSpeedLabel = (rate) => {
    if (rate <= 0.55) return 'Very Slow';
    if (rate <= 0.72) return 'Slow';
    if (rate <= 0.88) return 'Relaxed';
    if (rate <= 1.02) return 'Natural';
    if (rate <= 1.15) return 'Brisk';
    if (rate <= 1.35) return 'Fast';
    return 'Very Fast';
  };

  // Find the display name for current voice
  const getCurrentVoiceName = () => {
    if (prefs.selectedVoiceId) {
      const v = availableVoices.find(v => v.name === prefs.selectedVoiceId);
      return v ? v.name : 'Custom Voice';
    }
    return 'Auto-selected';
  };

  return (
    <div style={{ marginTop: '12px' }}>
      {/* ── PERSONALITY CARDS ──────────────────── */}
      <div style={{ display: 'grid', gap: '10px', marginBottom: '18px' }}>
        {Object.values(VOICE_PERSONALITIES).map(p => {
          const isActive = prefs.voicePersonality === p.id;
          const isPlaying = previewing === p.id;
          return (
            <div key={p.id}
              onClick={() => { updatePrefs({ voicePersonality: p.id }); cancelAllPreviews(); }}
              className="hz-card-hover"
              style={{
                display: 'flex', alignItems: 'center', gap: '14px',
                padding: '16px', borderRadius: '16px', cursor: 'pointer',
                background: isActive ? `linear-gradient(135deg, ${p.color}20 0%, ${p.color}08 100%)` : 'rgba(255,255,255,0.03)',
                border: isActive ? `2px solid ${p.color}60` : '1px solid rgba(255,255,255,0.06)',
                transition: 'all 0.3s ease', position: 'relative', overflow: 'hidden',
              }}>
              {isActive && <div style={{ position:'absolute', inset:0, opacity:0.06, background:`radial-gradient(circle at 20% 50%, ${p.color}, transparent 70%)`, pointerEvents:'none' }} />}
              <div style={{
                width:'52px', height:'52px', borderRadius:'16px', flexShrink:0,
                background:`linear-gradient(135deg, ${p.color}35, ${p.color}15)`,
                border:`1.5px solid ${p.color}${isActive?'60':'30'}`,
                display:'flex', alignItems:'center', justifyContent:'center', fontSize:'24px',
                position:'relative', zIndex:1, boxShadow: isActive ? `0 4px 16px ${p.color}30` : 'none',
              }}>{p.emoji}</div>
              <div style={{ flex:1, position:'relative', zIndex:1 }}>
                <div style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'3px' }}>
                  <span style={{ color: theme.text, fontWeight:700, fontSize:'14px' }}>{p.name}</span>
                  {isActive && <span style={{ padding:'2px 8px', borderRadius:'8px', fontSize:'9px', fontWeight:700, background:`${p.color}30`, color:p.color, textTransform:'uppercase', letterSpacing:'0.5px' }}>Active</span>}
                </div>
                <p style={{ color: theme.textMuted, fontSize:'11px', margin:0, lineHeight:1.5 }}>{p.shortDesc}</p>
              </div>
              <button onClick={(e) => { e.stopPropagation(); if (isPlaying) cancelAllPreviews(); else previewPersonality(p.id); }} className="hz-btn" style={{
                width:'36px', height:'36px', borderRadius:'12px', border:'none',
                background: isPlaying ? p.color : 'rgba(255,255,255,0.08)',
                color: isPlaying ? '#fff' : theme.textMuted,
                display:'flex', alignItems:'center', justifyContent:'center', fontSize:'14px',
                flexShrink:0, position:'relative', zIndex:2,
                boxShadow: isPlaying ? `0 0 16px ${p.color}50` : 'none',
              }}>{isPlaying ? '⏹' : '▶'}</button>
            </div>
          );
        })}
      </div>

      {/* ── SPEED CONTROL ──────────────────────── */}
      <div style={{
        padding: '16px 18px', borderRadius: '16px', marginBottom: '14px',
        background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '16px' }}>⏱️</span>
            <span style={{ color: theme.text, fontSize: '13px', fontWeight: 700 }}>Speaking Speed</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{
              padding: '3px 10px', borderRadius: '8px', fontSize: '12px', fontWeight: 800,
              background: `${currentPersonality.color}20`, color: currentPersonality.color,
            }}>{effectiveRate.toFixed(2)}x</span>
            <span style={{ color: theme.textMuted, fontSize: '11px' }}>{getSpeedLabel(effectiveRate)}</span>
          </div>
        </div>

        {/* Visual speed slider with labels */}
        <div style={{ position: 'relative', marginBottom: '8px' }}>
          <input
            type="range" min="-0.35" max="0.55" step="0.05"
            value={prefs.speedAdjust || 0}
            onChange={e => updatePrefs({ speedAdjust: parseFloat(e.target.value) })}
            style={{ width: '100%', accentColor: currentPersonality.color, height: '6px' }}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ color: theme.textMuted, fontSize: '10px' }}>🐢 Slower</span>
          <button onClick={() => updatePrefs({ speedAdjust: 0 })} className="hz-btn" style={{
            padding: '3px 10px', borderRadius: '8px', border: 'none', fontSize: '10px', fontWeight: 600,
            background: (prefs.speedAdjust || 0) === 0 ? `${theme.accent}20` : 'rgba(255,255,255,0.06)',
            color: (prefs.speedAdjust || 0) === 0 ? theme.accent : theme.textMuted,
          }}>Reset</button>
          <span style={{ color: theme.textMuted, fontSize: '10px' }}>🐇 Faster</span>
        </div>

        {/* Quick speed presets */}
        <div style={{ display: 'flex', gap: '6px', marginTop: '12px' }}>
          {[
            { label: 'Very Slow', val: -0.3, icon: '🧘' },
            { label: 'Relaxed', val: -0.1, icon: '🌿' },
            { label: 'Default', val: 0, icon: '✨' },
            { label: 'Brisk', val: 0.15, icon: '💨' },
            { label: 'Fast', val: 0.35, icon: '⚡' },
          ].map(preset => {
            const isActive = Math.abs((prefs.speedAdjust || 0) - preset.val) < 0.03;
            return (
              <button key={preset.val} onClick={() => updatePrefs({ speedAdjust: preset.val })} className="hz-btn" style={{
                flex: 1, padding: '8px 4px', borderRadius: '10px', border: 'none',
                fontSize: '9px', fontWeight: 600, textAlign: 'center',
                background: isActive ? `${currentPersonality.color}25` : 'rgba(255,255,255,0.04)',
                color: isActive ? currentPersonality.color : theme.textMuted,
                border: isActive ? `1.5px solid ${currentPersonality.color}40` : '1.5px solid transparent',
              }}>
                <div style={{ fontSize: '14px', marginBottom: '2px' }}>{preset.icon}</div>
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── VOICE SELECTOR ─────────────────────── */}
      <div style={{
        padding: '16px 18px', borderRadius: '16px', marginBottom: '14px',
        background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '16px' }}>🎤</span>
            <span style={{ color: theme.text, fontSize: '13px', fontWeight: 700 }}>Voice</span>
          </div>
          <span style={{ color: theme.textMuted, fontSize: '11px' }}>{getCurrentVoiceName()}</span>
        </div>

        {/* Gender Toggle */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
          {[
            { id: 'female', label: 'Female', icon: '👩' },
            { id: 'male', label: 'Male', icon: '👨' },
          ].map(g => (
            <button key={g.id} onClick={() => updatePrefs({ voiceGender: g.id, selectedVoiceId: null })} className="hz-btn" style={{
              flex: 1, padding: '11px', borderRadius: '12px', fontSize: '13px', fontWeight: 600,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
              background: prefs.voiceGender === g.id ? `${theme.accent}20` : theme.card,
              border: prefs.voiceGender === g.id ? `2px solid ${theme.accent}` : '2px solid transparent',
              color: theme.text,
            }}>{g.icon} {g.label}</button>
          ))}
        </div>

        {/* Open voice browser */}
        <button onClick={() => setShowVoiceBrowser(!showVoiceBrowser)} className="hz-btn" style={{
          width: '100%', padding: '10px', borderRadius: '12px',
          background: showVoiceBrowser ? `${theme.accent}15` : 'rgba(255,255,255,0.04)',
          border: showVoiceBrowser ? `1px solid ${theme.accent}30` : '1px solid rgba(255,255,255,0.06)',
          color: showVoiceBrowser ? theme.accent : theme.textMuted,
          fontSize: '12px', fontWeight: 600,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
        }}>
          🎙️ {showVoiceBrowser ? 'Hide' : 'Browse'} all {availableVoices.length} available voices {showVoiceBrowser ? '▲' : '▼'}
        </button>

        {/* Voice Browser Panel */}
        {showVoiceBrowser && (
          <div style={{ marginTop: '12px', animation: 'hz-slideUp 0.3s ease' }}>
            {/* Auto-select option */}
            <button onClick={() => { updatePrefs({ selectedVoiceId: null }); cancelAllPreviews(); }} className="hz-btn" style={{
              width: '100%', padding: '12px 14px', borderRadius: '12px', marginBottom: '12px',
              display: 'flex', alignItems: 'center', gap: '10px',
              background: !prefs.selectedVoiceId ? `${theme.accent}15` : 'rgba(255,255,255,0.03)',
              border: !prefs.selectedVoiceId ? `1.5px solid ${theme.accent}40` : '1px solid rgba(255,255,255,0.06)',
              color: theme.text, textAlign: 'left',
            }}>
              <span style={{ fontSize: '18px' }}>✨</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: '13px' }}>Auto-select</div>
                <div style={{ color: theme.textMuted, fontSize: '10px' }}>Best voice for your personality & gender</div>
              </div>
              {!prefs.selectedVoiceId && <span style={{ color: theme.accent, fontSize: '14px' }}>✓</span>}
            </button>

            {/* Female voices */}
            {femaleVoices.length > 0 && (
              <VoiceCategorySection
                title="Female Voices" icon="👩" voices={femaleVoices}
                theme={theme} prefs={prefs} updatePrefs={updatePrefs}
                previewingVoiceId={previewingVoiceId}
                onPreview={previewSpecificVoice} onCancel={cancelAllPreviews}
              />
            )}

            {/* Male voices */}
            {maleVoices.length > 0 && (
              <VoiceCategorySection
                title="Male Voices" icon="👨" voices={maleVoices}
                theme={theme} prefs={prefs} updatePrefs={updatePrefs}
                previewingVoiceId={previewingVoiceId}
                onPreview={previewSpecificVoice} onCancel={cancelAllPreviews}
              />
            )}

            {/* Other English voices */}
            {unknownEn.length > 0 && (
              <VoiceCategorySection
                title="Other English" icon="🌐" voices={unknownEn}
                theme={theme} prefs={prefs} updatePrefs={updatePrefs}
                previewingVoiceId={previewingVoiceId}
                onPreview={previewSpecificVoice} onCancel={cancelAllPreviews}
              />
            )}

            {/* Non-English voices */}
            {other.length > 0 && (
              <VoiceCategorySection
                title="Other Languages" icon="🗺️" voices={other}
                theme={theme} prefs={prefs} updatePrefs={updatePrefs}
                previewingVoiceId={previewingVoiceId}
                onPreview={previewSpecificVoice} onCancel={cancelAllPreviews}
                collapsed
              />
            )}
          </div>
        )}
      </div>

      {/* ── PERSONALITY DETAIL ─────────────────── */}
      <div style={{
        padding: '14px 16px', borderRadius: '14px',
        background: `${currentPersonality.color}08`, border: `1px solid ${currentPersonality.color}20`,
      }}>
        <div style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'8px' }}>
          <span style={{ fontSize:'16px' }}>{currentPersonality.emoji}</span>
          <span style={{ color: theme.text, fontSize:'13px', fontWeight:700 }}>What {currentPersonality.name} sounds like</span>
        </div>
        <p style={{ color: theme.textMuted, fontSize:'12px', margin:'0 0 10px', lineHeight:1.6, fontStyle:'italic' }}>
          "{currentPersonality.description}"
        </p>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'8px' }}>
          <div style={{ padding:'8px 10px', borderRadius:'10px', background:'rgba(255,255,255,0.04)' }}>
            <div style={{ color: theme.textMuted, fontSize:'10px', fontWeight:700, marginBottom:'3px', textTransform:'uppercase', letterSpacing:'0.3px' }}>Session Start</div>
            <div style={{ color: theme.text, fontSize:'11px', lineHeight:1.5 }}>"{currentPersonality.sessionStart.breathing}"</div>
          </div>
          <div style={{ padding:'8px 10px', borderRadius:'10px', background:'rgba(255,255,255,0.04)' }}>
            <div style={{ color: theme.textMuted, fontSize:'10px', fontWeight:700, marginBottom:'3px', textTransform:'uppercase', letterSpacing:'0.3px' }}>Session End</div>
            <div style={{ color: theme.text, fontSize:'11px', lineHeight:1.5 }}>"{currentPersonality.sessionEnd.breathing}"</div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// VOICE CATEGORY SECTION — Collapsible list of voices with preview
// ============================================================================
const VoiceCategorySection = ({ title, icon, voices, theme, prefs, updatePrefs, previewingVoiceId, onPreview, onCancel, collapsed: defaultCollapsed }) => {
  const [collapsed, setCollapsed] = useState(defaultCollapsed || false);
  const currentPersonality = getPersonality(prefs);

  return (
    <div style={{ marginBottom: '10px' }}>
      <button onClick={() => setCollapsed(!collapsed)} className="hz-btn" style={{
        width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '8px 12px', borderRadius: '10px', border: 'none',
        background: 'rgba(255,255,255,0.04)', color: theme.textMuted,
        fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px',
      }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>{icon} {title} ({voices.length})</span>
        <span>{collapsed ? '▼' : '▲'}</span>
      </button>

      {!collapsed && (
        <div style={{ display: 'grid', gap: '4px', marginTop: '6px', maxHeight: '240px', overflowY: 'auto' }}>
          {voices.map(v => {
            const isSelected = prefs.selectedVoiceId === v.name;
            const isPlaying = previewingVoiceId === v.name;

            return (
              <div key={v.name}
                onClick={() => { updatePrefs({ selectedVoiceId: v.name }); onCancel(); }}
                style={{
                  display: 'flex', alignItems: 'center', gap: '10px',
                  padding: '10px 12px', borderRadius: '10px', cursor: 'pointer',
                  background: isSelected ? `${currentPersonality.color}12` : 'transparent',
                  border: isSelected ? `1.5px solid ${currentPersonality.color}35` : '1.5px solid transparent',
                  transition: 'all 0.2s ease',
                }}>
                {/* Voice info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    color: isSelected ? theme.text : theme.textMuted, fontSize: '12px', fontWeight: isSelected ? 700 : 500,
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  }}>{v.name}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                    <span style={{
                      padding: '1px 6px', borderRadius: '4px', fontSize: '9px', fontWeight: 600,
                      background: 'rgba(255,255,255,0.06)', color: theme.textMuted,
                    }}>{v.lang}</span>
                    {v.localService && <span style={{ fontSize: '9px', color: theme.textMuted }}>Local</span>}
                    {!v.localService && <span style={{ fontSize: '9px', color: theme.textMuted }}>Online</span>}
                  </div>
                </div>

                {/* Selected indicator */}
                {isSelected && (
                  <span style={{ color: currentPersonality.color, fontSize: '14px', flexShrink: 0 }}>✓</span>
                )}

                {/* Preview button */}
                <button onClick={(e) => {
                  e.stopPropagation();
                  if (isPlaying) onCancel();
                  else onPreview(v.name);
                }} className="hz-btn" style={{
                  width: '30px', height: '30px', borderRadius: '8px', border: 'none',
                  background: isPlaying ? currentPersonality.color : 'rgba(255,255,255,0.06)',
                  color: isPlaying ? '#fff' : theme.textMuted,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '11px', flexShrink: 0,
                  boxShadow: isPlaying ? `0 0 12px ${currentPersonality.color}40` : 'none',
                }}>
                  {isPlaying ? '⏹' : '▶'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// MODAL COMPONENTS
// ============================================================================
const modalS = {
  overlay: {
    position:'fixed', inset:0, background:'rgba(0,0,0,0.85)',
    backdropFilter:'blur(8px)', WebkitBackdropFilter:'blur(8px)',
    display:'flex', alignItems:'center', justifyContent:'center',
    zIndex:1000, padding:'20px', overflow:'auto', animation:'hz-fadeIn 0.3s ease',
  },
  container: {
    borderRadius:'24px', padding:'32px', maxWidth:'480px', width:'100%',
    maxHeight:'90vh', overflowY:'auto', position:'relative',
    border:'1px solid rgba(255,255,255,0.1)',
    boxShadow:'0 20px 60px rgba(0,0,0,0.5)',
    backdropFilter:'blur(20px)', WebkitBackdropFilter:'blur(20px)',
    animation:'hz-slideDown 0.4s cubic-bezier(0.4,0,0.2,1)',
  },
  closeBtn: {
    position:'absolute', top:'16px', right:'16px',
    background:'rgba(255,255,255,0.1)', border:'none', borderRadius:'50%',
    width:'36px', height:'36px', color:'white', fontSize:'20px',
    cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', zIndex:10,
  },
  startBtn: {
    color:'white', border:'none', borderRadius:'16px', padding:'16px 48px',
    fontSize:'16px', fontWeight:700, cursor:'pointer',
    boxShadow:'0 4px 16px rgba(0,0,0,0.2)',
  },
  stopBtn: {
    background:'rgba(255,255,255,0.12)', color:'white',
    border:'1px solid rgba(255,255,255,0.2)', borderRadius:'14px',
    padding:'12px 32px', fontSize:'14px', cursor:'pointer', fontWeight:600,
  },
  doneBtn: {
    color:'white', border:'none', borderRadius:'16px', padding:'14px 40px',
    fontSize:'15px', fontWeight:700, cursor:'pointer',
    boxShadow:'0 4px 16px rgba(0,0,0,0.2)',
  },
};

const MoodBeforeModal = ({ onSelect, onSkip, theme }) => (
  <div style={modalS.overlay}>
    <div style={{...modalS.container, background: `linear-gradient(180deg, ${theme.card} 0%, ${theme.bg} 100%)`}}>
      <h2 style={{ color: theme.text, textAlign:'center', margin:'0 0 8px', fontSize:'20px', fontFamily:"'Playfair Display', serif" }}>How are you feeling?</h2>
      <p style={{ color: theme.textMuted, textAlign:'center', marginBottom:'24px', fontSize:'13px' }}>A quick check-in, just for you</p>
      <div style={{ display:'flex', justifyContent:'center', gap:'10px', marginBottom:'24px' }}>
        {moodEmojis.map(m => (
          <button key={m.value} onClick={() => onSelect(m.value)} className="hz-btn" style={{
            display:'flex', flexDirection:'column', alignItems:'center', gap:'4px',
            padding:'14px 16px', background: theme.card, border:'1px solid rgba(255,255,255,0.06)',
            borderRadius:'14px', color: theme.text,
          }}>
            <span style={{ fontSize:'30px' }}>{m.emoji}</span>
            <span style={{ color: theme.textMuted, fontSize:'10px', fontWeight:600 }}>{m.label}</span>
          </button>
        ))}
      </div>
      <button onClick={onSkip} className="hz-btn" style={{
        ...modalS.stopBtn, width:'100%', textAlign:'center',
      }}>Skip & start</button>
    </div>
  </div>
);

const MoodAfterModal = ({ onSelect, theme }) => (
  <div style={modalS.overlay}>
    <div style={{...modalS.container, background: `linear-gradient(180deg, ${theme.card} 0%, ${theme.bg} 100%)`}}>
      <h2 style={{ color: theme.text, textAlign:'center', margin:'0 0 8px', fontSize:'20px', fontFamily:"'Playfair Display', serif" }}>How do you feel now? 🌱</h2>
      <p style={{ color: theme.textMuted, textAlign:'center', marginBottom:'24px', fontSize:'13px' }}>Even a small shift matters</p>
      <div style={{ display:'flex', justifyContent:'center', gap:'10px' }}>
        {moodEmojis.map(m => (
          <button key={m.value} onClick={() => onSelect(m.value)} className="hz-btn" style={{
            display:'flex', flexDirection:'column', alignItems:'center', gap:'4px',
            padding:'14px 16px', background: theme.card, border:'1px solid rgba(255,255,255,0.06)',
            borderRadius:'14px', color: theme.text,
          }}>
            <span style={{ fontSize:'30px' }}>{m.emoji}</span>
            <span style={{ color: theme.textMuted, fontSize:'10px', fontWeight:600 }}>{m.label}</span>
          </button>
        ))}
      </div>
    </div>
  </div>
);

// ============================================================================
// REVIEW COMPONENTS
// ============================================================================
const HalfStarRating = ({ rating, onRate }) => {
  const [hovered, setHovered] = useState(null);
  const display = hovered !== null ? hovered : rating;
  return (
    <div style={{ display:'flex', gap:'6px', justifyContent:'center', marginBottom:'8px' }}>
      {[0,1,2,3,4].map(i => {
        const fill = display >= i + 1 ? 'full' : display >= i + 0.5 ? 'half' : 'empty';
        return (
          <div key={i} style={{ position:'relative', width:'36px', height:'36px', cursor:'pointer' }} onMouseLeave={() => setHovered(null)}>
            <div style={{ position:'absolute', left:0, top:0, width:'50%', height:'100%', zIndex:2 }} onMouseEnter={() => setHovered(i+0.5)} onClick={() => onRate(i+0.5)} />
            <div style={{ position:'absolute', right:0, top:0, width:'50%', height:'100%', zIndex:2 }} onMouseEnter={() => setHovered(i+1)} onClick={() => onRate(i+1)} />
            <svg viewBox="0 0 24 24" width="36" height="36" style={{ position:'absolute', top:0, left:0 }}>
              <defs>
                <linearGradient id={`sg${i}`} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="50%" stopColor="#f59e0b" />
                  <stop offset="50%" stopColor="rgba(255,255,255,0.15)" />
                </linearGradient>
              </defs>
              <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"
                fill={fill === 'empty' ? 'rgba(255,255,255,0.15)' : fill === 'full' ? '#f59e0b' : `url(#sg${i})`}
                stroke={fill === 'empty' ? 'rgba(255,255,255,0.2)' : '#f59e0b'} strokeWidth="1"
                style={{ filter: fill !== 'empty' ? 'drop-shadow(0 0 4px rgba(245,158,11,0.5))' : 'none' }} />
            </svg>
          </div>
        );
      })}
    </div>
  );
};

const ReviewModal = ({ techniqueId, onDone, theme, username }) => {
  const { addReview } = usePrefs();
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const tech = allTechniques.find(t => t.id === techniqueId);

  const handleSubmit = async () => {
    if (rating === 0) return;
    setSubmitting(true);
    const review = { username: username || 'Anonymous', techniqueId, techniqueName: tech?.name || techniqueId, techniqueIcon: tech?.icon || '🧘', rating, feedback: feedback.trim(), timestamp: Date.now() };
    addReview(review);
    try { await fetch('/api/helpzone/review', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(review) }); } catch {}
    setSubmitting(false);
    setSubmitted(true);
    setTimeout(() => onDone(), 1200);
  };

  if (submitted) {
    return (
      <div style={modalS.overlay}>
        <div style={{...modalS.container, background: `linear-gradient(180deg, ${theme.card} 0%, ${theme.bg} 100%)`, textAlign:'center', padding:'48px 32px'}}>
          <span style={{ fontSize:'56px', display:'block', marginBottom:'12px' }}>🙏</span>
          <h3 style={{ color:'#10b981', margin:'0 0 8px', fontSize:'22px' }}>Thank you!</h3>
          <p style={{ color: theme.textMuted, margin:0 }}>Your feedback helps everyone</p>
        </div>
      </div>
    );
  }

  return (
    <div style={modalS.overlay}>
      <div style={{...modalS.container, background: `linear-gradient(180deg, ${theme.card} 0%, ${theme.bg} 100%)`}}>
        <div style={{ textAlign:'center', marginBottom:'24px' }}>
          <span style={{ fontSize:'44px', display:'block', marginBottom:'8px' }}>{tech?.icon || '🧘'}</span>
          <h2 style={{ color: theme.text, margin:'0 0 4px', fontSize:'18px', fontFamily:"'Playfair Display', serif" }}>How was {tech?.name}?</h2>
          <p style={{ color: theme.textMuted, margin:0, fontSize:'12px' }}>Your rating helps others</p>
        </div>
        <HalfStarRating rating={rating} onRate={setRating} />
        <p style={{ textAlign:'center', color: rating > 0 ? '#f59e0b' : theme.textMuted, fontSize:'12px', fontWeight: rating > 0 ? 600 : 400, marginBottom:'20px' }}>
          {rating === 0 ? 'Tap a star' : rating <= 1 ? 'Not helpful' : rating <= 2 ? 'Slightly helpful' : rating <= 3 ? 'Okay' : rating <= 4 ? 'Very helpful' : 'Amazing!'}
        </p>
        <textarea value={feedback} onChange={e => setFeedback(e.target.value)} placeholder="Share your thoughts (optional)" maxLength={400} rows={3}
          style={{
            width:'100%', padding:'12px 14px', borderRadius:'12px', marginBottom:'20px',
            border:`1.5px solid ${feedback ? theme.accent+'60' : 'rgba(255,255,255,0.1)'}`,
            background:'rgba(255,255,255,0.04)', color: theme.text, fontSize:'14px',
            lineHeight:1.6, resize:'none', outline:'none', fontFamily:'inherit',
          }} />
        <div style={{ display:'flex', flexDirection:'column', gap:'10px' }}>
          <button onClick={handleSubmit} disabled={rating === 0 || submitting} className="hz-btn" style={{
            ...modalS.startBtn, width:'100%',
            background: rating > 0 ? `linear-gradient(135deg, ${theme.accent}, ${theme.accent}cc)` : 'rgba(255,255,255,0.08)',
            opacity: rating === 0 ? 0.5 : 1, cursor: rating === 0 ? 'not-allowed' : 'pointer',
          }}>{submitting ? 'Submitting...' : '⭐ Submit'}</button>
          <button onClick={onDone} className="hz-btn" style={{ ...modalS.stopBtn, width:'100%', textAlign:'center' }}>Skip</button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// AMBIENT MIXER
// ============================================================================
const AmbientMixer = ({ onClose, theme }) => {
  const ambient = useAmbient();
  const ambientOpts = [{ id:'rain', name:'Rain', icon:'🌧️' }, { id:'ocean', name:'Ocean', icon:'🌊' }, { id:'forest', name:'Forest', icon:'🌲' }, { id:'white', name:'White', icon:'📻' }];
  const binauralOpts = [{ freq:4, name:'Delta' }, { freq:8, name:'Theta' }, { freq:12, name:'Alpha' }, { freq:20, name:'Beta' }];
  const healingOpts = [{ freq:432, name:'432Hz' }, { freq:528, name:'528Hz' }, { freq:396, name:'396Hz' }, { freq:741, name:'741Hz' }];

  return (
    <div style={modalS.overlay}>
      <div style={{...modalS.container, background: `linear-gradient(180deg, ${theme.card} 0%, ${theme.bg} 100%)`, maxWidth:'420px'}}>
        <button onClick={onClose} style={modalS.closeBtn}>✕</button>
        <h2 style={{ color: theme.text, textAlign:'center', margin:'0 0 24px', fontSize:'18px', fontFamily:"'Playfair Display', serif" }}>🎵 Ambient Mixer</h2>

        <MixerSection title="Background Sounds" theme={theme}>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(4, 1fr)', gap:'8px' }}>
            {ambientOpts.map(o => (
              <button key={o.id} onClick={() => ambient.activeAmbient === o.id ? ambient.stopAmbient() : ambient.startAmbient(o.id)} className="hz-btn" style={{
                display:'flex', flexDirection:'column', alignItems:'center', gap:'4px', padding:'12px 8px', borderRadius:'12px', border:'none',
                background: ambient.activeAmbient === o.id ? theme.accent : theme.card, color: theme.text, fontSize:'11px', fontWeight:600,
              }}>
                <span style={{ fontSize:'22px' }}>{o.icon}</span><span>{o.name}</span>
              </button>
            ))}
          </div>
          {ambient.activeAmbient && (
            <div style={{ marginTop:'12px' }}>
              <span style={{ color: theme.textMuted, fontSize:'11px' }}>Volume: {ambient.ambientVolume}%</span>
              <input type="range" min="0" max="100" value={ambient.ambientVolume} onChange={e => ambient.setAmbientVolume(parseInt(e.target.value))} style={{ width:'100%', accentColor: theme.accent }} />
            </div>
          )}
        </MixerSection>

        <MixerSection title="🧠 Binaural Beats" theme={theme}>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(4, 1fr)', gap:'8px' }}>
            {binauralOpts.map(o => (
              <button key={o.freq} onClick={() => {
                if (ambient.binauralEnabled && ambient.binauralFreq === o.freq) ambient.stopBinaural();
                else { ambient.stopBinaural(); ambient.setBinauralFreq(o.freq); setTimeout(() => ambient.startBinaural(), 50); }
              }} className="hz-btn" style={{
                padding:'10px 8px', borderRadius:'12px', border:'none', fontSize:'11px', fontWeight:600, textAlign:'center',
                background: ambient.binauralEnabled && ambient.binauralFreq === o.freq ? '#8b5cf6' : theme.card, color: theme.text,
              }}>{o.freq}Hz<br/>{o.name}</button>
            ))}
          </div>
        </MixerSection>

        <MixerSection title="✨ Healing Frequencies" theme={theme}>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(4, 1fr)', gap:'8px' }}>
            {healingOpts.map(o => (
              <button key={o.freq} onClick={() => {
                if (ambient.healingEnabled && ambient.healingFreq === o.freq) ambient.stopHealing();
                else { ambient.stopHealing(); ambient.setHealingFreq(o.freq); setTimeout(() => ambient.startHealing(), 50); }
              }} className="hz-btn" style={{
                padding:'10px 8px', borderRadius:'12px', border:'none', fontSize:'11px', fontWeight:600,
                background: ambient.healingEnabled && ambient.healingFreq === o.freq ? '#10b981' : theme.card, color: theme.text,
              }}>{o.name}</button>
            ))}
          </div>
        </MixerSection>

        <button onClick={() => { ambient.stopAmbient(); ambient.stopBinaural(); ambient.stopHealing(); }} className="hz-btn" style={{
          ...modalS.stopBtn, width:'100%', textAlign:'center', marginTop:'8px',
        }}>Stop All</button>
      </div>
    </div>
  );
};

const MixerSection = ({ title, theme, children }) => (
  <div style={{
    background:'rgba(255,255,255,0.03)', borderRadius:'14px', padding:'14px 16px',
    marginBottom:'12px', border:'1px solid rgba(255,255,255,0.06)',
  }}>
    <h4 style={{ color: theme.textMuted, fontSize:'12px', fontWeight:700, margin:'0 0 10px', textTransform:'uppercase', letterSpacing:'0.5px' }}>{title}</h4>
    {children}
  </div>
);

// ============================================================================
// CALM WRAPPER — Immersive full-screen for exercises
// ============================================================================
const CalmWrapper = ({ children, theme, color }) => {
  const { animSpeed } = useCalmMode();
  const speeds = ANIM_SPEEDS[animSpeed] || ANIM_SPEEDS.slow;
  const orbColor = color || theme.accent;

  return (
    <div style={{
      position:'fixed', inset:0, zIndex:2000,
      display:'flex', alignItems:'center', justifyContent:'center',
      background: theme.bg, overflow:'hidden',
      animation:'hz-fadeIn 0.5s ease',
    }}>
      <div style={{ position:'absolute', inset:0, background: theme.bgGradient, opacity:0.8 }} />
      <div style={{ position:'absolute', width:'90vmin', height:'90vmin', borderRadius:'50%', border:`1px solid ${orbColor}12`, animation:`hz-ring ${speeds.ring1} ease-in-out infinite`, pointerEvents:'none' }} />
      <div style={{ position:'absolute', width:'70vmin', height:'70vmin', borderRadius:'50%', border:`1px solid ${orbColor}18`, animation:`hz-ring ${speeds.ring2} ease-in-out infinite reverse`, pointerEvents:'none' }} />
      <div style={{ position:'absolute', width:'54vmin', height:'54vmin', borderRadius:'50%', background:`radial-gradient(circle, ${orbColor}28 0%, ${orbColor}10 45%, transparent 70%)`, animation:`hz-breathe ${speeds.orb} ease-in-out infinite`, pointerEvents:'none' }} />
      <div style={{ position:'absolute', width:'14px', height:'14px', borderRadius:'50%', background: orbColor, opacity:0.55, animation:`hz-dot ${speeds.orb} ease-in-out infinite`, pointerEvents:'none', boxShadow:`0 0 18px ${orbColor}` }} />
      <div style={{ position:'relative', zIndex:2, width:'100%', maxWidth:'520px', padding:'0 20px', maxHeight:'92vh', overflowY:'auto' }}>
        {children}
      </div>
    </div>
  );
};

const ExerciseShell = ({ children, theme, color, extraContainerStyle }) => {
  const { calmMode } = useCalmMode();
  const safeColor = color || theme.accent;

  if (calmMode) {
    return (
      <CalmWrapper theme={theme} color={safeColor}>
        <div style={{
          borderRadius:'28px', padding:'32px',
          background: `linear-gradient(170deg, ${safeColor}16 0%, rgba(0,0,0,0.55) 100%)`,
          backdropFilter:'blur(48px)', WebkitBackdropFilter:'blur(48px)',
          border:`1px solid ${safeColor}28`,
          boxShadow:`0 12px 60px rgba(0,0,0,0.55), 0 0 80px ${safeColor}12`,
          position:'relative', overflow:'hidden', ...extraContainerStyle,
        }}>{children}</div>
      </CalmWrapper>
    );
  }

  return (
    <div style={modalS.overlay}>
      <div style={{
        ...modalS.container,
        background: `linear-gradient(180deg, ${safeColor}20 0%, ${theme.bg} 100%)`,
        position:'relative', overflow:'hidden', ...extraContainerStyle,
      }}>{children}</div>
    </div>
  );
};

// ============================================================================
// EXERCISE COMPONENTS — FULLY REBUILT (all 32 exercises fixed)
// ============================================================================

// Shared pre-exercise instruction card
const InstructionCard = ({ title, icon, instructions, color, theme, onBegin }) => (
  <div style={{ textAlign:'center', position:'relative' }}>
    <span style={{ fontSize:'56px', display:'block', marginBottom:'12px' }}>{icon}</span>
    <h2 style={{ color: theme.text, margin:'0 0 8px', fontFamily:"'Playfair Display', serif", fontSize:'22px' }}>{title}</h2>
    <div style={{ padding:'16px 20px', borderRadius:'16px', background: 'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', marginBottom:'24px', textAlign:'left' }}>
      {instructions.map((inst, i) => (
        <p key={i} style={{ color: theme.textMuted, fontSize:'14px', lineHeight:1.7, margin: i < instructions.length - 1 ? '0 0 10px' : 0, display:'flex', gap:'8px', alignItems:'flex-start' }}>
          <span style={{ color, fontWeight:700, flexShrink:0 }}>•</span>
          <span>{inst}</span>
        </p>
      ))}
    </div>
    <button onClick={onBegin} className="hz-btn" style={{ padding:'14px 40px', borderRadius:'16px', fontSize:'15px', fontWeight:700, background:`linear-gradient(135deg, ${color}, ${color}cc)`, border:'none', color:'#fff', boxShadow:`0 4px 20px ${color}35` }}>Begin</button>
  </div>
);

// ── BREATHING EXERCISE — with pause, continuous animation, instructions ──
const BreathingExercise = ({ type, onClose, theme }) => {
  const [status, setStatus] = useState('instruction'); // instruction | ready | active | paused | complete
  const [voiceOn, setVoiceOn] = useState(true);
  const [phase, setPhase] = useState(null);
  const [count, setCount] = useState(0);
  const [cycle, setCycle] = useState(1);
  const phaseRef = useRef(0); const countRef = useRef(0); const cycleRef = useRef(1);
  const intervalRef = useRef(null);
  const { speak, stop: stopSpeech, personality } = useSpeech();
  const { playTone, playChime } = useAudio();
  const { prefs } = usePrefs();
  const bgImg = bgImages[prefs.bgImage];

  // Auto-binaural: starts when active, stops when not
  useAutoBinaural(type, status === 'active');

  const exercises = {
    'box-breathing': { name:'Box Breathing', desc:'Navy SEAL technique', instructions:['Sit comfortably with feet flat on the floor','Breathe only through your nose','Each phase lasts 4 seconds — just follow the circle'], phases: [
      { name:'inhale', dur:4, text:'Breathe In', voice:'Breathe in', color:'#4facfe' },
      { name:'hold1', dur:4, text:'Hold', voice:'Hold', color:'#43e97b' },
      { name:'exhale', dur:4, text:'Breathe Out', voice:'Breathe out', color:'#fa709a' },
      { name:'hold2', dur:4, text:'Hold', voice:'Hold', color:'#fee140' }
    ], cycles:4 },
    '478-breathing': { name:'4-7-8 Relaxation', desc:'Deep sleep technique', instructions:['Place tongue tip behind upper front teeth','Breathe in through nose, out through mouth','The long exhale activates your parasympathetic system'], phases: [
      { name:'inhale', dur:4, text:'Breathe In', voice:'Breathe in through your nose', color:'#667eea' },
      { name:'hold', dur:7, text:'Hold', voice:'Hold gently', color:'#a78bfa' },
      { name:'exhale', dur:8, text:'Breathe Out', voice:'Exhale slowly through your mouth', color:'#f472b6' }
    ], cycles:4 },
    'physiological-sigh': { name:'Physiological Sigh', desc:'Stanford fastest calm', instructions:['This is the fastest way to reduce stress — under 60 seconds','Double inhale through nose, then one long exhale through mouth','The second sip is key — it reinflates collapsed air sacs'], phases: [
      { name:'inhale1', dur:2, text:'Inhale', voice:'Inhale through your nose', color:'#43e97b' },
      { name:'inhale2', dur:1, text:'Sip More', voice:'One more sip', color:'#22c55e' },
      { name:'exhale', dur:6, text:'Long Exhale', voice:'Slow exhale through mouth', color:'#06b6d4' }
    ], cycles:6 },
    'coherent-breathing': { name:'Coherent Breathing', desc:'Heart-brain coherence', instructions:['Breathe at exactly 5 breaths per minute','This synchronizes your heart rate with your breath','Keep your breathing smooth and continuous'], phases: [
      { name:'inhale', dur:6, text:'Breathe In', voice:'Breathe in', color:'#ec4899' },
      { name:'exhale', dur:6, text:'Breathe Out', voice:'Breathe out', color:'#8b5cf6' }
    ], cycles:5 }
  };

  const ex = exercises[type];
  const update = useCallback(() => { setPhase(ex.phases[phaseRef.current]); setCount(countRef.current); setCycle(cycleRef.current); }, [ex.phases]);
  const startPhrase = getSessionPhrase(personality, 'breathing', 'start');
  const endPhrase = getSessionPhrase(personality, 'breathing', 'end');

  const start = useCallback(() => { phaseRef.current=0; cycleRef.current=1; countRef.current=ex.phases[0].dur; setStatus('active'); update(); if (voiceOn) speak(startPhrase + ' ' + ex.phases[0].voice); playTone(523,0.2); }, [ex.phases, playTone, update, voiceOn, speak, startPhrase]);
  const stop = useCallback(() => { if (intervalRef.current) clearInterval(intervalRef.current); stopSpeech(); setStatus('instruction'); }, [stopSpeech]);
  const pause = () => { if (intervalRef.current) clearInterval(intervalRef.current); setStatus('paused'); };
  const resume = () => { setStatus('active'); };

  useEffect(() => {
    if (status !== 'active') { if (intervalRef.current) clearInterval(intervalRef.current); return; }
    intervalRef.current = setInterval(() => {
      countRef.current -= 1;
      if (countRef.current <= 0) {
        const next = phaseRef.current + 1;
        if (next >= ex.phases.length) {
          if (cycleRef.current >= ex.cycles) { clearInterval(intervalRef.current); setStatus('complete'); playChime(); if (voiceOn) setTimeout(() => speak(endPhrase), 500); return; }
          cycleRef.current += 1; phaseRef.current = 0; countRef.current = ex.phases[0].dur;
          if (voiceOn) speak(ex.phases[0].voice); playTone(523, 0.2);
          if (navigator.vibrate) navigator.vibrate(30);
        } else {
          phaseRef.current = next; countRef.current = ex.phases[next].dur;
          if (voiceOn) speak(ex.phases[next].voice); playTone(440, 0.15);
          if (navigator.vibrate) navigator.vibrate(30);
        }
      }
      update();
    }, 1000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [status, ex, playTone, playChime, update, voiceOn, speak, endPhrase]);

  const cur = phase || ex.phases[0];
  // Continuous animation: use CSS transition matching the FULL phase duration
  const targetScale = status !== 'active' ? 1 : cur.name.includes('inhale') ? 1.35 : cur.name === 'exhale' ? 0.7 : 1;
  const animDuration = status === 'active' ? `${cur.dur}s` : '0.5s';
  const totalPhaseTime = ex.phases.reduce((s, p) => s + p.dur, 0);
  const progress = status === 'active' ? (((cycleRef.current - 1) * totalPhaseTime + ex.phases.slice(0, phaseRef.current).reduce((s, p) => s + p.dur, 0) + (cur.dur - countRef.current)) / (ex.cycles * totalPhaseTime)) * 100 : 0;

  return (
    <ExerciseShell theme={theme} color={cur.color}>
      {bgImg?.url && <div style={{ position:'absolute', inset:0, backgroundImage:`url(${bgImg.url})`, backgroundSize:'cover', backgroundPosition:'center', opacity:0.1, pointerEvents:'none', borderRadius:'28px' }} />}
      <button onClick={() => { stop(); onClose(); }} style={modalS.closeBtn}>✕</button>

      {status === 'instruction' && <InstructionCard title={ex.name} icon="🌬️" instructions={ex.instructions} color={cur.color} theme={theme} onBegin={start} />}

      {(status === 'active' || status === 'paused') && <>
        <h2 style={{ color: theme.text, textAlign:'center', margin:'0 0 4px', position:'relative', fontFamily:"'Playfair Display', serif" }}>🌬️ {ex.name}</h2>
        {/* Progress bar */}
        <div style={{ height:'3px', background:'rgba(255,255,255,0.06)', borderRadius:'2px', margin:'12px 0 8px', overflow:'hidden' }}>
          <div style={{ height:'100%', borderRadius:'2px', width:`${progress}%`, background: cur.color, transition:'width 1s linear' }} />
        </div>
        <div style={{ textAlign:'center', marginBottom:'8px' }}>
          <button onClick={() => setVoiceOn(!voiceOn)} className="hz-btn" style={{ padding:'5px 12px', borderRadius:'12px', border:'none', background: voiceOn ? '#10b981' : theme.card, color: theme.text, fontSize:'11px', fontWeight:600 }}>
            {voiceOn ? '🔊 Voice' : '🔇 Muted'}
          </button>
        </div>
        <div style={{ display:'flex', flexDirection:'column', alignItems:'center', margin:'16px 0', position:'relative' }}>
          <div style={{
            width:'160px', height:'160px', borderRadius:'50%', border:`4px solid ${cur.color}`,
            background:`radial-gradient(circle, ${cur.color}30 0%, ${cur.color}08 100%)`,
            display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
            transform:`scale(${status === 'paused' ? 1 : targetScale})`,
            transition: `transform ${animDuration} ease-in-out`,
            boxShadow: `0 0 ${status === 'paused' ? '20' : '50'}px ${cur.color}40`,
          }}>
            <span style={{ fontSize:'48px', fontWeight:700, color: theme.text }}>{count}</span>
            <span style={{ color: cur.color, fontWeight:600, fontSize:'13px' }}>{status === 'paused' ? 'Paused' : cur.text}</span>
          </div>
          <p style={{ color: theme.textMuted, marginTop:'12px', fontSize:'13px' }}>Cycle {cycle} of {ex.cycles}</p>
        </div>
        <div style={{ display:'flex', justifyContent:'center', gap:'12px', marginTop:'16px' }}>
          {status === 'active' && <button onClick={pause} className="hz-btn" style={{...modalS.stopBtn, padding:'10px 28px'}}>⏸ Pause</button>}
          {status === 'paused' && <button onClick={resume} className="hz-btn" style={{...modalS.startBtn, background: cur.color, padding:'10px 28px'}}>▶ Resume</button>}
          <button onClick={() => { stop(); onClose(); }} className="hz-btn" style={{...modalS.stopBtn, padding:'10px 28px'}}>✕ Stop</button>
        </div>
      </>}

      {status === 'complete' && <div style={{ textAlign:'center', padding:'20px' }}>
        <span style={{ fontSize:'50px', display:'block', marginBottom:'8px' }}>🎉</span>
        <h3 style={{ color:'#10b981', margin:'0 0 16px' }}>Complete!</h3>
        <div style={{ display:'flex', justifyContent:'center', gap:'12px' }}>
          <button onClick={() => setStatus('instruction')} className="hz-btn" style={modalS.stopBtn}>Again</button>
          <button onClick={onClose} className="hz-btn" style={{...modalS.doneBtn, background: theme.accent}}>Done</button>
        </div>
      </div>}
    </ExerciseShell>
  );
};

// ── SIMPLE EXERCISE — stale closure fixed, pause/resume, progress bar, instructions ──
const SimpleExercise = ({ name, icon, color, onClose, theme, steps = [], cycles = 1, instructions, exerciseId }) => {
  const [status, setStatus] = useState('instruction');
  const [step, setStep] = useState(0);
  const [cycle, setCycle] = useState(0);
  const [timer, setTimer] = useState(5);
  const intervalRef = useRef(null);
  const stepRef = useRef(0);
  const cycleRef = useRef(0);
  const { speak, stop: stopSpeech, personality } = useSpeech();
  const { playTone, playChime } = useAudio();
  useAutoBinaural(exerciseId, status === 'active');

  const defaultInstructions = instructions || [`This exercise has ${steps.length} steps per cycle`, cycles > 1 ? `You'll complete ${cycles} cycle${cycles > 1 ? 's' : ''}` : 'Follow each prompt as it appears', 'A voice will guide you through each step'];

  const start = () => {
    setStatus('active'); setStep(0); setCycle(0); setTimer(5);
    stepRef.current = 0; cycleRef.current = 0;
    speak(getSessionPhrase(personality, 'breathing', 'start') + ' ' + steps[0]);
    intervalRef.current = setInterval(() => {
      setTimer(t => {
        if (t <= 1) {
          const nextS = (stepRef.current + 1) % steps.length;
          if (nextS === 0) {
            if (cycleRef.current + 1 >= cycles) {
              clearInterval(intervalRef.current); setStatus('complete'); playChime();
              speak(getSessionPhrase(personality, 'breathing', 'end'));
              return 5;
            }
            cycleRef.current += 1; setCycle(cycleRef.current);
          }
          stepRef.current = nextS; setStep(nextS);
          speak(steps[nextS]); playTone(440);
          if (navigator.vibrate) navigator.vibrate(30);
          return 5;
        }
        return t - 1;
      });
    }, 1000);
  };

  const pause = () => { if (intervalRef.current) clearInterval(intervalRef.current); setStatus('paused'); };
  const resume = () => {
    setStatus('active');
    intervalRef.current = setInterval(() => {
      setTimer(t => {
        if (t <= 1) {
          const nextS = (stepRef.current + 1) % steps.length;
          if (nextS === 0) {
            if (cycleRef.current + 1 >= cycles) {
              clearInterval(intervalRef.current); setStatus('complete'); playChime();
              return 5;
            }
            cycleRef.current += 1; setCycle(cycleRef.current);
          }
          stepRef.current = nextS; setStep(nextS);
          speak(steps[nextS]); playTone(440);
          return 5;
        }
        return t - 1;
      });
    }, 1000);
  };

  useEffect(() => () => { if (intervalRef.current) clearInterval(intervalRef.current); }, []);

  const progress = ((step + cycle * steps.length) / (steps.length * cycles)) * 100;

  return (
    <ExerciseShell theme={theme} color={color}>
      <button onClick={() => { clearInterval(intervalRef.current); stopSpeech(); onClose(); }} style={modalS.closeBtn}>✕</button>

      {status === 'instruction' && <InstructionCard title={name} icon={icon} instructions={defaultInstructions} color={color} theme={theme} onBegin={start} />}

      {(status === 'active' || status === 'paused') && (
        <div style={{ textAlign:'center', padding:'20px' }}>
          <span style={{ fontSize:'40px' }}>{icon}</span>
          <h2 style={{ color: theme.text, margin:'8px 0 12px', fontFamily:"'Playfair Display', serif" }}>{name}</h2>
          {/* Progress bar */}
          <div style={{ height:'4px', background:'rgba(255,255,255,0.06)', borderRadius:'2px', marginBottom:'24px', overflow:'hidden' }}>
            <div style={{ height:'100%', borderRadius:'2px', width:`${progress}%`, background: color, transition:'width 0.5s' }} />
          </div>
          <p style={{ color, fontSize:'20px', fontWeight:600, minHeight:'32px' }}>{status === 'paused' ? '⏸ Paused' : steps[step]}</p>
          <div style={{ fontSize:'44px', fontWeight:700, color: theme.text, margin:'16px 0' }}>{timer}</div>
          {cycles > 1 && <p style={{ color: theme.textMuted, fontSize:'13px' }}>Cycle {cycle + 1} / {cycles} · Step {step + 1} / {steps.length}</p>}
          <div style={{ display:'flex', justifyContent:'center', gap:'12px', marginTop:'20px' }}>
            {status === 'active' && <button onClick={pause} className="hz-btn" style={{...modalS.stopBtn, padding:'10px 28px'}}>⏸ Pause</button>}
            {status === 'paused' && <button onClick={resume} className="hz-btn" style={{...modalS.startBtn, background: color, padding:'10px 28px'}}>▶ Resume</button>}
          </div>
        </div>
      )}

      {status === 'complete' && (
        <div style={{ textAlign:'center', padding:'30px' }}>
          <span style={{ fontSize:'50px' }}>✨</span>
          <h3 style={{ color:'#10b981', margin:'10px 0' }}>Complete!</h3>
          <div style={{ display:'flex', justifyContent:'center', gap:'12px', marginTop:'16px' }}>
            <button onClick={() => setStatus('instruction')} className="hz-btn" style={modalS.stopBtn}>Again</button>
            <button onClick={onClose} className="hz-btn" style={{...modalS.doneBtn, background: theme.accent}}>Done</button>
          </div>
        </div>
      )}
    </ExerciseShell>
  );
};

// ── VOICED EXERCISE — with endPhrase + instruction card ──
const VoicedExercise = ({ name, icon, color, onClose, theme, withAmbient, withBinaural, type, instructions }) => {
  const [status, setStatus] = useState('instruction');
  const [selectedDepth, setSelectedDepth] = useState('medium');
  const [step, setStep] = useState(0);
  const { speak, stop: stopSpeech, personality } = useSpeech();
  const { playTone, playChime } = useAudio();
  const ambient = useAmbient();
  const { prefs } = usePrefs();
  const bgImg = bgImages[prefs.bgImage];
  const intervalRef = useRef(null);
  const stepRef = useRef(0);
  const timeRef = useRef(0);
  const stepsRef = useRef([]);

  // Auto-binaural: only if not already using explicit withBinaural prop
  useAutoBinaural(withBinaural ? null : type, status === 'active');
  const allScripts = buildMeditationScripts(personality);
  const depthScripts = buildDepthScripts(personality);
  const mediumSteps = allScripts[type] || allScripts['guided-meditation'];
  const typeDepths = depthScripts[type];

  // Determine available depths for this exercise type
  const hasQuick = typeDepths?.quick?.length > 0;
  const hasDeep = typeDepths?.deep?.length > 0;
  const hasDepthOptions = hasQuick || hasDeep;

  // Get the steps for the selected depth
  const getStepsForDepth = (depth) => {
    if (depth === 'quick' && hasQuick) return typeDepths.quick;
    if (depth === 'deep' && hasDeep) return typeDepths.deep;
    return mediumSteps; // medium = original scripts
  };

  const currentSteps = getStepsForDepth(selectedDepth);
  const totalDuration = currentSteps.reduce((s, st) => s + st.dur, 0);
  const durationLabel = totalDuration >= 60 ? `${Math.round(totalDuration / 60)} min` : `${totalDuration}s`;

  const endPhrase = getSessionPhrase(personality, 'meditation', 'end');
  const defaultInstructions = instructions || ['Find a comfortable position and close your eyes', 'A voice will guide you through each step', `This practice has ${currentSteps.length} guided segments`];

  const start = () => {
    const steps = getStepsForDepth(selectedDepth);
    stepsRef.current = steps;
    stepRef.current = 0; timeRef.current = steps[0].dur;
    setStatus('active'); setStep(0);
    if (withAmbient) { ambient.startAmbient(withAmbient); ambient.setAmbientVolume(20); }
    if (withBinaural) { ambient.setBinauralFreq(withBinaural); ambient.startBinaural(); }
    playTone(528, 0.5);
    setTimeout(() => speak(steps[0].text), 500);
  };

  const stopExercise = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    stopSpeech();
    if (withAmbient) ambient.stopAmbient();
    if (withBinaural) ambient.stopBinaural();
    setStatus('instruction');
  };

  useEffect(() => {
    if (status !== 'active') return;
    const steps = stepsRef.current;
    intervalRef.current = setInterval(() => {
      timeRef.current -= 1;
      if (timeRef.current <= 0) {
        const next = stepRef.current + 1;
        if (next >= steps.length) {
          clearInterval(intervalRef.current); setStatus('complete'); playChime();
          if (withAmbient) ambient.stopAmbient();
          if (withBinaural) ambient.stopBinaural();
          setTimeout(() => speak(endPhrase), 400);
          return;
        }
        stepRef.current = next; timeRef.current = steps[next].dur;
        setStep(next); speak(steps[next].text);
      }
    }, 1000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  return (
    <ExerciseShell theme={theme} color={color}>
      {bgImg?.url && <div style={{ position:'absolute', inset:0, backgroundImage:`url(${bgImg.url})`, backgroundSize:'cover', backgroundPosition:'center', opacity:0.15, pointerEvents:'none', borderRadius:'28px' }} />}
      <button onClick={() => { stopExercise(); onClose(); }} style={modalS.closeBtn}>✕</button>

      {status === 'instruction' && (
        <div style={{ textAlign:'center', position:'relative' }}>
          <span style={{ fontSize:'56px', display:'block', marginBottom:'12px' }}>{icon}</span>
          <h2 style={{ color: theme.text, margin:'0 0 8px', fontFamily:"'Playfair Display', serif", fontSize:'22px' }}>{name}</h2>

          {/* ── DEPTH SELECTOR ─────────────────────── */}
          {hasDepthOptions && (
            <div style={{ margin:'20px 0 24px' }}>
              <p style={{ color: theme.textMuted, fontSize:'12px', fontWeight:600, marginBottom:'12px', textTransform:'uppercase', letterSpacing:'0.8px' }}>Choose your session</p>
              <div style={{ display:'flex', gap:'8px', justifyContent:'center' }}>
                {Object.entries(SESSION_DEPTHS).map(([key, d]) => {
                  if (key === 'quick' && !hasQuick) return null;
                  if (key === 'deep' && !hasDeep) return null;
                  const isActive = selectedDepth === key;
                  const depthSteps = getStepsForDepth(key);
                  const depthDur = depthSteps.reduce((s, st) => s + st.dur, 0);
                  const depthLabel = depthDur >= 60 ? `${Math.round(depthDur / 60)} min` : `${depthDur}s`;
                  return (
                    <button key={key} onClick={() => setSelectedDepth(key)} className="hz-btn" style={{
                      flex:1, maxWidth:'130px', padding:'14px 10px', borderRadius:'16px',
                      background: isActive ? `linear-gradient(135deg, ${d.color}30, ${d.color}15)` : 'rgba(255,255,255,0.03)',
                      border: isActive ? `2px solid ${d.color}60` : '1px solid rgba(255,255,255,0.08)',
                      display:'flex', flexDirection:'column', alignItems:'center', gap:'6px',
                      color: theme.text,
                      transform: isActive ? 'scale(1.03)' : 'scale(1)',
                      boxShadow: isActive ? `0 4px 16px ${d.color}20` : 'none',
                      transition: 'all 0.3s ease',
                    }}>
                      <span style={{ fontSize:'20px' }}>{d.icon}</span>
                      <span style={{ fontSize:'13px', fontWeight:700, color: isActive ? d.color : theme.text }}>{d.label}</span>
                      <span style={{ fontSize:'11px', color: theme.textMuted }}>{depthLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Instructions */}
          <div style={{ padding:'14px 18px', borderRadius:'14px', background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', marginBottom:'20px', textAlign:'left' }}>
            {defaultInstructions.map((inst, i) => (
              <p key={i} style={{ color: theme.textMuted, fontSize:'13px', lineHeight:1.6, margin: i < defaultInstructions.length - 1 ? '0 0 8px' : 0, display:'flex', gap:'8px' }}>
                <span style={{ color, fontWeight:700, flexShrink:0 }}>•</span><span>{inst}</span>
              </p>
            ))}
          </div>

          <button onClick={start} className="hz-btn" style={{ padding:'14px 40px', borderRadius:'16px', fontSize:'15px', fontWeight:700, background:`linear-gradient(135deg, ${color}, ${color}cc)`, border:'none', color:'#fff', boxShadow:`0 4px 20px ${color}35` }}>
            Begin {hasDepthOptions ? SESSION_DEPTHS[selectedDepth]?.label : ''} Session
          </button>
        </div>
      )}

      {status === 'active' && (
        <div style={{ padding:'20px', position:'relative' }}>
          <div style={{ textAlign:'center' }}>
            <span style={{ fontSize:'40px' }}>{icon}</span>
            <h2 style={{ color: theme.text, margin:'8px 0 4px', fontFamily:"'Playfair Display', serif" }}>{name}</h2>
            {hasDepthOptions && <p style={{ color: SESSION_DEPTHS[selectedDepth]?.color, fontSize:'11px', fontWeight:700, margin:'0 0 14px' }}>{SESSION_DEPTHS[selectedDepth]?.icon} {SESSION_DEPTHS[selectedDepth]?.label} session</p>}
          </div>
          <div style={{ height:'4px', background: theme.card, borderRadius:'2px', marginBottom:'20px', overflow:'hidden' }}>
            <div style={{ height:'100%', borderRadius:'2px', width:`${((step+1)/currentSteps.length)*100}%`, background: color, transition:'width 0.5s' }} />
          </div>
          <div style={{ background: theme.card, borderRadius:'14px', padding:'28px', textAlign:'center' }}>
            <p style={{ color, fontSize:'17px', lineHeight:1.7, margin:0 }}>{currentSteps[step]?.text}</p>
          </div>
          <p style={{ color: theme.textMuted, textAlign:'center', marginTop:'15px', fontSize:'13px' }}>Step {step + 1} of {currentSteps.length}</p>
        </div>
      )}

      {status === 'complete' && (
        <div style={{ textAlign:'center', padding:'30px', position:'relative' }}>
          <span style={{ fontSize:'50px' }}>🙏</span>
          <h3 style={{ color: theme.text, margin:'10px 0 4px' }}>Namaste</h3>
          <p style={{ color: theme.textMuted, margin:'0 0 16px', fontSize:'13px' }}>Well done — take this calm with you</p>
          <div style={{ display:'flex', justifyContent:'center', gap:'12px' }}>
            <button onClick={() => setStatus('instruction')} className="hz-btn" style={modalS.stopBtn}>Again</button>
            <button onClick={onClose} className="hz-btn" style={{...modalS.doneBtn, background: theme.accent}}>Done</button>
          </div>
        </div>
      )}
    </ExerciseShell>
  );
};

// ── TIMER EXERCISE — with pause/resume, mm:ss, instructions ──
const TimerExercise = ({ name, icon, color, duration, onClose, theme, instructions, exerciseId }) => {
  const [status, setStatus] = useState('instruction');
  const [timer, setTimer] = useState(duration);
  const intervalRef = useRef(null);
  const timerRef = useRef(duration);
  const { speak, stop: stopSpeech, personality } = useSpeech();
  const { playChime } = useAudio();
  useAutoBinaural(exerciseId, status === 'active');
  const defaultInstructions = instructions || [`This exercise lasts ${duration >= 60 ? Math.floor(duration/60) + ' minute' + (duration >= 120 ? 's' : '') : duration + ' seconds'}`, 'Follow the timer and stay present', 'You can pause at any time'];

  const formatTime = (s) => s >= 60 ? `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}` : `${s}s`;

  const start = () => {
    setStatus('active'); timerRef.current = duration; setTimer(duration);
    speak(getSessionPhrase(personality, 'grounding', 'start'));
    intervalRef.current = setInterval(() => {
      timerRef.current -= 1; setTimer(timerRef.current);
      if (timerRef.current <= 0) { clearInterval(intervalRef.current); setStatus('complete'); playChime(); speak(getSessionPhrase(personality, 'grounding', 'end')); }
    }, 1000);
  };
  const pause = () => { if (intervalRef.current) clearInterval(intervalRef.current); setStatus('paused'); };
  const resume = () => {
    setStatus('active');
    intervalRef.current = setInterval(() => {
      timerRef.current -= 1; setTimer(timerRef.current);
      if (timerRef.current <= 0) { clearInterval(intervalRef.current); setStatus('complete'); playChime(); speak(getSessionPhrase(personality, 'grounding', 'end')); }
    }, 1000);
  };

  useEffect(() => () => { if (intervalRef.current) clearInterval(intervalRef.current); }, []);
  const progress = ((duration - timer) / duration) * 100;

  return (
    <ExerciseShell theme={theme} color={color}>
      <button onClick={() => { clearInterval(intervalRef.current); stopSpeech(); onClose(); }} style={modalS.closeBtn}>✕</button>

      {status === 'instruction' && <InstructionCard title={name} icon={icon} instructions={defaultInstructions} color={color} theme={theme} onBegin={start} />}

      {(status === 'active' || status === 'paused') && (
        <div style={{ textAlign:'center', padding:'30px' }}>
          <span style={{ fontSize:'40px' }}>{icon}</span>
          <h2 style={{ color: theme.text, margin:'8px 0 16px', fontFamily:"'Playfair Display', serif" }}>{name}</h2>
          <div style={{ height:'4px', background:'rgba(255,255,255,0.06)', borderRadius:'2px', marginBottom:'24px', overflow:'hidden' }}>
            <div style={{ height:'100%', borderRadius:'2px', width:`${progress}%`, background: color, transition:'width 1s linear' }} />
          </div>
          <div style={{ fontSize:'64px', fontWeight:700, color: theme.text }}>{formatTime(timer)}</div>
          <div style={{ display:'flex', justifyContent:'center', gap:'12px', marginTop:'24px' }}>
            {status === 'active' && <button onClick={pause} className="hz-btn" style={{...modalS.stopBtn, padding:'10px 28px'}}>⏸ Pause</button>}
            {status === 'paused' && <button onClick={resume} className="hz-btn" style={{...modalS.startBtn, background: color, padding:'10px 28px'}}>▶ Resume</button>}
            <button onClick={() => { clearInterval(intervalRef.current); setStatus('complete'); playChime(); }} className="hz-btn" style={{...modalS.stopBtn, padding:'10px 28px'}}>End Early</button>
          </div>
        </div>
      )}

      {status === 'complete' && (
        <div style={{ textAlign:'center', padding:'30px' }}>
          <span style={{ fontSize:'50px' }}>✨</span>
          <h3 style={{ color:'#10b981', margin:'10px 0' }}>Complete!</h3>
          <div style={{ display:'flex', justifyContent:'center', gap:'12px', marginTop:'16px' }}>
            <button onClick={() => setStatus('instruction')} className="hz-btn" style={modalS.stopBtn}>Again</button>
            <button onClick={onClose} className="hz-btn" style={{...modalS.doneBtn, background: theme.accent}}>Done</button>
          </div>
        </div>
      )}
    </ExerciseShell>
  );
};

// ── INTERACTIVE EXERCISE — speak-on-mount fixed, instructions added ──
const InteractiveExercise = ({ name, icon, color, onClose, theme, type, exerciseId }) => {
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState('instruction');
  const [userInputs, setUserInputs] = useState({});
  const { speak, personality } = useSpeech();
  const { playChime, playTone } = useAudio();
  useAutoBinaural(exerciseId || type, status === 'active');

  const exerciseSteps = {
    'rain-technique': [{ title:"Recognize", text:"What emotion are you feeling right now?", duration:25, hasWriting:true, placeholder:"I'm feeling..." }, { title:"Allow", text:"Allow the feeling to be there without judgment.", duration:25, hasWriting:true, placeholder:"I allow myself to feel..." }, { title:"Investigate", text:"Where do you feel this in your body?", duration:25, hasWriting:true, placeholder:"In my body, I notice..." }, { title:"Nurture", text:"What kind words can you offer yourself?", duration:25, hasWriting:true, placeholder:"I need..." }],
    'grounding-54321': [{ title:"5 Things You See", text:"Look around slowly. Name 5 things you can see.", duration:30, hasWriting:true, placeholder:"1.\n2.\n3.\n4.\n5." }, { title:"4 Things You Touch", text:"Reach out. Name 4 things you can feel.", duration:25, hasWriting:true, placeholder:"1.\n2.\n3.\n4." }, { title:"3 Things You Hear", text:"Listen carefully. Name 3 sounds.", duration:25, hasWriting:true, placeholder:"1.\n2.\n3." }, { title:"2 Things You Smell", text:"Breathe in. Notice 2 scents.", duration:20, hasWriting:true, placeholder:"1.\n2." }, { title:"1 Thing You Taste", text:"What can you taste right now?", duration:15, hasWriting:true, placeholder:"I can taste..." }],
    'worry-box': [{ title:"Write Your Worry", text:"Write down exactly what's worrying you. Getting it out of your head is the first step.", duration:30, hasWriting:true, placeholder:"I'm worried about..." }, { title:"Box It Up", text:"Imagine placing this worry inside a strong box. Close the lid firmly.", duration:20 }, { title:"Set Worry Time", text:"Choose a specific time to revisit this worry — not now.", duration:20, hasWriting:true, placeholder:"I'll think about this at..." }, { title:"Let It Go For Now", text:"Tell yourself: This is boxed. I'll deal with it at the right time.", duration:15 }, { title:"Return to Now", text:"Take three deep breaths. Feel your feet on the ground. You are here.", duration:15 }],
    'thought-defusion': [{ title:"Name the Thought", text:"Write down the thought that's bothering you — exactly as it appears.", duration:25, hasWriting:true, placeholder:"The thought is..." }, { title:"Create Distance", text:"Now rewrite it: 'I notice I'm having the thought that...'", duration:20, hasWriting:true, placeholder:"I notice I'm having the thought that..." }, { title:"Change the Voice", text:"Imagine hearing this thought in a funny cartoon voice. Notice how it loses power.", duration:20 }, { title:"Watch It Float Away", text:"Picture the thought written on a leaf, floating down a gentle stream.", duration:20 }, { title:"You Are Not Your Thoughts", text:"Thoughts come and go. You are the sky — thoughts are just weather.", duration:15, hasWriting:true, placeholder:"I am not my thoughts. I am..." }],
    'affirmations': [{ title:"I Am Worthy", text:"Write: I am worthy of love, respect, and kindness.", duration:20, hasWriting:true, placeholder:"I am worthy of..." }, { title:"I Am Strong", text:"Write: I am stronger than I realize.", duration:20, hasWriting:true, placeholder:"I am strong because..." }, { title:"I Am Growing", text:"Name one way you've grown recently.", duration:20, hasWriting:true, placeholder:"I am growing by..." }, { title:"I Am Enough", text:"Write: I am enough — right now, as I am.", duration:20, hasWriting:true, placeholder:"I am enough because..." }, { title:"I Choose Peace", text:"Write one intention for the rest of today.", duration:20, hasWriting:true, placeholder:"Today I choose to..." }],
    'gratitude': [{ title:"Someone You Love", text:"Name someone you're grateful for and why.", duration:25, hasWriting:true, placeholder:"I'm grateful for..." }, { title:"Three Simple Things", text:"Write 3 small things from today that were good.", duration:25, hasWriting:true, placeholder:"1.\n2.\n3." }, { title:"Your Body", text:"Thank your body for one thing it does for you.", duration:25, hasWriting:true, placeholder:"Thank you, body, for..." }, { title:"A Challenge", text:"Name a difficulty that taught you something.", duration:25, hasWriting:true, placeholder:"I'm grateful for the challenge of..." }, { title:"This Moment", text:"What about right now is worth appreciating?", duration:20, hasWriting:true, placeholder:"Right now, I appreciate..." }],
  };

  const interInstructions = {
    'rain-technique': ['RAIN stands for Recognize, Allow, Investigate, Nurture', 'Write freely — there are no wrong answers', 'Take your time with each step'],
    'grounding-54321': ['Find a comfortable seated position', 'Use your senses to anchor yourself in the present', 'Write down what you notice — it deepens the effect'],
    'worry-box': ['This technique separates worry from the present moment', 'You\'ll write your worry, then mentally "box" it for later', 'This is not about ignoring — it\'s about choosing when to engage'],
    'thought-defusion': ['From Acceptance & Commitment Therapy (ACT)', 'You\'ll learn to observe thoughts without being controlled by them', 'The goal isn\'t to stop thoughts — it\'s to change your relationship with them'],
    'affirmations': ['Speak or write each affirmation with intention', 'If a statement feels untrue, write why you want it to be true', 'Repetition rewires your inner narrative over time'],
    'gratitude': ['Gratitude physically changes your brain chemistry', 'Be specific — "my warm coffee" beats "things" every time', 'Try to feel the gratitude, not just think it'],
  };

  const steps = exerciseSteps[type] || exerciseSteps['affirmations'];
  const instrList = interInstructions[type] || ['Follow each guided step', 'Write freely — this is just for you', `${steps.length} steps to complete`];

  const start = () => { setStatus('active'); setStep(0); playTone(528, 0.5); setTimeout(() => { speak(getSessionPhrase(personality, 'grounding', 'start')); setTimeout(() => speak(steps[0].text), 1500); }, 300); };
  const nextStep = () => {
    if (step < steps.length - 1) { setStep(step + 1); playTone(440, 0.2); speak(steps[step + 1].text); }
    else { setStatus('complete'); playChime(); speak(getSessionPhrase(personality, 'grounding', 'end')); }
  };

  if (status === 'complete') return (
    <ExerciseShell theme={theme} color={color}>
      <div style={{ textAlign:'center', padding:'30px' }}>
        <span style={{ fontSize:'50px' }}>✨</span>
        <h3 style={{ color:'#10b981', margin:'10px 0' }}>Complete!</h3>
        <div style={{ display:'flex', justifyContent:'center', gap:'12px', marginTop:'16px' }}>
          <button onClick={() => { setStatus('instruction'); setStep(0); setUserInputs({}); }} className="hz-btn" style={modalS.stopBtn}>Again</button>
          <button onClick={onClose} className="hz-btn" style={{...modalS.doneBtn, background: theme.accent}}>Done</button>
        </div>
      </div>
    </ExerciseShell>
  );

  if (status === 'instruction') return (
    <ExerciseShell theme={theme} color={color}>
      <button onClick={onClose} style={modalS.closeBtn}>✕</button>
      <InstructionCard title={name} icon={icon} instructions={instrList} color={color} theme={theme} onBegin={start} />
    </ExerciseShell>
  );

  return (
    <ExerciseShell theme={theme} color={color} extraContainerStyle={{ maxWidth:'560px' }}>
      <button onClick={onClose} style={modalS.closeBtn}>✕</button>
      <div style={{ textAlign:'center', marginBottom:'20px' }}><span style={{ fontSize:'40px' }}>{icon}</span><h2 style={{ color: theme.text, margin:'8px 0', fontFamily:"'Playfair Display', serif" }}>{name}</h2></div>
      <div style={{ height:'4px', background: theme.card, borderRadius:'2px', marginBottom:'24px', overflow:'hidden' }}>
        <div style={{ height:'100%', background: color, width:`${((step+1)/steps.length)*100}%`, transition:'width 0.5s', borderRadius:'2px' }} />
      </div>
      <div style={{ background: theme.card, borderRadius:'16px', padding:'24px', marginBottom:'20px', border:`1px solid ${color}40` }}>
        <h3 style={{ color, fontSize:'18px', marginBottom:'12px', fontWeight:700, textAlign:'center' }}>{steps[step]?.title}</h3>
        <p style={{ color: theme.text, fontSize:'15px', lineHeight:1.7, marginBottom: steps[step]?.hasWriting ? '14px' : 0, textAlign:'center' }}>{steps[step]?.text}</p>
        {steps[step]?.hasWriting && (
          <textarea value={userInputs[step] || ''} onChange={e => setUserInputs(p => ({...p, [step]: e.target.value}))}
            placeholder={steps[step]?.placeholder || 'Write here...'}
            style={{ width:'100%', minHeight:'90px', padding:'14px', borderRadius:'12px', border:`2px solid ${color}40`, background:`${theme.bg}80`, color: theme.text, fontSize:'15px', fontFamily:'inherit', resize:'vertical', outline:'none', lineHeight:1.6 }} />
        )}
      </div>
      <div style={{ textAlign:'center' }}>
        <p style={{ color: theme.textMuted, fontSize:'13px', marginBottom:'14px' }}>Step {step + 1} of {steps.length}</p>
        <button onClick={nextStep} className="hz-btn" style={{...modalS.startBtn, background: color, padding:'14px 40px' }}>
          {step < steps.length - 1 ? 'Next Step →' : 'Complete ✓'}
        </button>
      </div>
    </ExerciseShell>
  );
};

// ── SOUND PLAYER — differentiated profiles + sleep timer ──
const SoundPlayer = ({ type, onClose, theme, exerciseId }) => {
  const [playing, setPlaying] = useState(false);
  const [vol, setVol] = useState(70);
  const [sleepTimer, setSleepTimer] = useState(null); // minutes or null
  const [sleepRemaining, setSleepRemaining] = useState(null);
  const noiseRef = useRef(null);
  const gainRef = useRef(null);
  const lfoRef = useRef(null);
  const sleepRef = useRef(null);
  const { getContext } = useAudio();
  useAutoBinaural(exerciseId || type, playing);

  const sounds = {
    'rain-sounds': { name:'Rain', icon:'🌧️', color:'#64748b', instructions:['Pink noise with volume swells — like real rain','Great for focus, sleep, or drowning out distractions'] },
    'ocean-waves': { name:'Ocean Waves', icon:'🌊', color:'#06b6d4', instructions:['Rhythmic wave patterns with a 10-second cycle','The slow rhythm naturally slows your breathing'] },
    'forest-sounds': { name:'Forest', icon:'🌲', color:'#22c55e', instructions:['Deep brownian noise with occasional bird-like tones','Creates an immersive natural environment'] },
    'white-noise': { name:'White Noise', icon:'📻', color:'#94a3b8', instructions:['Pure random noise — the classic','Masks all background sounds equally'] }
  };
  const s = sounds[type];

  const toggle = () => {
    if (playing) { if (noiseRef.current) try { noiseRef.current.stop(); } catch{}; if (lfoRef.current) try { lfoRef.current.stop(); } catch{}; noiseRef.current = null; lfoRef.current = null; setPlaying(false); if (sleepRef.current) clearInterval(sleepRef.current); setSleepRemaining(null); }
    else {
      const ctx = getContext();
      const size = 2 * ctx.sampleRate;
      const buf = ctx.createBuffer(1, size, ctx.sampleRate);
      const data = buf.getChannelData(0);

      if (type === 'rain-sounds') {
        // Pink noise with amplitude modulation (rain intensity swells)
        let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;
        for (let i = 0; i < size; i++) { const w=Math.random()*2-1; b0=0.99886*b0+w*0.0555179;b1=0.99332*b1+w*0.0750759;b2=0.969*b2+w*0.153852;b3=0.8665*b3+w*0.3104856;b4=0.55*b4+w*0.5329522;b5=-0.7616*b5-w*0.016898;data[i]=(b0+b1+b2+b3+b4+b5+b6+w*0.5362)*0.11;b6=w*0.115926; }
        // Add amplitude modulation via LFO
        const lfoGain = ctx.createGain();
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.15; lfo.type = 'sine';
        const lfoAmp = ctx.createGain(); lfoAmp.gain.value = 0.25;
        lfo.connect(lfoAmp); lfoAmp.connect(lfoGain.gain);
        lfoGain.gain.value = 0.7;
        const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
        const gain = ctx.createGain(); gain.gain.value = vol/100;
        noise.connect(lfoGain); lfoGain.connect(gain); gain.connect(ctx.destination);
        noiseRef.current = noise; gainRef.current = gain; lfoRef.current = lfo;
        noise.start(); lfo.start();
      } else if (type === 'ocean-waves') {
        // Pink noise base + slow 0.1Hz sine modulation for wave patterns
        let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;
        for (let i = 0; i < size; i++) { const w=Math.random()*2-1; b0=0.99886*b0+w*0.0555179;b1=0.99332*b1+w*0.0750759;b2=0.969*b2+w*0.153852;b3=0.8665*b3+w*0.3104856;b4=0.55*b4+w*0.5329522;b5=-0.7616*b5-w*0.016898;data[i]=(b0+b1+b2+b3+b4+b5+b6+w*0.5362)*0.11;b6=w*0.115926; }
        const lfoGain = ctx.createGain();
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.1; lfo.type = 'sine';
        const lfoAmp = ctx.createGain(); lfoAmp.gain.value = 0.4;
        lfo.connect(lfoAmp); lfoAmp.connect(lfoGain.gain);
        lfoGain.gain.value = 0.55;
        // Low-pass filter for deeper ocean feel
        const lpf = ctx.createBiquadFilter(); lpf.type = 'lowpass'; lpf.frequency.value = 800;
        const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
        const gain = ctx.createGain(); gain.gain.value = vol/100;
        noise.connect(lpf); lpf.connect(lfoGain); lfoGain.connect(gain); gain.connect(ctx.destination);
        noiseRef.current = noise; gainRef.current = gain; lfoRef.current = lfo;
        noise.start(); lfo.start();
      } else if (type === 'forest-sounds') {
        // Brownian noise + random chirp scheduling
        let last = 0; for (let i = 0; i < size; i++) { const w=Math.random()*2-1; data[i]=(last+0.02*w)/1.02; last=data[i]; data[i]*=3.5; }
        const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
        const gain = ctx.createGain(); gain.gain.value = vol/100;
        noise.connect(gain); gain.connect(ctx.destination);
        noiseRef.current = noise; gainRef.current = gain;
        // Schedule random bird chirps
        const scheduleChirp = () => {
          const delay = 2 + Math.random() * 6;
          setTimeout(() => {
            if (!noiseRef.current) return;
            try {
              const osc = ctx.createOscillator(); const g = ctx.createGain();
              osc.frequency.value = 1800 + Math.random() * 1200;
              osc.type = 'sine';
              g.gain.setValueAtTime(0.03, ctx.currentTime);
              g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
              osc.connect(g); g.connect(ctx.destination);
              osc.start(); osc.stop(ctx.currentTime + 0.15);
            } catch {}
            scheduleChirp();
          }, delay * 1000);
        };
        scheduleChirp();
        noise.start();
      } else {
        // White noise
        for (let i = 0; i < size; i++) data[i] = Math.random()*2-1;
        const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
        const gain = ctx.createGain(); gain.gain.value = vol/100;
        noise.connect(gain); gain.connect(ctx.destination);
        noiseRef.current = noise; gainRef.current = gain;
        noise.start();
      }
      setPlaying(true);
    }
  };

  // Sleep timer
  const startSleepTimer = (mins) => {
    setSleepTimer(mins); setSleepRemaining(mins * 60);
    if (sleepRef.current) clearInterval(sleepRef.current);
    sleepRef.current = setInterval(() => {
      setSleepRemaining(r => {
        if (r <= 1) {
          clearInterval(sleepRef.current);
          // Fade out volume over 10 seconds
          if (gainRef.current) { const now = gainRef.current.context.currentTime; gainRef.current.gain.linearRampToValueAtTime(0, now + 10); }
          setTimeout(() => { if (noiseRef.current) try { noiseRef.current.stop(); } catch{}; if (lfoRef.current) try { lfoRef.current.stop(); } catch{}; setPlaying(false); setSleepTimer(null); }, 11000);
          return 0;
        }
        return r - 1;
      });
    }, 1000);
  };

  useEffect(() => { if (gainRef.current) gainRef.current.gain.value = vol/100; }, [vol]);
  useEffect(() => () => { if (noiseRef.current) try { noiseRef.current.stop(); } catch{}; if (lfoRef.current) try { lfoRef.current.stop(); } catch{}; if (sleepRef.current) clearInterval(sleepRef.current); }, []);

  return (
    <ExerciseShell theme={theme} color={s?.color}>
      <button onClick={() => { if (noiseRef.current) try { noiseRef.current.stop(); } catch{}; if (lfoRef.current) try { lfoRef.current.stop(); } catch{}; if (sleepRef.current) clearInterval(sleepRef.current); onClose(); }} style={modalS.closeBtn}>✕</button>
      <div style={{ textAlign:'center' }}>
        <span style={{ fontSize:'56px' }}>{s?.icon}</span>
        <h2 style={{ color: theme.text, margin:'12px 0 6px', fontFamily:"'Playfair Display', serif" }}>{s?.name}</h2>
        {s?.instructions && <p style={{ color: theme.textMuted, fontSize:'13px', margin:'0 0 20px', lineHeight:1.5 }}>{s.instructions[0]}</p>}
        <button onClick={toggle} className="hz-btn" style={{...modalS.startBtn, background: playing ? '#ef4444' : (s?.color || theme.accent), marginBottom:'20px'}}>
          {playing ? '⏹ Stop' : '▶ Play'}
        </button>
        {playing && (
          <div style={{ margin:'16px auto', maxWidth:'300px' }}>
            <span style={{ color: theme.textMuted, fontSize:'12px' }}>Volume: {vol}%</span>
            <input type="range" min="0" max="100" value={vol} onChange={e => setVol(parseInt(e.target.value))} style={{ width:'100%', accentColor: s?.color || theme.accent }} />
            {/* Sleep timer */}
            <div style={{ marginTop:'16px' }}>
              <span style={{ color: theme.textMuted, fontSize:'12px', display:'block', marginBottom:'8px' }}>Sleep timer</span>
              <div style={{ display:'flex', justifyContent:'center', gap:'8px' }}>
                {[15, 30, 45, 60].map(m => (
                  <button key={m} onClick={() => startSleepTimer(m)} className="hz-btn" style={{
                    padding:'6px 12px', borderRadius:'10px', fontSize:'11px', fontWeight:600,
                    background: sleepTimer === m ? s?.color : 'rgba(255,255,255,0.06)',
                    color: sleepTimer === m ? '#fff' : theme.textMuted,
                    border: sleepTimer === m ? 'none' : '1px solid rgba(255,255,255,0.08)',
                  }}>{m}m</button>
                ))}
              </div>
              {sleepRemaining != null && sleepRemaining > 0 && (
                <p style={{ color: s?.color, fontSize:'12px', marginTop:'8px', fontWeight:600 }}>
                  Auto-stop in {Math.floor(sleepRemaining/60)}:{String(sleepRemaining%60).padStart(2,'0')}
                </p>
              )}
            </div>
          </div>
        )}
        <button onClick={onClose} className="hz-btn" style={{...modalS.stopBtn, marginTop:'16px'}}>Done</button>
      </div>
    </ExerciseShell>
  );
};

// ============================================================================
// TECHNIQUE ALIASES — with fixed durations, reworded steps, instructions
// ============================================================================
const AlternateNostril = (p) => <SimpleExercise name="Alternate Nostril" icon="👃" color="#f472b6" {...p} cycles={6} instructions={['Sit comfortably and use your right thumb and ring finger','Close one nostril at a time to alternate breathing sides','This balances your left and right brain hemispheres']} steps={["Close right nostril, inhale left","Hold both nostrils closed","Release right, exhale right","Inhale right","Hold both nostrils closed","Release left, exhale left"]} />;
const CoolingBreath = (p) => <SimpleExercise name="Cooling Breath" icon="❄️" color="#06b6d4" {...p} cycles={8} instructions={['Curl your tongue into a tube shape (or press teeth together)','Inhale slowly through the curled tongue','Exhale through your nose — feel the cooling effect']} steps={["Curl tongue, inhale through mouth slowly","Close mouth, exhale through nose"]} />;
const LionsBreath = (p) => <SimpleExercise name="Lion's Breath" icon="🦁" color="#f59e0b" {...p} cycles={5} instructions={['This is meant to be dramatic — don\'t hold back','Open your mouth wide, stick out your tongue','The exhale should be audible — like a lion\'s roar']} steps={["Deep inhale through nose","ROAR! Open mouth, tongue out, exhale with force","Relax face, breathe normally"]} />;
const GuidedMeditation = ({ type, ...p }) => <VoicedExercise name={type === 'body-scan' ? 'Body Scan' : type === 'loving-kindness' ? 'Loving Kindness' : 'Guided Meditation'} icon="🧘" color="#a78bfa" {...p} type={type} />;
const SleepStory = (p) => <VoicedExercise name="Sleep Story" icon="🌙" color="#6366f1" {...p} withAmbient="rain" type="sleep-story" instructions={['Lie down in bed with lights off','Rain sounds will play softly in the background','Let the voice carry you into sleep — no need to stay alert']} />;
const YogaNidra = (p) => <VoicedExercise name="Yoga Nidra" icon="🛏️" color="#8b5cf6" {...p} withAmbient="ocean" type="yoga-nidra" instructions={['Lie flat on your back in a comfortable position','This is "yogic sleep" — you\'ll stay aware but deeply relaxed','No effort needed — just follow the voice']} />;
const WalkingMeditation = (p) => <VoicedExercise name="Walking Meditation" icon="🚶" color="#10b981" {...p} type="walking-meditation" instructions={['Find a quiet path or walk in place','Walk slowly — much slower than normal','Focus on each footstep touching the ground']} />;
const FocusMeditation = (p) => <VoicedExercise name="Focus Meditation" icon="🎯" color="#f97316" {...p} withBinaural={20} type="focus-meditation" instructions={['Binaural beats at 20Hz (Beta) will boost concentration','Use headphones for the best effect','Focus on your breathing as the anchor point']} />;
const SoundTherapy = ({ type, ...p }) => <SoundPlayer type={type} {...p} />;
const GroundingExercise = (p) => <InteractiveExercise name="5-4-3-2-1 Grounding" icon="🖐️" color="#f59e0b" {...p} type="grounding-54321" />;
const SafePlace = (p) => <VoicedExercise name="Safe Place" icon="🏡" color="#8b5cf6" {...p} type="safe-place" instructions={['Close your eyes and think of a place where you feel completely safe','It can be real or imagined — a beach, a room, a forest','You\'ll build this place in detail using all your senses']} />;
const RAINTechnique = (p) => <InteractiveExercise name="RAIN Technique" icon="🌈" color="#06b6d4" {...p} type="rain-technique" />;
const ButterflyHug = (p) => <SimpleExercise name="Butterfly Hug" icon="🦋" color="#f472b6" {...p} cycles={4} instructions={['Cross your arms over your chest, hands on shoulders','Alternately tap your left and right hand gently','Focus on the rhythm — it activates bilateral stimulation (like EMDR)']} steps={["Cross arms over chest, hands on shoulders","Take a deep breath in","Tap right hand gently","Tap left hand gently","Continue alternating — find your rhythm","Breathe slowly while tapping"]} />;
const IceCube = (p) => <TimerExercise name="Ice Cube Method" icon="🧊" color="#0ea5e9" duration={60} {...p} instructions={['Hold an ice cube in your hand or press it to your wrist','Focus entirely on the cold sensation','The intense physical feeling interrupts anxious thought loops']} />;
const PMR = (p) => <VoicedExercise name="Muscle Relaxation" icon="💪" color="#ec4899" {...p} type="pmr" instructions={['You\'ll tense and release each muscle group systematically','Tense for 5 seconds, then release for 10 seconds','Notice the contrast between tension and relaxation']} />;
const Stretching = (p) => <VoicedExercise name="Gentle Stretching" icon="🤸" color="#14b8a6" {...p} type="gentle-stretching" instructions={['Move slowly and never push past discomfort','Hold each stretch for the full duration','Breathe deeply into each stretch']} />;
const WorryTimeBox = (p) => <InteractiveExercise name="Worry Time Box" icon="📦" color="#f59e0b" {...p} type="worry-box" />;
const ThoughtDefusion = (p) => <InteractiveExercise name="Thought Defusion" icon="💭" color="#8b5cf6" {...p} type="thought-defusion" />;
const STOPTechnique = (p) => <SimpleExercise name="STOP Technique" icon="🛑" color="#ef4444" {...p} cycles={2} instructions={['STOP is an acronym: Stop, Take a breath, Observe, Proceed','Use it anytime you feel reactive or overwhelmed','Each letter is a mindful pause — not a rush']} steps={["STOP — Freeze. Don't react.","TAKE a slow, deep breath","OBSERVE — What do you feel in your body? What thoughts are present?","PROCEED mindfully — choose your next action with intention"]} />;
const PanicHelper = (p) => <VoicedExercise name="Panic Helper" icon="🆘" color="#ef4444" {...p} type="panic-helper" instructions={['You are safe. This will pass.','This exercise will guide you through the acute phase','Focus only on the next instruction — nothing else matters right now']} />;
const ImmediateCalm = (p) => <SimpleExercise name="Immediate Calm" icon="⚡" color="#f97316" {...p} cycles={2} instructions={['This uses the body\'s dive reflex to instantly reduce heart rate','Press something cold to your face or hold cold hands on your cheeks','The cold triggers your vagus nerve — your body\'s natural brake']} steps={["Press cold hands to your face or hold a cold object","Deep breath in through your nose","Hold for 4 counts","Exhale slowly through your mouth for 8 counts","Notice your heartbeat slowing","Ground yourself — feel your feet on the floor"]} />;
const Affirmations = ({ type, ...p }) => <InteractiveExercise name={type === 'gratitude' ? 'Gratitude' : 'Affirmations'} icon={type === 'gratitude' ? '🙏' : '🌟'} color={type === 'gratitude' ? '#84cc16' : '#f97316'} {...p} type={type === 'gratitude' ? 'gratitude' : 'affirmations'} />;

// ============================================================================
// TECHNIQUE MODAL — Routes to correct exercise
// ============================================================================
// ============================================================================
// CELEBRATION SCREEN — Post-session reward
// ============================================================================
const CelebrationScreen = ({ techniqueId, moodBefore, moodAfter, theme, onContinue }) => {
  const { prefs } = usePrefs();
  const tech = allTechniques.find(t => t.id === techniqueId);
  const [showConfetti, setShowConfetti] = useState(true);
  const [visibleItems, setVisibleItems] = useState(0);

  // Stagger reveal items
  useEffect(() => {
    const t = setInterval(() => setVisibleItems(v => { if (v >= 5) { clearInterval(t); return v; } return v + 1; }), 300);
    setTimeout(() => setShowConfetti(false), 4000);
    return () => clearInterval(t);
  }, []);

  const moodDelta = (moodBefore && moodAfter) ? moodAfter - moodBefore : null;
  const moodEmojis = { 1:'😫', 2:'😟', 3:'😐', 4:'🙂', 5:'😊' };

  // Pick a motivational quote
  const quotes = [
    "Every moment of calm you create is a gift to yourself.",
    "You showed up for yourself today. That takes real strength.",
    "The practice isn't about being perfect — it's about showing up.",
    "You just proved that you can choose peace in any moment.",
    "This is what self-care looks like. You're doing it.",
    "Small steps, big changes. You're on the right path.",
    "Your nervous system thanks you for this pause.",
    "Consistency is kindness. You're being kind to yourself.",
  ];
  const quote = quotes[Math.floor(Math.random() * quotes.length)];

  // Confetti particles
  const confettiColors = ['#f59e0b', '#22c55e', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#f97316'];
  const confettiParticles = Array.from({ length: 40 }, (_, i) => ({
    left: `${Math.random() * 100}%`,
    delay: `${Math.random() * 2}s`,
    dur: `${2 + Math.random() * 2}s`,
    color: confettiColors[i % confettiColors.length],
    size: 4 + Math.random() * 6,
    rotation: Math.random() * 360,
    drift: (Math.random() - 0.5) * 60,
  }));

  const itemStyle = (idx) => ({
    opacity: visibleItems > idx ? 1 : 0,
    transform: visibleItems > idx ? 'translateY(0) scale(1)' : 'translateY(20px) scale(0.95)',
    transition: 'all 0.5s cubic-bezier(0.22,1,0.36,1)',
  });

  return (
    <div style={{
      position:'fixed', inset:0, zIndex:100, display:'flex', alignItems:'center', justifyContent:'center',
      background:'rgba(0,0,0,0.75)', backdropFilter:'blur(12px)', WebkitBackdropFilter:'blur(12px)',
    }}>
      {/* ── CONFETTI ──────────────────────── */}
      {showConfetti && confettiParticles.map((p, i) => (
        <div key={i} style={{
          position:'absolute', top:'-10px', left: p.left, width: `${p.size}px`, height: `${p.size}px`,
          background: p.color, borderRadius: p.size > 7 ? '2px' : '50%',
          opacity: 0.9, pointerEvents: 'none', zIndex: 101,
          transform: `rotate(${p.rotation}deg)`,
          animation: `hz-confetti-fall ${p.dur} ${p.delay} ease-in forwards`,
        }} />
      ))}

      <div style={{
        width:'90%', maxWidth:'420px', maxHeight:'90vh', overflowY:'auto',
        borderRadius:'28px', padding:'36px 28px 28px', textAlign:'center',
        background:`linear-gradient(180deg, ${theme.card} 0%, ${theme.bg} 100%)`,
        border:'1px solid rgba(255,255,255,0.08)',
        boxShadow:'0 20px 60px rgba(0,0,0,0.4)',
        position:'relative',
      }}>
        {/* ── ICON + TITLE ────────────────── */}
        <div style={itemStyle(0)}>
          <div style={{
            width:'80px', height:'80px', borderRadius:'24px', margin:'0 auto 16px',
            background:`linear-gradient(145deg, ${tech?.color || theme.accent}30, ${tech?.color || theme.accent}10)`,
            border:`2px solid ${tech?.color || theme.accent}30`,
            display:'flex', alignItems:'center', justifyContent:'center', fontSize:'40px',
            boxShadow:`0 8px 30px ${tech?.color || theme.accent}20`,
          }}>{tech?.icon || '✨'}</div>
          <h2 style={{ color:'#22c55e', fontSize:'24px', fontWeight:800, margin:'0 0 6px', fontFamily:"'Playfair Display', serif" }}>
            Session Complete!
          </h2>
          <p style={{ color:theme.textMuted, fontSize:'14px', margin:'0 0 24px' }}>{tech?.name || 'Exercise'} finished</p>
        </div>

        {/* ── MOOD IMPROVEMENT (if available) ─ */}
        {moodDelta !== null && (
          <div style={{ ...itemStyle(1), marginBottom:'20px' }}>
            <div style={{
              display:'flex', alignItems:'center', justifyContent:'center', gap:'16px',
              padding:'18px 24px', borderRadius:'20px',
              background: moodDelta > 0 ? 'rgba(34,197,94,0.08)' : moodDelta === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(239,68,68,0.06)',
              border: `1px solid ${moodDelta > 0 ? 'rgba(34,197,94,0.2)' : moodDelta === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(239,68,68,0.15)'}`,
            }}>
              <span style={{ fontSize:'32px' }}>{moodEmojis[moodBefore] || '😐'}</span>
              <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:'4px' }}>
                <span style={{ color: moodDelta > 0 ? '#22c55e' : moodDelta === 0 ? theme.textMuted : '#ef4444', fontSize:'20px', fontWeight:900 }}>
                  {moodDelta > 0 ? `+${moodDelta}` : moodDelta === 0 ? '→' : moodDelta}
                </span>
                <span style={{ fontSize:'10px', color:theme.textMuted, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.5px' }}>mood boost</span>
              </div>
              <span style={{ fontSize:'32px' }}>{moodEmojis[moodAfter] || '😐'}</span>
            </div>
            {moodDelta > 0 && <p style={{ color:'#22c55e', fontSize:'13px', marginTop:'10px', fontWeight:600 }}>
              {moodDelta >= 3 ? 'Incredible shift! That\'s a major improvement.' : moodDelta >= 2 ? 'Great improvement! You\'re doing amazing.' : 'Every step up matters. You made progress.'}
            </p>}
          </div>
        )}

        {/* ── STATS MILESTONES ─────────────── */}
        <div style={{ ...itemStyle(2), display:'flex', gap:'10px', marginBottom:'20px' }}>
          <div style={{
            flex:1, padding:'16px 12px', borderRadius:'16px', textAlign:'center',
            background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.06)',
          }}>
            <div style={{ fontSize:'14px', marginBottom:'4px' }}>🔥</div>
            <div style={{ color:'#ffffff', fontSize:'22px', fontWeight:800, lineHeight:1 }}>{prefs.stats.currentStreak}</div>
            <div style={{ color:theme.textMuted, fontSize:'10px', marginTop:'4px', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.5px' }}>Day Streak</div>
          </div>
          <div style={{
            flex:1, padding:'16px 12px', borderRadius:'16px', textAlign:'center',
            background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.06)',
          }}>
            <div style={{ fontSize:'14px', marginBottom:'4px' }}>⏱</div>
            <div style={{ color:'#ffffff', fontSize:'22px', fontWeight:800, lineHeight:1 }}>{prefs.stats.totalMinutes + (tech?.minutes || 0)}</div>
            <div style={{ color:theme.textMuted, fontSize:'10px', marginTop:'4px', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.5px' }}>Total Min</div>
          </div>
          <div style={{
            flex:1, padding:'16px 12px', borderRadius:'16px', textAlign:'center',
            background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.06)',
          }}>
            <div style={{ fontSize:'14px', marginBottom:'4px' }}>🌱</div>
            <div style={{ color:'#ffffff', fontSize:'22px', fontWeight:800, lineHeight:1 }}>{prefs.stats.sessionsCompleted + 1}</div>
            <div style={{ color:theme.textMuted, fontSize:'10px', marginTop:'4px', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.5px' }}>Sessions</div>
          </div>
        </div>

        {/* ── MOTIVATIONAL QUOTE ───────────── */}
        <div style={{ ...itemStyle(3), marginBottom:'24px' }}>
          <div style={{
            padding:'16px 20px', borderRadius:'16px',
            background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.06)',
            fontStyle:'italic',
          }}>
            <p style={{ color:theme.text, fontSize:'14px', lineHeight:1.7, margin:'0 0 8px' }}>"{quote}"</p>
            <p style={{ color:theme.textMuted, fontSize:'11px', margin:0, fontWeight:600 }}>— Your HelpZone companion</p>
          </div>
        </div>

        {/* ── CTA BUTTON ──────────────────── */}
        <div style={itemStyle(4)}>
          <button onClick={onContinue} className="hz-btn" style={{
            width:'100%', padding:'16px', borderRadius:'16px', fontSize:'15px', fontWeight:700,
            background:`linear-gradient(135deg, ${theme.accent}, ${theme.accent}cc)`,
            border:'none', color:'#ffffff',
            boxShadow:`0 4px 20px ${theme.accent}35`,
          }}>Continue →</button>
        </div>
      </div>
    </div>
  );
};

const TechniqueModal = ({ id, onClose, moodBefore, theme, username }) => {
  const { addMoodEntry } = usePrefs();
  const [showMoodAfter, setShowMoodAfter] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [savedAfterMood, setSavedAfterMood] = useState(null);

  const handleComplete = () => {
    if (moodBefore) setShowMoodAfter(true);
    else setShowCelebration(true);
  };

  const handleMoodAfter = (afterMood) => {
    addMoodEntry(moodBefore, afterMood, id);
    setSavedAfterMood(afterMood);
    setShowMoodAfter(false);
    setShowCelebration(true);
  };

  const handleCelebrationDone = () => {
    setShowCelebration(false);
    setShowReview(true);
  };

  const handleReviewDone = () => { onClose(savedAfterMood); };

  if (showReview) return <ReviewModal techniqueId={id} onDone={handleReviewDone} theme={theme} username={username} />;
  if (showCelebration) return <CelebrationScreen techniqueId={id} moodBefore={moodBefore} moodAfter={savedAfterMood} theme={theme} onContinue={handleCelebrationDone} />;
  if (showMoodAfter) return <MoodAfterModal onSelect={handleMoodAfter} theme={theme} />;

  const props = { onClose: handleComplete, theme, exerciseId: id };
  switch (id) {
    case 'box-breathing': case '478-breathing': case 'physiological-sigh': case 'coherent-breathing': return <BreathingExercise type={id} {...props} />;
    case 'alternate-nostril': return <AlternateNostril {...props} />;
    case 'cooling-breath': return <CoolingBreath {...props} />;
    case 'lions-breath': return <LionsBreath {...props} />;
    case 'guided-meditation': case 'body-scan': case 'loving-kindness': return <GuidedMeditation type={id} {...props} />;
    case 'sleep-story': return <SleepStory {...props} />;
    case 'yoga-nidra': return <YogaNidra {...props} />;
    case 'walking-meditation': return <WalkingMeditation {...props} />;
    case 'focus-meditation': return <FocusMeditation {...props} />;
    case 'rain-sounds': case 'ocean-waves': case 'forest-sounds': case 'white-noise': return <SoundTherapy type={id} {...props} />;
    case '54321-grounding': return <GroundingExercise {...props} />;
    case 'safe-place': return <SafePlace {...props} />;
    case 'rain-technique': return <RAINTechnique {...props} />;
    case 'butterfly-hug': return <ButterflyHug {...props} />;
    case 'ice-cube': return <IceCube {...props} />;
    case 'pmr': return <PMR {...props} />;
    case 'gentle-stretching': return <Stretching {...props} />;
    case 'worry-time': return <WorryTimeBox {...props} />;
    case 'thought-defusion': return <ThoughtDefusion {...props} />;
    case 'stop-technique': return <STOPTechnique {...props} />;
    case 'panic-helper': return <PanicHelper {...props} />;
    case 'immediate-calm': return <ImmediateCalm {...props} />;
    case 'daily-affirmations': return <Affirmations type="daily" {...props} />;
    case 'gratitude-practice': return <Affirmations type="gratitude" {...props} />;
    default: return null;
  }
};

// ============================================================================
// MAIN EXPORT
// ============================================================================
const HelpZone = (props) => (
  <PrefsProvider>
    <AmbientProvider>
      <HelpZoneInner {...props} />
    </AmbientProvider>
  </PrefsProvider>
);

export default HelpZone;