"""
Constants for HealthSphere Mental Health Support System
Contains all coping strategies, keywords, indicators, and crisis resources
"""

# ============================================================================
# COPING STRATEGIES
# ============================================================================

COPING_STRATEGIES = {
    'work': [
        {"title": "🧘 5-Minute Desk Reset", "description": "Close eyes. Roll shoulders. Take 5 deep breaths. This resets your nervous system.", "duration": "5 min"},
        {"title": "📝 Priority Pyramid", "description": "List top 3 tasks. Focus only on #1. Everything else waits.", "duration": "5 min"},
        {"title": "🚶 Walking Break", "description": "Step outside for 10 minutes. Movement reduces cortisol (stress hormone).", "duration": "10 min"},
        {"title": "⏰ Hard Stop Time", "description": "Set an alarm for when you MUST stop working today. Honor it.", "duration": "Ongoing"},
    ],
    'anxiety': [
        {"title": "🌊 5-4-3-2-1 Grounding", "description": "Name 5 things you see, 4 you hear, 3 you feel, 2 you smell, 1 you taste. Brings you to NOW.", "duration": "3 min"},
        {"title": "🫁 Box Breathing", "description": "Breathe in 4 counts, hold 4, out 4, hold 4. Repeat 4 times. Calms panic.", "duration": "2 min"},
        {"title": "🧊 Ice Cube Grip", "description": "Hold an ice cube until it melts. Grounds you in physical sensation.", "duration": "2 min"},
        {"title": "✍️ Worry Time-Box", "description": "Write worries down. Schedule 15 minutes tonight to think about them. Not now.", "duration": "5 min"},
    ],
    'sadness': [
        {"title": "☀️ Sunlight Exposure", "description": "Go outside for 10 minutes. Sun exposure boosts serotonin naturally.", "duration": "10 min"},
        {"title": "🎵 Mood-Match Music", "description": "Listen to sad songs first, then gradually shift to upbeat ones. Meets you where you are.", "duration": "15 min"},
        {"title": "💬 Text One Person", "description": "Send a simple 'thinking of you' text. Connection helps healing.", "duration": "2 min"},
        {"title": "🛁 Comfort Activity", "description": "Do one small comfort: warm drink, soft blanket, or favorite snack.", "duration": "10 min"},
    ],
    'relationships': [
        {"title": "💭 Perspective Shift", "description": "Write how the other person might be feeling. What's their side?", "duration": "5 min"},
        {"title": "📱 Delay Response", "description": "Wait 24 hours before responding to conflict. Let emotions settle.", "duration": "Ongoing"},
        {"title": "❤️ Recall a Good Memory", "description": "Think of one positive moment with this person. Hold onto it.", "duration": "3 min"},
        {"title": "✍️ Write Unsent Letter", "description": "Write everything you want to say. Don't send it. Just release it.", "duration": "10 min"},
    ],
    'health': [
        {"title": "💧 Hydrate Now", "description": "Drink a full glass of water right now. Dehydration affects mood.", "duration": "1 min"},
        {"title": "🧘 Body Scan", "description": "Close eyes. Notice each body part from toes to head. Release tension.", "duration": "5 min"},
        {"title": "📞 Schedule Appointment", "description": "If worried about health, book a doctor visit. Action reduces anxiety.", "duration": "5 min"},
        {"title": "🌙 Sleep Prep", "description": "Tonight, put away screens 30 min before bed. Read or stretch instead.", "duration": "Ongoing"},
    ],
    'finances': [
        {"title": "📊 One Number", "description": "Check just one account balance. Awareness is the first step.", "duration": "2 min"},
        {"title": "🛑 24-Hour Rule", "description": "Before any non-essential purchase, wait 24 hours.", "duration": "Ongoing"},
        {"title": "📝 Write 3 Expenses", "description": "List 3 small expenses you can cut this week.", "duration": "5 min"},
        {"title": "💰 Find One Resource", "description": "Search for one financial help resource in your area.", "duration": "10 min"},
    ],
    'tired': [
        {"title": "😴 Power Nap", "description": "Set alarm for 20 minutes. Close eyes. Even rest without sleep helps.", "duration": "20 min"},
        {"title": "🚿 Cold Water Splash", "description": "Splash cold water on your face and wrists. Instant alertness.", "duration": "1 min"},
        {"title": "🧊 Ice Cube Trick", "description": "Hold an ice cube. The sensation activates your nervous system.", "duration": "2 min"},
        {"title": "📵 Screen Break", "description": "Close all screens for 15 minutes. Let your eyes and mind rest.", "duration": "15 min"},
    ],
    'overwhelmed': [
        {"title": "🛑 Full Stop", "description": "Stop everything for 2 minutes. Just breathe. Nothing else.", "duration": "2 min"},
        {"title": "📋 Brain Dump", "description": "Write every thought on paper. Don't organize. Just empty your mind.", "duration": "5 min"},
        {"title": "1️⃣ One Thing Only", "description": "Pick ONE task. Ignore everything else until it's done.", "duration": "Varies"},
        {"title": "🙅 Say No", "description": "Identify one commitment you can cancel or postpone today.", "duration": "5 min"},
    ],
    'crisis': [
        {"title": "🆘 Call 988 Now", "description": "The Suicide & Crisis Lifeline is free, confidential, 24/7.", "duration": "Immediate"},
        {"title": "💬 Text HOME to 741741", "description": "Connect with a trained crisis counselor via text.", "duration": "Immediate"},
        {"title": "🏥 Go to Nearest ER", "description": "If in immediate danger, please seek emergency help now.", "duration": "Immediate"},
        {"title": "👤 Tell Someone Now", "description": "Call or text one person you trust. Tell them how you feel.", "duration": "Immediate"},
    ],
    'positive': [
        {"title": "📖 Journal This Moment", "description": "Write down what's making you happy so you can revisit it later.", "duration": "5 min"},
        {"title": "🤝 Share the Joy", "description": "Tell someone about your good mood. Positivity spreads.", "duration": "5 min"},
        {"title": "📸 Capture It", "description": "Take a photo or write a note to remember this feeling.", "duration": "2 min"},
        {"title": "💪 Ride the Wave", "description": "Use this energy! Tackle something you've been putting off.", "duration": "Varies"},
    ],
    'default': [
        {"title": "🧘 Mindful Minute", "description": "Close your eyes. Take 10 slow breaths. Focus only on breathing.", "duration": "1 min"},
        {"title": "🚶 Step Outside", "description": "Go outside for 5 minutes. Fresh air and light help mood.", "duration": "5 min"},
        {"title": "💧 Drink Water", "description": "Have a glass of water. Hydration affects how we feel.", "duration": "1 min"},
        {"title": "📵 Mini Digital Detox", "description": "Put your phone in another room for 30 minutes.", "duration": "30 min"},
    ]
}

