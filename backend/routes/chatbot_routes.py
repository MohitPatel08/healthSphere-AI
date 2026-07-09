"""
Chatbot Routes for HealthSphere
"""

from flask import Blueprint, request, jsonify
from datetime import datetime
import random
from config import db
from models.sentiment_analyzer import analyze_sentiment
from models.emotion_detector import detect_emotions_optimized
from services.chatbot_service import get_ollama_response
from utils.helpers import get_personalized_strategies, detect_conversation_themes, generate_session_insights, generate_contextual_recommendations, calculate_session_mood, determine_mood_trend
from utils.constants import CRISIS_KEYWORDS

chatbot_bp = Blueprint('chatbot', __name__)


@chatbot_bp.route('/api/chat', methods=['POST'])
def chat():
    try:
        data = request.get_json()
        message = data.get('message', '').strip()
        username = data.get('username', '').strip()
        session_id = data.get('session_id')
        
        user = db.users.find_one({'username': username})
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # Get recent conversation history
        conversation_history = []
        if session_id:
            conversation_history = list(db.chats.find({
                'username': username,
                'session_id': session_id
            }).sort('timestamp', -1).limit(6))
            conversation_history.reverse()
        
        sentiment = analyze_sentiment(message)
        
        # Check for crisis keywords
        crisis_detected = False
        for keyword in CRISIS_KEYWORDS['severe'] + CRISIS_KEYWORDS['high']:
            if keyword in message.lower():
                crisis_detected = True
                break
        
        # Detect emotions
        detected_emotions = detect_emotions_optimized(message.lower())
        emotion_context = ', '.join([e['name'] for e in detected_emotions[:2]]) if detected_emotions else 'general'
        
        # Build context-aware prompt
        context_summary = ""
        if conversation_history:
            recent_text = ' '.join([m['message'].lower() for m in conversation_history[-3:] if 'message' in m])
            recent_text += ' ' + message.lower()
            
            if any(kw in recent_text for kw in ['exam', 'test', 'study', 'grade', 'fail']):
                context_summary = "User is discussing academic stress and exam pressure. "
            elif any(kw in recent_text for kw in ['parent', 'family', 'disappoint', 'proud']):
                context_summary = "User is discussing family expectations and parental pressure. "
            elif any(kw in recent_text for kw in ['work', 'job', 'boss', 'deadline']):
                context_summary = "User is discussing work-related stress. "
            elif any(kw in recent_text for kw in ['relationship', 'partner', 'boyfriend', 'girlfriend']):
                context_summary = "User is discussing relationship issues. "
        
        strategies = get_personalized_strategies(message, sentiment)
        
        # Get AI response
        if crisis_detected:
            prompt = f"You are Alex, a compassionate mental health companion. The user is expressing serious distress. Respond with empathy and gently encourage them to seek professional help. User: {message}\nAlex:"
        else:
            system_context = f"""You are Alex, a warm and empathetic mental health companion.

CONTEXT: {context_summary}Emotional state detected: {emotion_context}

GUIDELINES:
1. Show genuine empathy and validation
2. Reference specific concerns they mention
3. Offer supportive perspective without dismissing feelings
4. Keep responses concise (2-3 short paragraphs max)
5. End with ONE thoughtful, open-ended question
6. Be warm and human, not clinical

User said: {message}

Respond as Alex:"""
            prompt = system_context
        
        ai_response = get_ollama_response(prompt, username, conversation_history)
        
        # Save user message
        db.chats.insert_one({
            'user_id': str(user['_id']),
            'username': username,
            'message': message,
            'role': 'user',
            'sentiment': sentiment,
            'session_id': session_id,
            'timestamp': datetime.utcnow()
        })
        
        # Save AI response
        db.chats.insert_one({
            'user_id': str(user['_id']),
            'username': username,
            'message': ai_response,
            'role': 'assistant',
            'session_id': session_id,
            'timestamp': datetime.utcnow()
        })
        
        return jsonify({
            'response': ai_response,
            'sentiment': sentiment,
            'strategies': strategies,
            'crisis_detected': crisis_detected
        }), 200
        
    except Exception as e:
        print(f"Chat error: {e}")
        return jsonify({'error': str(e)}), 500


