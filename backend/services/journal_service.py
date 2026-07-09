"""
Journal Service for HealthSphere
Handles all journal-related business logic
"""

from datetime import datetime
from bson import ObjectId
from config import db
from models.sentiment_analyzer import analyze_sentiment
from models.topic_detector import detect_topics
from utils.helpers import get_personalized_strategies


def create_journal_entry(username, content, moods, entry_type='regular'):
    """Create a new journal entry with analysis"""
    user = db.users.find_one({'username': username})
    if not user:
        return None, 'User not found'
    
    sentiment = analyze_sentiment(content)
    topics = detect_topics(content)
    
    # Generate AI insight
    insight = ""
    if sentiment == 'negative':
        insight = "It sounds like you're going through a difficult time. Remember, it's okay to not be okay."
    elif sentiment == 'positive':
        insight = "It's wonderful to hear positive reflections! Keep nurturing these moments."
    elif sentiment == 'crisis':
        insight = "Please reach out for support. You don't have to face this alone. Call 988 or text HOME to 741741."
    else:
        insight = "Thank you for sharing your thoughts. Reflection is a powerful tool for self-understanding."
    
    strategies = get_personalized_strategies(content, sentiment, moods)
    
    journal_entry = {
        'user_id': str(user['_id']),
        'username': username,
        'content': content,
        'moods': moods,
        'sentiment': sentiment,
        'topics': topics,
        'insight': insight,
        'strategies': strategies,
        'entry_type': entry_type,
        'timestamp': datetime.utcnow(),
        'created_at': datetime.utcnow()
    }
    
    result = db.journals.insert_one(journal_entry)
    
    return {
        'id': str(result.inserted_id),
        'sentiment': sentiment,
        'topics': topics,
        'insight': insight,
        'strategies': strategies
    }, None


def get_user_journals(username, entry_type=None, limit=100):
    """Get journals for a user"""
    user = db.users.find_one({'username': username})
    if not user:
        return None, 'User not found'
    
    query = {'username': username}
    if entry_type:
        query['entry_type'] = entry_type
    
    journals = list(db.journals.find(query).sort('created_at', -1).limit(limit))
    
    return [{
        'id': str(j['_id']),
        'content': j.get('content', ''),
        'entry': j.get('content', ''),
        'sentiment': j.get('sentiment', 'neutral'),
        'timestamp': j.get('timestamp', datetime.utcnow()).isoformat(),
        'moods': j.get('moods', []),
        'tags': j.get('tags', []),
        'topics': j.get('topics', []),
        'insight': j.get('insight', ''),
        'type': j.get('entry_type', 'regular')
    } for j in journals], None


def delete_journal_entry(journal_id):
    """Delete a journal entry"""
    try:
        result = db.journals.delete_one({'_id': ObjectId(journal_id)})
        if result.deleted_count == 0:
            return False, 'Entry not found'
        return True, 'Entry deleted'
    except Exception as e:
        return False, str(e)


def log_mood(username, mood_value, mood_label=''):
    """Log mood for a user"""
    user = db.users.find_one({'username': username})
    if not user:
        return None, 'User not found'
    
    today = datetime.utcnow().date().isoformat()
    
    db.moods.update_one(
        {'username': username, 'date': today},
        {'$set': {
            'user_id': str(user['_id']),
            'username': username,
            'mood_value': mood_value,
            'mood_label': mood_label,
            'source': 'manual',
            'date': today,
            'timestamp': datetime.utcnow()
        }},
        upsert=True
    )
    
    return {'message': 'Mood logged'}, None


def get_user_moods(username, days=30):
    """Get moods for a user"""
    moods = list(db.moods.find({'username': username}).sort('date', -1).limit(days))
    return [{
        'date': m['date'],
        'value': m['mood_value'],
        'label': m.get('mood_label', ''),
        'source': m.get('source', 'unknown')
    } for m in moods], None


def get_user_stats(username):
    """Get user statistics"""
    user = db.users.find_one({'username': username})
    if not user:
        return None, 'User not found'
    
    journal_count = db.journals.count_documents({'username': username})
    chat_count = db.chats.count_documents({'username': username})
    mood_count = db.moods.count_documents({'username': username})
    
    moods = list(db.moods.find({'username': username}))
    avg_mood = round(sum(m['mood_value'] for m in moods) / len(moods), 1) if moods else 0
    
    today = datetime.utcnow().date().isoformat()
    today_mood = db.moods.find_one({'username': username, 'date': today})
    
    pos = db.journals.count_documents({'username': username, 'sentiment': 'positive'})
    neg = db.journals.count_documents({'username': username, 'sentiment': 'negative'})
    neu = db.journals.count_documents({'username': username, 'sentiment': 'neutral'})
    
    return {
        'journal_entries': journal_count,
        'chat_sessions': chat_count,
        'moods_logged': mood_count,
        'average_mood': avg_mood,
        'today_mood': {'value': today_mood['mood_value'], 'label': today_mood.get('mood_label')} if today_mood else None,
        'sentiment_distribution': {'positive': pos, 'negative': neg, 'neutral': neu}
    }, None
