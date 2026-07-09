# ============================================================================
# CRISIS HANDLING MODULE - HealthSphere v7.0
# Enhanced crisis detection, CBT techniques, and safety protocols
# ============================================================================

from datetime import datetime
from typing import Dict, List, Tuple, Optional
import re

# ============================================================================
# CRISIS LEVEL DEFINITIONS
# ============================================================================

CRISIS_LEVELS = {
    'none': 0,
    'low': 1,
    'moderate': 2,
    'high': 3,
    'critical': 4
}

# ============================================================================
# ENHANCED CRISIS DETECTION PATTERNS
# ============================================================================

CRISIS_PATTERNS = {
    'critical': {
        'weight': 4,
        'patterns': [
            # Explicit suicidal ideation
            r'\b(want|going|planning|thinking about|considering)\s*(to\s*)?(kill|end|hurt)\s*(myself|my life|it all)\b',
            r'\b(suicidal|suicide)\b',
            r'\bdon\'?t\s*want\s*to\s*(live|be alive|exist)\b',
            r'\b(end|take)\s*(my|this)\s*life\b',
            r'\bbetter\s*off\s*(dead|without me)\b',
            r'\bno\s*(reason|point)\s*(to|in)\s*(live|living|go on|continue)\b',
            r'\bsaying\s*goodbye\b',
            r'\bfinal\s*(goodbye|letter|message)\b',
            r'\bgive\s*away\s*(my|all)\s*(stuff|things|possessions)\b',
            r'\bwon\'?t\s*be\s*(around|here)\s*(much longer|anymore|soon)\b',
        ],
        'keywords': [
            'kill myself', 'end my life', 'suicide', 'suicidal',
            'want to die', 'rather be dead', 'better off dead',
            'no reason to live', 'cant go on', 'end it all',
            'take my life', 'not worth living', 'goodbye forever'
        ]
    },
    'high': {
        'weight': 3,
        'patterns': [
            r'\b(self[- ]?harm|cut(ting)?\s*(myself)?|hurt(ing)?\s*myself)\b',
            r'\bhate\s*(myself|my life|everything)\b',
            r'\b(feel|feeling)\s*(completely\s*)?(hopeless|worthless|empty)\b',
            r'\bno\s*one\s*(cares|would miss me|loves me)\b',
            r'\bcan\'?t\s*(take|handle|do)\s*(it|this)\s*(anymore)?\b',
            r'\b(everything|life)\s*is\s*(pointless|meaningless)\b',
            r'\bwish\s*i\s*(wasn\'?t|were never)\s*(born|alive|here)\b',
        ],
        'keywords': [
            'self harm', 'cutting', 'hurt myself', 'hate myself',
            'hopeless', 'worthless', 'empty inside', 'no one cares',
            'cant take it anymore', 'give up', 'pointless',
            'wish i wasnt born', 'burden to everyone', 'trapped'
        ]
    },
    'moderate': {
        'weight': 2,
        'patterns': [
            r'\b(really|very|extremely|so)\s*(depressed|anxious|scared|alone)\b',
            r'\b(panic|anxiety)\s*attack\b',
            r'\bcan\'?t\s*(sleep|eat|function|cope)\b',
            r'\b(dark|bad|negative)\s*(thoughts|thinking|place)\b',
            r'\bfeeling\s*(overwhelmed|numb|disconnected)\b',
            r'\blosing\s*(control|my mind|hope)\b',
            r'\bisolat(ed|ing)\s*(myself)?\b',
        ],
        'keywords': [
            'very depressed', 'panic attack', 'cant cope', 'dark thoughts',
            'overwhelmed', 'numb', 'disconnected', 'losing control',
            'isolating', 'breaking down', 'falling apart', 'spiraling'
        ]
    },
    'low': {
        'weight': 1,
        'patterns': [
            r'\b(feeling|felt)\s*(sad|down|low|bad|upset)\b',
            r'\b(stressed|anxious|worried|nervous)\b',
            r'\b(struggling|having\s*a\s*hard\s*time)\b',
            r'\bnot\s*(okay|ok|fine|good|great)\b',
            r'\b(lonely|alone)\b',
            r'\b(tired|exhausted)\s*(of|from)\b',
        ],
        'keywords': [
            'sad', 'down', 'stressed', 'anxious', 'worried',
            'struggling', 'not okay', 'lonely', 'tired', 'frustrated',
            'upset', 'unhappy', 'difficult time'
        ]
    }
}

