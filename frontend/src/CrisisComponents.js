import React, { useState, useEffect, useRef, useCallback } from 'react';

// ============================================================================
// CRISIS BANNER COMPONENT
// Prominent, direct alert when crisis language is detected
// ============================================================================

export const CrisisBanner = ({ 
  level, 
  username, 
  resources, 
  onDismiss, 
  onStartGrounding, 
  onStartBreathing,
  onOpenSafetyPlan,
  onCallHotline 
}) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [pulseAnimation, setPulseAnimation] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setPulseAnimation(false), 5000);
    return () => clearTimeout(timer);
  }, []);

  if (!level || level === 'none' || level === 'low') return null;

  const config = {
    critical: {
      bg: 'linear-gradient(135deg, #dc2626 0%, #991b1b 100%)',
      borderColor: '#fca5a5',
      icon: '🆘',
      title: 'We\'re Here For You',
      subtitle: 'Your safety matters most right now',
      showHotline: true,
      showSafetyPlan: true
    },
    high: {
      bg: 'linear-gradient(135deg, #ea580c 0%, #c2410c 100%)',
      borderColor: '#fdba74',
      icon: '💙',
      title: 'You Don\'t Have to Face This Alone',
      subtitle: 'Support is available right now',
      showHotline: true,
      showSafetyPlan: true
    },
    moderate: {
      bg: 'linear-gradient(135deg, #d97706 0%, #b45309 100%)',
      borderColor: '#fcd34d',
      icon: '🤗',
      title: 'I Notice You\'re Struggling',
      subtitle: 'Let\'s work through this together',
      showHotline: false,
      showSafetyPlan: false
    }
  };

  const c = config[level] || config.moderate;
  const primaryHotline = resources?.hotlines?.find(h => h.primary) || resources?.hotlines?.[0];

  return (
    <div className={`crisis-banner ${pulseAnimation ? 'pulse' : ''}`} style={{
      background: c.bg,
      borderColor: c.borderColor
    }}>
      <button onClick={onDismiss} className="banner-close-btn" aria-label="Dismiss">×</button>

      <div className="banner-header">
        <span className="banner-icon">{c.icon}</span>
        <div>
          <h3 className="banner-title">{c.title}</h3>
          <p className="banner-subtitle">{c.subtitle}</p>
        </div>
      </div>

      {isExpanded && (
        <div className="banner-content">
          {c.showHotline && primaryHotline && (
            <div className="hotline-box">
              <div className="hotline-info">
                <span className="hotline-name">{primaryHotline.name}</span>
                <span className="hotline-number">{primaryHotline.number}</span>
                {primaryHotline.description && (
                  <span className="hotline-desc">{primaryHotline.description}</span>
                )}
              </div>
              <button onClick={() => onCallHotline?.(primaryHotline)} className="call-button">
                📞 Call Now
              </button>
            </div>
          )}

          <div className="banner-actions">
            <button onClick={onStartBreathing} className="action-btn-primary">
              🌬️ Breathing Exercise
            </button>
            <button onClick={onStartGrounding} className="action-btn-secondary">
              🌿 Grounding (5-4-3-2-1)
            </button>
            {c.showSafetyPlan && (
              <button onClick={onOpenSafetyPlan} className="action-btn-secondary">
                🛡️ Safety Plan
              </button>
            )}
          </div>

          <p className="reassurance">
            {level === 'critical' 
              ? "These feelings can pass. Please reach out to someone who can help right now."
              : "Whatever you're feeling is valid. Let's take this one moment at a time."
            }
          </p>
        </div>
      )}

      <button onClick={() => setIsExpanded(!isExpanded)} className="expand-toggle">
        {isExpanded ? '▲ Show less' : '▼ Show support options'}
      </button>
    </div>
  );
};

// ============================================================================
// BREATHING EXERCISE COMPONENT
// ============================================================================

