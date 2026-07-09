"""
Report Generation Service for HealthSphere
Handles all report generation logic (daily, weekly, monthly)
"""

from datetime import datetime, timedelta
from config import db
from models.sentiment_analyzer import analyze_sentiment
from models.emotion_detector import detect_emotions_optimized
from models.topic_detector import detect_topics
from utils.helpers import (
    analyze_mental_health_patterns, 
    generate_report_insights,
    get_personalized_strategies
)
from utils.constants import COPING_STRATEGIES

def get_intensity_level(count, threshold_low=1, threshold_medium=2, threshold_high=3):
    """Convert indicator count to intensity level"""
    if count >= threshold_high:
        return 'high'
    elif count >= threshold_medium:
        return 'moderate'
    elif count >= threshold_low:
        return 'mild'
    return 'none'


def get_mood_description(mood_value):
    """Convert mood value to clinical description"""
    if mood_value is None:
        return None
    
    descriptions = {
        5: {'level': 'Positive', 'description': 'User reported feeling joyful/content', 'clinical': 'Elevated positive affect'},
        4: {'level': 'Good', 'description': 'User reported feeling peaceful/calm', 'clinical': 'Stable positive mood state'},
        3: {'level': 'Neutral', 'description': 'User reported neutral emotional state', 'clinical': 'Baseline/euthymic mood'},
        2: {'level': 'Low', 'description': 'User reported feeling low/down', 'clinical': 'Depressed mood indicators present'},
        1: {'level': 'Struggling', 'description': 'User reported significant distress', 'clinical': 'Marked negative affect, requires attention'}
    }
    return descriptions.get(mood_value, {'level': 'Unknown', 'description': 'Mood data available but unclassified', 'clinical': 'Unspecified mood state'})