# ============================================================================
# CBT TECHNIQUES DATABASE
# ============================================================================

CBT_TECHNIQUES = {
    'cognitive_restructuring': {
        'name': 'Cognitive Restructuring',
        'description': 'Challenge and reframe negative thought patterns',
        'icon': '🧠',
        'suitable_for': ['negative_thinking', 'depression', 'anxiety', 'low_self_esteem'],
        'crisis_levels': ['low', 'moderate'],
        'steps': [
            {
                'title': 'Identify the Thought',
                'instruction': 'What negative thought is bothering you right now?',
                'prompt': 'Write down the exact thought that\'s causing you distress.',
                'example': '"I\'m a failure and nothing will ever get better."'
            },
            {
                'title': 'Examine the Evidence',
                'instruction': 'What evidence supports this thought? What evidence contradicts it?',
                'prompt': 'List facts (not feelings) for and against this thought.',
                'example': 'For: I failed one test. Against: I passed 5 other tests this semester.'
            },
            {
                'title': 'Find Thinking Traps',
                'instruction': 'Are you falling into any of these patterns?',
                'traps': [
                    {'name': 'All-or-Nothing', 'description': 'Seeing things in black and white'},
                    {'name': 'Catastrophizing', 'description': 'Expecting the worst outcome'},
                    {'name': 'Mind Reading', 'description': 'Assuming you know what others think'},
                    {'name': 'Fortune Telling', 'description': 'Predicting negative futures'},
                    {'name': 'Emotional Reasoning', 'description': 'Believing feelings are facts'},
                    {'name': 'Should Statements', 'description': 'Rigid rules about how things must be'},
                    {'name': 'Labeling', 'description': 'Defining yourself by one thing'},
                    {'name': 'Personalization', 'description': 'Blaming yourself for everything'}
                ]
            },
            {
                'title': 'Reframe the Thought',
                'instruction': 'Create a more balanced, realistic thought.',
                'prompt': 'Write a new thought that acknowledges the difficulty but is more accurate.',
                'example': '"I\'m struggling right now, but I\'ve overcome challenges before and can learn from this."'
            }
        ]
    },
    'grounding_5_4_3_2_1': {
        'name': '5-4-3-2-1 Grounding',
        'description': 'Anchor yourself to the present moment using your senses',
        'icon': '🌿',
        'suitable_for': ['anxiety', 'panic', 'dissociation', 'overwhelming_emotions'],
        'crisis_levels': ['moderate', 'high'],
        'steps': [
            {
                'sense': 'sight',
                'count': 5,
                'instruction': 'Look around and name 5 things you can SEE',
                'examples': ['the color of the wall', 'a plant', 'your hands', 'a light', 'a window'],
                'color': '#4facfe'
            },
            {
                'sense': 'touch',
                'count': 4,
                'instruction': 'Notice 4 things you can TOUCH or FEEL',
                'examples': ['your feet on the floor', 'the texture of your clothes', 'the air on your skin', 'the chair beneath you'],
                'color': '#43e97b'
            },
            {
                'sense': 'hearing',
                'count': 3,
                'instruction': 'Listen for 3 things you can HEAR',
                'examples': ['distant traffic', 'your breathing', 'a clock ticking'],
                'color': '#fa709a'
            },
            {
                'sense': 'smell',
                'count': 2,
                'instruction': 'Notice 2 things you can SMELL',
                'examples': ['fresh air', 'coffee', 'soap on your hands'],
                'color': '#fee140'
            },
            {
                'sense': 'taste',
                'count': 1,
                'instruction': 'Notice 1 thing you can TASTE',
                'examples': ['the taste in your mouth', 'take a sip of water', 'a mint'],
                'color': '#a8edea'
            }
        ],
        'completion_message': 'You\'ve reconnected with the present moment. Take a deep breath. You are here. You are safe.'
    },
    'behavioral_activation': {
        'name': 'Behavioral Activation',
        'description': 'Small actions to break the cycle of depression',
        'icon': '🎯',
        'suitable_for': ['depression', 'low_motivation', 'isolation'],
        'crisis_levels': ['low', 'moderate'],
        'activities': [
            {
                'category': 'Physical',
                'icon': '🚶',
                'suggestions': [
                    'Take a 5-minute walk outside',
                    'Stretch for 2 minutes',
                    'Splash cold water on your face',
                    'Change into fresh clothes',
                    'Open a window for fresh air'
                ]
            },
            {
                'category': 'Social',
                'icon': '💬',
                'suggestions': [
                    'Send a text to someone you trust',
                    'Watch a video call with a friend',
                    'Comment something kind online',
                    'Pet an animal',
                    'Smile at yourself in the mirror'
                ]
            },
            {
                'category': 'Accomplishment',
                'icon': '✅',
                'suggestions': [
                    'Make your bed',
                    'Wash one dish',
                    'Delete 5 old emails',
                    'Water a plant',
                    'Write down one thing you\'re grateful for'
                ]
            },
            {
                'category': 'Pleasurable',
                'icon': '🎵',
                'suggestions': [
                    'Listen to a favorite song',
                    'Look at photos that make you happy',
                    'Have a warm drink',
                    'Watch a funny video',
                    'Smell something pleasant'
                ]
            }
        ]
    },
    'thought_defusion': {
        'name': 'Thought Defusion',
        'description': 'Create distance between you and your thoughts',
        'icon': '☁️',
        'suitable_for': ['rumination', 'intrusive_thoughts', 'anxiety'],
        'crisis_levels': ['low', 'moderate'],
        'techniques': [
            {
                'name': 'Leaves on a Stream',
                'instruction': 'Imagine your thoughts as leaves floating down a stream. Don\'t push them away - just watch them drift by.',
                'duration': '3 minutes'
            },
            {
                'name': 'Singing the Thought',
                'instruction': 'Take your negative thought and sing it to "Happy Birthday" or another silly tune.',
                'duration': '1 minute'
            },
            {
                'name': '"I notice I\'m having the thought that..."',
                'instruction': 'Prefix your negative thought with this phrase to create distance.',
                'example': 'Instead of "I\'m worthless" → "I notice I\'m having the thought that I\'m worthless"'
            },
            {
                'name': 'Thank Your Mind',
                'instruction': 'When a negative thought appears, simply say "Thanks for that thought, mind" and let it go.',
                'duration': 'Ongoing'
            }
        ]
    },
    'safety_planning': {
        'name': 'Safety Planning',
        'description': 'Create a personalized plan for crisis moments',
        'icon': '🛡️',
        'suitable_for': ['suicidal_ideation', 'self_harm', 'crisis'],
        'crisis_levels': ['high', 'critical'],
        'sections': [
            {
                'title': 'Warning Signs',
                'prompt': 'What thoughts, feelings, or situations tell me a crisis might be developing?',
                'examples': ['Feeling very alone', 'Thinking everyone would be better off without me', 'Not sleeping for days']
            },
            {
                'title': 'Internal Coping Strategies',
                'prompt': 'Things I can do by myself to take my mind off problems:',
                'examples': ['Deep breathing', 'Going for a walk', 'Taking a shower', 'Playing with my pet']
            },
            {
                'title': 'People Who Can Distract Me',
                'prompt': 'People I can call or places I can go to take my mind off things:',
                'examples': ['Friend\'s name', 'Coffee shop', 'Library', 'Family member']
            },
            {
                'title': 'People I Can Ask for Help',
                'prompt': 'People I can tell I\'m in crisis:',
                'examples': ['Trusted friend', 'Family member', 'Therapist', 'Doctor']
            },
            {
                'title': 'Professional Resources',
                'prompt': 'Professionals and crisis lines I can contact:',
                'default_resources': True
            },
            {
                'title': 'Making My Environment Safe',
                'prompt': 'Steps to make my environment safer:',
                'examples': ['Remove or lock up medications', 'Give car keys to someone', 'Stay with someone']
            },
            {
                'title': 'My Reasons for Living',
                'prompt': 'What matters most to me and is worth living for:',
                'examples': ['Family', 'Pets', 'Future goals', 'Things I want to experience']
            }
        ]
    },
    'breathing_exercises': {
        'name': 'Breathing Exercises',
        'description': 'Calm your nervous system with guided breathing',
        'icon': '🌬️',
        'suitable_for': ['anxiety', 'panic', 'stress', 'overwhelming_emotions'],
        'crisis_levels': ['low', 'moderate', 'high'],
        'exercises': [
            {
                'name': 'Box Breathing',
                'description': 'Used by Navy SEALs to stay calm under pressure',
                'pattern': {'inhale': 4, 'hold1': 4, 'exhale': 4, 'hold2': 4},
                'cycles': 4,
                'total_time': '2 minutes'
            },
            {
                'name': '4-7-8 Relaxation',
                'description': 'Activates your parasympathetic nervous system',
                'pattern': {'inhale': 4, 'hold': 7, 'exhale': 8},
                'cycles': 4,
                'total_time': '2.5 minutes'
            },
            {
                'name': 'Physiological Sigh',
                'description': 'The fastest way to calm down (Stanford research)',
                'pattern': {'inhale1': 2, 'inhale2': 1, 'exhale': 6},
                'instruction': 'Double inhale through nose, long exhale through mouth',
                'cycles': 3,
                'total_time': '30 seconds'
            }
        ]
    },
    'radical_acceptance': {
        'name': 'Radical Acceptance',
        'description': 'Accepting reality as it is, not as we wish it were',
        'icon': '🙏',
        'suitable_for': ['grief', 'loss', 'unchangeable_situations', 'anger'],
        'crisis_levels': ['moderate', 'high'],
        'steps': [
            {
                'title': 'Acknowledge Reality',
                'instruction': 'State the facts of what happened without judgment.',
                'prompt': 'What is the reality I\'m struggling to accept?'
            },
            {
                'title': 'Recognize Your Response',
                'instruction': 'Notice how you\'re fighting against this reality.',
                'prompt': 'What thoughts, feelings, or behaviors show I\'m resisting?'
            },
            {
                'title': 'Accept with Your Body',
                'instruction': 'Relax your face, hands, and stomach. Breathe deeply.',
                'prompt': 'Let your body soften and release tension.'
            },
            {
                'title': 'Practice the Half-Smile',
                'instruction': 'Slightly turn up the corners of your mouth. This signals acceptance to your brain.',
                'prompt': 'Maintain a gentle half-smile while breathing.'
            },
            {
                'title': 'Use Accepting Self-Talk',
                'instruction': 'Repeat accepting statements to yourself.',
                'examples': [
                    '"This is how things are right now."',
                    '"I can\'t change what already happened."',
                    '"This moment is as it should be, even if I don\'t like it."',
                    '"Accepting doesn\'t mean approving."'
                ]
            }
        ]
    }
}