# ============================================================================
# TOPIC KEYWORDS
# ============================================================================

TOPIC_KEYWORDS = {
    'work': ['work', 'job', 'boss', 'coworker', 'colleague', 'office', 'meeting', 'deadline', 'project', 'fired', 'promotion', 'career', 'interview', 'salary', 'manager', 'employee', 'workplace', 'client', 'presentation'],
    'anxiety': ['anxious', 'anxiety', 'worried', 'worry', 'nervous', 'panic', 'scared', 'fear', 'afraid', 'terrified', 'dread', 'uneasy', 'tense', 'restless', 'overthinking', 'what if'],
    'sadness': ['sad', 'depressed', 'depression', 'unhappy', 'miserable', 'hopeless', 'crying', 'tears', 'lonely', 'alone', 'empty', 'numb', 'grief', 'loss', 'heartbroken', 'devastated'],
    'relationships': ['relationship', 'partner', 'boyfriend', 'girlfriend', 'husband', 'wife', 'spouse', 'friend', 'family', 'mother', 'father', 'parent', 'sibling', 'brother', 'sister', 'argument', 'fight', 'breakup', 'divorce', 'dating'],
    'health': ['health', 'sick', 'illness', 'pain', 'hurt', 'doctor', 'hospital', 'diagnosis', 'symptom', 'disease', 'medical', 'medication', 'surgery', 'injury', 'chronic', 'disability'],
    'finances': ['money', 'financial', 'debt', 'bills', 'rent', 'mortgage', 'loan', 'credit', 'savings', 'budget', 'expensive', 'afford', 'broke', 'income', 'payment', 'bank'],
    'tired': ['tired', 'exhausted', 'fatigue', 'sleep', 'insomnia', 'drained', 'burnout', 'worn out', 'no energy', 'sleepy', 'restless night'],
    'overwhelmed': ['overwhelmed', 'too much', 'cant handle', 'drowning', 'stressed', 'stress', 'pressure', 'overloaded', 'chaotic', 'out of control', 'breaking point'],
    'crisis': ['suicide', 'suicidal', 'kill myself', 'want to die', 'end my life', 'hurt myself', 'self harm', 'no reason to live', 'better off dead', 'end it all']
}