@chatbot_bp.route('/api/chat/history/<username>', methods=['GET'])
def get_chat_history(username):
    try:
        limit = int(request.args.get('limit', 50))
        session_id = request.args.get('session_id')
        
        query = {'username': username}
        if session_id:
            query['session_id'] = session_id
        
        chats = list(db.chats.find(query).sort('timestamp', -1).limit(limit))
        chats.reverse()
        
        return jsonify([{
            'message': c['message'],
            'role': c.get('role', 'user' if 'sentiment' in c else 'assistant'),
            'sentiment': c.get('sentiment'),
            'timestamp': c['timestamp'].isoformat(),
            'session_id': c.get('session_id')
        } for c in chats]), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@chatbot_bp.route('/api/chat/session/end', methods=['POST'])
def end_chat_session():
    """Analyze completed chat session"""
    try:
        data = request.get_json()
        username = data.get('username')
        session_id = data.get('session_id')
        
        if not username or not session_id:
            return jsonify({'error': 'Missing username or session_id'}), 400
        
        # Fetch all messages
        messages = list(db.chats.find({
            'username': username,
            'session_id': session_id
        }).sort('timestamp', 1))
        
        if not messages:
            return jsonify({'error': 'No messages found'}), 404
        
        user_messages = [m for m in messages if m.get('role') == 'user' or 'sentiment' in m]
        
        if len(user_messages) < 1:
            return jsonify({'error': 'No user messages found'}), 404
        
        # Sentiment analysis
        from models.sentiment_analyzer import analyze_mental_health_sentiment, check_crisis_keywords_optimized
        
        sentiments = []
        for m in user_messages:
            sent_score = analyze_mental_health_sentiment(m['message'])
            sentiments.append(sent_score)
        
        avg_sentiment = sum(sentiments) / len(sentiments) if sentiments else 0
        
        # Emotion detection
        all_text = ' '.join([m['message'] for m in user_messages])
        emotions = detect_emotions_optimized(all_text)
        
        # Theme detection
        themes = detect_conversation_themes(user_messages)
        
        # Generate insights
        insights = generate_session_insights(user_messages, emotions, themes)
        
        # Generate recommendations
        recommendations = generate_contextual_recommendations(themes, emotions)
        
        # Calculate mood
        overall_mood = calculate_session_mood(avg_sentiment, emotions)
        mood_trend = determine_mood_trend(sentiments)
        
        # Crisis check
        crisis_check = check_crisis_keywords_optimized(all_text)
        
        # Save session summary
        session_summary = {
            'username': username,
            'session_id': session_id,
            'timestamp': datetime.utcnow(),
            'message_count': len(user_messages),
            'overall_mood': overall_mood,
            'mood_trend': mood_trend,
            'avg_sentiment': avg_sentiment,
            'emotions': emotions,
            'themes': themes,
            'insights': insights,
            'recommendations': recommendations,
            'crisis_level': crisis_check['level']
        }
        
        db.session_summaries.update_one(
            {'session_id': session_id},
            {'$set': session_summary},
            upsert=True
        )
        
        # Prepare response
        response_data = {
            'message_count': len(user_messages),
            'overall_mood': overall_mood,
            'mood_trend': mood_trend,
            'mood_data': {
                'average_sentiment': round(avg_sentiment, 3),
                'sentiments': [round(s, 3) for s in sentiments]
            },
            'emotions': emotions,
            'themes': themes,
            'insights': insights,
            'recommendations': recommendations,
            'crisis_level': crisis_check['level'],
            'crisis_resources': None
        }
        
        if crisis_check['detected']:
            response_data['crisis_resources'] = {
                'message': 'If you\'re in crisis, please reach out for immediate help.',
                'hotlines': [
                    {'name': 'National Suicide Prevention Lifeline', 'phone': '988'},
                    {'name': 'Crisis Text Line', 'text': 'Text HOME to 741741'},
                    {'name': 'Emergency Services', 'phone': '911'}
                ]
            }
        
        return jsonify(response_data), 200
        
    except Exception as e:
        print(f"Session end error: {e}")
        return jsonify({'error': str(e)}), 500