# ============================================================================
# CRISIS RESOURCES BY COUNTRY
# ============================================================================

CRISIS_RESOURCES = {
    'default': {
        'name': 'International Association for Suicide Prevention',
        'description': 'Find a crisis center in your country',
        'url': 'https://www.iasp.info/resources/Crisis_Centres/',
        'available': '24/7'
    },
    'US': {
        'hotlines': [
            {
                'name': '988 Suicide & Crisis Lifeline',
                'number': '988',
                'description': 'Free, confidential support 24/7',
                'url': 'https://988lifeline.org',
                'text': 'Text HOME to 741741',
                'primary': True
            },
            {
                'name': 'Crisis Text Line',
                'number': 'Text HOME to 741741',
                'description': 'Free crisis counseling via text',
                'url': 'https://www.crisistextline.org'
            },
            {
                'name': 'SAMHSA National Helpline',
                'number': '1-800-662-4357',
                'description': 'Mental health & substance abuse',
                'url': 'https://www.samhsa.gov/find-help/national-helpline'
            },
            {
                'name': 'Veterans Crisis Line',
                'number': '988, Press 1',
                'description': 'For veterans and their families',
                'url': 'https://www.veteranscrisisline.net'
            }
        ]
    },
    'UK': {
        'hotlines': [
            {
                'name': 'Samaritans',
                'number': '116 123',
                'description': 'Free, confidential support 24/7',
                'url': 'https://www.samaritans.org',
                'email': 'jo@samaritans.org',
                'primary': True
            },
            {
                'name': 'SHOUT',
                'number': 'Text SHOUT to 85258',
                'description': 'Free crisis text service',
                'url': 'https://www.giveusashout.org'
            },
            {
                'name': 'CALM',
                'number': '0800 58 58 58',
                'description': 'For men, 5pm-midnight',
                'url': 'https://www.thecalmzone.net'
            }
        ]
    },
    'IN': {
        'hotlines': [
            {
                'name': 'iCall',
                'number': '9152987821',
                'description': 'Psychosocial helpline',
                'url': 'https://icallhelpline.org',
                'hours': 'Mon-Sat, 8am-10pm',
                'primary': True
            },
            {
                'name': 'Vandrevala Foundation',
                'number': '1860-2662-345',
                'description': '24/7 mental health support',
                'url': 'https://www.vandrevalafoundation.com'
            },
            {
                'name': 'NIMHANS',
                'number': '080-46110007',
                'description': 'National mental health helpline',
                'url': 'https://nimhans.ac.in'
            },
            {
                'name': 'Snehi',
                'number': '044-24640050',
                'description': 'Emotional support helpline',
                'url': 'https://snehaindia.org'
            }
        ]
    },
    'CA': {
        'hotlines': [
            {
                'name': 'Crisis Services Canada',
                'number': '988',
                'description': '24/7 crisis support',
                'url': 'https://www.crisisservicescanada.ca',
                'text': 'Text 988',
                'primary': True
            },
            {
                'name': 'Kids Help Phone',
                'number': '1-800-668-6868',
                'description': 'For youth under 29',
                'url': 'https://kidshelpphone.ca'
            }
        ]
    },
    'AU': {
        'hotlines': [
            {
                'name': 'Lifeline Australia',
                'number': '13 11 14',
                'description': '24/7 crisis support',
                'url': 'https://www.lifeline.org.au',
                'text': 'Text 0477 13 11 14',
                'primary': True
            },
            {
                'name': 'Beyond Blue',
                'number': '1300 22 4636',
                'description': 'Anxiety and depression support',
                'url': 'https://www.beyondblue.org.au'
            }
        ]
    }
}

