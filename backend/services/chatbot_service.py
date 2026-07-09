"""
Chatbot Service for HealthSphere
Handles Ollama integration and chatbot responses
"""

import requests
import random

# Global variable
OLLAMA_CONNECTED = False


def check_ollama_connection():
    """Check if Ollama is running and the model is available"""
    global OLLAMA_CONNECTED
    
    from config import OLLAMA_BASE_URL, OLLAMA_MODEL
    
    try:
        # Check if Ollama server is running
        response = requests.get(f'{OLLAMA_BASE_URL}/api/tags', timeout=5)
        if response.status_code == 200:
            models = response.json().get('models', [])
            model_names = [m.get('name', '').split(':')[0] for m in models]
            
            if OLLAMA_MODEL in model_names or f"{OLLAMA_MODEL}:latest" in [m.get('name', '') for m in models]:
                OLLAMA_CONNECTED = True
                return True, f"Connected! Model '{OLLAMA_MODEL}' is available."
            else:
                available = ', '.join(model_names) if model_names else 'No models installed'
                return False, f"Server running but model '{OLLAMA_MODEL}' not found. Available: {available}"
        else:
            return False, f"Server returned status {response.status_code}"
    except requests.exceptions.ConnectionError:
        return False, "Ollama server is not running. Start it with 'ollama serve'"
    except requests.exceptions.Timeout:
        return False, "Connection timeout. Ollama may be starting up."
    except Exception as e:
        return False, f"Error: {str(e)}"


def get_ollama_response(prompt, username="User", conversation_history=None):
    """Get response from Ollama with fallback - OPTIMIZED FOR 3B MODEL"""
    global OLLAMA_CONNECTED
    
    from config import OLLAMA_API_URL, OLLAMA_MODEL
    
    if not OLLAMA_CONNECTED:
        # Try to reconnect
        OLLAMA_CONNECTED, _ = check_ollama_connection()
    
    if OLLAMA_CONNECTED:
        try:
            # Build conversation context if provided (last 3 messages only for 3B model)
            full_prompt = prompt
            if conversation_history and len(conversation_history) > 0:
                history_text = "\n".join([
                    f"User: {msg.get('message', '')}" if msg.get('role') == 'user' 
                    else f"Alex: {msg.get('message', '')}" 
                    for msg in conversation_history[-3:]  # Only last 3 for performance
                ])
                full_prompt = f"Previous:\n{history_text}\n\nCurrent: {prompt}"
            
            print(f"🤖 Sending to Ollama (3B model, length: {len(full_prompt)} chars)...")
            
            response = requests.post(OLLAMA_API_URL, json={
                "model": OLLAMA_MODEL,
                "prompt": full_prompt,
                "stream": False,
                "options": {
                    "num_ctx": 2048,        # Reduced context window for 3B model
                    "temperature": 0.7,      # More varied responses
                    "num_predict": 150,      # Shorter responses for faster generation
                    "top_p": 0.9,
                }
            }, timeout=180)
            
            if response.status_code == 200:
                ai_response = response.json().get('response', '').strip()
                print(f"✅ Got response from 3B model ({len(ai_response)} chars): {ai_response[:80]}...")
                return ai_response
            else:
                print(f"❌ Ollama returned status {response.status_code}")
                OLLAMA_CONNECTED = False
                
        except requests.exceptions.Timeout:
            print(f"⚠️ Ollama 3B model timed out after 180 seconds - model may still be loading")
            OLLAMA_CONNECTED = False
        except requests.exceptions.ConnectionError as e:
            print(f"⚠️ Ollama connection error: {e}")
            OLLAMA_CONNECTED = False
        except Exception as e:
            print(f"⚠️ Ollama request failed: {e}")
            OLLAMA_CONNECTED = False
    
    # Varied fallback responses
    fallback_responses = [
        f"I'm here to listen, {username}. Could you tell me more about what you're experiencing?",
        f"Thank you for sharing that with me, {username}. What's been the hardest part about this?",
        f"I hear you, {username}. How long have you been feeling this way?",
        f"That sounds really challenging, {username}. What kind of support do you have right now?",
        f"I appreciate you opening up, {username}. What would help you feel better in this moment?"
    ]
    return random.choice(fallback_responses)