@chatbot_bp.route('/api/chat/session/<session_id>/summary', methods=['GET'])
def get_session_summary(session_id):
    """Retrieve a saved session summary"""
    try:
        summary = db.session_summaries.find_one({'session_id': session_id})
        
        if not summary:
            return jsonify({'error': 'Session summary not found'}), 404
        
        summary['_id'] = str(summary['_id'])
        summary['timestamp'] = summary['timestamp'].isoformat()
        
        return jsonify(summary), 200
        
    except Exception as e:
        print(f"Error retrieving session summary: {e}")
        return jsonify({'error': str(e)}), 500


@chatbot_bp.route('/api/chat/sessions/<username>', methods=['GET'])
def get_chat_sessions(username):
    """Get all chat sessions for a user"""
    try:
        user = db.users.find_one({'username': username})
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        sessions = list(db.chat_sessions.find(
            {'username': username}
        ).sort('start_time', -1).limit(50))
        
        return jsonify([{
            'session_id': s['session_id'],
            'title': s.get('title', 'Chat Session'),
            'start_time': s['start_time'].isoformat(),
            'end_time': s.get('end_time', s['start_time']).isoformat(),
            'message_count': s.get('message_count', 0),
            'summary': s.get('summary', '')
        } for s in sessions]), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@chatbot_bp.route('/api/chat/sessions', methods=['POST'])
def create_chat_session():
    """Create a new chat session"""
    try:
        data = request.get_json()
        username = data.get('username')
        
        user = db.users.find_one({'username': username})
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        session_id = f"{username}_{datetime.utcnow().strftime('%Y%m%d%H%M%S')}_{random.randint(1000, 9999)}"
        
        session = {
            'session_id': session_id,
            'username': username,
            'user_id': str(user['_id']),
            'title': 'New Conversation',
            'start_time': datetime.utcnow(),
            'end_time': datetime.utcnow(),
            'message_count': 0
        }
        
        db.chat_sessions.insert_one(session)
        
        return jsonify({
            'session_id': session_id,
            'title': session['title'],
            'start_time': session['start_time'].isoformat()
        }), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@chatbot_bp.route('/api/chat/sessions/<session_id>', methods=['PUT'])
def update_chat_session(session_id):
    """Update chat session"""
    try:
        data = request.get_json()
        
        update_fields = {'end_time': datetime.utcnow()}
        
        if 'title' in data:
            update_fields['title'] = data['title']
        if 'message_count' in data:
            update_fields['message_count'] = data['message_count']
        if 'summary' in data:
            update_fields['summary'] = data['summary']
        
        result = db.chat_sessions.update_one(
            {'session_id': session_id},
            {'$set': update_fields}
        )
        
        if result.modified_count == 0:
            return jsonify({'error': 'Session not found'}), 404
        
        return jsonify({'message': 'Session updated'}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@chatbot_bp.route('/api/chat/sessions/<session_id>', methods=['GET'])
def get_chat_session(session_id):
    """Get a specific chat session with messages"""
    try:
        session = db.chat_sessions.find_one({'session_id': session_id})
        
        if not session:
            return jsonify({'error': 'Session not found'}), 404
        
        messages = list(db.chats.find({
            'session_id': session['session_id']
        }).sort('timestamp', 1))
        
        session['_id'] = str(session['_id'])
        session['messages'] = messages
        
        return jsonify(session), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500