# ============================================================================
# CRISIS DETECTION FUNCTIONS
# ============================================================================

def detect_crisis_level(text: str, conversation_history: List[Dict] = None) -> Tuple[str, int, Dict]:
    """
    Detect crisis level from text with context awareness.
    
    Returns:
        Tuple of (crisis_level, confidence_score, details)
    """
    text_lower = text.lower()
    
    # Track matches for detailed response
    matches = {
        'critical': [],
        'high': [],
        'moderate': [],
        'low': []
    }
    
    # Check each crisis level
    for level, data in CRISIS_PATTERNS.items():
        # Check regex patterns
        for pattern in data['patterns']:
            if re.search(pattern, text_lower):
                matches[level].append(('pattern', pattern))
        
        # Check keywords
        for keyword in data['keywords']:
            if keyword in text_lower:
                matches[level].append(('keyword', keyword))
    
    # Determine highest level with matches
    detected_level = 'none'
    confidence = 0
    
    for level in ['critical', 'high', 'moderate', 'low']:
        if matches[level]:
            detected_level = level
            # Confidence based on number of matches
            confidence = min(len(matches[level]) * 25, 100)
            break
    
    # Context analysis if history provided
    escalation_detected = False
    if conversation_history and len(conversation_history) >= 2:
        recent_messages = [m.get('message', '') for m in conversation_history[-5:] if m.get('role') == 'user']
        
        # Check for escalation pattern
        prev_levels = []
        for msg in recent_messages[:-1]:
            prev_level, _, _ = detect_crisis_level(msg)
            prev_levels.append(CRISIS_LEVELS.get(prev_level, 0))
        
        current_level_num = CRISIS_LEVELS.get(detected_level, 0)
        if prev_levels and current_level_num > max(prev_levels):
            escalation_detected = True
            confidence = min(confidence + 20, 100)
    
    details = {
        'matches': {k: len(v) for k, v in matches.items() if v},
        'matched_patterns': matches[detected_level] if detected_level != 'none' else [],
        'escalation_detected': escalation_detected,
        'requires_immediate_response': detected_level in ['critical', 'high'],
        'recommended_techniques': get_recommended_techniques(detected_level, text_lower)
    }
    
    return detected_level, confidence, details


