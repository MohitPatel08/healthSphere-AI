"""
Sentiment Analysis Module for HealthSphere
Contains all sentiment analysis functions including mental health-specific analysis
"""

from utils.constants import CRISIS_KEYWORDS


def analyze_mental_health_sentiment(text):
    """
    Mental health-specific sentiment analysis - much more accurate than TextBlob
    Returns: sentiment score from -1.0 (very negative) to +1.0 (very positive)
    """
    # Weighted sentiment keywords for mental health context
    negative_keywords = {
        # Severe negative (weight: -2.0)
        'suicidal': -2.0, 'hopeless': -2.0, 'worthless': -2.0, 'cant go on': -2.0,
        'want to die': -2.0, 'kill myself': -2.0, 'end my life': -2.0,
        
        # High negative (weight: -1.5)
        'depressed': -1.5, 'anxious': -1.5, 'overwhelmed': -1.5, 'hate myself': -1.5,
        'terrible': -1.5, 'awful': -1.5, 'miserable': -1.5, 'devastating': -1.5,
        
        # Moderate negative (weight: -1.0)
        'sad': -1.0, 'stressed': -1.0, 'worried': -1.0, 'tired': -1.0,
        'upset': -1.0, 'frustrated': -1.0, 'lonely': -1.0, 'scared': -1.0,
        'afraid': -1.0, 'angry': -1.0, 'hurt': -1.0, 'broken': -1.0,
        
        # Mild negative (weight: -0.5)
        'nervous': -0.5, 'concerned': -0.5, 'uneasy': -0.5, 'uncomfortable': -0.5,
        'annoyed': -0.5, 'bothered': -0.5, 'unhappy': -0.5
    }
    
    positive_keywords = {
        # Strong positive (weight: +2.0)
        'happy': +2.0, 'grateful': +2.0, 'hopeful': +2.0, 'proud': +2.0,
        'excited': +2.0, 'wonderful': +2.0, 'amazing': +2.0, 'love': +2.0,
        
        # Moderate positive (weight: +1.0)
        'better': +1.0, 'good': +1.0, 'okay': +1.0, 'fine': +1.0,
        'managing': +1.0, 'coping': +1.0, 'improving': +1.0, 'helpful': +1.0,
        
        # Mild positive (weight: +0.5)
        'trying': +0.5, 'working on it': +0.5, 'hoping': +0.5
    }
    
    # Context modifiers (phrases that change meaning)
    context_modifiers = {
        "i'm fine": -0.8,        # Often means "not fine" in therapy
        "i guess": -0.3,         # Indicates uncertainty/resignation
        "whatever": -0.5,        # Indicates giving up
        "it is what it is": -0.4, # Resignation
        "trying my best": -0.2,  # Often with feeling of failure
        "but": -0.3,             # Negates previous positive
        "just": -0.2,            # Minimizing ("just tired" = very tired)
        "really": +0.5,          # Intensifier for adjacent words
        "very": +0.5,            # Intensifier
        "extremely": +0.7,       # Strong intensifier
        "a little": -0.3,        # Minimizer
        "kind of": -0.3,         # Minimizer
        "sort of": -0.3          # Minimizer
    }
    
    text_lower = text.lower()
    score = 0
    
    # Check context modifiers first (they override keywords)
    for phrase, weight in context_modifiers.items():
        if phrase in text_lower:
            score += weight
    
    # Check negative keywords
    for keyword, weight in negative_keywords.items():
        if keyword in text_lower:
            score += weight
    
    # Check positive keywords
    for keyword, weight in positive_keywords.items():
        if keyword in text_lower:
            score += weight
    
    # Normalize to -1 to +1 scale (divide by 5 to scale down)
    normalized = max(min(score / 5.0, 1.0), -1.0)
    
    return normalized


def check_crisis_keywords_optimized(text):
    """Check for crisis keywords - enhanced with implicit patterns"""
    explicit_keywords = [
        'suicide', 'suicidal', 'kill myself', 'want to die', 
        'end my life', 'end it all', 'take my life',
        'hurt myself', 'self harm', 'no reason to live'
    ]
    
    implicit_patterns = [
        'better off without me', 'cant go on', 'no point anymore',
        'nobody would care', 'want it to stop', 'tired of living',
        'wish i wasnt here', 'disappear forever', 'burden to everyone'
    ]
    
    text_lower = text.lower()
    
    for keyword in explicit_keywords:
        if keyword in text_lower:
            return {'detected': True, 'level': 'severe', 'type': 'explicit'}
    
    for pattern in implicit_patterns:
        if pattern in text_lower:
            return {'detected': True, 'level': 'high', 'type': 'implicit'}
    
    return {'detected': False, 'level': 'none', 'type': None}


def analyze_sentiment(text):
    """Analyze sentiment with mental health focus"""
    mh_score = analyze_mental_health_sentiment(text)
    
    crisis = check_crisis_keywords_optimized(text)
    if crisis['detected']:
        return 'crisis'
    
    if mh_score <= -0.4:
        return 'negative'
    elif mh_score >= 0.3:
        return 'positive'
    else:
        return 'neutral'