# ============================================================================
# MENTAL HEALTH CONDITION INDICATORS
# ============================================================================

CONDITION_INDICATORS = {
    'depression': {
        'keywords': ['depressed', 'depression', 'hopeless', 'worthless', 'empty', 'numb', 'no motivation', 'cant get out of bed', 'no energy', 'dont care anymore'],
        'description': 'Signs of depressive symptoms',
        'severity_threshold': 3
    },
    'anxiety_disorder': {
        'keywords': ['constant worry', 'panic attack', 'cant stop thinking', 'racing thoughts', 'heart racing', 'cant breathe', 'impending doom', 'always anxious'],
        'description': 'Signs of anxiety-related concerns',
        'severity_threshold': 3
    },
    'burnout': {
        'keywords': ['burned out', 'burnout', 'exhausted', 'cant do this anymore', 'drained', 'no motivation for work', 'hate my job', 'overworked'],
        'description': 'Signs of burnout',
        'severity_threshold': 2
    },
    'social_isolation': {
        'keywords': ['no friends', 'all alone', 'nobody cares', 'isolated', 'withdrawn', 'dont want to see anyone', 'pushing people away'],
        'description': 'Signs of social isolation',
        'severity_threshold': 2
    },
    'grief': {
        'keywords': ['lost someone', 'passed away', 'died', 'death', 'mourning', 'grieving', 'miss them', 'gone forever'],
        'description': 'Signs of grief and loss',
        'severity_threshold': 1
    }
}

# ============================================================================
# CRISIS KEYWORDS
# ============================================================================

CRISIS_KEYWORDS = {
    'severe': ['suicide', 'kill myself', 'end my life', 'want to die', 'better off dead', 
               'no reason to live', 'can\'t go on', 'ending it all'],
    'high': ['self harm', 'hurt myself', 'cutting', 'harm myself', 'worthless', 
             'hopeless', 'can\'t take it', 'give up'],
    'moderate': ['extremely depressed', 'severe anxiety', 'panic attack', 
                 'can\'t cope', 'overwhelming', 'breaking down']
}

# ============================================================================
# CRISIS RESOURCES
# ============================================================================

CRISIS_RESOURCES = {
    'severe': {
        'level': 'CRITICAL',
        'message': '⚠️ **Immediate Support Needed** - Please reach out for help right now.',
        'resources': [
            {'name': 'National Suicide Prevention Lifeline', 'contact': '988', 'description': 'Free, confidential support 24/7'},
            {'name': 'Crisis Text Line', 'contact': 'Text HOME to 741741', 'description': 'Free crisis counseling via text'},
            {'name': 'Emergency Services', 'contact': '911', 'description': 'For immediate life-threatening situations'},
        ]
    },
    'high': {
        'level': 'HIGH PRIORITY',
        'message': '⚠️ **Please Consider Professional Support** - You don\'t have to face this alone.',
        'resources': [
            {'name': 'Crisis Text Line', 'contact': 'Text HOME to 741741', 'description': 'Free crisis counseling via text'},
            {'name': 'SAMHSA Helpline', 'contact': '1-800-662-4357', 'description': 'Mental health support'},
        ]
    },
    'moderate': {
        'level': 'ELEVATED',
        'message': '💙 **Support Available** - Consider reaching out for additional help.',
        'resources': [
            {'name': 'SAMHSA Helpline', 'contact': '1-800-662-4357', 'description': 'Mental health support'},
            {'name': 'Psychology Today', 'contact': 'psychologytoday.com/us/therapists', 'description': 'Find therapists in your area'},
        ]
    }
}