def get_recommended_techniques(crisis_level: str, text: str) -> List[str]:
    """Get recommended CBT techniques based on crisis level and content."""
    recommendations = []
    
    # Always recommend breathing for moderate+ crisis
    if crisis_level in ['moderate', 'high', 'critical']:
        recommendations.append('breathing_exercises')
    
    if crisis_level == 'critical':
        recommendations.append('safety_planning')
        recommendations.append('grounding_5_4_3_2_1')
    elif crisis_level == 'high':
        recommendations.append('grounding_5_4_3_2_1')
        recommendations.append('radical_acceptance')
    elif crisis_level == 'moderate':
        recommendations.append('grounding_5_4_3_2_1')
        recommendations.append('thought_defusion')
    elif crisis_level == 'low':
        recommendations.append('cognitive_restructuring')
        recommendations.append('behavioral_activation')
    
    # Content-specific recommendations
    anxiety_words = ['anxious', 'panic', 'worried', 'nervous', 'scared']
    depression_words = ['depressed', 'sad', 'hopeless', 'empty', 'numb']
    rumination_words = ['cant stop thinking', 'keep thinking', 'over and over', 'stuck in my head']
    
    if any(word in text for word in anxiety_words):
        if 'grounding_5_4_3_2_1' not in recommendations:
            recommendations.append('grounding_5_4_3_2_1')
    
    if any(word in text for word in depression_words):
        if 'behavioral_activation' not in recommendations:
            recommendations.append('behavioral_activation')
    
    if any(word in text for word in rumination_words):
        if 'thought_defusion' not in recommendations:
            recommendations.append('thought_defusion')
    
    return recommendations[:3]  # Return top 3