def analyze_single_day_for_report(journals, mood, date_str):
    """
    Analyze a single day's data for therapist report WITHOUT exposing personal content.
    Returns clinical observations and patterns only.
    """
    day_analysis = {
        'date': date_str,
        'formatted_date': datetime.fromisoformat(date_str).strftime('%A, %B %d'),
        'has_data': False,
        'mood': None,
        'entry_count': 0,
        'emotional_indicators': [],
        'detected_concerns': [],
        'stressors_identified': [],
        'positive_indicators': [],
        'behavioral_observations': [],
        'clinical_notes': [],
        'severity_level': 'none',
        'requires_attention': False
    }
    
    if not journals and not mood:
        day_analysis['clinical_notes'].append('No user engagement recorded for this day')
        return day_analysis
    
    day_analysis['has_data'] = True
    day_analysis['entry_count'] = len(journals)
    
    # Analyze mood if available
    if mood:
        mood_value = mood.get('mood_value')
        mood_info = get_mood_description(mood_value)
        day_analysis['mood'] = {
            'value': mood_value,
            'level': mood_info['level'],
            'clinical_description': mood_info['clinical']
        }
        
        if mood_value <= 2:
            day_analysis['requires_attention'] = True
            day_analysis['detected_concerns'].append({
                'type': 'Low Mood',
                'severity': 'moderate' if mood_value == 2 else 'high',
                'observation': mood_info['clinical']
            })
    
    if not journals:
        if mood:
            day_analysis['clinical_notes'].append('Mood tracked but no journal entries recorded')
        return day_analysis
    
    # Aggregate analysis from all journals (without exposing content)
    all_text = ' '.join([j.get('content', '') for j in journals]).lower()
    all_topics = []
    all_sentiments = []
    all_emotions = []
    
    for journal in journals:
        all_topics.extend(journal.get('topics', []))
        all_sentiments.append(journal.get('sentiment', 'neutral'))
        
        # Detect emotions from content
        content = journal.get('content', '')
        emotions = detect_emotions_optimized(content.lower())
        all_emotions.extend(emotions)
    
    # Aggregate emotions
    emotion_counts = {}
    for emotion in all_emotions:
        name = emotion['name']
        emotion_counts[name] = emotion_counts.get(name, 0) + emotion['count']
    
    # Build emotional indicators
    for emotion, count in emotion_counts.items():
        intensity = get_intensity_level(count)
        if intensity != 'none':
            day_analysis['emotional_indicators'].append({
                'emotion': emotion,
                'intensity': intensity,
                'indicator_count': count
            })
            
            # Flag concerning emotions
            if emotion in ['Hopelessness', 'Sadness', 'Anxiety'] and intensity in ['moderate', 'high']:
                day_analysis['requires_attention'] = True
    
    # Analyze topics/stressors
    topic_counts = {}
    for topic in all_topics:
        if topic != 'default':
            topic_counts[topic] = topic_counts.get(topic, 0) + 1
    
    stressor_mapping = {
        'work': 'Occupational/Work-related stress',
        'anxiety': 'Generalized anxiety symptoms',
        'sadness': 'Depressive symptoms',
        'relationships': 'Interpersonal/Relationship concerns',
        'health': 'Health-related anxiety',
        'finances': 'Financial stress',
        'tired': 'Fatigue/Energy depletion',
        'overwhelmed': 'Cognitive overload/Burnout indicators',
        'crisis': 'Crisis-level distress'
    }
    
    for topic, count in topic_counts.items():
        if topic in stressor_mapping:
            day_analysis['stressors_identified'].append({
                'category': stressor_mapping[topic],
                'frequency': count,
                'intensity': get_intensity_level(count)
            })
    
    # Analyze sentiment distribution
    neg_count = all_sentiments.count('negative') + all_sentiments.count('crisis')
    pos_count = all_sentiments.count('positive')
    total = len(all_sentiments)
    
    if neg_count > 0:
        neg_percentage = round((neg_count / total) * 100)
        day_analysis['detected_concerns'].append({
            'type': 'Negative Affect',
            'severity': 'high' if neg_percentage > 70 else 'moderate' if neg_percentage > 40 else 'mild',
            'observation': f'{neg_percentage}% of entries showed negative emotional content'
        })
    
    if pos_count > 0:
        pos_percentage = round((pos_count / total) * 100)
        day_analysis['positive_indicators'].append({
            'type': 'Positive Affect',
            'observation': f'{pos_percentage}% of entries showed positive emotional content'
        })
    
    # Check for crisis indicators
    crisis_check = check_crisis_keywords_optimized(all_text)
    if crisis_check['detected']:
        day_analysis['requires_attention'] = True
        day_analysis['severity_level'] = 'critical'
        day_analysis['detected_concerns'].append({
            'type': 'Crisis Indicators',
            'severity': 'critical',
            'observation': f"Crisis-level language detected ({crisis_check['type']} indicators)"
        })
    
    # Behavioral observations
    if len(journals) >= 3:
        day_analysis['behavioral_observations'].append('High journaling activity - indicates active engagement with emotional processing')
    
    # Check for specific patterns
    if 'sleep' in all_text or 'insomnia' in all_text or 'cant sleep' in all_text:
        day_analysis['behavioral_observations'].append('Sleep disturbance indicators present')
    
    if 'appetite' in all_text or 'eating' in all_text or 'not hungry' in all_text:
        day_analysis['behavioral_observations'].append('Appetite/eating pattern changes mentioned')
    
    if 'social' in all_text or 'friends' in all_text or 'alone' in all_text or 'isolated' in all_text:
        day_analysis['behavioral_observations'].append('Social engagement/isolation themes present')
    
    # Determine overall severity
    if day_analysis['severity_level'] != 'critical':
        high_concerns = sum(1 for c in day_analysis['detected_concerns'] if c.get('severity') == 'high')
        moderate_concerns = sum(1 for c in day_analysis['detected_concerns'] if c.get('severity') == 'moderate')
        
        if high_concerns >= 2 or (high_concerns >= 1 and moderate_concerns >= 2):
            day_analysis['severity_level'] = 'high'
        elif high_concerns >= 1 or moderate_concerns >= 2:
            day_analysis['severity_level'] = 'moderate'
        elif moderate_concerns >= 1 or day_analysis['detected_concerns']:
            day_analysis['severity_level'] = 'mild'
    
    # Generate clinical notes
    if day_analysis['severity_level'] == 'critical':
        day_analysis['clinical_notes'].append('URGENT: Crisis-level indicators detected. Immediate professional intervention recommended.')
    elif day_analysis['severity_level'] == 'high':
        day_analysis['clinical_notes'].append('Elevated distress levels observed. Close monitoring recommended.')
    elif day_analysis['severity_level'] == 'moderate':
        day_analysis['clinical_notes'].append('Moderate emotional difficulties present. Continued support beneficial.')
    
    if day_analysis['positive_indicators']:
        day_analysis['clinical_notes'].append('Positive coping indicators present alongside challenges.')
    
    return day_analysis