export const BreathingExercise = ({ onComplete, onClose, exercise = 'box' }) => {
  const [phase, setPhase] = useState('ready');
  const [count, setCount] = useState(0);
  const [cycle, setCycle] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState(exercise);
  
  const intervalRef = useRef(null);
  const audioContext = useRef(null);

  const exercises = {
    box: {
      name: 'Box Breathing',
      description: 'Equal counts for calm focus',
      phases: [
        { name: 'inhale', duration: 4, instruction: 'Breathe In', color: '#4facfe' },
        { name: 'hold', duration: 4, instruction: 'Hold', color: '#43e97b' },
        { name: 'exhale', duration: 4, instruction: 'Breathe Out', color: '#fa709a' },
        { name: 'hold2', duration: 4, instruction: 'Hold', color: '#fee140' }
      ],
      cycles: 4
    },
    '478': {
      name: '4-7-8 Relaxation',
      description: 'Deep relaxation technique',
      phases: [
        { name: 'inhale', duration: 4, instruction: 'Breathe In', color: '#4facfe' },
        { name: 'hold', duration: 7, instruction: 'Hold', color: '#43e97b' },
        { name: 'exhale', duration: 8, instruction: 'Breathe Out', color: '#fa709a' }
      ],
      cycles: 4
    },
    physiological: {
      name: 'Physiological Sigh',
      description: 'Fastest way to calm down',
      phases: [
        { name: 'inhale', duration: 2, instruction: 'Quick Inhale', color: '#4facfe' },
        { name: 'inhale2', duration: 1, instruction: 'One More Sip', color: '#667eea' },
        { name: 'exhale', duration: 6, instruction: 'Long Exhale', color: '#fa709a' }
      ],
      cycles: 3
    }
  };

  const currentExercise = exercises[selectedExercise];
  const totalCycles = currentExercise.cycles;

  const playTone = useCallback((frequency = 440, duration = 0.2) => {
    try {
      if (!audioContext.current) {
        audioContext.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      const oscillator = audioContext.current.createOscillator();
      const gainNode = audioContext.current.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.current.destination);
      
      oscillator.frequency.value = frequency;
      oscillator.type = 'sine';
      gainNode.gain.setValueAtTime(0.1, audioContext.current.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.current.currentTime + duration);
      
      oscillator.start(audioContext.current.currentTime);
      oscillator.stop(audioContext.current.currentTime + duration);
    } catch (e) {
      // Audio not supported
    }
  }, []);

  const startExercise = () => {
    setIsActive(true);
    setPhase('inhale');
    setCycle(1);
    setCount(currentExercise.phases[0].duration);
    playTone(523);
  };

  useEffect(() => {
    if (!isActive || phase === 'ready' || phase === 'complete') return;

    intervalRef.current = setInterval(() => {
      setCount(prev => {
        if (prev <= 1) {
          const phases = currentExercise.phases;
          const currentIndex = phases.findIndex(p => p.name === phase);
          const nextIndex = (currentIndex + 1) % phases.length;
          
          if (nextIndex === 0) {
            if (cycle >= totalCycles) {
              setPhase('complete');
              setIsActive(false);
              playTone(784, 0.5);
              onComplete?.();
              return 0;
            }
            setCycle(c => c + 1);
          }
          
          const nextPhase = phases[nextIndex];
          setPhase(nextPhase.name);
          playTone(nextIndex === 0 ? 523 : 440);
          return nextPhase.duration;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(intervalRef.current);
  }, [isActive, phase, cycle, currentExercise, totalCycles, playTone, onComplete]);

  const getCurrentPhaseInfo = () => {
    if (phase === 'ready') return { instruction: 'Ready?', color: '#94a3b8' };
    if (phase === 'complete') return { instruction: 'Well Done', color: '#10b981' };
    return currentExercise.phases.find(p => p.name === phase) || { instruction: '', color: '#94a3b8' };
  };

  const phaseInfo = getCurrentPhaseInfo();
  
  const getCircleScale = () => {
    if (!isActive) return 1;
    if (phase.includes('inhale')) return 1.3;
    if (phase === 'exhale') return 0.7;
    return 1;
  };

  return (
    <div className="breathing-overlay">
      <div className="breathing-container">
        <button onClick={onClose} className="close-btn">×</button>
        
        <div className="breathing-header">
          <h2>🌬️ Breathing Exercise</h2>
          <p>{phase === 'ready' ? 'Choose a breathing pattern to begin' : currentExercise.description}</p>
        </div>

        {phase === 'ready' && (
          <div className="exercise-selector">
            {Object.entries(exercises).map(([key, ex]) => (
              <button
                key={key}
                onClick={() => setSelectedExercise(key)}
                className={`exercise-option ${selectedExercise === key ? 'active' : ''}`}
              >
                <span className="exercise-name">{ex.name}</span>
                <span className="exercise-desc">{ex.description}</span>
              </button>
            ))}
          </div>
        )}

        <div className="circle-container">
          <div 
            className="breathing-circle"
            style={{
              transform: `scale(${getCircleScale()})`,
              background: `radial-gradient(circle, ${phaseInfo.color}40 0%, ${phaseInfo.color}10 100%)`,
              borderColor: phaseInfo.color,
              boxShadow: isActive ? `0 0 60px ${phaseInfo.color}50` : 'none'
            }}
          >
            <span className="count-number">{isActive && phase !== 'complete' ? count : ''}</span>
            <span className="instruction" style={{color: phaseInfo.color}}>{phaseInfo.instruction}</span>
          </div>
          
          {isActive && phase !== 'complete' && (
            <div className="cycle-indicator">Cycle {cycle} of {totalCycles}</div>
          )}
        </div>

        <div className="breathing-actions">
          {phase === 'ready' && (
            <button onClick={startExercise} className="start-btn">
              Begin {exercises[selectedExercise].name}
            </button>
          )}
          {phase === 'complete' && (
            <>
              <p className="complete-message">Take a moment to notice how you feel. 💙</p>
              <button onClick={() => { setPhase('ready'); setCycle(0); }} className="again-btn">
                Do Another Round
              </button>
              <button onClick={onClose} className="done-btn">I Feel Better</button>
            </>
          )}
          {isActive && phase !== 'complete' && (
            <button onClick={() => { setIsActive(false); setPhase('ready'); setCycle(0); }} className="stop-btn">
              Stop
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// GROUNDING EXERCISE (5-4-3-2-1)
// ============================================================================

export const GroundingExercise = ({ onComplete, onClose }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [responses, setResponses] = useState({});
  const [inputValue, setInputValue] = useState('');
  const [isComplete, setIsComplete] = useState(false);

  const steps = [
    {
      sense: 'See',
      count: 5,
      emoji: '👁️',
      instruction: 'Look around and name 5 things you can SEE',
      color: '#4facfe',
      examples: ['the color of the wall', 'a light', 'your hands', 'a window', 'something blue']
    },
    {
      sense: 'Touch',
      count: 4,
      emoji: '✋',
      instruction: 'Notice 4 things you can TOUCH or FEEL',
      color: '#43e97b',
      examples: ['your feet on the floor', 'the texture of your clothes', 'the air', 'your chair']
    },
    {
      sense: 'Hear',
      count: 3,
      emoji: '👂',
      instruction: 'Listen for 3 things you can HEAR',
      color: '#fa709a',
      examples: ['distant sounds', 'your breathing', 'a clock or fan']
    },
    {
      sense: 'Smell',
      count: 2,
      emoji: '👃',
      instruction: 'Notice 2 things you can SMELL',
      color: '#fee140',
      examples: ['fresh air', 'your soap or lotion']
    },
    {
      sense: 'Taste',
      count: 1,
      emoji: '👅',
      instruction: 'Notice 1 thing you can TASTE',
      color: '#a8edea',
      examples: ['the taste in your mouth', 'take a sip of water']
    }
  ];

  const currentStepData = steps[currentStep];
  const currentResponses = responses[currentStep] || [];

  const addResponse = () => {
    if (!inputValue.trim()) return;
    
    const newResponses = [...currentResponses, inputValue.trim()];
    setResponses({ ...responses, [currentStep]: newResponses });
    setInputValue('');

    if (newResponses.length >= currentStepData.count) {
      setTimeout(() => {
        if (currentStep < steps.length - 1) {
          setCurrentStep(currentStep + 1);
        } else {
          setIsComplete(true);
          onComplete?.();
        }
      }, 500);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') addResponse();
  };

  if (isComplete) {
    return (
      <div className="grounding-overlay">
        <div className="grounding-container complete">
          <button onClick={onClose} className="close-btn">×</button>
          
          <div className="complete-container">
            <div className="complete-icon">🌿</div>
            <h2>You're Here. You're Safe.</h2>
            <p>You've reconnected with the present moment. Take a deep breath and notice how you feel.</p>
            
            <div className="response-summary">
              {steps.map((step, idx) => (
                <div key={idx} className="summary-step" style={{borderLeftColor: step.color}}>
                  <span className="summary-emoji">{step.emoji}</span>
                  <div className="summary-items">
                    {(responses[idx] || []).map((item, i) => (
                      <span key={i} className="summary-item">{item}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <button onClick={onClose} className="done-btn">I Feel More Grounded</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grounding-overlay">
      <div className="grounding-container" style={{borderColor: currentStepData.color}}>
        <button onClick={onClose} className="close-btn">×</button>
        
        <div className="progress-bar">
          {steps.map((step, idx) => (
            <div 
              key={idx}
              className={`progress-dot ${idx <= currentStep ? 'active' : ''}`}
              style={{background: idx <= currentStep ? step.color : '#e2e8f0'}}
            />
          ))}
        </div>

        <div className="step-container">
          <div className="sense-emoji" style={{color: currentStepData.color}}>
            {currentStepData.emoji}
          </div>
          <h2 style={{color: currentStepData.color}}>
            {currentStepData.count} things you can {currentStepData.sense}
          </h2>
          <p className="step-instruction">{currentStepData.instruction}</p>

          <div className="response-bubbles">
            {[...Array(currentStepData.count)].map((_, idx) => (
              <div 
                key={idx}
                className={`response-bubble ${currentResponses[idx] ? 'filled' : ''}`}
                style={{
                  borderColor: currentStepData.color,
                  background: currentResponses[idx] ? currentStepData.color : 'white',
                  color: currentResponses[idx] ? 'white' : '#94a3b8'
                }}
              >
                {currentResponses[idx] || (idx + 1)}
              </div>
            ))}
          </div>

          {currentResponses.length < currentStepData.count && (
            <div className="input-container">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={`E.g., ${currentStepData.examples[currentResponses.length] || '...'}`}
                style={{borderColor: currentStepData.color}}
                autoFocus
              />
              <button 
                onClick={addResponse}
                style={{background: currentStepData.color}}
                disabled={!inputValue.trim()}
              >
                Add
              </button>
            </div>
          )}

          <p className="examples-hint">
            💡 Examples: {currentStepData.examples.join(', ')}
          </p>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// CBT TECHNIQUES PANEL
// ============================================================================

export const CBTTechniquesPanel = ({ techniques = [], onSelectTechnique, onClose, compact = false }) => {
  const defaultTechniques = [
    {
      id: 'cognitive_restructuring',
      name: 'Challenge Negative Thoughts',
      icon: '🧠',
      color: '#667eea',
      shortDesc: 'Identify and reframe unhelpful thinking patterns'
    },
    {
      id: 'grounding_5_4_3_2_1',
      name: '5-4-3-2-1 Grounding',
      icon: '🌿',
      color: '#43e97b',
      shortDesc: 'Anchor yourself using your five senses'
    },
    {
      id: 'breathing_exercises',
      name: 'Breathing Exercises',
      icon: '🌬️',
      color: '#4facfe',
      shortDesc: 'Calm your nervous system'
    },
    {
      id: 'thought_defusion',
      name: 'Thought Defusion',
      icon: '☁️',
      color: '#a78bfa',
      shortDesc: 'Create distance from overwhelming thoughts'
    },
    {
      id: 'behavioral_activation',
      name: 'Small Positive Actions',
      icon: '🎯',
      color: '#fa709a',
      shortDesc: 'Break the cycle with tiny accomplishments'
    },
    {
      id: 'radical_acceptance',
      name: 'Radical Acceptance',
      icon: '🙏',
      color: '#fee140',
      shortDesc: 'Accept what you cannot change'
    }
  ];

  const displayTechniques = techniques.length > 0 ? techniques : defaultTechniques;

  if (compact) {
    return (
      <div className="cbt-compact">
        <span className="cbt-label">Try a technique:</span>
        <div className="cbt-chips">
          {displayTechniques.slice(0, 3).map((tech, idx) => (
            <button
              key={idx}
              onClick={() => onSelectTechnique?.(tech.id)}
              className="cbt-chip"
              style={{borderColor: tech.color}}
            >
              {tech.icon} {tech.name}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="cbt-panel">
      <div className="cbt-header">
        <h3>🧰 Coping Techniques</h3>
        {onClose && <button onClick={onClose} className="cbt-close-btn">×</button>}
      </div>
      <p className="cbt-subtitle">Evidence-based techniques to help you feel better</p>
      
      <div className="cbt-grid">
        {displayTechniques.map((tech, idx) => (
          <button
            key={idx}
            onClick={() => onSelectTechnique?.(tech.id)}
            className="cbt-card"
            style={{borderLeftColor: tech.color}}
          >
            <span className="cbt-icon">{tech.icon}</span>
            <div className="cbt-info">
              <span className="cbt-name">{tech.name}</span>
              <span className="cbt-desc">{tech.shortDesc}</span>
            </div>
            <span className="cbt-arrow">→</span>
          </button>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// QUICK REPLY CHIPS
// ============================================================================

export const QuickReplyChips = ({ onSelect, context = 'general' }) => {
  const chipSets = {
    general: [
      { text: "I'm not sure how to explain", emoji: '🤔' },
      { text: "I feel overwhelmed", emoji: '😰' },
      { text: "I need a moment", emoji: '⏸️' },
      { text: "Can we try an exercise?", emoji: '🌿' }
    ],
    crisis: [
      { text: "I need help right now", emoji: '🆘' },
      { text: "I want to feel safe", emoji: '🛡️' },
      { text: "Let's try breathing", emoji: '🌬️' },
      { text: "I need to talk to someone", emoji: '📞' }
    ],
    stuck: [
      { text: "I don't know what to say", emoji: '💭' },
      { text: "It's hard to put into words", emoji: '🔇' },
      { text: "Everything feels like too much", emoji: '🌊' },
      { text: "I just need someone to listen", emoji: '👂' }
    ],
    closing: [
      { text: "I'm feeling a bit better", emoji: '🌤️' },
      { text: "I'd like to end the session", emoji: '👋' },
      { text: "Can I save some resources?", emoji: '📚' },
      { text: "Thank you for listening", emoji: '💙' }
    ]
  };

  const chips = chipSets[context] || chipSets.general;

  return (
    <div className="quick-replies">
      {chips.map((chip, idx) => (
        <button key={idx} onClick={() => onSelect(chip.text)} className="quick-reply-chip">
          {chip.emoji} {chip.text}
        </button>
      ))}
    </div>
  );
};

// ============================================================================
// SAFETY PLAN BUILDER
// ============================================================================

export const SafetyPlanBuilder = ({ existingPlan, onSave, onClose, username, resources }) => {
  const [plan, setPlan] = useState(existingPlan || {
    warningSignsThoughts: '',
    warningSignsFeelings: '',
    warningSignsBehaviors: '',
    copingStrategies: ['', '', ''],
    distractionPeople: [''],
    distractionPlaces: [''],
    helpPeople: [{ name: '', phone: '' }],
    professionals: [{ name: '', phone: '' }],
    safeEnvironment: [''],
    reasonsToLive: ['', '', '']
  });
  const [currentSection, setCurrentSection] = useState(0);
  const [isSaving, setIsSaving] = useState(false);

  const sections = [
    { title: 'Warning Signs', icon: '⚠️', description: 'What tells you a crisis might be developing?', color: '#f59e0b' },
    { title: 'Coping Strategies', icon: '🧘', description: 'Things you can do by yourself to feel better', color: '#10b981' },
    { title: 'People & Places for Distraction', icon: '👥', description: 'Who can help take your mind off things?', color: '#3b82f6' },
    { title: 'People to Ask for Help', icon: '💙', description: 'Who can you tell when you\'re in crisis?', color: '#8b5cf6' },
    { title: 'Professional Resources', icon: '📞', description: 'Crisis lines and professionals to contact', color: '#ec4899' },
    { title: 'Making My Environment Safe', icon: '🏠', description: 'Steps to reduce access to means', color: '#6366f1' },
    { title: 'Reasons for Living', icon: '💛', description: 'What matters most to you?', color: '#f97316' }
  ];

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave?.(plan);
    } finally {
      setIsSaving(false);
    }
  };

  const updateArrayField = (field, index, value) => {
    const newArray = [...(plan[field] || [])];
    newArray[index] = value;
    setPlan({ ...plan, [field]: newArray });
  };

  const addArrayItem = (field, defaultValue = '') => {
    const newArray = [...(plan[field] || []), defaultValue];
    setPlan({ ...plan, [field]: newArray });
  };

  const renderSection = () => {
    switch (currentSection) {
      case 0:
        return (
          <div className="section-content">
            <label>Thoughts that warn me:</label>
            <textarea
              value={plan.warningSignsThoughts}
              onChange={(e) => setPlan({ ...plan, warningSignsThoughts: e.target.value })}
              placeholder="e.g., 'Everyone would be better off without me'"
            />
            <label>Feelings that warn me:</label>
            <textarea
              value={plan.warningSignsFeelings}
              onChange={(e) => setPlan({ ...plan, warningSignsFeelings: e.target.value })}
              placeholder="e.g., 'Feeling completely numb or empty'"
            />
            <label>Behaviors that warn me:</label>
            <textarea
              value={plan.warningSignsBehaviors}
              onChange={(e) => setPlan({ ...plan, warningSignsBehaviors: e.target.value })}
              placeholder="e.g., 'Isolating myself, not sleeping'"
            />
          </div>
        );
      
      case 1:
        return (
          <div className="section-content">
            <p className="hint">Things you can do alone without contacting anyone:</p>
            {plan.copingStrategies.map((strategy, idx) => (
              <input
                key={idx}
                type="text"
                value={strategy}
                onChange={(e) => updateArrayField('copingStrategies', idx, e.target.value)}
                placeholder={['Go for a walk', 'Take a shower', 'Listen to music'][idx] || 'Another strategy...'}
              />
            ))}
            <button onClick={() => addArrayItem('copingStrategies')} className="add-more-btn">+ Add More</button>
          </div>
        );
      
      case 2:
        return (
          <div className="section-content">
            <label>People who can distract me:</label>
            {plan.distractionPeople.map((person, idx) => (
              <input
                key={idx}
                type="text"
                value={person}
                onChange={(e) => updateArrayField('distractionPeople', idx, e.target.value)}
                placeholder="Name and how to reach them"
              />
            ))}
            <button onClick={() => addArrayItem('distractionPeople')} className="add-more-btn">+ Add Person</button>
            
            <label style={{marginTop: '20px'}}>Places I can go:</label>
            {plan.distractionPlaces.map((place, idx) => (
              <input
                key={idx}
                type="text"
                value={place}
                onChange={(e) => updateArrayField('distractionPlaces', idx, e.target.value)}
                placeholder="e.g., Coffee shop, Library, Park"
              />
            ))}
            <button onClick={() => addArrayItem('distractionPlaces')} className="add-more-btn">+ Add Place</button>
          </div>
        );
      
      case 3:
        return (
          <div className="section-content">
            <p className="hint">People you can tell you're in crisis:</p>
            {plan.helpPeople.map((person, idx) => (
              <div key={idx} className="contact-row">
                <input
                  type="text"
                  value={person.name}
                  onChange={(e) => {
                    const newPeople = [...plan.helpPeople];
                    newPeople[idx] = { ...newPeople[idx], name: e.target.value };
                    setPlan({ ...plan, helpPeople: newPeople });
                  }}
                  placeholder="Name"
                />
                <input
                  type="tel"
                  value={person.phone}
                  onChange={(e) => {
                    const newPeople = [...plan.helpPeople];
                    newPeople[idx] = { ...newPeople[idx], phone: e.target.value };
                    setPlan({ ...plan, helpPeople: newPeople });
                  }}
                  placeholder="Phone"
                />
              </div>
            ))}
            <button onClick={() => addArrayItem('helpPeople', { name: '', phone: '' })} className="add-more-btn">+ Add Person</button>
          </div>
        );
      
      case 4:
        return (
          <div className="section-content">
            {resources?.hotlines && (
              <div className="resources-box">
                <h4>📞 Crisis Hotlines</h4>
                {resources.hotlines.map((hotline, idx) => (
                  <div key={idx} className="resource-item">
                    <span className="resource-name">{hotline.name}</span>
                    <span className="resource-number">{hotline.number}</span>
                  </div>
                ))}
              </div>
            )}
            <label>My therapist/counselor:</label>
            {plan.professionals.map((pro, idx) => (
              <div key={idx} className="contact-row">
                <input
                  type="text"
                  value={pro.name}
                  onChange={(e) => {
                    const newPros = [...plan.professionals];
                    newPros[idx] = { ...newPros[idx], name: e.target.value };
                    setPlan({ ...plan, professionals: newPros });
                  }}
                  placeholder="Name/Organization"
                />
                <input
                  type="tel"
                  value={pro.phone}
                  onChange={(e) => {
                    const newPros = [...plan.professionals];
                    newPros[idx] = { ...newPros[idx], phone: e.target.value };
                    setPlan({ ...plan, professionals: newPros });
                  }}
                  placeholder="Phone"
                />
              </div>
            ))}
          </div>
        );
      
      case 5:
        return (
          <div className="section-content">
            <p className="hint">Steps to make your environment safer during a crisis:</p>
            {plan.safeEnvironment.map((step, idx) => (
              <input
                key={idx}
                type="text"
                value={step}
                onChange={(e) => updateArrayField('safeEnvironment', idx, e.target.value)}
                placeholder={['Give medications to someone', 'Remove sharp objects', 'Stay with someone'][idx] || 'Another step...'}
              />
            ))}
            <button onClick={() => addArrayItem('safeEnvironment')} className="add-more-btn">+ Add Step</button>
          </div>
        );
      
      case 6:
        return (
          <div className="section-content">
            <p className="hint">What matters most to you? What's worth living for?</p>
            {plan.reasonsToLive.map((reason, idx) => (
              <input
                key={idx}
                type="text"
                value={reason}
                onChange={(e) => updateArrayField('reasonsToLive', idx, e.target.value)}
                placeholder={['Family/Friends', 'Future goals', 'Things I want to experience'][idx] || 'Another reason...'}
              />
            ))}
            <button onClick={() => addArrayItem('reasonsToLive')} className="add-more-btn">+ Add Reason</button>
          </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <div className="safety-plan-overlay">
      <div className="safety-plan-container">
        <button onClick={onClose} className="close-btn">×</button>
        
        <div className="safety-plan-header">
          <h2>🛡️ My Safety Plan</h2>
          <p>A personal guide for difficult moments</p>
        </div>

        <div className="section-tabs">
          {sections.map((section, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentSection(idx)}
              className={`section-tab ${currentSection === idx ? 'active' : ''}`}
              style={{
                background: currentSection === idx ? section.color : 'transparent',
                color: currentSection === idx ? 'white' : section.color,
                borderColor: section.color
              }}
            >
              {section.icon}
            </button>
          ))}
        </div>

        <div className="section-box" style={{borderColor: sections[currentSection].color}}>
          <h3 style={{color: sections[currentSection].color}}>
            {sections[currentSection].icon} {sections[currentSection].title}
          </h3>
          <p className="section-description">{sections[currentSection].description}</p>
          {renderSection()}
        </div>

        <div className="safety-plan-nav">
          <button
            onClick={() => setCurrentSection(Math.max(0, currentSection - 1))}
            disabled={currentSection === 0}
            className="nav-btn"
          >
            ← Previous
          </button>
          
          <span className="section-counter">{currentSection + 1} / {sections.length}</span>
          
          {currentSection < sections.length - 1 ? (
            <button onClick={() => setCurrentSection(currentSection + 1)} className="nav-btn-primary">
              Next →
            </button>
          ) : (
            <button onClick={handleSave} disabled={isSaving} className="save-btn">
              {isSaving ? 'Saving...' : '💾 Save Plan'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default {
  CrisisBanner,
  BreathingExercise,
  GroundingExercise,
  CBTTechniquesPanel,
  QuickReplyChips,
  SafetyPlanBuilder
};