def get_crisis_response(crisis_level: str, username: str, country: str = 'US') -> Dict:
    """
    Generate appropriate crisis response based on level.
    """
    response = {
        'level': crisis_level,
        'show_banner': crisis_level in ['moderate', 'high', 'critical'],
        'banner_type': 'warning' if crisis_level == 'moderate' else 'critical' if crisis_level in ['high', 'critical'] else None,
        'immediate_action_required': crisis_level == 'critical',
        'message': '',
        'resources': None,
        'techniques': [],
        'show_safety_plan': crisis_level in ['high', 'critical']
    }
    
    if crisis_level == 'critical':
        response['message'] = f"{username}, I'm concerned about what you've shared. Your life matters, and I want to make sure you're safe right now."
        response['resources'] = CRISIS_RESOURCES.get(country, CRISIS_RESOURCES.get('US', CRISIS_RESOURCES['default']))
        response['techniques'] = [CBT_TECHNIQUES['breathing_exercises'], CBT_TECHNIQUES['safety_planning']]
        response['cta'] = 'Please reach out to a crisis line right now. They are trained to help.'
        
    elif crisis_level == 'high':
        response['message'] = f"{username}, I hear that you're going through something really difficult. You don't have to face this alone."
        response['resources'] = CRISIS_RESOURCES.get(country, CRISIS_RESOURCES.get('US', CRISIS_RESOURCES['default']))
        response['techniques'] = [CBT_TECHNIQUES['grounding_5_4_3_2_1'], CBT_TECHNIQUES['breathing_exercises']]
        response['cta'] = 'Would you like to try a grounding exercise together, or would you prefer to talk to someone trained in crisis support?'
        
    elif crisis_level == 'moderate':
        response['message'] = f"I can sense you're struggling right now, {username}. Let's work through this together."
        response['techniques'] = [CBT_TECHNIQUES['grounding_5_4_3_2_1'], CBT_TECHNIQUES['thought_defusion']]
        response['cta'] = 'Would a grounding exercise help you feel more centered right now?'
        
    elif crisis_level == 'low':
        response['message'] = None  # No interruption needed, but offer help
        response['techniques'] = [CBT_TECHNIQUES['cognitive_restructuring'], CBT_TECHNIQUES['behavioral_activation']]
        response['offer_techniques'] = True
        
    return response