def generate_weekly_clinical_summary(daily_analyses, overall_analysis):
    """Generate a professional clinical summary for therapists"""
    summary = {
        'overview': '',
        'mood_trajectory': '',
        'primary_concerns': [],
        'recurring_patterns': [],
        'risk_assessment': '',
        'positive_observations': [],
        'clinical_recommendations': [],
        'areas_to_explore': []
    }
    
    # Count days with data
    days_with_data = sum(1 for d in daily_analyses if d['has_data'])
    days_requiring_attention = sum(1 for d in daily_analyses if d['requires_attention'])
    
    # Overview
    if days_with_data == 0:
        summary['overview'] = 'No user engagement recorded during this reporting period. Unable to assess mental health status.'
        return summary
    
    summary['overview'] = f"Client engaged with the platform on {days_with_data} of 7 days during this reporting period. "
    
    if days_requiring_attention > 0:
        summary['overview'] += f"{days_requiring_attention} day(s) showed indicators requiring clinical attention."
    else:
        summary['overview'] += "No critical concerns identified during this period."
    
    # Mood trajectory
    mood_values = [d['mood']['value'] for d in daily_analyses if d['mood'] and d['mood']['value']]
    if mood_values:
        avg_mood = round(sum(mood_values) / len(mood_values), 1)
        
        if len(mood_values) >= 3:
            first_half = sum(mood_values[:len(mood_values)//2]) / max(1, len(mood_values)//2)
            second_half = sum(mood_values[len(mood_values)//2:]) / max(1, len(mood_values) - len(mood_values)//2)
            
            if second_half > first_half + 0.5:
                summary['mood_trajectory'] = f"Mood showed improvement over the week (average: {avg_mood}/5). Positive trend observed from early to late week."
            elif second_half < first_half - 0.5:
                summary['mood_trajectory'] = f"Mood showed decline over the week (average: {avg_mood}/5). Concerning downward trend observed."
            else:
                summary['mood_trajectory'] = f"Mood remained relatively stable throughout the week (average: {avg_mood}/5)."
        else:
            summary['mood_trajectory'] = f"Limited mood data available (average: {avg_mood}/5). More data needed for trend analysis."
    else:
        summary['mood_trajectory'] = "Insufficient mood tracking data for trajectory analysis."
    
    # Aggregate concerns across the week
    all_concerns = {}
    all_stressors = {}
    all_emotions = {}
    
    for day in daily_analyses:
        for concern in day['detected_concerns']:
            key = concern['type']
            if key not in all_concerns:
                all_concerns[key] = {'count': 0, 'max_severity': 'mild', 'days': []}
            all_concerns[key]['count'] += 1
            all_concerns[key]['days'].append(day['formatted_date'])
            if concern['severity'] == 'critical' or (concern['severity'] == 'high' and all_concerns[key]['max_severity'] != 'critical'):
                all_concerns[key]['max_severity'] = concern['severity']
            elif concern['severity'] == 'moderate' and all_concerns[key]['max_severity'] == 'mild':
                all_concerns[key]['max_severity'] = 'moderate'
        
        for stressor in day['stressors_identified']:
            key = stressor['category']
            all_stressors[key] = all_stressors.get(key, 0) + stressor['frequency']
        
        for emotion in day['emotional_indicators']:
            key = emotion['emotion']
            all_emotions[key] = all_emotions.get(key, 0) + emotion['indicator_count']
    
    # Primary concerns
    for concern_type, data in sorted(all_concerns.items(), key=lambda x: x[1]['count'], reverse=True):
        if data['count'] >= 2 or data['max_severity'] in ['high', 'critical']:
            summary['primary_concerns'].append({
                'concern': concern_type,
                'frequency': f"Observed on {data['count']} day(s)",
                'severity': data['max_severity'],
                'note': f"Present on: {', '.join(data['days'][:3])}" + ('...' if len(data['days']) > 3 else '')
            })
    
    # Recurring patterns
    for stressor, count in sorted(all_stressors.items(), key=lambda x: x[1], reverse=True)[:5]:
        if count >= 2:
            summary['recurring_patterns'].append({
                'pattern': stressor,
                'frequency': f"Mentioned {count} times across entries"
            })
    
    for emotion, count in sorted(all_emotions.items(), key=lambda x: x[1], reverse=True)[:5]:
        if count >= 3:
            summary['recurring_patterns'].append({
                'pattern': f"{emotion} indicators",
                'frequency': f"Detected {count} times across entries"
            })
    
    # Risk assessment
    critical_days = sum(1 for d in daily_analyses if d['severity_level'] == 'critical')
    high_days = sum(1 for d in daily_analyses if d['severity_level'] == 'high')
    
    if critical_days > 0:
        summary['risk_assessment'] = f"HIGH RISK: Crisis-level indicators detected on {critical_days} day(s). Immediate professional assessment recommended."
    elif high_days >= 3:
        summary['risk_assessment'] = f"ELEVATED RISK: High distress levels observed on {high_days} days. Professional support strongly recommended."
    elif high_days >= 1:
        summary['risk_assessment'] = f"MODERATE RISK: Significant distress observed on {high_days} day(s). Continued monitoring and support recommended."
    else:
        summary['risk_assessment'] = "LOW RISK: No critical concerns identified. Routine monitoring appropriate."
    
    # Positive observations
    for day in daily_analyses:
        for positive in day['positive_indicators']:
            if positive not in summary['positive_observations']:
                summary['positive_observations'].append(positive['observation'])
    
    if days_with_data >= 5:
        summary['positive_observations'].append('Consistent engagement with self-reflection tools demonstrates commitment to mental wellness')
    
    # Clinical recommendations based on patterns
    if 'Occupational/Work-related stress' in all_stressors:
        summary['clinical_recommendations'].append('Explore work-life boundaries and stress management techniques')
        summary['areas_to_explore'].append('Sources of occupational stress and coping mechanisms')
    
    if 'Anxiety' in all_emotions and all_emotions.get('Anxiety', 0) >= 3:
        summary['clinical_recommendations'].append('Consider anxiety-focused interventions (CBT, relaxation training)')
        summary['areas_to_explore'].append('Anxiety triggers and current coping strategies')
    
    if 'Sadness' in all_emotions and all_emotions.get('Sadness', 0) >= 3:
        summary['clinical_recommendations'].append('Assess for depressive symptoms and consider mood-focused interventions')
        summary['areas_to_explore'].append('Duration and severity of low mood, impact on daily functioning')
    
    if 'Loneliness' in all_emotions:
        summary['clinical_recommendations'].append('Explore social support systems and connection opportunities')
        summary['areas_to_explore'].append('Quality of social relationships and barriers to connection')
    
    if any(d['behavioral_observations'] for d in daily_analyses):
        for day in daily_analyses:
            if 'Sleep disturbance indicators present' in day['behavioral_observations']:
                summary['areas_to_explore'].append('Sleep patterns and sleep hygiene')
                break
    
    # Default recommendations if none specific
    if not summary['clinical_recommendations']:
        summary['clinical_recommendations'].append('Continue current self-monitoring practices')
        summary['clinical_recommendations'].append('Maintain regular check-ins to track progress')
    
    return summary


def generate_week_over_week_comparison(current_week_data, username):
    """Compare current week with previous week"""
    comparison = {
        'has_previous_data': False,
        'mood_change': None,
        'entry_change': None,
        'trend_description': '',
        'notable_changes': []
    }
    
    # This would require fetching previous week's data
    # For now, we'll return a placeholder that indicates comparison isn't available
    # In production, you would fetch previous week's journals and moods here
    
    return comparison


# ============================================================================
# ADDITIONAL ANALYSIS HELPERS
# ============================================================================

def calculate_engagement_score(journals, moods, days=7):
    """Calculate user engagement score"""
    journal_score = min(len(journals) / days * 10, 10)  # Max 10 for daily journaling
    mood_score = min(len(moods) / days * 10, 10)  # Max 10 for daily mood tracking
    
    total_score = round((journal_score + mood_score) / 2, 1)
    
    if total_score >= 8:
        level = 'Excellent'
        description = 'Highly engaged with consistent daily tracking'
    elif total_score >= 6:
        level = 'Good'
        description = 'Regular engagement with room for more consistency'
    elif total_score >= 4:
        level = 'Moderate'
        description = 'Some engagement but inconsistent patterns'
    else:
        level = 'Low'
        description = 'Minimal engagement during this period'
    
    return {
        'score': total_score,
        'level': level,
        'description': description,
        'journal_entries': len(journals),
        'moods_logged': len(moods)
    }


def get_therapeutic_recommendations(analysis, daily_analyses):
    """Generate therapeutic recommendations based on analysis"""
    recommendations = []
    
    # Based on severity
    severity_counts = {'critical': 0, 'high': 0, 'moderate': 0, 'mild': 0}
    for day in daily_analyses:
        if day['severity_level'] in severity_counts:
            severity_counts[day['severity_level']] += 1
    
    if severity_counts['critical'] > 0:
        recommendations.append({
            'priority': 'CRITICAL',
            'category': 'Professional Support',
            'recommendation': 'Immediate assessment by mental health professional recommended',
            'rationale': 'Crisis-level indicators detected during the reporting period'
        })
    
    if severity_counts['high'] >= 2:
        recommendations.append({
            'priority': 'HIGH',
            'category': 'Professional Support',
            'recommendation': 'Schedule appointment with therapist or counselor',
            'rationale': 'Multiple days of elevated distress observed'
        })
    
    # Based on patterns
    all_stressors = set()
    for day in daily_analyses:
        for stressor in day['stressors_identified']:
            all_stressors.add(stressor['category'])
    
    if 'Occupational/Work-related stress' in all_stressors:
        recommendations.append({
            'priority': 'MEDIUM',
            'category': 'Stress Management',
            'recommendation': 'Implement work-life boundaries and stress reduction techniques',
            'rationale': 'Work-related stress identified as recurring theme'
        })
    
    if 'Cognitive overload/Burnout indicators' in all_stressors:
        recommendations.append({
            'priority': 'HIGH',
            'category': 'Self-Care',
            'recommendation': 'Prioritize rest and reduce commitments where possible',
            'rationale': 'Signs of burnout or overwhelm detected'
        })
    
    if 'Interpersonal/Relationship concerns' in all_stressors:
        recommendations.append({
            'priority': 'MEDIUM',
            'category': 'Relationships',
            'recommendation': 'Consider relationship-focused support or communication skills building',
            'rationale': 'Relationship concerns appear to be affecting wellbeing'
        })
    
    # Positive reinforcement
    engagement = calculate_engagement_score(
        [d for d in daily_analyses if d['entry_count'] > 0],
        [d for d in daily_analyses if d['mood'] is not None],
        7
    )
    
    if engagement['level'] in ['Excellent', 'Good']:
        recommendations.append({
            'priority': 'ONGOING',
            'category': 'Maintenance',
            'recommendation': 'Continue current self-monitoring practices',
            'rationale': f"Strong engagement level ({engagement['level']}) supports mental wellness"
        })
    
    return recommendations[:6]  # Return top 6 recommendations

