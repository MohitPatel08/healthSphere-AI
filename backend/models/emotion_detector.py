"""
Emotion Detection Module for HealthSphere
Detects specific emotions from text with indicator counts
"""


def detect_emotions_optimized(text):
    """Detect emotions with indicator counts"""
    emotion_keywords = {
        'Sadness': ['sad', 'depressed', 'down', 'unhappy', 'miserable', 'hopeless', 'empty', 'crying', 'tears'],
        'Anxiety': ['anxious', 'worried', 'nervous', 'panic', 'scared', 'afraid', 'tense', 'on edge'],
        'Anger': ['angry', 'frustrated', 'annoyed', 'furious', 'irritated', 'mad', 'rage'],
        'Loneliness': ['lonely', 'alone', 'isolated', 'nobody', 'by myself', 'no friends'],
        'Stress': ['stressed', 'overwhelmed', 'pressure', 'too much', 'cant handle', 'hectic', 'burden', 'load', 'heavy', 'weight'],
        'Hopelessness': ['hopeless', 'no point', 'give up', 'nothing matters', 'no future', 'helpless', 'cant do this'],
        'Guilt': ['guilty', 'ashamed', 'regret', 'my fault', 'bad person', 'shame'],
        'Fear': ['afraid', 'scared', 'terrified', 'fear', 'dread', 'frightened']
    }
    
    detected = []
    for emotion, keywords in emotion_keywords.items():
        count = sum(1 for kw in keywords if kw in text)
        if count > 0:
            detected.append({'name': emotion, 'count': count})
    
    return sorted(detected, key=lambda x: x['count'], reverse=True)
