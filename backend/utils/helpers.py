"""
Helper Functions for HealthSphere
Contains utility functions for mental health analysis, strategies, and patterns
"""

from datetime import datetime, timedelta
from config import db
from models.sentiment_analyzer import analyze_mental_health_sentiment, check_crisis_keywords_optimized
from models.emotion_detector import detect_emotions_optimized
from models.topic_detector import detect_topics
from utils.constants import COPING_STRATEGIES, CONDITION_INDICATORS, TOPIC_KEYWORDS


def get_personalized_strategies(text, sentiment, moods=None):
    """Get personalized coping strategies based on entry content"""
    topics = detect_topics(text)
    strategies = []
    
    if 'crisis' in topics or sentiment == 'crisis':
        return COPING_STRATEGIES['crisis']
    
    for topic in topics[:2]:
        topic_strategies = COPING_STRATEGIES.get(topic, [])
        for s in topic_strategies:
            if s not in strategies and len(strategies) < 4:
                strategies.append(s)
    
    if moods:
        mood_topic_map = {
            'anxious': 'anxiety', 
            'sad': 'sadness', 
            'stressed': 'overwhelmed', 
            'tired': 'tired', 
            'happy': 'positive', 
            'grateful': 'positive'
        }
        for mood in moods:
            if mood in mood_topic_map:
                topic = mood_topic_map[mood]
                for s in COPING_STRATEGIES.get(topic, [])[:1]:
                    if s not in strategies and len(strategies) < 4:
                        strategies.append(s)
    
    while len(strategies) < 4:
        for s in COPING_STRATEGIES['default']:
            if s not in strategies and len(strategies) < 4:
                strategies.append(s)
    
    return strategies[:4]