def get_cbt_technique(technique_id: str) -> Optional[Dict]:
    """Get a specific CBT technique by ID."""
    return CBT_TECHNIQUES.get(technique_id)


def get_crisis_resources(country: str = None) -> Dict:
    """Get crisis resources for a specific country."""
    if country and country.upper() in CRISIS_RESOURCES:
        return CRISIS_RESOURCES[country.upper()]
    return CRISIS_RESOURCES.get('US', CRISIS_RESOURCES['default'])


def analyze_session_risk(messages: List[Dict]) -> Dict:
    """
    Analyze overall session risk level and patterns.
    """
    if not messages:
        return {'overall_risk': 'none', 'risk_score': 0, 'patterns': []}
    
    user_messages = [m for m in messages if m.get('role') == 'user']
    
    crisis_levels = []
    all_matches = []
    
    for msg in user_messages:
        level, confidence, details = detect_crisis_level(msg.get('message', ''))
        crisis_levels.append((level, confidence))
        if details.get('matched_patterns'):
            all_matches.extend(details['matched_patterns'])
    
    # Calculate overall risk
    level_scores = [CRISIS_LEVELS.get(l[0], 0) * (l[1] / 100) for l in crisis_levels]
    avg_score = sum(level_scores) / len(level_scores) if level_scores else 0
    max_score = max([CRISIS_LEVELS.get(l[0], 0) for l in crisis_levels]) if crisis_levels else 0
    
    # Detect patterns
    patterns = []
    if max_score >= 3:
        patterns.append('high_risk_statements_detected')
    if len([l for l in crisis_levels if CRISIS_LEVELS.get(l[0], 0) >= 2]) > len(crisis_levels) / 2:
        patterns.append('persistent_distress')
    if len(crisis_levels) >= 2:
        recent_levels = [CRISIS_LEVELS.get(l[0], 0) for l in crisis_levels[-3:]]
        if recent_levels == sorted(recent_levels):
            patterns.append('escalating_distress')
    
    # Map score to overall risk level
    if max_score >= 4 or avg_score >= 3:
        overall_risk = 'critical'
    elif max_score >= 3 or avg_score >= 2:
        overall_risk = 'high'
    elif max_score >= 2 or avg_score >= 1:
        overall_risk = 'moderate'
    elif max_score >= 1:
        overall_risk = 'low'
    else:
        overall_risk = 'none'
    
    return {
        'overall_risk': overall_risk,
        'risk_score': round(avg_score, 2),
        'max_risk_detected': max(crisis_levels, key=lambda x: CRISIS_LEVELS.get(x[0], 0))[0] if crisis_levels else 'none',
        'patterns': patterns,
        'total_concerning_messages': len([l for l in crisis_levels if CRISIS_LEVELS.get(l[0], 0) >= 2]),
        'requires_followup': overall_risk in ['high', 'critical']
    }


