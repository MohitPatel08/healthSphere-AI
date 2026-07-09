"""
Topic Detection Module for HealthSphere
Detects topics/themes in journal entries
"""

from utils.constants import TOPIC_KEYWORDS


def detect_topics(text):
    """Detect topics/themes in the journal entry"""
    text_lower = text.lower()
    detected = []
    
    for topic, keywords in TOPIC_KEYWORDS.items():
        for keyword in keywords:
            if keyword in text_lower:
                if topic not in detected:
                    detected.append(topic)
                break
    
    return detected if detected else ['default']