def analyze_mental_health_patterns(journals, moods):
    """Analyze patterns and generate mental health assessment"""
    analysis = {
        'conditions': [],
        'triggers': [],
        'patterns': [],
        'risk_level': 'low',
        'primary_concerns': [],
        'positive_factors': [],
        'recommendations': []
    }
    
    if not journals:
        return analysis
    
    all_text = ' '.join([j.get('content', '') for j in journals]).lower()
    all_topics = []
    sentiments = []
    
    for j in journals:
        all_topics.extend(j.get('topics', []))
        sentiments.append(j.get('sentiment', 'neutral'))
    
    # Detect potential conditions
    for condition, info in CONDITION_INDICATORS.items():
        count = sum(1 for kw in info['keywords'] if kw in all_text)
        if count >= info['severity_threshold']:
            analysis['conditions'].append({
                'name': condition.replace('_', ' ').title(),
                'description': info['description'],
                'indicator_count': count,
                'severity': 'high' if count >= info['severity_threshold'] * 2 else 'moderate'
            })
    
    # Identify triggers
    topic_counts = {}
    for t in all_topics:
        if t != 'default':
            topic_counts[t] = topic_counts.get(t, 0) + 1
    
    neg_entries = [j for j in journals if j.get('sentiment') == 'negative']
    for entry in neg_entries:
        for topic in entry.get('topics', []):
            if topic != 'default':
                analysis['triggers'].append({
                    'topic': topic.title(),
                    'date': entry.get('timestamp', datetime.utcnow()).strftime('%Y-%m-%d'),
                    'preview': entry.get('content', '')[:50] + '...'
                })
    
    # Remove duplicate triggers
    seen = set()
    unique_triggers = []
    for t in analysis['triggers']:
        key = t['topic']
        if key not in seen:
            seen.add(key)
            unique_triggers.append(t)
    analysis['triggers'] = unique_triggers[:5]
    
    # Identify patterns
    neg_count = sentiments.count('negative') + sentiments.count('crisis')
    pos_count = sentiments.count('positive')
    total = len(sentiments)
    
    if neg_count > total * 0.6:
        analysis['patterns'].append("Predominantly negative emotional state across entries")
    elif pos_count > total * 0.6:
        analysis['patterns'].append("Generally positive emotional state")
    else:
        analysis['patterns'].append("Mixed emotional states with fluctuations")
    
    if topic_counts.get('work', 0) >= 3:
        analysis['patterns'].append("Work-related stress appears frequently")
    if topic_counts.get('relationships', 0) >= 3:
        analysis['patterns'].append("Relationship concerns appear frequently")
    if topic_counts.get('anxiety', 0) >= 3:
        analysis['patterns'].append("Anxiety-related content appears frequently")
    if topic_counts.get('sadness', 0) >= 3:
        analysis['patterns'].append("Depressive content appears frequently")
    
    # Determine risk level
    crisis_count = sentiments.count('crisis')
    if crisis_count > 0:
        analysis['risk_level'] = 'high'
    elif neg_count > total * 0.7 or len(analysis['conditions']) >= 2:
        analysis['risk_level'] = 'moderate'
    else:
        analysis['risk_level'] = 'low'
    
    # Primary concerns
    if analysis['conditions']:
        for cond in analysis['conditions'][:3]:
            analysis['primary_concerns'].append(cond['description'])
    
    if topic_counts:
        top_topic = max(topic_counts, key=topic_counts.get)
        concern_map = {
            'work': 'Work-related stress affecting mental wellbeing',
            'anxiety': 'Elevated anxiety levels requiring attention',
            'sadness': 'Persistent low mood patterns',
            'relationships': 'Relationship challenges impacting emotional health',
            'health': 'Health concerns contributing to stress',
            'finances': 'Financial stress affecting mental state',
            'overwhelmed': 'Feeling overwhelmed and possibly approaching burnout',
            'tired': 'Chronic fatigue affecting daily functioning'
        }
        if top_topic in concern_map:
            analysis['primary_concerns'].append(concern_map[top_topic])
    
    # Positive factors
    if pos_count > 0:
        analysis['positive_factors'].append(f"{pos_count} positive journal entries recorded")
    
    gratitude_count = sum(1 for j in journals if j.get('entry_type') == 'gratitude')
    if gratitude_count > 0:
        analysis['positive_factors'].append(f"{gratitude_count} gratitude practices completed")
    
    if len(journals) >= 5:
        analysis['positive_factors'].append("Consistent journaling habit established")
    
    # Recommendations
    if analysis['risk_level'] == 'high':
        analysis['recommendations'].append("Consider speaking with a mental health professional")
        analysis['recommendations'].append("Reach out to a trusted friend or family member")
        analysis['recommendations'].append("Crisis resources: 988 (call/text) or 741741 (text HOME)")
    elif analysis['risk_level'] == 'moderate':
        analysis['recommendations'].append("Continue journaling to process emotions")
        analysis['recommendations'].append("Practice daily self-care activities")
        analysis['recommendations'].append("Consider speaking with a counselor or therapist")
    else:
        analysis['recommendations'].append("Maintain your current self-care practices")
        analysis['recommendations'].append("Continue regular journaling")
        analysis['recommendations'].append("Focus on activities that bring you joy")
    
    return analysis