# ============================================================================
# FLASK ROUTES (to be added to main.py)
# ============================================================================

"""
Add these routes to your main.py:

from crisis_handling import (
    detect_crisis_level, 
    get_crisis_response, 
    get_cbt_technique,
    get_crisis_resources,
    analyze_session_risk,
    CBT_TECHNIQUES,
    CRISIS_RESOURCES
)

@app.route('/api/crisis/detect', methods=['POST'])
def detect_crisis():
    '''Real-time crisis detection endpoint'''
    data = request.json
    text = data.get('text', '')
    username = data.get('username', '')
    country = data.get('country', 'US')
    
    # Get conversation history if available
    history = []
    if username:
        history = list(db.chats.find({
            'username': username,
            'archived': {'$ne': True}
        }).sort('timestamp', -1).limit(10))
    
    level, confidence, details = detect_crisis_level(text, history)
    response = get_crisis_response(level, username, country)
    
    # Log crisis event if significant
    if level in ['moderate', 'high', 'critical']:
        db.crisis_events.insert_one({
            'username': username,
            'level': level,
            'confidence': confidence,
            'timestamp': datetime.utcnow(),
            'details': details
        })
    
    return jsonify({
        'level': level,
        'confidence': confidence,
        'details': details,
        'response': response
    })


@app.route('/api/crisis/resources/<country>', methods=['GET'])
def get_resources(country):
    '''Get crisis resources for a country'''
    resources = get_crisis_resources(country)
    return jsonify(resources)


@app.route('/api/cbt/techniques', methods=['GET'])
def get_all_techniques():
    '''Get all available CBT techniques'''
    return jsonify(CBT_TECHNIQUES)


@app.route('/api/cbt/technique/<technique_id>', methods=['GET'])
def get_technique(technique_id):
    '''Get a specific CBT technique'''
    technique = get_cbt_technique(technique_id)
    if technique:
        return jsonify(technique)
    return jsonify({'error': 'Technique not found'}), 404


@app.route('/api/safety-plan', methods=['POST'])
def save_safety_plan():
    '''Save user's safety plan'''
    data = request.json
    username = data.get('username')
    plan = data.get('plan')
    
    if not username or not plan:
        return jsonify({'error': 'Missing data'}), 400
    
    user = db.users.find_one({'username': username})
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    # Encrypt sensitive data in production!
    safety_plan = {
        'user_id': str(user['_id']),
        'username': username,
        'plan': plan,
        'created_at': datetime.utcnow(),
        'updated_at': datetime.utcnow()
    }
    
    # Upsert - update if exists, insert if not
    db.safety_plans.update_one(
        {'username': username},
        {'$set': safety_plan},
        upsert=True
    )
    
    return jsonify({'success': True, 'message': 'Safety plan saved'})


@app.route('/api/safety-plan/<username>', methods=['GET'])
def get_safety_plan(username):
    '''Get user's safety plan'''
    plan = db.safety_plans.find_one({'username': username})
    if plan:
        plan['_id'] = str(plan['_id'])
        return jsonify(plan)
    return jsonify({'error': 'No safety plan found'}), 404

"""