def generate_report_insights(journals, moods, period='weekly'):
    """Generate personalized insights based on journal content"""
    insights = []
    
    if not journals:
        insights.append("📝 No entries this period. Try writing just one sentence about your day.")
        return insights
    
    sentiments = [j.get('sentiment', 'neutral') for j in journals]
    neg_count = sentiments.count('negative') + sentiments.count('crisis')
    pos_count = sentiments.count('positive')
    
    if moods and len(moods) >= 2:
        mood_values = [m['mood_value'] for m in moods]
        first_half = sum(mood_values[:len(mood_values)//2]) / max(1, len(mood_values)//2)
        second_half = sum(mood_values[len(mood_values)//2:]) / max(1, len(mood_values) - len(mood_values)//2)
        
        if second_half > first_half + 0.5:
            insights.append("📈 Your mood improved over this period. What helped? Try to do more of that.")
        elif second_half < first_half - 0.5:
            insights.append("📉 Your mood dipped recently. This is normal—be extra gentle with yourself.")
    
    if neg_count > len(sentiments) * 0.6:
        insights.append("💙 This was a tough period. Remember, it's okay to have difficult times.")
        insights.append("💭 You had more challenging entries. Consider adding one gratitude note daily.")
    elif pos_count > len(sentiments) * 0.6:
        insights.append("🌟 You had more positive moments than difficult ones. That's worth celebrating!")
    else:
        insights.append("⚖️ Your entries were balanced between highs and lows. That's a normal life rhythm.")
    
    all_topics = []
    for j in journals:
        all_topics.extend(j.get('topics', []))
    
    topic_counts = {}
    for t in all_topics:
        if t != 'default':
            topic_counts[t] = topic_counts.get(t, 0) + 1
    
    if topic_counts.get('work', 0) >= 2:
        insights.append("💼 Work came up frequently. Consider setting clearer work-life boundaries.")
    if topic_counts.get('relationships', 0) >= 2:
        insights.append("❤️ Relationships were on your mind. Connection matters—nurture what's important.")
    if topic_counts.get('anxiety', 0) >= 2:
        insights.append("🌊 Anxiety appeared often. Regular breathing exercises can help reduce baseline anxiety.")
    if topic_counts.get('sadness', 0) >= 2:
        insights.append("💙 Sadness was a theme. Consider speaking with someone you trust or a professional.")
    
    if len(journals) >= 5:
        insights.append(f"✍️ You wrote {len(journals)} entries! Consistent journaling builds self-awareness.")
    
    return insights[:5]


def detect_conversation_themes(messages):
    """Detect primary themes from conversation"""
    themes = []
    all_text = ' '.join([m['message'].lower() for m in messages])
    
    theme_keywords = {
        'Academic Stress': ['exam', 'test', 'study', 'grade', 'fail', 'pass', 'school', 'college', 'assignment', 'homework', 'quiz'],
        'Parental Pressure': ['parents', 'family', 'disappoint', 'proud', 'expectations', 'mom', 'dad', 'mother', 'father'],
        'Performance Anxiety': ['fail', 'failed', 'have to', 'need to', 'must', 'pressure', 'perform', 'succeed'],
        'Self-Worth': ['worth', 'value', 'enough', 'good enough', 'worthless', 'useless', 'failure'],
        'Social Pressure': ['friends', 'others', 'everyone', 'people think', 'judged', 'embarrassed'],
        'Work Stress': ['work', 'job', 'boss', 'deadline', 'project', 'office', 'career', 'promotion'],
        'Relationship Issues': ['partner', 'boyfriend', 'girlfriend', 'relationship', 'breakup', 'dating', 'spouse'],
        'Financial Stress': ['money', 'bills', 'debt', 'afford', 'financial', 'rent', 'paycheck', 'broke'],
        'Health Anxiety': ['sick', 'illness', 'health', 'disease', 'symptoms', 'doctor', 'medical'],
        'Loneliness': ['alone', 'lonely', 'isolated', 'nobody', 'no friends', 'by myself']
    }
    
    for theme, keywords in theme_keywords.items():
        matches = sum(1 for kw in keywords if kw in all_text)
        if matches >= 2:
            themes.append({
                'name': theme,
                'relevance': matches,
                'percentage': round((matches / len(keywords)) * 100)
            })
    
    themes.sort(key=lambda x: x['relevance'], reverse=True)
    return themes[:3]


def generate_session_insights(messages, emotions, themes):
    """Generate insights based on conversation content"""
    insights = []
    
    if themes:
        primary_theme = themes[0]['name']
        
        insight_templates = {
            'Academic Stress': {
                'type': 'pressure',
                'title': 'Academic Pressure',
                'message': 'You\'re experiencing significant stress related to academic performance. This is common and addressing it is important.'
            },
            'Parental Pressure': {
                'type': 'relationships',
                'title': 'Family Expectations',
                'message': 'You\'re feeling pressure to meet family expectations. Remember that your worth isn\'t determined by meeting others\' expectations.'
            },
            'Work Stress': {
                'type': 'pressure',
                'title': 'Occupational Stress',
                'message': 'Work-related stress is impacting your wellbeing. Setting healthy boundaries is essential.'
            },
            'Self-Worth': {
                'type': 'self-esteem',
                'title': 'Self-Worth Concerns',
                'message': 'You\'re experiencing challenges with self-worth. Building self-compassion is an important journey.'
            }
        }
        
        if primary_theme in insight_templates:
            insights.append(insight_templates[primary_theme])
    
    if emotions and len(emotions) > 0:
        top_emotion = emotions[0]['name']
        intensity = 'elevated' if emotions[0]['count'] >= 3 else 'present'
        
        if top_emotion in ['Stress', 'Anxiety']:
            insights.append({
                'type': 'emotion',
                'title': f'{top_emotion} Detection',
                'message': f'Your messages indicate {intensity} {top_emotion.lower()}. Recognizing these feelings is the first step.'
            })
    
    if len(messages) >= 3:
        insights.append({
            'type': 'positive',
            'title': 'Self-Reflection',
            'message': 'You engaged in meaningful self-reflection today. Taking time to process your thoughts is valuable.'
        })
    
    if not insights:
        insights.append({
            'type': 'general',
            'title': 'Self-Care',
            'message': 'Taking time for your mental health is an important act of self-care.'
        })
    
    return insights[:3]


def generate_contextual_recommendations(themes, emotions):
    """Generate recommendations based on themes and emotions"""
    recommendations = []
    
    if themes:
        primary_theme = themes[0]['name']
        
        theme_recs = {
            'Academic Stress': {
                'priority': 'ONGOING PRIORITY',
                'category': 'STUDY TECHNIQUES',
                'action': 'Break study material into smaller chunks',
                'details': 'Use Pomodoro Technique: 25 minutes focused study, 5-minute breaks.',
                'duration': 'Time: 25-minute sessions'
            },
            'Work Stress': {
                'priority': 'ONGOING PRIORITY',
                'category': 'BOUNDARIES',
                'action': 'Establish clear work-life boundaries',
                'details': 'Set specific work hours and stick to them. Turn off work notifications after hours.',
                'duration': 'Ongoing practice'
            },
            'Self-Worth': {
                'priority': 'ONGOING PRIORITY',
                'category': 'SELF-COMPASSION',
                'action': 'Practice self-compassion exercises',
                'details': 'Treat yourself with the same kindness you\'d show a good friend.',
                'duration': 'Time: 10-15 minutes, 2-3x weekly'
            }
        }
        
        if primary_theme in theme_recs:
            recommendations.append(theme_recs[primary_theme])
    
    recommendations.append({
        'priority': 'ONGOING PRIORITY',
        'category': 'JOURNALING',
        'action': 'Continue journaling about your thoughts and feelings',
        'details': 'Regular reflection supports self-awareness and emotional processing.',
        'duration': 'Time: 10-15 minutes daily'
    })
    
    return recommendations[:3]


def calculate_session_mood(avg_sentiment, emotions):
    """Calculate overall session mood"""
    if avg_sentiment <= -0.5:
        base_mood = 'distressed'
    elif avg_sentiment <= -0.25:
        base_mood = 'stressed'
    elif avg_sentiment <= -0.1:
        base_mood = 'slightly negative'
    elif avg_sentiment >= 0.3:
        base_mood = 'positive'
    elif avg_sentiment >= 0.1:
        base_mood = 'slightly positive'
    else:
        base_mood = 'neutral'
    
    if emotions and len(emotions) > 0:
        top_emotion = emotions[0]['name']
        emotion_count = emotions[0]['count']
        
        if base_mood in ['neutral', 'slightly negative'] and top_emotion in ['Stress', 'Anxiety', 'Sadness']:
            if emotion_count >= 3:
                base_mood = top_emotion.lower()
            elif emotion_count >= 2:
                base_mood = 'concerned'
    
    return base_mood


def determine_mood_trend(sentiments):
    """Determine if mood improved, declined, or stayed stable"""
    if len(sentiments) < 3:
        return 'stable'
    
    midpoint = len(sentiments) // 2
    first_half_avg = sum(sentiments[:midpoint]) / midpoint
    second_half_avg = sum(sentiments[midpoint:]) / (len(sentiments) - midpoint)
    
    difference = second_half_avg - first_half_avg
    
    if difference > 0.15:
        return 'improving'
    elif difference < -0.15:
        return 'declining'
    else:
        return 'stable'