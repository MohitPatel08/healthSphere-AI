from flask import Flask, request, jsonify, send_file, send_from_directory
from flask_cors import CORS
from flask_pymongo import PyMongo
from datetime import datetime, timedelta
from werkzeug.security import generate_password_hash, check_password_hash
from textblob import TextBlob
from bson import ObjectId
from dotenv import load_dotenv
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image, HRFlowable, PageBreak
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
import requests
import os
import io
import re
from flask_mail import Mail, Message
import random
import string
import secrets
import anthropic as _anthropic
from flask import stream_with_context, Response
import json as _json
from community_routes import community_bp, init_community, seed_groups, create_community_indexes
from peer_routes import peer_bp, init_peer, create_peer_indexes, seed_peer_profiles
from therapist_routes import therapist_bp, init_therapist, create_therapist_indexes, seed_demo_therapists

load_dotenv()



def preprocess_tone_context(text):
    """
    Detect conditional/hypothetical framing, negation, sarcasm markers,
    past-tense loss, comparative self-diminishing, minimization, and
    question-form distress BEFORE keyword scoring runs.

    Returns a dict with:
      - 'positive_multiplier': float — multiply all positive keyword scores by this
        (1.0 = normal, 0.0 = ignore positives, -0.5 = flip positives to mild negative)
      - 'tone_offset': float — additional score adjustment
      - 'flags': list of detected patterns (for logging/debugging)
    """
    text_lower = text.lower().strip()
    flags = []
    positive_multiplier = 1.0
    tone_offset = 0.0

    # ── COUNTERFACTUAL / HYPOTHETICAL DETECTION ──
    # "if i had passed they would be proud" → positive words are unrealized
    counterfactual_markers = [
        'if i had', 'if i could', 'if only', 'if things were',
        'would have been', 'would have had', 'would be',
        'could have been', 'could have had', 'could be',
        'should have been', 'should have had',
        'i wish', 'wish i', 'wish i had', 'wish i could',
        'i wanted to be', 'i wanted them to',
        'was hoping', 'had hoped', 'was supposed to',
        'almost had', 'so close to', 'nearly',
        'dreamed of', 'dreamt of', 'imagined',
        'if it had worked', 'if things had gone',
        'what if i had', 'what could have been',
        'they would have', 'would have made', 'they would be',
        'would not have', 'i might have', 'could have made them'
    ]

    counterfactual_count = sum(1 for m in counterfactual_markers if m in text_lower)
    if counterfactual_count > 0:
        flags.append(f'counterfactual({counterfactual_count})')
        # Flip positive keywords to slightly negative — they express loss, not joy
        positive_multiplier = -0.5
        tone_offset -= 0.4 * min(counterfactual_count, 3)

    # ── NEGATION BEFORE POSITIVE WORDS ──
    # "not happy", "no hope", "never proud", "can't feel grateful"
    negation_patterns = [
        'not happy', 'not proud', 'not grateful', 'not hopeful',
        'not fine', 'not okay', 'not ok', 'not alright', 'not better',
        'no hope', 'no happiness', 'no joy', 'no peace',
        'no pride', 'no comfort', 'no relief', 'no motivation',
        'never happy', 'never proud', 'never good enough',
        'never satisfied', 'never feel',
        'cant feel happy', 'cant feel proud', 'cant feel grateful',
        'cant feel anything', 'cant feel joy',
        'dont feel happy', 'dont feel proud', 'dont feel hopeful',
        'dont feel anything', 'dont feel good',
        'nothing makes me happy', 'nothing makes me proud',
        'nothing good', 'nothing to be happy about',
        'nothing to look forward to', 'nothing to be proud of',
        'stopped feeling', 'lost the ability to feel',
        'no longer happy', 'no longer enjoy',
        'no reason to be happy', 'no reason to be proud',
        'cant be happy', 'cant be proud', 'wont be happy'
    ]

    negation_count = sum(1 for p in negation_patterns if p in text_lower)
    if negation_count > 0:
        flags.append(f'negation({negation_count})')
        positive_multiplier = 0.0  # Nullify all positive keywords
        tone_offset -= 0.5 * min(negation_count, 3)

    # ── SARCASM / IRONY MARKERS ──
    sarcasm_starters = [
        'oh great', 'just great', 'just wonderful', 'just perfect',
        'just amazing', 'just fantastic', 'just lovely',
        'yeah right', 'sure thing', 'thanks for nothing',
        'oh wonderful', 'oh fantastic', 'oh amazing', 'oh lovely',
        'as if', 'real nice', 'how nice', 'how wonderful',
        'totally fine', 'absolutely fine', 'perfectly fine',
        'wow great', 'wow amazing', 'nice one', 'great job',
        'what a surprise', 'who would have thought',
        'thanks a lot', 'real helpful', 'yeah sure'
    ]

    sarcasm_count = sum(1 for s in sarcasm_starters if s in text_lower)
    if sarcasm_count > 0:
        flags.append(f'sarcasm({sarcasm_count})')
        positive_multiplier = -0.3
        tone_offset -= 0.3

    # ── PAST POSITIVE / PRESENT NEGATIVE CONTRAST ──
    # "I used to be happy" → positive word describes the past, not now
    past_loss_patterns = [
        'used to be', 'used to feel', 'used to have',
        'was once', 'were once', 'once had', 'once was',
        'remember when', 'remember being', 'back when i was',
        'before everything', 'before things changed', 'before it all',
        'i miss being', 'i miss feeling', 'i miss when',
        'those days are gone', 'not anymore', 'not like before',
        'things have changed', 'everything changed',
        'lost my', 'lost the', 'lost that feeling'
    ]

    past_loss_count = sum(1 for p in past_loss_patterns if p in text_lower)
    if past_loss_count > 0:
        flags.append(f'past_loss({past_loss_count})')
        positive_multiplier = min(positive_multiplier, 0.0)
        tone_offset -= 0.3 * min(past_loss_count, 2)

    # ── COMPARATIVE SELF-DIMINISHING ──
    # "everyone else is happy" → positive word describes others, not the user
    comparative_patterns = [
        'everyone else', 'all my friends', 'other people',
        'they all', 'everyone around me', 'everyone but me',
        'compared to them', 'compared to others',
        'they have', 'they get to', 'they can',
        'wish i was like', 'wish i could be like',
        'why cant i be like', 'if i were like them',
        'everyone is doing better', 'everyone has it figured out',
        'my friends all', 'people my age', 'other students',
        'everyone in my class', 'everyone at work',
        'she is better', 'he is better', 'they are better',
        'unlike me they', 'must be nice to'
    ]

    comparative_count = sum(1 for c in comparative_patterns if c in text_lower)
    if comparative_count > 0:
        flags.append(f'comparative({comparative_count})')
        positive_multiplier = min(positive_multiplier, 0.0)
        tone_offset -= 0.3 * min(comparative_count, 2)

    # ── QUESTION-FORM DISTRESS ──
    distress_questions = [
        'why does this always happen', 'why me', 'why cant i',
        'am i even good enough', 'am i even worth', 'am i enough',
        'does anyone care', 'does anyone even', 'does it even matter',
        'will things ever', 'will it ever get better',
        'what did i do to deserve', 'what is wrong with me',
        'why am i like this', 'why cant i just be normal',
        'when will this end', 'how long do i have to',
        'is there even a point', 'is it even worth',
        'whats the point of even trying', 'why do i even bother',
        'why does no one', 'why doesnt anyone', 'do i even matter',
        'what am i even doing', 'where did i go wrong'
    ]

    question_distress_count = sum(1 for q in distress_questions if q in text_lower)
    if question_distress_count > 0:
        flags.append(f'distress_question({question_distress_count})')
        tone_offset -= 0.5 * min(question_distress_count, 3)

    # ── MINIMIZATION DETECTION ──
    minimizers = [
        'its not that bad', 'not that bad', 'could be worse',
        'i shouldnt complain', 'shouldnt complain',
        'other people have it worse', 'others have it harder',
        'at least i have', 'ill manage', 'ill be fine', 'ill get over it',
        'im used to it', 'its nothing', 'doesnt matter',
        'no big deal', 'not a big deal', 'its whatever',
        'im just being dramatic', 'im overreacting',
        'i know its silly', 'i know its stupid',
        'im probably just', 'it was nothing really',
        'its not important', 'forget about it', 'never mind'
    ]

    minimizer_count = sum(1 for m in minimizers if m in text_lower)
    if minimizer_count > 0:
        flags.append(f'minimizing({minimizer_count})')
        # Don't flip positives, but add negative offset — minimizers indicate
        # user is suppressing genuine distress
        tone_offset -= 0.4 * min(minimizer_count, 2)

    return {
        'positive_multiplier': positive_multiplier,
        'tone_offset': tone_offset,
        'flags': flags
    }

def analyze_mental_health_sentiment(text):
    """
    Mental health-specific sentiment analysis - much more accurate than TextBlob
    Returns: sentiment score from -1.0 (very negative) to +1.0 (very positive)
    
    Enhanced with:
    - Contextual/narrative phrase detection for implicit stress
    - Length-aware scoring so longer narrative messages aren't under-scored
    - Situational stress indicators (financial, career, autonomy, family dynamics)
    """
    # Weighted sentiment keywords for mental health context
    negative_keywords = {
        # Severe negative (weight: -2.0)
        'suicidal': -2.0, 'hopeless': -2.0, 'worthless': -2.0, 'cant go on': -2.0,
        'want to die': -2.0, 'kill myself': -2.0, 'end my life': -2.0,
        
        # High negative (weight: -1.5)
        'depressed': -1.5, 'anxious': -1.5, 'overwhelmed': -1.5, 'hate myself': -1.5,
        'terrible': -1.5, 'awful': -1.5, 'miserable': -1.5, 'devastating': -1.5,
        'horrible': -1.5, 'dreadful': -1.5,
        
        # Moderate negative (weight: -1.0)
        'sad': -1.0, 'stressed': -1.0, 'worried': -1.0, 'tired': -1.0,
        'upset': -1.0, 'frustrated': -1.0, 'lonely': -1.0, 'scared': -1.0,
        'afraid': -1.0, 'angry': -1.0, 'hurt': -1.0, 'broken': -1.0,
        'stress': -1.0, 'difficult': -0.8, 'hard time': -1.0, 'rough': -0.8,
        'tough': -0.8, 'struggle': -1.0, 'struggling': -1.0, 'pain': -1.0,
        'exhausted': -1.2, 'drained': -1.0, 'burnt out': -1.5, 'burnout': -1.5,
        'bad day': -1.2, 'terrible day': -1.5, 'rough day': -1.0, 'hard day': -1.0,
        'work stress': -1.2, 'lot of stress': -1.5, 'alot of stress': -1.5,
        'so stressed': -1.5, 'very stressed': -1.5, 'so tired': -1.2,
        'disappointed': -1.0, 'failing': -1.0, 'failure': -1.0, 'lost': -0.8,
        'hopeless': -2.0, 'helpless': -1.5, 'overwhelm': -1.0,
        
        # Mild negative (weight: -0.5)
        'nervous': -0.5, 'concerned': -0.5, 'uneasy': -0.5, 'uncomfortable': -0.5,
        'annoyed': -0.5, 'bothered': -0.5, 'unhappy': -0.5, 'bad': -0.5,
        'not great': -0.6, 'not good': -0.6, 'not okay': -0.8, 'not well': -0.6,
        'a bit down': -0.6, 'feel down': -0.8, 'feeling down': -0.8,
        'sad today': -1.0, 'anxious today': -1.2, 'stressed today': -1.2,
        'scolded': -1.0, 'yelled at': -1.0, 'lectured': -0.5, 'reprimanded': -0.8,
        'criticized': -0.8, 'blamed': -1.0, 'told off': -0.8, 'shouted at': -1.0,

        'a bit down': -0.6, 'feel down': -0.8, 'feeling down': -0.8,
        'sad today': -1.0, 'anxious today': -1.2, 'stressed today': -1.2,
        
        # ── Self-esteem / Self-worth ──
        'not good enough': -1.2, 'not enough': -0.8, 'inferior': -1.0,
        'insecure': -0.8, 'hate my body': -1.5, 'ugly': -1.2,
        'stupid': -1.0, 'dumb': -0.8, 'useless': -1.2, 'pathetic': -1.5,
        'loser': -1.2, 'nobody likes me': -1.5, 'unlovable': -1.5,
        'not attractive': -0.8, 'dont like myself': -1.2, 'hate myself': -1.5,
        'embarrassing': -0.8, 'humiliated': -1.2,
        
        # ── Grief / Loss ──
        'grieving': -1.5, 'mourning': -1.2, 'passed away': -1.5,
        'died': -1.2, 'death': -1.0, 'lost someone': -1.5,
        'miss them so much': -1.2, 'gone forever': -1.5, 'funeral': -1.0,
        'cant believe theyre gone': -1.5, 'never see them again': -1.5,
        
        # ── Bullying / Harassment ──
        'bullied': -1.5, 'bully': -1.0, 'harassed': -1.5, 'picked on': -1.2,
        'made fun of': -1.2, 'mocked': -1.0, 'ridiculed': -1.2,
        'cyberbullied': -1.5, 'threatened': -1.2, 'intimidated': -1.0,
        'humiliate me': -1.2, 'laughed at me': -1.0, 'mean to me': -1.0,
        
        # ── Addiction / Substance ──
        'addicted': -1.5, 'relapsed': -1.5, 'relapse': -1.5,
        'withdrawal': -1.2, 'craving': -1.0, 'cant stop drinking': -1.5,
        'cant stop using': -1.5, 'hungover': -0.8, 'blacked out': -1.2,
        'overdose': -2.0, 'substance abuse': -1.5, 'dependent on alcohol': -1.5,
        
        # ── Trauma / Abuse ──
        'traumatized': -1.5, 'flashback': -1.5, 'nightmare': -1.0,
        'abused': -2.0, 'assaulted': -2.0, 'violated': -2.0,
        'ptsd': -1.5, 'triggered': -1.0, 'molested': -2.0,
        'beaten': -1.5, 'hit me': -1.5, 'domestic violence': -2.0,
        'sexually abused': -2.0, 'raped': -2.0,
        
        # ── Body Image ──
        'fat': -0.8, 'overweight': -0.6, 'too thin': -0.6,
        'hate my appearance': -1.2, 'hate how i look': -1.2,
        'body disgusts me': -1.5, 'starving myself': -1.5,
        'purging': -1.5, 'binge eating': -1.2, 'skipping meals': -1.0,
        'eating disorder': -1.5, 'anorexic': -1.5, 'bulimic': -1.5,
        'cant look in the mirror': -1.2, 'body image': -0.6,

    # ── Informal / Slang Expressions ──
        'hate my life': -1.5, 'life sucks': -1.5, 'everything sucks': -1.2,
        'im done': -1.0, 'so done': -1.0, 'over it': -0.8,
        'feel like crying': -1.0, 'wanna cry': -1.0, 'tearing up': -0.8,
        'on the verge of tears': -1.0, 'cant stop crying': -1.2,
        'feel like giving up': -1.5, 'feel broken inside': -1.5,
        'feel dead inside': -1.5, 'barely holding on': -1.5,
        'barely surviving': -1.2, 'just existing': -1.0,
        'not living just surviving': -1.2, 'falling apart': -1.2,
        'going through a lot': -0.8, 'rough patch': -0.8,
        'dark place': -1.2, 'in a dark place': -1.5,
        'emotionally drained': -1.2, 'mentally drained': -1.2,
        'mentally exhausted': -1.2, 'emotionally exhausted': -1.2,

        # ── Physical Anxiety Symptoms ──
        'heart racing': -1.0, 'cant breathe': -1.2, 'chest tight': -1.0,
        'stomach in knots': -0.8, 'shaking': -0.8, 'trembling': -0.8,
        'nauseous from anxiety': -1.0, 'hyperventilating': -1.2,
        'cold sweats': -0.8, 'dizzy': -0.6,

        # ── Informal Anger ──
        'losing my mind': -1.2, 'losing it': -1.0,
        'about to snap': -1.2, 'want to scream': -1.0,
        'cant take this anymore': -1.5, 'had enough': -1.0,

        # ── Self-harm Adjacent (non-crisis, passive) ──
        'dont want to be here': -1.5, 'wish i could disappear': -1.5,
        'want to run away': -1.0, 'escape from everything': -1.0,
        'dont want to wake up': -1.8, 'tired of existing': -1.8,
        'want to run away from everything': -1.2,

        # ── Relational Pain ──
        'ghosted': -1.0, 'got ghosted': -1.0, 'led on': -0.8,
        'played me': -1.0, 'used me': -1.0, 'cheated on me': -1.5,
        'betrayed': -1.2, 'backstabbed': -1.0, 'lied to me': -1.0,
        'toxic ex': -1.0, 'manipulated': -1.2, 'gaslit': -1.2,
        'gaslighting': -1.2, 'narcissist': -1.0,

        # ── Core missing words (high-frequency user expressions) ──
        'low': -0.8, 'feeling low': -1.0, 'feel low': -1.0,
        'really low': -1.2, 'very low': -1.2, 'so low': -1.2,
        'failed': -1.0, 'fail': -1.0,
        'wasted': -1.0, 'waste': -0.8, 'wasting': -0.8,
        'wasted effort': -1.2, 'wasted time': -1.2, 'wasted years': -1.5,

        # ── Emotional expressions ──
        'crying': -1.0, 'cried': -1.0, 'cant stop crying': -1.5,
        'tears': -0.8, 'tearing up': -0.8,
        'numb': -1.2, 'empty': -1.0, 'empty inside': -1.5,
        'feel nothing': -1.2, 'cant feel': -1.2,
        'heavy': -0.8, 'weighed down': -1.0, 'carrying a weight': -1.0,
        'suffering': -1.2, 'suffer': -1.0,
        'hurting': -1.0, 'hurts': -0.8,
        'guilty': -1.0, 'guilt': -0.8,
        'regret': -1.0, 'regretting': -1.0,
        'stuck': -0.8, 'trapped': -1.2,

        # ── State descriptions ──
        'confused': -0.8, 'confusion': -0.8,
        'rejected': -1.2, 'rejection': -1.0,
        'ignored': -1.0, 'invisible': -1.0,
        'embarrassed': -0.8, 'ashamed': -1.0,
        'disappointing': -1.0,
        'scary': -0.8, 'terrifying': -1.2,
        'losing': -0.8, 'losing it': -1.0, 'losing my mind': -1.5,
        'broke': -0.8,

        # ── Common phrases ──
        'giving up': -1.5, 'gave up': -1.2, 'give up': -1.5,
        'cant cope': -1.2, 'barely coping': -1.2,
        'falling apart': -1.2, 'feel like crying': -1.0,
        'not ok': -0.8, 'not alright': -0.8,
        'hate my life': -1.5, 'life sucks': -1.5,
        'everything sucks': -1.2, 'nothing is right': -1.0,
        'im done': -1.0, 'so done': -1.0, 'over it': -0.8,
        'feel broken': -1.2, 'feel dead inside': -1.5,
        'barely holding on': -1.5, 'falling behind': -1.0,
        'no motivation': -1.0, 'lost motivation': -1.0,
        'cant sleep': -1.0, 'cant eat': -1.0,
        'dark place': -1.2, 'in a dark place': -1.5,
        'emotionally drained': -1.2, 'mentally exhausted': -1.2,
    
    }
    
    positive_keywords = {
        # Strong positive (weight: +2.0)
        'happy': +2.0, 'grateful': +2.0, 'hopeful': +2.0, 'proud': +2.0,
        'excited': +2.0, 'wonderful': +2.0, 'amazing': +2.0, 'love': +2.0,
        'joyful': +2.0, 'fantastic': +2.0, 'awesome': +2.0, 'excellent': +2.0,
        'delighted': +2.0, 'thrilled': +2.0, 'blessed': +2.0, 'great': +1.8,
        'best day': +2.0, 'best': +1.5, 'feel great': +2.0, 'feeling great': +2.0,
        'feel good': +1.8, 'feeling good': +1.8, 'feel amazing': +2.0,
        'so happy': +2.0, 'very happy': +2.0, 'super happy': +2.0,
        
        # Moderate positive (weight: +1.0)
        'better': +1.0, 'good': +1.0, 'okay': +1.0, 'fine': +1.0,
        'managing': +1.0, 'coping': +1.0, 'improving': +1.0, 'helpful': +1.0,
        'enjoy': +1.2, 'enjoyed': +1.2, 'enjoying': +1.2, 'cheerful': +1.2,
        'content': +1.0, 'pleased': +1.0, 'relief': +1.0, 'relieved': +1.0,
        'nice': +0.8, 'great day': +1.8, 'good day': +1.5, 'good morning': +0.5,
        'positive': +1.0, 'accomplished': +1.2, 'achievement': +1.2, 'success': +1.2,
        'peaceful': +1.0, 'calm': +0.8, 'relaxed': +0.8, 'confident': +1.0,
        'energetic': +1.0, 'motivated': +1.0, 'productive': +1.0,
        
        # Mild positive (weight: +0.5)
        'trying': +0.5, 'working on it': +0.5, 'hoping': +0.5,
        'okay today': +0.6, 'not bad': +0.5, 'alright': +0.4,

        # ── Recovery / Growth ──
        'making progress': +1.2, 'getting better': +1.2,
        'feeling stronger': +1.5, 'starting to heal': +1.5,
        'healing': +1.0, 'breakthrough': +1.5, 'turning point': +1.5,
        'light at the end': +1.2, 'hope': +1.5,
        'taking care of myself': +1.0, 'self care': +0.8,
        'learning to cope': +1.0, 'learning to let go': +1.0,

        # ── Connection / Support ──
        'supported': +1.0, 'feel understood': +1.5, 'someone listened': +1.2,
        'not alone': +1.0, 'found a community': +1.2, 'made a friend': +1.5,
        'opened up': +1.0, 'feel accepted': +1.5, 'belong': +1.0,

        # ── Achievement / Competence ──
        'did it': +1.5, 'made it through': +1.2, 'survived': +1.0,
        'passed': +1.2, 'got through it': +1.2, 'handled it': +1.0,
        'stood up for myself': +1.5, 'set a boundary': +1.5,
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
        "really": +0.0,          # Intensifier for adjacent words
        "very": +0.0,            # Intensifier
        "extremely": +0.0,       # Strong intensifier
        "a little": -0.3,        # Minimizer
        "kind of": -0.3,         # Minimizer
        "sort of": -0.3          # Minimizer
    }
    
    # ── NEW: Contextual narrative phrases ──
    # These detect implicit stress in longer, descriptive messages that lack
    # explicit emotion keywords but clearly convey distress or pressure.
    contextual_stress_phrases = {
        # ── Autonomy / Control loss ──
        'have to do whatever': -1.2,
        'follow his command': -1.0,
        'follow her command': -1.0,
        'follow their command': -1.0,
        'no say in': -1.0,
        'no choice': -1.0,
        'no option': -0.8,
        'forced to': -1.2,
        'not my decision': -1.0,
        'not allowed to': -1.0,
        'cant decide': -0.8,
        'cant choose': -0.8,
        'dont have a say': -1.0,
        'do as i am told': -1.0,
        'do what they say': -0.8,
        'do what he says': -0.8,
        'do what she says': -0.8,
        'controlled by': -1.2,
        'under his control': -1.2,
        'under her control': -1.2,
        'dictates my': -1.0,
        'tells me what to do': -0.8,
        
        # ── Financial distress (narrative) ──
        'not stable': -0.8,
        'not very stable': -0.8,
        'financial condition': -0.6,
        'financial situation': -0.6,
        'financially unstable': -1.0,
        'only earning member': -0.8,
        'sole breadwinner': -0.8,
        'only one earning': -0.8,
        'only income': -0.8,
        'cant afford': -1.0,
        'money is tight': -1.0,
        'financial burden': -1.2,
        'financial pressure': -1.0,
        'depend on': -0.5,
        'dependent on': -0.6,
        'no savings': -0.8,
        'in debt': -1.0,
        'owe money': -0.8,
        'paycheck to paycheck': -1.0,
        
        # ── Career / life-path tension ──
        'wants me to become': -0.6,
        'want me to be': -0.6,
        'career choice': -0.4,
        'career path': -0.3,
        'doesnt support my': -0.8,
        'doesnt approve': -0.8,
        'against my decision': -0.8,
        'against my choice': -0.8,
        'different opinion about my': -0.5,
        'disagree about my future': -0.8,
        'disagree about my career': -0.8,
        'not supportive of': -0.8,
        'wont let me': -1.0,
        'wont allow me': -1.0,
        'forcing me to study': -1.0,
        'forcing me to do': -1.0,
        'dont want to be an engineer': -0.6,
        'want to pursue': -0.3,  # Mild — desire, not distress itself
        
        # ── Family dynamics / conflict ──
        'had a fight': -1.0,
        'got into a fight': -1.0,
        'argument with': -0.8,
        'fight with my': -1.0,
        'fight about': -0.8,
        'yelling at me': -1.2,
        'shouting at me': -1.2,
        'screaming at me': -1.2,
        'not talking to me': -0.8,
        'giving me the silent treatment': -0.8,
        'constant conflict': -1.2,
        'always arguing': -1.2,
        'toxic environment': -1.5,
        'toxic household': -1.5,
        'no peace at home': -1.2,
        'walking on eggshells': -1.2,
        'tension at home': -0.8,
        'family is broken': -1.5,
        
        # ── Obligation / guilt / duty ──
        'i feel a sense that i have to': -0.8,
        'feel obligated': -0.8,
        'cant say no': -0.8,
        'cant refuse': -0.8,
        'owe them': -0.6,
        'they sacrificed': -0.5,
        'feel guilty for wanting': -0.8,
        'selfish for wanting': -1.0,
        'feel like a burden': -1.2,
        'feel indebted': -0.8,
        'duty to my family': -0.5,
        'responsibility on my shoulders': -0.8,
        'weight on my shoulders': -1.0,
        'all on me': -0.8,
        'too much responsibility': -1.0,
        
        # ── Sibling / power dynamics ──
        'elder brother': -0.3,
        'older brother': -0.3,
        'elder sister': -0.3,
        'older sister': -0.3,
        'he decides everything': -1.0,
        'she decides everything': -1.0,
        'treats me like a child': -0.8,
        'doesnt listen to me': -0.8,
        'never listens': -1.0,
        'my opinion doesnt matter': -1.2,
        'opinion is not valued': -1.0,
        'dismisses my feelings': -1.0,
        'dismisses my feelings': -1.0,
        'ignores what i want': -0.8,
        
        # ── Effort-but-failure / self-doubt despite trying ──
        'tried very hard': -0.6,
        'tried my best': -0.6,
        'tried so hard': -0.6,
        'still got bad': -0.8,
        'still failed': -1.0,
        'still not good enough': -1.2,
        'no matter how hard': -1.0,
        'nothing works': -1.0,
        'not good enough': -1.0,
        'tried everything': -0.8,
        'tried but': -0.6,
        'hard and still': -0.8,
        'my best is not enough': -1.2,
        'best isnt enough': -1.2,
        'effort doesnt matter': -1.0,
        'bad grades': -0.8,
        'poor grades': -0.8,
        'low marks': -0.8,
        'failed the exam': -1.0,
        'failed the test': -1.0,
        'didnt pass': -0.8,

        'dismisses my feelings': -1.0,
        'ignores what i want': -0.8,
        
        # ── Self-esteem / Comparison ──
        'everyone is better than me': -1.2,
        'compared to others': -0.6,
        'im the worst': -1.2,
        'always compare myself': -0.8,
        'not as good as': -0.8,
        'feel like a loser': -1.2,
        'will never be enough': -1.5,
        'dont deserve': -1.0,
        'dont belong': -1.0,
        'feel out of place': -0.8,
        'dont fit in': -0.8,
        'what is wrong with me': -1.0,
        'everyone else is doing better': -0.8,
        'im such a failure': -1.2,
        
        # ── Grief / Loss (narrative) ──
        'lost my mother': -1.5,
        'lost my father': -1.5,
        'lost my friend': -1.2,
        'lost my pet': -1.0,
        'lost my dog': -1.0,
        'lost my cat': -1.0,
        'she passed away': -1.5,
        'he passed away': -1.5,
        'they passed away': -1.5,
        'since the funeral': -1.0,
        'anniversary of their death': -1.2,
        'empty without them': -1.2,
        'life without them': -1.0,
        'miss them every day': -1.0,
        'still cant accept': -1.0,
        'wish i could see them': -1.0,
        
        # ── Bullying / Harassment (narrative) ──
        'they pick on me': -1.2,
        'everyone makes fun of me': -1.2,
        'being targeted': -1.0,
        'no one stands up for me': -1.0,
        'scared to go to school': -1.2,
        'scared to go to work': -1.2,
        'dreading going back': -0.8,
        'they spread rumors': -1.0,
        'talking behind my back': -0.8,
        'they exclude me': -1.0,
        'left out on purpose': -1.0,
        'sent me mean messages': -1.2,
        'online harassment': -1.2,
        'they wont leave me alone': -1.0,
        
        # ── Addiction / Substance (narrative) ──
        'started drinking again': -1.2,
        'couldnt resist': -0.8,
        'fell off the wagon': -1.2,
        'keep going back to it': -1.0,
        'promised i would stop': -1.0,
        'hiding it from': -1.0,
        'drinking alone': -1.0,
        'need a drink to cope': -1.2,
        'smoking more than ever': -0.8,
        'lost control': -1.0,
        'using again': -1.2,
        'cant get through the day without': -1.2,
        'depend on substances': -1.0,
        
        # ── Trauma / Abuse (narrative) ──
        'keeps coming back to me': -0.8,
        'cant stop thinking about what happened': -1.0,
        'still affects me': -0.8,
        'havent told anyone': -1.0,
        'happened years ago but': -0.8,
        'flinch when': -1.0,
        'dont feel safe': -1.2,
        'afraid to be alone': -1.0,
        'afraid to go home': -1.5,
        'they hurt me': -1.2,
        'he hurt me': -1.2,
        'she hurt me': -1.2,
        'it was not my fault': -0.8,
        'wont happen again': -0.6,
        'nightmares about': -1.0,
        'wake up screaming': -1.5,
        'panic when i remember': -1.2,
        
        # ── Body Image (narrative) ──
        'hate what i see in the mirror': -1.2,
        'cant eat in front of people': -1.0,
        'counting every calorie': -0.8,
        'weighed myself again': -0.6,
        'gained weight': -0.6,
        'lost too much weight': -0.8,
        'people comment on my body': -0.8,
        'they called me fat': -1.2,
        'they called me skinny': -0.8,
        'dont want anyone to see me': -1.0,
        'wearing baggy clothes to hide': -0.8,
        'obsessed with how i look': -0.8,
        'never thin enough': -1.2,
        'feel disgusting': -1.2,
        # ── Imposter / Self-doubt ──
        'everyone is better than me at': -0.8,
        'got here by luck': -0.8,
        'they will realize im not smart': -1.0,
        'dont deserve to be here': -1.0,
        'faking it every day': -1.0,

        # ── Perfectionism (narrative) ──
        'if its not perfect': -0.6,
        'one small mistake and': -0.6,
        'cant hand it in unless its perfect': -0.8,
        'redid the whole thing': -0.6,
        'spent hours on one paragraph': -0.5,
        'never satisfied with my work': -0.8,

        # ── Overthinking (narrative) ──
        'keep going over it in my head': -0.8,
        'cant stop thinking about what happened': -1.0,
        'replaying the conversation': -0.8,
        'analyzing every word': -0.6,
        'what if they meant': -0.6,
        'what if i said the wrong thing': -0.8,

        # ── Emotional numbness (narrative) ──
        'dont feel anything anymore': -1.2,
        'stopped caring about everything': -1.0,
        'going through the motions': -0.8,
        'everything feels grey': -1.0,
        'cant remember the last time i felt happy': -1.2,

        # ── People-pleasing (narrative) ──
        'always putting others first': -0.6,
        'never say what i actually think': -0.8,
        'agree with everyone just to avoid': -0.6,
        'scared of making anyone angry': -0.8,
        'if i say no they wont like me': -0.8,

        # ── Rejection / Abandonment (narrative) ──
        'everyone eventually leaves': -1.0,
        'always the one who gets left': -1.0,
        'not worth sticking around for': -1.2,
        'people get tired of me': -1.0,
        'too much for anyone': -1.0,
        'i push people away': -0.8,

        # ── Social media / comparison (narrative) ──
        'everyone on social media looks happy': -0.6,
        'scrolling for hours': -0.5,
        'comparing myself to others online': -0.8,
        'everyones life looks better than mine': -0.8,
        'feel worse after going online': -0.8,

        # ── Marriage / relationship pressure (narrative) ──
        'everyone is getting married except me': -0.8,
        'family keeps asking when ill get married': -0.8,
        'pressure to settle down': -0.6,
        'feel like time is running out': -0.8,
        'in laws make my life difficult': -1.0,
        'mother in law controls everything': -1.0,

        # ── Homesickness (narrative) ──
        'miss home so much': -0.8,
        'everything was better back home': -0.8,
        'dont know anyone in this city': -1.0,
        'feel like an outsider here': -0.8,
        'wish i never moved': -1.0,
        'left everything behind': -0.8,

        # ── Neurodivergence (narrative) ──
        'everyone thinks im just lazy': -0.8,
        'cant focus no matter how hard i try': -0.8,
        'my brain doesnt work like others': -0.8,
        'diagnosed with adhd': -0.5,
        'sensory overload everywhere': -0.8,
        'masking all day is exhausting': -1.0,

        # ── Caregiver (narrative) ──
        'taking care of everyone except myself': -0.8,
        'they depend on me for everything': -0.8,
        'cant leave them alone': -0.8,
        'watching them get worse': -1.0,
        'no one helps me take care of them': -1.0,

        # ── Academic (Indian exam system) ──
        'iit pressure': -1.0,
        'neet preparation': -0.8,
        'jee stress': -1.0,
        'upsc preparation stress': -0.8,
        'boards exam pressure': -1.0,
        'coaching classes': -0.6,
        'tuition pressure': -0.6,
        'rank pressure': -0.8,
        'percentage pressure': -0.8,
        'cgpa stress': -0.8,
        'backlog in college': -1.0,
        'year drop': -0.8,
        'gap year stigma': -0.8,
        'competitive exam pressure': -1.0,

        # ── Career (Indian context) ──
        'government job pressure': -0.8,
        'sarkari naukri': -0.6,
        'good job pressure': -0.8,
        'package pressure': -0.8,         # salary package
        'placement pressure': -0.8,
        'campus placement': -0.6,
        'off campus struggle': -0.8,
        'no placement': -1.0,

    }
    
    text_lower = text.lower()
    score = 0

    # ── Tone context preprocessing — detect counterfactuals, negation, sarcasm ──
    tone_context = preprocess_tone_context(text)
    positive_mult = tone_context['positive_multiplier']
    
    # Check context modifiers first (they override keywords)
    for phrase, weight in context_modifiers.items():
        if phrase in text_lower:
            score += weight
    
    # Check negative keywords
    for keyword, weight in negative_keywords.items():
        if keyword in text_lower:
            score += weight
    
    # Check positive keywords (ADJUSTED by tone context multiplier)
    # If counterfactual/negation/sarcasm detected, positive weights are flipped or nullified
    for keyword, weight in positive_keywords.items():
        if keyword in text_lower:
            score += weight * positive_mult
    
    # ── NEW: Check contextual narrative phrases ──
    for phrase, weight in contextual_stress_phrases.items():
        if phrase in text_lower:
            score += weight
    
    # ── NEW: Length-aware scoring adjustment ──
    # Longer messages that describe stressful situations without using
    # explicit emotion words should still register as mildly negative
    # rather than neutral. If the message is >60 chars, describes a
    # situation (narrative), and the score is still ~0, nudge negative.
    word_count = len(text_lower.split())
    if word_count >= 12 and -0.3 < score < 0.3:
        # Check for situational indicators that suggest an implicit negative context
        situational_markers = [
            'fight', 'argument', 'conflict', 'problem', 'issue', 'trouble',
            'worried about', 'concerned about', 'not sure', 'confused',
            'pressure', 'expect', 'demand', 'insist', 'refuse',
            'earning', 'income', 'financial', 'money', 'debt',
            'career', 'job', 'future', 'decision', 'choice',
            'brother', 'sister', 'parent', 'family', 'mother', 'father',
            'relationship', 'partner', 'friend',
            # ── New situational markers ──
            'grade', 'exam', 'school', 'college', 'teacher',
            'bully', 'harassed', 'picked on', 'made fun of',
            'drinking', 'alcohol', 'drug', 'relapse', 'addiction',
            'flashback', 'nightmare', 'abuse', 'trauma', 'assault',
            'body', 'weight', 'eating', 'mirror', 'appearance',
            'funeral', 'passed away', 'died', 'grieving', 'loss',
            'alone', 'lonely', 'isolated', 'no friends', 'excluded',
            'not good enough', 'worthless', 'inferior', 'insecure', 'stupid'
        ]
        marker_count = sum(1 for m in situational_markers if m in text_lower)
        if marker_count >= 2:
            # Nudge the score negative proportionally to markers found
            score += -0.3 * min(marker_count, 4)
    
    # ── Apply tone offset from preprocessor (catches question-form distress, minimization, etc.) ──
    score += tone_context['tone_offset']

    # Return raw score (thresholds applied in analyze_sentiment)
    return score


def apply_sliding_window_sentiment(raw_sentiments, messages):
    """
    Sliding Window Sentiment Analysis (2–3 message context windows).
    
    Adjusts per-message sentiment scores by looking at surrounding messages.
    This catches the common therapy pattern where users minimize before opening up:
      Msg 1: "I'm fine"           → raw score: +1.0 (positive keyword)
      Msg 2: "actually my brother scolded me" → raw score: -1.0
    
    After sliding window adjustment:
      Msg 1: "I'm fine"           → adjusted: -0.2 (retroactively reduced)
      Msg 2: "actually my brother scolded me" → adjusted: -1.0 (unchanged)
    
    Rules:
    1. RETROACTIVE REDUCTION: If msg[i] is neutral/positive but msg[i+1] is
       significantly more negative (gap > 0.5), pull msg[i]'s score toward negative.
       This catches minimizing behavior ("I'm fine" followed by real distress).
    
    2. CONTEXT CARRY-FORWARD: If msg[i] is very negative and msg[i+1] is neutral
       (not clearly positive), nudge msg[i+1] slightly negative. Neutral messages
       in a negative context are more likely "still distressed but not saying it"
       than "actually feeling fine."
    
    3. ESCALATION DETECTION: If 3 consecutive messages show increasing negativity,
       boost the severity of the third message (compounding distress signal).
    
    Returns: list of adjusted sentiment scores (same length as raw_sentiments)
    """
    if len(raw_sentiments) <= 1:
        return raw_sentiments[:]

    adjusted = raw_sentiments[:]
    n = len(adjusted)

    for i in range(n):
        # ── Rule 1: Retroactive Reduction (look-ahead) ──
        # If current message is neutral/positive but NEXT message is clearly negative
        if i < n - 1:
            current = adjusted[i]
            next_score = raw_sentiments[i + 1]  # Use raw, not already-adjusted
            gap = current - next_score  # Positive gap means current is higher

            if current >= -0.2 and next_score <= -0.5 and gap > 0.5:
                # User was likely minimizing in this message
                # Pull the score toward negative proportionally to the gap
                reduction = gap * 0.4  # 40% of the gap
                adjusted[i] = round(current - reduction, 3)

        # ── Rule 2: Context Carry-Forward (look-behind) ──
        # If previous message was very negative and current is neutral (not positive)
        if i > 0:
            prev_score = adjusted[i - 1]
            current = adjusted[i]

            if prev_score <= -0.8 and -0.3 < current < 0.3:
                # Neutral in a negative context — nudge slightly negative
                adjusted[i] = round(current - 0.25, 3)

        # ── Rule 3: Escalation Detection (3-message window) ──
        # If three consecutive messages show increasing negativity, amplify the third
        if i >= 2:
            s0 = adjusted[i - 2]
            s1 = adjusted[i - 1]
            s2 = adjusted[i]
            if s0 < s1 < 0 and s1 < s2 < 0:
                pass  # Getting less negative (improving) — no action
            elif s0 > s1 > s2 and s2 < -0.3:
                # Escalating negativity: each message is more negative than the last
                # Boost the severity of the current message by 15%
                adjusted[i] = round(s2 * 1.15, 3)

    return adjusted


def detect_emotions_optimized(text):
    """Detect emotions with indicator counts — enhanced with nuanced categories"""
    emotion_keywords = {
        'Sadness': ['sad', 'depressed', 'down', 'unhappy', 'miserable', 'hopeless', 'empty', 'crying', 'tears', 'heartbroken', 'devastated', 'grief', 'mourning', 'low mood', 'failed', 'failure', 'still failed', 'feeling low', 'feel low', 'feeling bad', 'broke my heart', 'hurts', 'painful', 'sorrow', 'gloomy', 'melancholy', 'heavy heart'],
        'Anxiety': ['anxious', 'worried', 'nervous', 'panic', 'scared', 'afraid', 'tense', 'on edge', 'restless', 'overthinking', 'what if', 'dread'],
        'Anger': ['angry', 'frustrated', 'annoyed', 'furious', 'irritated', 'mad', 'rage', 'resentful', 'bitter', 'hostile'],
        'Loneliness': ['lonely', 'alone', 'isolated', 'nobody', 'by myself', 'no friends', 'left out', 'excluded', 'invisible', 'disconnected'],
        'Stress': ['stressed', 'overwhelmed', 'pressure', 'too much', 'cant handle', 'hectic', 'burden', 'load', 'heavy', 'weight', 'overloaded', 'breaking point'],
        'Hopelessness': ['hopeless', 'no point', 'give up', 'nothing matters', 'no future', 'helpless', 'cant do this', 'no way out', 'stuck forever', 'dont know how to move forward', 'dont know how to move on', 'cant move forward', 'cant move on', 'dont know what to do', 'dont know how', 'no way forward', 'see no way', 'dont see a way', 'whats the point of trying', 'nothing will change', 'nothing gets better', 'cant go on like this', 'feel stuck', 'completely lost', 'no direction', 'dont know where to go from here'],
        'Guilt': ['guilty', 'ashamed', 'regret', 'my fault', 'bad person', 'shame', 'feel selfish', 'blame myself', 'let them down'],
        'Fear': ['afraid', 'scared', 'terrified', 'fear', 'dread', 'frightened', 'horror', 'petrified'],
        # ── NEW: Nuanced emotion categories ──
        'Frustration': ['frustrated', 'frustrating', 'cant believe', 'so unfair', 'not fair', 'why me', 'sick of', 'tired of', 'fed up', 'annoying', 'infuriating', 'exasperated', 'no one cares', 'nobody cares about', 'doesnt matter how hard', 'efforts dont count', 'only results matter', 'all that matters is result', 'all that matters is results', 'what was the point', 'whats the point', 'doesnt care about effort', 'nothing i do is enough', 'no one appreciates', 'nobody appreciates', 'taken for granted', 'unappreciated'],
        'Powerlessness': ['powerless', 'helpless', 'no control', 'cant do anything', 'no say', 'no choice', 'forced', 'trapped', 'stuck', 'cornered', 'no autonomy', 'have to do whatever', 'cant decide for myself', 'not up to me', 'follow his command', 'follow her command', 'controlled'],
        'Conflict': ['fight', 'argument', 'disagree', 'conflict', 'clash', 'tension', 'confrontation', 'dispute', 'quarrel', 'heated', 'blowup', 'falling out', 'not talking', 'silent treatment'],
        'Pressure': ['pressure', 'expect', 'expectation', 'must', 'have to', 'should', 'obligation', 'demand', 'deadline', 'standard', 'requirement', 'pushing me', 'wants me to', 'insist', 'comply'],
        'Shame': ['ashamed', 'shame', 'disgrace', 'humiliated', 'mortified', 'exposed', 'degraded', 'looked down on', 'disgraced', 'feel small', 'want to disappear', 'hide my face'],
        'Jealousy': ['jealous', 'envious', 'envy', 'why not me', 'they have everything', 'comparing myself', 'unfair', 'wish i had', 'left behind', 'everyone else has', 'they got what i wanted'],
        'Disappointment': ['disappointed', 'let down', 'expected more', 'expected better', 'didnt meet', 'fell short', 'didnt live up', 'underwhelming', 'not what i hoped', 'let myself down', 'disappointing', 'failed', 'still failed', 'tried hard and still', 'tried my best but', 'no one cares about', 'efforts dont matter', 'hard work didnt pay', 'all for nothing', 'didnt work out', 'was expecting', 'hoped for better', 'not the result i wanted', 'wasted effort'],
        'Confusion': ['confused', 'lost', 'dont know what to do', 'dont know who i am', 'identity', 'uncertain', 'no direction', 'directionless', 'questioning', 'torn', 'indecisive', 'mixed feelings', 'conflicted', 'dont know how to move forward', 'dont know how to move on', 'dont know how', 'dont know where to go', 'dont know what to think', 'cant figure out', 'makes no sense', 'dont understand why', 'so confused', 'cant think clearly', 'mind is blank'],
        'Resentment': ['resentful', 'resentment', 'cant forgive', 'holding a grudge', 'still angry about', 'never forget', 'unforgiven', 'bitter', 'lingering anger', 'festering'],
        'Embarrassment': ['embarrassed', 'embarrassing', 'cringe', 'awkward', 'mortified', 'wanted the ground to swallow me', 'made a fool of myself', 'laughed at', 'red in the face', 'public humiliation'],
        'Grief': ['grieving', 'mourning', 'loss', 'passed away', 'died', 'bereavement', 'funeral', 'miss them', 'gone forever', 'lost someone', 'death of', 'memorial', 'anniversary of death'],
        # ADD to emotion_keywords (line 545)
        'Nostalgia': [
            'miss the old days', 'miss how things were', 'wish i could go back',
            'things were better before', 'good old days', 'nostalgic',
            'longing', 'long for', 'pine for', 'miss my childhood',
            'miss the way things used to be', 'homesick', 'miss home',
            'miss my old life', 'nothing is the same', 'everything changed'
        ],
        'Numbness': [
            'numb', 'feel nothing', 'cant feel', 'cant feel anything',
            'empty inside', 'emotionally dead', 'hollow', 'blank inside',
            'no emotions', 'flatlined', 'shut down emotionally', 'detached',
            'dissociated', 'going through the motions', 'on autopilot',
            'dont care anymore', 'stopped caring', 'nothing matters to me',
            'cant cry', 'cant cry anymore', 'wish i could feel something'
        ],
        'Overwhelm': [
            'overwhelmed', 'drowning', 'too much', 'cant keep up',
            'falling behind', 'everything at once', 'piling up',
            'cant handle it all', 'head is spinning', 'sensory overload',
            'information overload', 'decision fatigue', 'mentally drained',
            'emotionally drained', 'emotionally exhausted', 'maxed out',
            'at my limit', 'stretched too thin', 'burning the candle at both ends',
            'running on empty', 'cant catch a break', 'one thing after another'
        ],
        'Betrayal': [
            'betrayed', 'betrayal', 'backstabbed', 'stabbed in the back',
            'broken trust', 'cant trust anymore', 'trust issues',
            'lied to', 'lied to me', 'cheated', 'cheated on',
            'two faced', 'fake friend', 'fake friends', 'sold me out',
            'went behind my back', 'talked behind my back',
            'promised and broke it', 'broken promise', 'broken promises',
            'thought i could trust them', 'never trusting again'
        ],
        'Regret': [
            'regret', 'regretful', 'wish i hadnt', 'wish i didnt',
            'should have', 'shouldnt have', 'if only', 'what if i had',
            'missed opportunity', 'missed chance', 'too late now',
            'cant take it back', 'cant undo', 'made a huge mistake',
            'biggest mistake', 'wrong choice', 'wrong decision',
            'shouldve listened', 'didnt listen', 'now its too late',
            'wasted years', 'wasted time', 'threw it away'
        ],
    }
    
    detected = []
    for emotion, keywords in emotion_keywords.items():
        count = sum(1 for kw in keywords if kw in text)
        if count > 0:
            detected.append({'name': emotion, 'count': count})
    
    return sorted(detected, key=lambda x: x['count'], reverse=True)


def get_theme_context_optimized(theme):
    """Get contextual description for theme"""
    contexts = {
        'Academic Stress': 'You are experiencing significant exam-related stress and academic pressure. The workload is impacting your mental health.',
        'Work Stress': 'Work-related challenges are affecting your wellbeing. Professional stress requires healthy boundaries.',
        'Relationships': 'Relationship concerns were a key topic. Connection quality significantly affects overall wellbeing.',
        'Family': 'Family dynamics and expectations came up. Family pressure can be emotionally challenging.',
        'Anxiety': 'Anxiety and worry were evident. These feelings can be managed with proper techniques.',
        'Depression': 'Depressive thoughts and feelings were present. These patterns are important to address.',
        'Sleep': 'Sleep difficulties were discussed. Quality rest is fundamental to mental health.',
        'Health': 'Health concerns were mentioned. Physical and mental health are interconnected.',
        'Loneliness': 'Feelings of isolation were expressed. Connection is essential for wellbeing.',
        'Self Esteem': 'Self-worth concerns came up. Building self-compassion is an important journey.',
        'Grief': 'Loss and grief emerged in your entries. Grief is not linear and every feeling is valid.',
        'Bullying': 'Experiences of bullying or harassment were mentioned. You deserve to feel safe.',
        'Addiction': 'Struggles with substance use or addictive behavior were present. Recovery is a process, not a straight line.',
        'Trauma': 'Trauma-related themes appeared. Healing is possible and professional support can make a real difference.',
        'Body Image': 'Body image concerns were expressed. Your body is not the enemy — it carries you through life.',
        'Imposter Syndrome': 'Feelings of being a fraud despite evidence of competence. This is very common and does not reflect reality.',
        'Perfectionism': 'Unrealistic self-standards are driving stress and self-criticism. Progress, not perfection, is the goal.',
        'Overthinking': 'Chronic rumination and overthinking patterns are consuming mental energy. Breaking the cycle is key.',
        'Emotional Numbness': 'Emotional shutdown or dissociation was present. This can be the mind\'s way of protecting itself from overwhelm.',
        'Toxic Relationships': 'Toxic or manipulative relationship dynamics are significantly impacting emotional wellbeing.',
        'Rejection & Abandonment': 'Fear of rejection or abandonment is driving anxiety and relationship patterns.',
        'People-Pleasing': 'People-pleasing tendencies and weak boundaries are causing emotional exhaustion.',
        'Procrastination & Avoidance': 'Avoidance and procrastination patterns are creating a guilt-anxiety cycle.',
        'Existential Distress': 'Existential questions about meaning and purpose are a source of distress.',
        'Social Media Impact': 'Social media use is negatively impacting self-perception and emotional wellbeing.',
        'Homesickness & Displacement': 'Displacement and homesickness are affecting emotional stability and sense of belonging.',
        'Caregiver Fatigue': 'The demands of caregiving are causing emotional and physical exhaustion.',
        'Marriage & In-Law Stress': 'Marriage-related pressures or in-law dynamics are a significant source of distress.',
        'Neurodivergence': 'Neurodivergent-related challenges are impacting daily functioning and self-perception.',
    }
    return contexts.get(theme, 'This topic was significant in our conversation.')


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
    
    # Use raw score thresholds (score is now cumulative keyword weight)
    # A single moderate negative keyword like 'stress' (-1.0) → negative
    # A single positive keyword like 'great' (+1.8) → positive
    if mh_score <= -0.5:
        return 'negative'
    elif mh_score >= 0.5:
        return 'positive'
    else:
        return 'neutral'


# ============================================================================
# ENHANCED DAY-WISE ANALYSIS FOR THERAPIST REPORTS
# ============================================================================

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
        'academic': 'Academic pressure/Performance anxiety',
        'academic': 'Academic pressure/Performance anxiety',
        'self_esteem': 'Self-esteem and self-worth concerns',
        'grief': 'Grief and bereavement processing',
        'loneliness': 'Social isolation and loneliness',
        'bullying': 'Bullying or harassment exposure',
        'addiction': 'Substance use or addictive behavior concerns',
        'trauma': 'Trauma or abuse-related distress',
        'body_image': 'Body image and eating-related concerns',
        'imposter': 'Imposter syndrome / Self-doubt despite evidence',
        'perfectionism': 'Maladaptive perfectionism',
        'overthinking': 'Chronic rumination/Overthinking patterns',
        'emotional_numbness': 'Emotional blunting/Dissociation',
        'toxic_relationships': 'Toxic or abusive relationship dynamics',
        'rejection': 'Rejection sensitivity/Abandonment patterns',
        'people_pleasing': 'People-pleasing/Boundary deficits',
        'procrastination': 'Avoidance/Procrastination cycle',
        'existential': 'Existential distress/Meaning crisis',
        'social_media': 'Social media/Digital wellness concerns',
        'homesickness': 'Displacement/Homesickness',
        'caregiver': 'Caregiver fatigue/Compassion fatigue',
        'marriage_pressure': 'Marriage/In-law related stress',
        'neurodivergence': 'Neurodivergent-related challenges',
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
    
    if 'bullied' in all_text or 'harassed' in all_text or 'picked on' in all_text or 'made fun of' in all_text:
        day_analysis['behavioral_observations'].append('Bullying/harassment indicators present — assess safety')
    
    if 'alcohol' in all_text or 'drinking' in all_text or 'drug' in all_text or 'relapse' in all_text or 'addicted' in all_text:
        day_analysis['behavioral_observations'].append('Substance use themes present — monitor for escalation')
    
    if 'flashback' in all_text or 'nightmare' in all_text or 'trauma' in all_text or 'abused' in all_text:
        day_analysis['behavioral_observations'].append('Trauma-related indicators present — trauma-informed approach recommended')
    
    if 'eating disorder' in all_text or 'purging' in all_text or 'starving' in all_text or 'binge' in all_text or 'skipping meals' in all_text:
        day_analysis['behavioral_observations'].append('Disordered eating indicators present — nutritional and clinical assessment may be needed')
    
    if 'grieving' in all_text or 'passed away' in all_text or 'funeral' in all_text or 'died' in all_text or 'mourning' in all_text:
        day_analysis['behavioral_observations'].append('Active grief/bereavement indicators present')
    
    if 'worthless' in all_text or 'not good enough' in all_text or 'hate myself' in all_text or 'useless' in all_text or 'ugly' in all_text:
        day_analysis['behavioral_observations'].append('Low self-esteem indicators present — assess core belief patterns')
    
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
    
    if 'Grief' in all_emotions and all_emotions.get('Grief', 0) >= 2:
        summary['clinical_recommendations'].append('Assess grief stage and consider grief-focused therapy (e.g., meaning-making, continuing bonds)')
        summary['areas_to_explore'].append('Timeline and nature of loss, support system availability')

    if 'Shame' in all_emotions and all_emotions.get('Shame', 0) >= 2:
        summary['clinical_recommendations'].append('Explore shame-resilience techniques; distinguish shame from guilt')
        summary['areas_to_explore'].append('Origins of shame narratives and impact on self-concept')

    if 'Jealousy' in all_emotions and all_emotions.get('Jealousy', 0) >= 2:
        summary['clinical_recommendations'].append('Explore social comparison patterns and self-worth independent of external benchmarks')
        summary['areas_to_explore'].append('Social media usage, comparison triggers, and perceived gaps')

    if 'Self-esteem and self-worth concerns' in all_stressors:
        summary['clinical_recommendations'].append('Consider self-esteem focused interventions (CBT core belief work, compassion-focused therapy)')
        summary['areas_to_explore'].append('Core beliefs about self-worth, origins of negative self-perception')

    if 'Bullying or harassment exposure' in all_stressors:
        summary['clinical_recommendations'].append('Assess safety and scope of bullying; consider assertiveness training and support reporting')
        summary['areas_to_explore'].append('Frequency, severity, and setting of bullying; impact on school/work attendance')

    if 'Substance use or addictive behavior concerns' in all_stressors:
        summary['clinical_recommendations'].append('Screen for substance use severity (AUDIT/DAST); discuss harm reduction or abstinence-based goals')
        summary['areas_to_explore'].append('Substance type, frequency, triggers for use, and previous quit attempts')

    if 'Trauma or abuse-related distress' in all_stressors:
        summary['clinical_recommendations'].append('Consider trauma-focused therapy (EMDR, CPT); ensure emotional stabilization before processing')
        summary['areas_to_explore'].append('Nature and timeline of traumatic experience(s); current safety status')

    if 'Body image and eating-related concerns' in all_stressors:
        summary['clinical_recommendations'].append('Screen for eating disorder symptoms (EDE-Q); assess medical stability if restrictive patterns present')
        summary['areas_to_explore'].append('Eating behaviors, relationship with food, exercise patterns, and body-checking behaviors')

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
# NARRATIVE REPORT ENGINE — THERAPIST-GRADE DAY-BY-DAY DESCRIPTIONS
# These functions generate human-readable, clinically rich summaries for
# the weekly and monthly PDF reports. They are ADDITIVE — no existing
# routes, services, or logic are modified.
# ============================================================================

def _extract_specific_context(all_text):
    """
    Scan raw journal text for concrete, specific keywords and map them to
    human-readable context phrases a therapist can immediately understand.
    Returns up to 4 specific context strings ranked by order of appearance.
    """
    text_lower = all_text.lower()
    found = []

    # Ordered map: keyword → human-readable phrase
    context_map = [
        # ── Work / Career ──────────────────────────────────────────────────
        ('boss',          'difficulties with their manager or supervisor'),
        ('deadline',      'pressure from upcoming deadlines'),
        ('fired',         'fears about job security or potential termination'),
        ('promotion',     'concerns about career advancement and recognition'),
        ('coworker',      'interpersonal conflict with a coworker'),
        ('colleague',     'interpersonal conflict with a colleague'),
        ('meeting',       'stress around work meetings or performance reviews'),
        ('presentation',  'anxiety about delivering a work presentation'),
        ('interview',     'stress related to a job interview'),
        ('overwork',      'being overworked and pushed beyond healthy capacity'),
        ('overtime',      'excessive work demands spilling into personal time'),
        ('workplace',     'a stressful or toxic workplace environment'),
        ('layoff',        'fear of being laid off or organisational instability'),
        ('performance review', 'pressure from a performance review or appraisal'),
        ('burnout',       'signs of occupational burnout and exhaustion'),
        # ── Academic ───────────────────────────────────────────────────────
        ('exam',          'upcoming exam pressure and academic performance anxiety'),
        ('test',          'test-related anxiety and fear of underperformance'),
        ('grade',         'concerns about academic grades or marks'),
        ('fail',          'fear of failing academically'),
        ('assignment',    'stress from academic assignments and looming deadlines'),
        ('study',         'the burden of studying and heavy academic workload'),
        ('college',       'the pressures of college life and academic expectations'),
        ('university',    'the demands and social pressures of university'),
        ('semester',      'end-of-semester academic pressure and final assessments'),
        ('professor',     'a strained relationship or conflict with a professor'),
        # ── Relationships ──────────────────────────────────────────────────
        ('partner',       'tensions or difficulties in their romantic relationship'),
        ('boyfriend',     'issues and conflict in their romantic relationship'),
        ('girlfriend',    'issues and conflict in their romantic relationship'),
        ('husband',       'marital difficulties, tension, or disconnection'),
        ('wife',          'marital difficulties, tension, or disconnection'),
        ('breakup',       'the emotional pain and grief of a recent breakup'),
        ('divorce',       'the significant stress and grief of a divorce'),
        ('argument',      'a recent conflict or argument with someone close to them'),
        ('fight',         'a confrontation or fight that left them distressed'),
        ('mother',        'a strained or conflicted relationship with their mother'),
        ('father',        'a strained or conflicted relationship with their father'),
        ('parent',        'pressure or conflict stemming from parental relationships'),
        ('sibling',       'tension or unresolved conflict with a sibling'),
        ('cheating',      'deep feelings of betrayal within a close relationship'),
        ('lonely',        'profound feelings of loneliness and social disconnection'),
        ('isolated',      'a sense of social isolation and feeling cut off from others'),
        ('no friends',    'a painful absence of social support or friendship'),
        # ── Health / Physical ──────────────────────────────────────────────
        ('sick',          'physical illness affecting their daily functioning'),
        ('pain',          'ongoing physical pain impacting daily functioning'),
        ('doctor',        'health-related worries requiring medical attention'),
        ('hospital',      'a medical situation involving a hospital or clinical visit'),
        ('medication',    'concerns about medication, side-effects, or ongoing treatment'),
        ('diagnosis',     'difficulty processing and coping with a medical diagnosis'),
        ('insomnia',      'persistent insomnia and chronic inability to rest properly'),
        ('sleep',         'significant sleep disturbances affecting energy and mood'),
        # ── Financial ─────────────────────────────────────────────────────
        ('debt',          'the psychological burden of debt and financial obligations'),
        ('bills',         'difficulty managing and meeting financial obligations'),
        ('rent',          'housing cost pressures and affordability stress'),
        ('money',         'broader financial difficulties and money-related worry'),
        ('afford',        'struggles with affording basic needs or desired quality of life'),
        ('broke',         'acute financial strain and lack of financial resources'),
        ('loan',          'loan-related financial pressure and repayment burden'),
        # ── Self-esteem ────────────────────────────────────────────────────
        ('not good enough', 'pervasive feelings of inadequacy and low self-worth'),
        ('worthless',     'deeply held beliefs of personal worthlessness'),
        ('inferior',      'feelings of inferiority and unfavourable self-comparison'),
        ('insecure',      'generalised insecurity and self-doubt'),
        ('hate myself',   'intense self-directed negativity and self-loathing'),
        ('ugly',          'negative self-perception around physical appearance'),
        ('stupid',        'intellectual self-deprecation and academic self-doubt'),
        # ── Grief / Loss ──────────────────────────────────────────────────
        ('passed away',   'grief and bereavement following the death of someone close'),
        ('funeral',       'recent bereavement and the emotional weight of a funeral'),
        ('mourning',      'active mourning and grief processing'),
        ('grieving',      'an ongoing grieving process affecting daily life'),
        ('miss them',     'longing for a deceased or absent loved one'),
        # ── Bullying / Harassment ─────────────────────────────────────────
        ('bullied',       'experience of being bullied, with likely impact on self-esteem and safety'),
        ('harassed',      'exposure to harassment, potentially ongoing and distressing'),
        ('picked on',     'being singled out and targeted by peers'),
        ('made fun of',   'ridicule from others causing emotional pain'),
        ('cyberbullied',  'online harassment and cyberbullying'),
        # ── Addiction / Substance ─────────────────────────────────────────
        ('relapse',       'a relapse in substance use or addictive behaviour'),
        ('addicted',      'self-identified addictive behaviour causing distress'),
        ('sober',         'sobriety journey and the daily challenges of recovery'),
        ('withdrawal',    'withdrawal symptoms from substance cessation'),
        ('alcoholic',     'struggles with alcohol dependency'),
        ('drinking',      'alcohol use that may be affecting emotional wellbeing'),
        ('gambling',      'gambling behaviour and associated financial or emotional stress'),
        # ── Trauma / Abuse ────────────────────────────────────────────────
        ('flashback',     'trauma flashbacks intruding into daily functioning'),
        ('nightmare',     'distressing nightmares, possibly trauma-related'),
        ('abused',        'disclosure of past or ongoing abuse — handle with clinical sensitivity'),
        ('assaulted',     'disclosure of assault — requires trauma-informed response'),
        ('ptsd',          'post-traumatic stress symptoms affecting daily life'),
        ('domestic violence', 'exposure to domestic violence — safety assessment may be needed'),
        ('trigger',       'specific triggers re-activating traumatic memories or distress'),
        # ── Body Image / Eating ───────────────────────────────────────────
        ('eating disorder', 'indicators of a clinical eating disorder'),
        ('anorexia',      'symptoms or self-identification of anorexia nervosa'),
        ('bulimia',       'symptoms or self-identification of bulimia nervosa'),
        ('binge eating',  'episodes of binge eating and associated distress'),
        ('purging',       'purging behaviour — clinical concern requiring attention'),
        ('skipping meals', 'restrictive eating patterns and meal avoidance'),
        ('body image',    'preoccupation with body image affecting mood and self-worth'),
        ('calorie',       'calorie-counting behaviour, potentially obsessive'),

        # ── Positive / Coping ─────────────────────────────────────────────
        ('grateful',      'expressions of gratitude and positive reflection on life'),
        ('thankful',      'gratitude and appreciation for positive aspects of their life'),
        ('exercise',      'engagement with physical activity as a healthy coping mechanism'),
        ('workout',       'physical exercise used as a mood-management strategy'),
        ('meditat',       'use of mindfulness or meditation for emotional regulation'),
        ('gratitude',     'deliberate gratitude practice and positive journaling'),
        ('accomplish',    'a sense of accomplishment and pride in personal progress'),
    ]

    for keyword, phrase in context_map:
        if keyword in text_lower and phrase not in found:
            found.append(phrase)
        if len(found) >= 4:
            break

    return found


def generate_narrative_day_summary(journals, mood, date_str):
    """
    Generate a rich, human-readable, therapist-grade narrative paragraph for
    a single day using the raw journal content and mood data.

    Produces concrete, specific descriptions like:
      "On this day, the user appeared stressed about their job, with specific
       references to pressure from upcoming deadlines and conflict with a
       colleague. Their 2 journal entries reflected predominantly negative
       emotional content, with Stress and Anxiety as the dominant indicators."

    Returns a dict with: narrative, emotional_tone, primary_concern,
    key_observations, therapist_note, specific_contexts, emotions_detected,
    entry_count, mood_value, has_data, crisis_detected.
    """
    if not journals and not mood:
        return {
            'narrative': (
                'No journal entries or mood data were recorded for this day. '
                'Engagement was absent, limiting any clinical assessment.'
            ),
            'emotional_tone': 'unknown',
            'primary_concern': None,
            'key_observations': [],
            'therapist_note': 'No data available for clinical assessment on this day.',
            'specific_contexts': [],
            'emotions_detected': [],
            'entry_count': 0,
            'mood_value': None,
            'has_data': False,
            'crisis_detected': False,
        }

    all_text = ' '.join([j.get('content', '') for j in journals])
    all_text_lower = all_text.lower()

    # ── Topic and sentiment aggregation ───────────────────────────────────
    topics = []
    sentiments = []
    for j in journals:
        topics.extend([t for t in j.get('topics', []) if t != 'default'])
        sentiments.append(j.get('sentiment', 'neutral'))

    topic_counts = {}
    for t in topics:
        topic_counts[t] = topic_counts.get(t, 0) + 1
    primary_topic = max(topic_counts, key=topic_counts.get) if topic_counts else None

    neg_count    = sentiments.count('negative') + sentiments.count('crisis')
    pos_count    = sentiments.count('positive')
    crisis_count = sentiments.count('crisis')
    total_sent   = len(sentiments)

    emotions      = detect_emotions_optimized(all_text_lower) if all_text else []
    primary_emotion = emotions[0]['name'] if emotions else None
    crisis_check  = check_crisis_keywords_optimized(all_text_lower)

    mood_value    = mood.get('mood_value') if mood else None
    specific_ctxs = _extract_specific_context(all_text) if all_text else []

    # ── Vocabulary lookups ────────────────────────────────────────────────
    topic_to_narrative = {
        'work':          'work-related stress and occupational pressures',
        'anxiety':       'generalized anxiety and persistent intrusive worry',
        'sadness':       'depressive feelings and low emotional affect',
        'relationships': 'interpersonal concerns and relationship difficulties',
        'health':        'health-related anxiety and physical wellbeing concerns',
        'finances':      'financial stress and monetary worries',
        'tired':         'significant fatigue, energy depletion, and exhaustion',
        'overwhelmed':   'a sense of being overwhelmed and unable to cope with demands',
        'crisis':        'crisis-level distress requiring urgent clinical attention',
    }

    mood_descs = {
        5: ('was in a noticeably positive and uplifted emotional state',            'Positive (5/5)'),
        4: ('appeared to be in a good, stable, and relatively calm mood',           'Good (4/5)'),
        3: ('exhibited a neutral to mixed emotional state with no strong polarity', 'Neutral (3/5)'),
        2: ('appeared to be experiencing low mood and notable emotional difficulty','Low (2/5)'),
        1: ('showed signs of significant emotional distress and very low mood',     'Struggling (1/5)'),
    }

    sentences = []

    # S1 — Mood opener
    if mood_value and mood_value in mood_descs:
        desc, label = mood_descs[mood_value]
        sentences.append(
            f"On this day, the user {desc} (self-reported mood: {label})."
        )
    elif journals:
        sentences.append(
            "No formal mood check-in was recorded for this day, though journal entries were made."
        )

    # S2 — Primary concern with specific context
    if specific_ctxs and primary_topic and primary_topic in topic_to_narrative:
        sentences.append(
            f"Their journal entries reflected {topic_to_narrative[primary_topic]}, "
            f"with specific references to {specific_ctxs[0]}."
        )
    elif specific_ctxs:
        sentences.append(
            f"Their entries made specific reference to {specific_ctxs[0]}."
        )
    elif primary_topic and primary_topic in topic_to_narrative:
        sentences.append(
            f"Their journal entries predominantly reflected {topic_to_narrative[primary_topic]}."
        )

    # S3 — Additional compounding themes (up to 2 more)
    if len(specific_ctxs) > 1:
        additional = specific_ctxs[1:3]
        if len(additional) == 1:
            sentences.append(f"Compounding themes also included {additional[0]}.")
        else:
            sentences.append(
                f"Compounding themes included {additional[0]} and {additional[1]}."
            )

    # S4 — Sentiment / emotional tone
    if crisis_count > 0:
        sentences.append(
            "Crisis-level language was detected within the entries — this is a significant "
            "clinical alert requiring immediate attention and follow-up from a mental health professional."
        )
    elif total_sent > 0 and neg_count > 0:
        neg_pct = round(neg_count / total_sent * 100)
        if neg_pct >= 75:
            sentences.append(
                f"The overall emotional tone across {total_sent} journal "
                f"{'entry' if total_sent == 1 else 'entries'} was strongly negative "
                f"({neg_pct}% of entries), indicating sustained emotional difficulty "
                f"throughout the day with limited positive coping observed."
            )
        elif neg_pct >= 40:
            sentences.append(
                f"The emotional tone was mixed but leaning negative — {neg_pct}% of entries "
                f"reflected difficult emotions, while the remainder showed neutral expression."
            )
        else:
            sentences.append(
                "While some negative emotional content was present, the majority of entries "
                "were neutral or positive, suggesting a manageable emotional state overall."
            )
    elif total_sent > 0 and pos_count > 0:
        pos_pct = round(pos_count / total_sent * 100)
        sentences.append(
            f"The emotional tone was largely positive ({pos_pct}% of entries), "
            f"reflecting a healthy and stable emotional state for this day."
        )
    elif journals:
        sentences.append(
            "The entries reflected a generally neutral emotional tone, with no marked "
            "positive or negative affect detected."
        )

    # S5 — Named emotions
    if emotions:
        top_emos = [e['name'] for e in emotions[:3]]
        if len(top_emos) == 1:
            emo_str = top_emos[0]
        elif len(top_emos) == 2:
            emo_str = f"{top_emos[0]} and {top_emos[1]}"
        else:
            emo_str = f"{top_emos[0]}, {top_emos[1]}, and {top_emos[2]}"
        sentences.append(
            f"Emotional indicators detected from the entry content include: {emo_str}."
        )

    # S6 — Behavioural observations
    beh_obs = []
    if 'insomnia' in all_text_lower or ('sleep' in all_text_lower and "good sleep" not in all_text_lower):
        beh_obs.append("sleep disturbances or difficulty resting were mentioned")
    if 'appetite' in all_text_lower or 'not hungry' in all_text_lower:
        beh_obs.append("changes in appetite or disrupted eating patterns were noted")
    if 'isolat' in all_text_lower or ('alone' in all_text_lower and 'not alone' not in all_text_lower):
        beh_obs.append("themes of social isolation or withdrawal were present")
    if 'grateful' in all_text_lower or 'thankful' in all_text_lower:
        beh_obs.append("expressions of gratitude and positive reflection were observed")
    if 'exercise' in all_text_lower or 'workout' in all_text_lower or 'gym' in all_text_lower:
        beh_obs.append("physical activity was mentioned as part of their routine")
    if 'meditat' in all_text_lower or 'mindful' in all_text_lower:
        beh_obs.append("use of mindfulness or relaxation techniques was noted")
    if beh_obs:
        sentences.append("Behavioural observations: " + "; ".join(beh_obs) + ".")

    # S7 — Entry volume context
    if len(journals) >= 3:
        sentences.append(
            f"{len(journals)} separate journal entries were recorded on this day, "
            f"indicating active emotional processing and a high level of platform engagement."
        )

    # ── Therapist note ────────────────────────────────────────────────────
    if crisis_check['detected']:
        therapist_note = (
            "CLINICAL ALERT: Crisis-level language was detected in this day's entries. "
            "Immediate follow-up is strongly recommended. This day must not be left "
            "unaddressed in the therapeutic setting."
        )
    elif mood_value and mood_value <= 2 and neg_count > 0:
        therapist_note = (
            "This was a clinically significant day. A low self-reported mood combined "
            "with predominantly negative journal content suggests the user may benefit "
            "from a direct check-in or targeted therapeutic intervention."
        )
    elif primary_topic in ['anxiety', 'sadness'] and neg_count >= 1:
        concern_label = topic_to_narrative.get(primary_topic, primary_topic)
        therapist_note = (
            f"Persistent {concern_label} across the entries warrants further "
            f"exploration in the therapeutic setting. Understanding specific triggers "
            f"and current coping mechanisms would be valuable."
        )
    elif crisis_count == 0 and neg_count == 0 and pos_count > 0:
        therapist_note = (
            "A relatively positive day. Exploring what contributed to this emotional "
            "state may help reinforce effective coping strategies and build resilience."
        )
    else:
        therapist_note = (
            "Routine monitoring is appropriate. It may be worth reviewing emotional "
            "triggers and available coping resources in the next session."
        )

    # ── Key observations bullet list ─────────────────────────────────────
    key_obs = []
    if mood_value and mood_value in mood_descs:
        key_obs.append(f"Mood: {mood_descs[mood_value][1]}")
    if primary_topic and primary_topic in topic_to_narrative:
        key_obs.append(
            f"Primary theme: {topic_to_narrative[primary_topic].split(' and ')[0].capitalize()}"
        )
    if primary_emotion:
        key_obs.append(f"Dominant emotion: {primary_emotion}")
    if crisis_check['detected']:
        key_obs.append(f"Crisis indicators: {crisis_check['level'].upper()} level detected")
    for ctx in specific_ctxs[:2]:
        key_obs.append(f"Specific reference: {ctx.capitalize()}")
    if journals:
        key_obs.append(f"Journal entries recorded: {len(journals)}")

    # ── Emotional tone label ──────────────────────────────────────────────
    if crisis_count > 0:
        emotional_tone = 'crisis'
    elif total_sent > 0 and neg_count / total_sent > 0.6:
        emotional_tone = 'negative'
    elif total_sent > 0 and pos_count / total_sent > 0.6:
        emotional_tone = 'positive'
    elif total_sent > 0:
        emotional_tone = 'mixed'
    else:
        emotional_tone = 'neutral'

    primary_concern_desc = None
    if primary_topic and primary_topic in topic_to_narrative:
        base = topic_to_narrative[primary_topic].capitalize()
        primary_concern_desc = (
            f"{base} — {specific_ctxs[0]}" if specific_ctxs else base
        )

    return {
        'narrative':         ' '.join(sentences),
        'emotional_tone':    emotional_tone,
        'primary_concern':   primary_concern_desc,
        'key_observations':  key_obs,
        'therapist_note':    therapist_note,
        'specific_contexts': specific_ctxs,
        'emotions_detected': [e['name'] for e in emotions[:4]],
        'entry_count':       len(journals),
        'mood_value':        mood_value,
        'has_data':          bool(journals or mood),
        'crisis_detected':   crisis_check['detected'],
    }


def generate_monthly_clinical_summary(all_daily_analyses, all_daily_narratives, monthly_stats):
    """
    Generate a therapist-grade monthly clinical summary.
    Covers engagement rate, mood trajectory, crisis alerts,
    dominant emotional patterns, recurring stressors, and clinical recommendations.
    """
    total_days    = len(all_daily_analyses)
    days_data     = [d for d in all_daily_analyses if d.get('has_data')]
    crisis_days   = [d for d in all_daily_analyses if d.get('severity_level') == 'critical']
    high_days     = [d for d in all_daily_analyses if d.get('severity_level') == 'high']
    positive_days = [n for n in all_daily_narratives if n.get('emotional_tone') == 'positive']

    avg_mood  = monthly_stats.get('average_mood', 0)
    trend     = monthly_stats.get('trend', 'stable')
    total_ent = monthly_stats.get('total_entries', 0)

    sentences = []

    # Engagement
    if total_days > 0:
        eng_pct = round(len(days_data) / total_days * 100)
        sentences.append(
            f"Over the 30-day reporting period, the user engaged with the platform on "
            f"{len(days_data)} out of {total_days} days ({eng_pct}% engagement rate), "
            f"producing a total of {total_ent} journal entries."
        )

    # Mood overview
    if avg_mood > 0:
        if   avg_mood >= 4.0: mood_desc = "consistently positive and healthy mood state"
        elif avg_mood >= 3.0: mood_desc = "generally stable mood with some fluctuations"
        elif avg_mood >= 2.0: mood_desc = "predominantly low-to-neutral mood indicating emotional difficulty"
        else:                 mood_desc = "chronically low mood indicative of significant ongoing distress"
        sentences.append(
            f"The average self-reported mood across the month was {avg_mood}/5, "
            f"reflecting a {mood_desc}."
        )

    # Trend
    trend_map = {
        'improving': (
            "Encouragingly, the overall mood trajectory showed measurable improvement "
            "over the course of the month — a clinically positive indicator of recovery or stabilisation."
        ),
        'declining': (
            "The mood trajectory showed a concerning declining pattern across the month, "
            "which warrants closer monitoring, increased therapeutic contact, and possible "
            "reassessment of the current support plan."
        ),
        'stable': (
            "Mood remained relatively stable throughout the month with no major directional "
            "shift, suggesting consistent — though not necessarily improving — functioning."
        ),
    }
    if trend in trend_map:
        sentences.append(trend_map[trend])

    # Alerts
    if crisis_days:
        fmt = ', '.join([d['formatted_date'] for d in crisis_days[:3]])
        sentences.append(
            f"CLINICAL ALERT: Crisis-level indicators were detected on {len(crisis_days)} "
            f"day(s) during this period ({fmt}). These days require priority clinical "
            f"review and targeted follow-up."
        )
    if high_days:
        sentences.append(
            f"{len(high_days)} day(s) showed high-severity distress indicators, suggesting "
            f"significant periods of emotional difficulty that warranted or still warrant support."
        )
    if positive_days:
        sentences.append(
            f"On {len(positive_days)} day(s), a predominantly positive emotional tone was "
            f"observed, which may reflect effective coping or periods of genuine wellbeing."
        )

    # Aggregate emotions and stressors across all 30 days
    all_emotions_agg = {}
    all_stressors_agg = {}
    for d in all_daily_analyses:
        for ei in d.get('emotional_indicators', []):
            k = ei['emotion']
            all_emotions_agg[k] = all_emotions_agg.get(k, 0) + ei['indicator_count']
        for si in d.get('stressors_identified', []):
            k = si['category']
            all_stressors_agg[k] = all_stressors_agg.get(k, 0) + si.get('frequency', 1)

    top_emotions  = sorted(all_emotions_agg.items(),  key=lambda x: x[1], reverse=True)[:3]
    top_stressors = sorted(all_stressors_agg.items(), key=lambda x: x[1], reverse=True)[:3]

    if top_emotions:
        emo_str = ', '.join([f"{e[0]} (detected {e[1]} time{'s' if e[1]!=1 else ''})"
                             for e in top_emotions])
        sentences.append(
            f"The most frequently detected emotional indicators across the month were: {emo_str}."
        )
    if top_stressors:
        str_str = ', '.join([s[0] for s in top_stressors])
        sentences.append(
            f"The primary recurring stressors identified were: {str_str}."
        )

    # Clinical recommendations
    recs = []
    if crisis_days or high_days:
        recs.append("Increase therapeutic contact frequency given the elevated-distress periods detected this month.")
        recs.append("Conduct a formal risk assessment covering the flagged high/crisis days before the next session.")
    if all_emotions_agg.get('Anxiety', 0) >= 5:
        recs.append("Consider introducing structured anxiety-management techniques (CBT, exposure hierarchies, breathing protocols).")
    if all_emotions_agg.get('Sadness', 0) >= 5:
        recs.append("Assess formally for clinical depression — sustained sadness indicators exceed the threshold for clinical review.")
    if top_stressors:
        recs.append(f"Develop targeted coping strategies for the primary recurring stressor: {top_stressors[0][0]}.")
    if not recs:
        recs.append("Continue routine monitoring and maintain the current therapeutic approach.")
        recs.append("Reinforce positive coping mechanisms observed on higher-mood days.")

    return {
        'overview_narrative':   ' '.join(sentences),
        'crisis_days_count':    len(crisis_days),
        'high_days_count':      len(high_days),
        'positive_days_count':  len(positive_days),
        'top_emotions':         top_emotions,
        'top_stressors':        top_stressors,
        'recommendations':      recs[:5],
        'engagement_days':      len(days_data),
        'total_days':           total_days,
    }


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


# ============================================================================
# REST OF THE ORIGINAL COPING STRATEGIES AND HELPER FUNCTIONS
# ============================================================================

COPING_STRATEGIES = {
    'work': [
        {"title": "🎯 Break Task into Steps", "description": "Write down the specific tasks worrying you. Break each into 3 smaller steps.", "duration": "5 min"},
        {"title": "📧 Set Email Boundaries", "description": "Check emails only at set times. Turn off notifications for 2 hours.", "duration": "Ongoing"},
        {"title": "🗣️ Talk to a Colleague", "description": "Share your concerns with a trusted coworker. Sometimes venting helps.", "duration": "10 min"},
        {"title": "📋 Prioritize Top 3", "description": "List your tasks. Circle only the 3 most important for today.", "duration": "5 min"},
    ],
    'anxiety': [
        {"title": "🧘 4-7-8 Breathing", "description": "Inhale for 4 seconds, hold for 7, exhale for 8. Repeat 4 times.", "duration": "2 min"},
        {"title": "🌿 5-4-3-2-1 Grounding", "description": "Name 5 things you see, 4 you hear, 3 you feel, 2 you smell, 1 you taste.", "duration": "3 min"},
        {"title": "📝 Worry Time", "description": "Set a 10-minute timer. Write all worries. When timer ends, close the notebook.", "duration": "10 min"},
        {"title": "🚶 Anxiety Walk", "description": "Walk slowly, focusing on each step. Count your steps to 100.", "duration": "5 min"},
    ],
    'sadness': [
        {"title": "☀️ Open the Curtains", "description": "Let natural light in. Sit near a window for 10 minutes.", "duration": "10 min"},
        {"title": "🎵 Mood Playlist", "description": "Listen to one song that usually lifts your spirits. Focus on the melody.", "duration": "4 min"},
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
    'academic': [
        {"title": "🎯 Separate Worth from Grades", "description": "Write down 3 things you're good at that have nothing to do with school. Your grades don't define you.", "duration": "5 min"},
        {"title": "📚 Review What You Tried", "description": "List the study methods you used. Identify one small change to try next time — not more effort, smarter effort.", "duration": "10 min"},
        {"title": "💬 Talk to a Teacher or Mentor", "description": "Ask for specific feedback on what to improve. Most teachers respect students who seek help.", "duration": "10 min"},
        {"title": "🤗 Self-Compassion Pause", "description": "Say to yourself: 'I tried, and that matters. One bad result doesn't erase my effort.' Mean it.", "duration": "3 min"},
    ],
    'self_esteem': [
        {"title": "📝 Evidence Against the Critic", "description": "Write down the negative thought about yourself. Then list 3 real facts that prove it wrong.", "duration": "5 min"},
        {"title": "💌 Letter to Younger You", "description": "Write a kind letter to your younger self. What would you want them to know?", "duration": "10 min"},
        {"title": "🌟 3 Things I Did Well", "description": "List 3 things you did well today — even small ones like getting out of bed or being kind.", "duration": "3 min"},
        {"title": "🚫 Stop Comparing", "description": "Unfollow or mute one social media account that makes you feel inadequate. Just one.", "duration": "2 min"},
    ],
    'grief': [
        {"title": "🕯️ Honor Their Memory", "description": "Light a candle or look at a photo. Spend 5 minutes remembering something beautiful about them.", "duration": "5 min"},
        {"title": "📖 Write to Them", "description": "Write a letter to the person you lost. Tell them what you wish you could say. It's for you, not them.", "duration": "10 min"},
        {"title": "🤝 Share a Memory", "description": "Tell someone a happy memory about the person you lost. Sharing grief halves the weight.", "duration": "10 min"},
        {"title": "🫂 Allow the Feeling", "description": "Grief isn't a problem to solve. Set a timer for 10 min and let yourself feel whatever comes. No judgment.", "duration": "10 min"},
    ],
    'loneliness': [
        {"title": "📱 Reach Out to One Person", "description": "Send a simple message to one person — even 'hey, how are you?' Connection starts small.", "duration": "2 min"},
        {"title": "🏘️ Find One Community", "description": "Search for one local group, online community, or club related to something you enjoy. Just look — no pressure to join yet.", "duration": "10 min"},
        {"title": "☕ Small Public Outing", "description": "Go somewhere public — a café, park, or library. Being around people can ease isolation even without talking.", "duration": "30 min"},
        {"title": "🐾 Comfort Ritual", "description": "Create one daily comfort ritual: morning tea, an evening walk, or calling someone weekly. Routine fights loneliness.", "duration": "5 min"},
    ],
    'bullying': [
        {"title": "📝 Document What Happened", "description": "Write down exactly what was said or done, when, and by whom. Documentation is power if you need to report it.", "duration": "5 min"},
        {"title": "🗣️ Tell Someone You Trust", "description": "Tell one person — a teacher, parent, HR, or friend. You don't have to handle this alone.", "duration": "10 min"},
        {"title": "🛡️ It's Not About You", "description": "Bullying says everything about the bully and nothing about you. Write down one thing you like about yourself.", "duration": "3 min"},
        {"title": "🚫 Block and Protect", "description": "If it's online, block the person right now. Your peace is more important than their access to you.", "duration": "2 min"},
    ],
    'addiction': [
        {"title": "⏱️ Ride the Wave (10 min)", "description": "Cravings peak and pass. Set a 10-minute timer. Distract yourself — walk, music, cold water on your face. Wait it out.", "duration": "10 min"},
        {"title": "📞 Call Your Person", "description": "Call your sponsor, a trusted friend, or a helpline. Saying it out loud takes away its power. SAMHSA: 1-800-662-4357.", "duration": "5 min"},
        {"title": "📝 Play the Tape Forward", "description": "Write down what happens if you give in: how you'll feel in 1 hour, tomorrow, next week. Be honest.", "duration": "5 min"},
        {"title": "🔄 Change the Scene", "description": "Physically move to a different room or location. Changing your environment can interrupt the craving cycle.", "duration": "5 min"},
    ],
    'trauma': [
        {"title": "🌿 5-4-3-2-1 Grounding", "description": "Name 5 things you see, 4 you hear, 3 you feel, 2 you smell, 1 you taste. You are here, now, and safe.", "duration": "3 min"},
        {"title": "🧊 Temperature Reset", "description": "Hold something cold — a glass of ice water or a cool cloth on your wrists. It brings you back to the present.", "duration": "2 min"},
        {"title": "📓 Safe Space Journal", "description": "Describe a real or imagined place where you feel completely safe. What do you see, hear, smell? Go there in your mind.", "duration": "5 min"},
        {"title": "📞 Professional Support", "description": "Trauma deserves professional help. RAINN: 1-800-656-4673. It's confidential and free. You deserve to heal.", "duration": "Immediate"},
    ],
    'body_image': [
        {"title": "🪞 Body Gratitude", "description": "Name 3 things your body did for you today — breathe, walk, carry you through the day. Thank it.", "duration": "3 min"},
        {"title": "🚫 Pause the Scale", "description": "Skip weighing yourself today. Your worth is not a number. Put the scale away for a week if you can.", "duration": "1 min"},
        {"title": "👕 Wear Something Comfortable", "description": "Put on clothes that feel good on your body right now — not aspirational clothes. Comfort over appearance today.", "duration": "5 min"},
        {"title": "📵 Curate Your Feed", "description": "Unfollow one account that makes you feel bad about your body. Follow one body-positive or neutral account instead.", "duration": "5 min"},
    ],
    'default': [
        {"title": "🧘 Mindful Minute", "description": "Close your eyes. Take 10 slow breaths. Focus only on breathing.", "duration": "1 min"},
        {"title": "🚶 Step Outside", "description": "Go outside for 5 minutes. Fresh air and light help mood.", "duration": "5 min"},
        {"title": "💧 Drink Water", "description": "Have a glass of water. Hydration affects how we feel.", "duration": "1 min"},
        {"title": "📵 Mini Digital Detox", "description": "Put your phone in another room for 30 minutes.", "duration": "30 min"},
    ]
}

TOPIC_KEYWORDS = {
    'work': ['work', 'job', 'boss', 'coworker', 'colleague', 'office', 'meeting', 'deadline', 'project', 'fired', 'promotion', 'career', 'interview', 'salary', 'manager', 'employee', 'workplace', 'client', 'presentation'],
    'anxiety': ['anxious', 'anxiety', 'worried', 'worry', 'nervous', 'panic', 'scared', 'fear', 'afraid', 'terrified', 'dread', 'uneasy', 'tense', 'restless', 'overthinking', 'what if'],
    'sadness': ['sad', 'depressed', 'depression', 'unhappy', 'miserable', 'hopeless', 'crying', 'tears', 'lonely', 'alone', 'empty', 'numb', 'grief', 'loss', 'heartbroken', 'devastated'],
    'relationships': ['relationship', 'partner', 'boyfriend', 'girlfriend', 'husband', 'wife', 'spouse', 'friend', 'family', 'mother', 'father', 'parent', 'sibling', 'brother', 'sister', 'argument', 'fight', 'breakup', 'divorce', 'dating'],
    'health': ['health', 'sick', 'illness', 'pain', 'hurt', 'doctor', 'hospital', 'diagnosis', 'symptom', 'disease', 'medical', 'medication', 'surgery', 'injury', 'chronic', 'disability'],
    'finances': ['money', 'financial', 'debt', 'bills', 'rent', 'mortgage', 'loan', 'credit', 'savings', 'budget', 'expensive', 'afford', 'broke', 'income', 'payment', 'bank'],
    'tired': ['tired', 'exhausted', 'fatigue', 'sleep', 'insomnia', 'drained', 'burnout', 'worn out', 'no energy', 'sleepy', 'restless night'],
    'overwhelmed': ['overwhelmed', 'too much', 'cant handle', 'drowning', 'stressed', 'stress', 'pressure', 'overloaded', 'chaotic', 'out of control', 'breaking point'],
    'academic': ['grade', 'grades', 'exam', 'exams', 'test', 'study', 'studying', 'homework', 'assignment', 'semester', 'college', 'university', 'school', 'class', 'classes', 'gpa', 'marks', 'score', 'scores', 'professor', 'teacher', 'tutor', 'lecture', 'coursework', 'failed the exam', 'bad grades', 'poor grades', 'academic'],
    'self_esteem': ['not good enough', 'worthless', 'inferior', 'insecure', 'hate myself', 'ugly', 'stupid', 'useless', 'pathetic', 'loser', 'unlovable', 'not enough', 'dont like myself', 'nobody likes me', 'what is wrong with me', 'dont belong', 'dont fit in', 'not attractive', 'dont deserve'],
    'grief': ['grief', 'grieving', 'mourning', 'passed away', 'died', 'death', 'lost someone', 'funeral', 'bereavement', 'miss them', 'gone forever', 'rest in peace', 'memorial', 'anniversary of death', 'still hurts', 'cant believe theyre gone'],
    'loneliness': ['lonely', 'alone', 'isolated', 'no friends', 'by myself', 'nobody cares', 'left out', 'excluded', 'invisible', 'disconnected', 'no one to talk to', 'eat alone', 'sit alone', 'always alone', 'no social life', 'withdrawn', 'pushing people away'],
    'bullying': ['bullied', 'bully', 'bullying', 'harassed', 'harassment', 'picked on', 'made fun of', 'mocked', 'teased', 'ridiculed', 'cyberbullied', 'cyberbullying', 'threatened', 'intimidated', 'hazing', 'mean to me', 'laughed at', 'spread rumors', 'ganged up on', 'targeted'],
    'addiction': ['addicted', 'addiction', 'alcoholic', 'alcohol', 'drinking', 'drunk', 'drug', 'drugs', 'smoking', 'vaping', 'gambling', 'relapse', 'relapsed', 'withdrawal', 'substance', 'sober', 'sobriety', 'recovery', 'rehab', 'overdose', 'craving', 'temptation', 'using again'],
    'trauma': ['trauma', 'traumatized', 'ptsd', 'flashback', 'flashbacks', 'nightmare', 'nightmares', 'abused', 'abuse', 'assaulted', 'assault', 'violated', 'molested', 'attacked', 'domestic violence', 'sexual abuse', 'beaten', 'hit me', 'trigger', 'triggered', 'survivor'],
    'body_image': ['body image', 'hate my body', 'fat', 'overweight', 'too thin', 'skinny', 'anorexia', 'anorexic', 'bulimia', 'bulimic', 'eating disorder', 'binge', 'binge eating', 'purging', 'starving myself', 'skipping meals', 'calorie', 'calories', 'weight gain', 'weight loss', 'hate how i look', 'appearance', 'mirror', 'body dysmorphia'],
    'imposter': ['imposter', 'impostor', 'fraud', 'fake', 'dont belong', 'got lucky', 'unqualified', 'theyll find out'],
    'perfectionism': ['perfectionist', 'perfectionism', 'flawless', 'zero mistakes', 'not good enough for myself', 'redo everything', 'self critical'],
    'overthinking': ['overthinking', 'overthink', 'ruminating', 'cant stop thinking', 'replaying', 'spiraling', 'racing thoughts', 'obsessing'],
    'emotional_numbness': ['numb', 'feel nothing', 'empty inside', 'cant feel', 'detached', 'dissociated', 'going through the motions', 'emotionally dead'],
    'toxic_relationships': ['toxic', 'gaslighting', 'manipulative', 'narcissist', 'emotional abuse', 'controlling partner', 'trauma bond', 'codependent'],
    'rejection': ['rejected', 'rejection', 'abandoned', 'abandonment', 'everyone leaves', 'not chosen', 'replaced', 'disposable'],
    'people_pleasing': ['people pleaser', 'cant say no', 'doormat', 'no boundaries', 'taken advantage of', 'need approval', 'fear of disapproval'],
    'procrastination': ['procrastinate', 'procrastinating', 'avoidance', 'putting off', 'cant start', 'frozen', 'paralyzed', 'behind on everything'],
    'existential': ['meaningless', 'whats the point', 'no purpose', 'existential', 'who am i', 'identity crisis', 'life has no meaning', 'unfulfilled'],
    'social_media': ['social media', 'instagram', 'doom scrolling', 'fomo', 'phone addiction', 'screen time', 'online comparison', 'cyberbullying'],
    'homesickness': ['homesick', 'miss home', 'far from home', 'new city', 'culture shock', 'dont belong here', 'left everything behind'],
    'caregiver': ['caregiver', 'caregiving', 'taking care of', 'sick parent', 'elderly parent', 'compassion fatigue', 'caregiver burnout'],
    'marriage_pressure': ['marriage pressure', 'arrange marriage', 'in laws', 'mother in law', 'dowry', 'divorce', 'separation', 'settle down'],
    'neurodivergence': ['adhd', 'autism', 'neurodivergent', 'dyslexia', 'cant focus', 'sensory overload', 'executive dysfunction', 'masking'],
    'crisis': ['suicide', 'suicidal', 'kill myself', 'want to die', 'end my life', 'hurt myself', 'self harm', 'no reason to live', 'better off dead', 'end it all']
}

# Mental health condition indicators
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
    },
    'low_self_esteem': {
        'keywords': ['not good enough', 'worthless', 'inferior', 'hate myself', 'ugly', 'useless', 'pathetic', 'loser', 'unlovable', 'nobody likes me', 'dont like myself', 'stupid'],
        'description': 'Signs of chronically low self-esteem',
        'severity_threshold': 2
    },
    'bullying_harassment': {
        'keywords': ['bullied', 'harassed', 'picked on', 'made fun of', 'mocked', 'ridiculed', 'cyberbullied', 'threatened', 'intimidated', 'laughed at'],
        'description': 'Signs of bullying or harassment exposure',
        'severity_threshold': 2
    },
    'substance_use': {
        'keywords': ['addicted', 'addiction', 'relapse', 'relapsed', 'withdrawal', 'cant stop drinking', 'drunk', 'hungover', 'substance abuse', 'using again', 'overdose'],
        'description': 'Signs of substance use concerns',
        'severity_threshold': 2
    },
    'trauma_ptsd': {
        'keywords': ['trauma', 'traumatized', 'ptsd', 'flashback', 'flashbacks', 'nightmare', 'nightmares', 'abused', 'assaulted', 'violated', 'triggered', 'domestic violence'],
        'description': 'Signs of trauma or PTSD symptoms',
        'severity_threshold': 2
    },
    'body_image_eating': {
        'keywords': ['eating disorder', 'anorexic', 'bulimic', 'purging', 'binge eating', 'starving myself', 'skipping meals', 'hate my body', 'body disgusts me', 'too fat', 'too thin', 'body dysmorphia'],
        'description': 'Signs of body image or eating-related concerns',
        'severity_threshold': 2
    },
    'imposter_syndrome': {
    'keywords': ['imposter', 'impostor', 'fraud', 'fake', 'theyll find out', 'dont deserve this', 'got lucky', 'not qualified', 'everyone is smarter'],
    'description': 'Signs of imposter syndrome',
    'severity_threshold': 2
    },
    'perfectionism': {
        'keywords': ['perfectionist', 'perfect', 'flawless', 'zero mistakes', 'redo everything', 'never satisfied', 'self critical', 'my own worst critic'],
        'description': 'Signs of maladaptive perfectionism',
        'severity_threshold': 2
    },
    'emotional_numbness': {
        'keywords': ['numb', 'feel nothing', 'cant feel', 'empty inside', 'emotionally dead', 'detached', 'dissociated', 'no emotions', 'dont care anymore'],
        'description': 'Signs of emotional numbness or dissociation',
        'severity_threshold': 2
    },
    'overthinking_rumination': {
        'keywords': ['overthinking', 'ruminating', 'cant stop thinking', 'replaying', 'spiraling', 'obsessing', 'racing thoughts', 'stuck in my head'],
        'description': 'Signs of chronic rumination or overthinking',
        'severity_threshold': 2
    },
}

CRISIS_KEYWORDS = {
    'severe': ['suicide', 'kill myself', 'end my life', 'want to die', 'better off dead', 
               'no reason to live', 'can\'t go on', 'ending it all'],
    'high': ['self harm', 'hurt myself', 'cutting', 'harm myself', 'worthless', 
             'hopeless', 'can\'t take it', 'give up'],
    'moderate': ['extremely depressed', 'severe anxiety', 'panic attack', 
                 'can\'t cope', 'overwhelming', 'breaking down']
}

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

# ============================================================================
# HELPER FUNCTIONS
# ============================================================================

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
            'academic': 'Academic pressure and performance anxiety affecting self-worth',
            'tired': 'Chronic fatigue affecting daily functioning',
            'academic': 'Academic pressure and performance anxiety affecting self-worth',
            'self_esteem': 'Persistent low self-esteem undermining emotional stability',
            'grief': 'Grief and loss impacting daily functioning',
            'loneliness': 'Chronic loneliness and social disconnection',
            'bullying': 'Bullying or harassment causing psychological distress',
            'addiction': 'Substance use or addictive behaviors affecting mental health',
            'trauma': 'Trauma-related distress requiring professional support',
            'body_image': 'Body image concerns and potential disordered eating patterns'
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


def get_personalized_strategies(text, sentiment, moods=None):
    """Get personalized coping strategies based on entry content"""
    topics = detect_topics(text)
    strategies = []
    
    if 'crisis' in topics or sentiment == 'crisis':
        return COPING_STRATEGIES['crisis']
    
    # ── Blended strategy selection ──
    # When multiple topics are detected, take an even share from each
    # so the user gets a mix (e.g. 2 relationship + 2 academic) instead
    # of 4 from only the first topic.
    active_topics = [t for t in topics[:3] if t in COPING_STRATEGIES and t != 'default']
    
    if len(active_topics) >= 2:
        per_topic = max(2, 4 // len(active_topics))
        for topic in active_topics:
            topic_strategies = COPING_STRATEGIES.get(topic, [])
            added = 0
            for s in topic_strategies:
                if s not in strategies and len(strategies) < 4 and added < per_topic:
                    strategies.append(s)
                    added += 1
    elif len(active_topics) == 1:
        topic_strategies = COPING_STRATEGIES.get(active_topics[0], [])
        for s in topic_strategies:
            if s not in strategies and len(strategies) < 4:
                strategies.append(s)
    
    # Pull from mood-based strategies if still under 4
    if moods:
        mood_topic_map = {'anxious': 'anxiety', 'sad': 'sadness', 'stressed': 'overwhelmed', 'tired': 'tired', 'happy': 'positive', 'grateful': 'positive'}
        for mood in moods:
            if mood in mood_topic_map:
                topic = mood_topic_map[mood]
                for s in COPING_STRATEGIES.get(topic, [])[:1]:
                    if s not in strategies and len(strategies) < 4:
                        strategies.append(s)
    
    # Fill remainder with defaults
    while len(strategies) < 4:
        for s in COPING_STRATEGIES['default']:
            if s not in strategies and len(strategies) < 4:
                strategies.append(s)
    
    return strategies[:4]


def get_ai_recommendations(analysis_data, emotions, sentiment):
    """Generate AI-powered recommendations based on analysis"""
    recommendations = []
    
    if analysis_data.get('crisis_detected'):
        return COPING_STRATEGIES['crisis']
    
    if 'Anxiety' in [e['name'] for e in emotions]:
        recommendations.append({
            'title': '🌊 Grounding Exercise',
            'description': 'Try the 5-4-3-2-1 technique: Notice 5 things you see, 4 you hear, 3 you feel, 2 you smell, 1 you taste.',
            'priority': 'HIGH',
            'duration': '3-5 minutes'
        })
    
    if 'Sadness' in [e['name'] for e in emotions]:
        recommendations.append({
            'title': '🌤️ Mood Lift',
            'description': 'Step outside for 10 minutes. Sunlight and fresh air can help shift your mood naturally.',
            'priority': 'MEDIUM',
            'duration': '10 minutes'
        })
    
    if 'Stress' in [e['name'] for e in emotions]:
        recommendations.append({
            'title': '🧘 Progressive Relaxation',
            'description': 'Tense and release each muscle group, starting from your toes to your head.',
            'priority': 'MEDIUM',
            'duration': '10-15 minutes'
        })
    
    if sentiment == 'negative':
        recommendations.append({
            'title': '📝 Thought Reframe',
            'description': 'Write down one negative thought, then challenge it with evidence for and against.',
            'priority': 'MEDIUM',
            'duration': '5-10 minutes'
        })
    
    recommendations.append({
        'title': '💚 Daily Check-in',
        'description': 'Continue journaling daily. Consistent reflection helps identify patterns and progress.',
        'priority': 'ONGOING',
        'duration': '10-15 minutes daily'
    })
    
    priority_order = {'CRITICAL': 0, 'HIGH': 1, 'MEDIUM': 2, 'ONGOING': 3}
    recommendations.sort(key=lambda x: priority_order.get(x['priority'], 4))
    
    return recommendations[:4]


app = Flask(__name__)

UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), 'uploads', 'journal_images')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
ALLOWED_IMAGE_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'webp'}

CORS(app, origins=[
    "http://localhost:3000",    # Create React App dev server
    "http://localhost:5173",    # Vite dev server
    # "https://your-production-domain.com",  # ← uncomment when deploying
])

# ============================================================================
# CONFIGURATION
# ============================================================================

MONGODB_URI = os.getenv('MONGODB_URI')

if not MONGODB_URI:
    print("❌ ERROR: MONGODB_URI not found in .env file!")
    exit(1)

app.config['MONGO_URI'] = MONGODB_URI
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'your-secret-key')

mongo = PyMongo(app)
db = mongo.db

# ── Peer-to-Peer Communication module ────────────────────────────────────────────────────
init_peer(db)               
seed_peer_profiles()        
create_peer_indexes()       
app.register_blueprint(peer_bp)   

# ── CommunityCircle module ────────────────────────────────────────────────────

init_community(db)
seed_groups()               # idempotent — safe on every restart
create_community_indexes()  # idempotent — safe on every restart
app.register_blueprint(community_bp)


# ── TherapistConnect module ----------------------------------------------- ──
init_therapist(db)
create_therapist_indexes()
seed_demo_therapists()          # seeds 4 demo therapists for development
app.register_blueprint(therapist_bp)


# Email Configuration
app.config['MAIL_SERVER'] = os.getenv('MAIL_SERVER', 'smtp.gmail.com')
app.config['MAIL_PORT'] = int(os.getenv('MAIL_PORT', 587))
app.config['MAIL_USE_TLS'] = os.getenv('MAIL_USE_TLS', 'True').lower() == 'true'
app.config['MAIL_USE_SSL'] = os.getenv('MAIL_USE_SSL', 'False').lower() == 'true'
app.config['MAIL_USERNAME'] = os.getenv('MAIL_USERNAME')
app.config['MAIL_PASSWORD'] = os.getenv('MAIL_PASSWORD')
app.config['MAIL_DEFAULT_SENDER'] = os.getenv('MAIL_DEFAULT_SENDER', os.getenv('MAIL_USERNAME'))

mail = Mail(app)

# OTP Configuration
OTP_EXPIRY_MINUTES = 10
OTP_LENGTH = 6


OLLAMA_API_URL = 'http://localhost:11434/api/generate'
OLLAMA_MODEL = os.getenv('OLLAMA_MODEL', 'llama3.2')
OLLAMA_BASE_URL = 'http://localhost:11434'
OLLAMA_CONNECTED = False


def check_ollama_connection():
    """Check if Ollama is running and the model is available"""
    global OLLAMA_CONNECTED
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
                    "num_predict": 300,      # Enough for 2-3 paragraph responses without truncation
                    "top_p": 0.9,
                    "top_k": 40,
                    "repeat_penalty": 1.1    # Prevent repetition
                }
            }, timeout=180)  # 3 minutes timeout for 3B model on limited hardware
            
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
    import random
    fallback_responses = [
        f"I'm here to listen, {username}. Could you tell me more about what you're experiencing?",
        f"Thank you for sharing that with me, {username}. What's been the hardest part about this?",
        f"I hear you, {username}. How long have you been feeling this way?",
        f"That sounds really challenging, {username}. What kind of support do you have right now?",
        f"I appreciate you opening up, {username}. What would help you feel better in this moment?"
    ]
    return random.choice(fallback_responses)



# ============================================================================
# LLM-ASSISTED SESSION ANALYSIS (Solution 3 — Tone Detection Enhancement)
# ============================================================================

def get_llm_session_analysis(user_messages):
    """
    Send entire conversation to Ollama for holistic emotional analysis.
    Returns structured analysis dict, or None if Ollama is unavailable.

    This is the most accurate approach because the LLM sees:
    - Tone shifts across messages (not just keywords per message)
    - Counterfactual/hypothetical framing in full context
    - Sarcasm, irony, minimization patterns
    - Implicit meaning that only emerges from the full conversation arc
    - Cultural nuance and indirect expressions of distress
    """
    if not OLLAMA_CONNECTED or not user_messages:
        return None

    # Build conversation text
    conversation = "\n".join([
        f"Message {i+1}: \"{m['message']}\""
        for i, m in enumerate(user_messages)
    ])

    prompt = f"""You are a clinical mental health conversation analyzer.

Analyze this therapy conversation and respond with ONLY a valid JSON object.
No markdown, no explanation, no backticks. Just the raw JSON.

CONVERSATION:
{conversation}

RESPOND WITH THIS EXACT JSON FORMAT:
{{"per_message_scores": [-0.5, -0.8], "overall_tone": "negative", "trajectory": "declining", "primary_emotions": ["Sadness", "Disappointment"], "emotion_intensities": {{"Sadness": 0.8, "Disappointment": 0.6}}, "distress_level": 65}}

FIELD DEFINITIONS:
- per_message_scores: array of floats from -1.0 to +1.0, one per message (MUST have exactly {len(user_messages)} values)
- overall_tone: "positive" or "negative" or "neutral" or "mixed"
- trajectory: "improving" or "declining" or "stable" or "volatile"
- primary_emotions: array of top 3 emotion names actually present
- emotion_intensities: object mapping each primary_emotion name to intensity 0.0-1.0
- distress_level: integer 0-100

CRITICAL SCORING RULES:
- Hypothetical/counterfactual ("if I had passed they would be proud") = NEGATIVE (-0.6 to -0.9). This expresses GRIEF over an unrealized outcome, NOT positive feelings.
- Sarcasm ("yeah everything is just wonderful") = NEGATIVE
- Negation ("not happy", "no hope") = NEGATIVE
- "no one cares about efforts" = NEGATIVE (-0.5 to -0.7) — frustration and invalidation
- "dont know how to move forward" = NEGATIVE (-0.5 to -0.8) — helplessness
- Minimizing ("its not that bad") = mildly NEGATIVE (-0.2 to -0.4) — suppressed distress
- "everyone else is happy" = NEGATIVE for the user (comparison/inadequacy)
- "I used to be happy" = NEGATIVE (loss of happiness, not current happiness)
- trajectory should reflect the EMOTIONAL ARC, not just compare first vs last keyword scores

Be accurate. Do not over-pathologize neutral conversations. Do not under-score genuine distress."""

    try:
        response = requests.post(OLLAMA_API_URL, json={
            "model": OLLAMA_MODEL,
            "prompt": prompt,
            "stream": False,
            "options": {
                "num_ctx": 2048,
                "temperature": 0.1,
                "num_predict": 500,
                "top_p": 0.5,
            }
        }, timeout=30)

        if response.status_code == 200:
            result = response.json().get('response', '').strip()
            # Clean up potential markdown fences the model might add
            result = result.replace('```json', '').replace('```', '').strip()

            try:
                analysis = _json.loads(result)
                # Validate required fields exist
                if 'per_message_scores' in analysis and 'primary_emotions' in analysis:
                    # Clamp all scores to [-1, 1]
                    analysis['per_message_scores'] = [
                        max(-1.0, min(1.0, float(s)))
                        for s in analysis['per_message_scores']
                    ]
                    print(f"✅ LLM session analysis complete — "
                          f"trajectory: {analysis.get('trajectory', '?')}, "
                          f"emotions: {analysis.get('primary_emotions', [])}, "
                          f"distress: {analysis.get('distress_level', '?')}")
                    return analysis
                else:
                    print(f"⚠️ LLM response missing required fields: {list(analysis.keys())}")
            except (_json.JSONDecodeError, ValueError) as parse_err:
                print(f"⚠️ LLM returned invalid JSON: {result[:200]}... Error: {parse_err}")

        return None

    except requests.exceptions.Timeout:
        print(f"⚠️ LLM session analysis timed out after 30s")
        return None
    except Exception as e:
        print(f"⚠️ LLM session analysis failed: {e}")
        return None


def blend_sentiment_scores(keyword_score, llm_score, weight_llm=0.6):
    """
    Blend keyword-based and LLM-based sentiment scores.

    Default weighting: 60% LLM, 40% keyword.
    LLM is more accurate for tone/context; keywords are more reliable
    for specific clinical terms (suicidal, hopeless, etc.)

    Special case: If keyword and LLM strongly disagree (one positive,
    one negative), trust the LLM more — it likely caught a contextual
    pattern (counterfactual, sarcasm, negation) that keywords missed.
    """
    if llm_score is None:
        return keyword_score  # Fallback to keyword-only

    # If they strongly disagree, increase LLM weight
    if (keyword_score > 0.3 and llm_score < -0.3) or \
       (keyword_score < -0.3 and llm_score > 0.3):
        # Disagreement — LLM likely caught context keywords missed
        weight_llm = 0.8

    blended = (keyword_score * (1 - weight_llm)) + (llm_score * weight_llm)
    return round(blended, 3)


# ============================================================================
# OTP HELPER FUNCTIONS
# ============================================================================

def generate_otp(length=6):
    """Generate a random numeric OTP"""
    return ''.join(random.choices(string.digits, k=length))


def send_otp_email(email, otp, username):
    """Send OTP to user's email"""
    try:
        subject = "🔐 HealthSphere - Verify Your Email"
        
        html_body = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body {{ font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f5f7fa; margin: 0; padding: 20px; }}
                .container {{ max-width: 500px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1); }}
                .header {{ background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; }}
                .header h1 {{ color: white; margin: 0; font-size: 28px; }}
                .header p {{ color: rgba(255,255,255,0.9); margin: 10px 0 0; }}
                .content {{ padding: 40px 30px; text-align: center; }}
                .otp-box {{ background: linear-gradient(135deg, #f5f7fa 0%, #e4e9f2 100%); border-radius: 12px; padding: 25px; margin: 25px 0; }}
                .otp-code {{ font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #667eea; font-family: 'Courier New', monospace; }}
                .message {{ color: #64748b; font-size: 15px; line-height: 1.6; }}
                .warning {{ background: #fef3c7; border-radius: 8px; padding: 12px; margin-top: 20px; color: #92400e; font-size: 13px; }}
                .footer {{ background: #f8fafc; padding: 20px; text-align: center; color: #94a3b8; font-size: 12px; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>🧠 HealthSphere</h1>
                    <p>Email Verification</p>
                </div>
                <div class="content">
                    <p class="message">Hi <strong>{username}</strong>,</p>
                    <p class="message">Please use the verification code below to complete your registration:</p>
                    <div class="otp-box">
                        <div class="otp-code">{otp}</div>
                    </div>
                    <p class="message">This code will expire in <strong>{OTP_EXPIRY_MINUTES} minutes</strong>.</p>
                    <div class="warning">⚠️ If you didn't request this code, please ignore this email.</div>
                </div>
                <div class="footer">
                    <p>© 2024 HealthSphere - Your Mental Wellness Companion</p>
                </div>
            </div>
        </body>
        </html>
        """
        
        text_body = f"HealthSphere - Email Verification\n\nHi {username},\n\nYour verification code is: {otp}\n\nThis code will expire in {OTP_EXPIRY_MINUTES} minutes.\n\n- HealthSphere Team"
        
        msg = Message(subject=subject, recipients=[email], body=text_body, html=html_body)
        mail.send(msg)
        return True, "OTP sent successfully"
    except Exception as e:
        print(f"Email sending error: {e}")
        return False, str(e)


def verify_stored_otp(email, otp):
    """Verify OTP from database"""
    try:
        otp_record = db.otp_verifications.find_one({
            'email': email.lower(), 'otp': otp, 'verified': False,
            'expires_at': {'$gt': datetime.utcnow()}
        })
        
        if not otp_record:
            expired = db.otp_verifications.find_one({'email': email.lower(), 'otp': otp, 'verified': False})
            if expired:
                return False, "OTP has expired. Please request a new one."
            return False, "Invalid OTP. Please check and try again."
        
        db.otp_verifications.update_one(
            {'_id': otp_record['_id']},
            {'$set': {'verified': True, 'verified_at': datetime.utcnow()}}
        )
        return True, "Email verified successfully"
    except Exception as e:
        print(f"OTP verification error: {e}")
        return False, str(e)


# ============================================================================
# ENHANCED PDF REPORT GENERATION
# ============================================================================

def generate_pdf_report(report_data, report_type, username):
    """Generate a comprehensive PDF report"""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=50, leftMargin=50, topMargin=50, bottomMargin=50)
    
    # Styles — use safe helper so built-in names (BodyText, SmallText, Footer)
    # are updated in-place rather than re-added (which raises KeyError).
    styles = getSampleStyleSheet()

    def _s(name, **kwargs):
        """Add style if new, otherwise update existing style attributes."""
        if name in styles:
            for k, v in kwargs.items():
                setattr(styles[name], k, v)
        else:
            styles.add(ParagraphStyle(name=name, **kwargs))

    _s('ReportTitle',    fontSize=24, spaceAfter=20, alignment=TA_CENTER, textColor=colors.HexColor('#4a5a47'), fontName='Helvetica-Bold')
    _s('ReportSubtitle', fontSize=12, spaceAfter=30, alignment=TA_CENTER, textColor=colors.HexColor('#7a8a77'))
    _s('SectionTitle',   fontSize=14, spaceBefore=20, spaceAfter=10, textColor=colors.HexColor('#4a5a47'), fontName='Helvetica-Bold')
    _s('SubSectionTitle',fontSize=12, spaceBefore=15, spaceAfter=8,  textColor=colors.HexColor('#5a6c57'), fontName='Helvetica-Bold')
    _s('BodyText',       fontSize=11, spaceAfter=8,  textColor=colors.HexColor('#4a5a47'), leading=16)
    _s('InsightText',    fontSize=11, spaceAfter=6,  textColor=colors.HexColor('#5a6c57'), leftIndent=20, leading=16)
    _s('WarningText',    fontSize=11, spaceAfter=6,  textColor=colors.HexColor('#b45555'), leftIndent=20, leading=16)
    _s('PositiveText',   fontSize=11, spaceAfter=6,  textColor=colors.HexColor('#4a8a4a'), leftIndent=20, leading=16)
    _s('SmallText',      fontSize=9,  textColor=colors.HexColor('#8a9a87'))
    _s('Footer',         fontSize=10, alignment=TA_CENTER, textColor=colors.HexColor('#8a9a87'))
    _s('DayHeader',      fontSize=12, spaceBefore=15, spaceAfter=8, textColor=colors.HexColor('#4a5a47'), fontName='Helvetica-Bold', backColor=colors.HexColor('#f5f0e8'))
    _s('ClinicalNote',   fontSize=10, spaceAfter=4,  textColor=colors.HexColor('#666666'), leftIndent=15, leading=14, fontName='Helvetica-Oblique')
    # ── Narrative report styles ───────────────────────────────────────────
    _s('NarrativeText',  fontSize=11, spaceAfter=10, textColor=colors.HexColor('#2d3d2d'), leading=18, leftIndent=0, rightIndent=0)
    _s('TherapistNote',  fontSize=10, spaceAfter=8,  textColor=colors.HexColor('#5a3a1a'), leading=15, leftIndent=10, rightIndent=10, fontName='Helvetica-Oblique')
    _s('AlertNote',      fontSize=10, spaceAfter=8,  textColor=colors.HexColor('#8b1a1a'), leading=15, leftIndent=10, fontName='Helvetica-Bold')
    _s('ObsBullet',      fontSize=10, spaceAfter=4,  textColor=colors.HexColor('#3a5a3a'), leftIndent=25, leading=14)
    _s('WeekBanner',     fontSize=13, spaceBefore=20, spaceAfter=10, textColor=colors.HexColor('#ffffff'), fontName='Helvetica-Bold', alignment=TA_LEFT)
    
    story = []
    
    # Header
    title_map = {'daily': 'Daily Wellness Report', 'weekly': 'Weekly Clinical Report', 'monthly': 'Monthly Wellness Report'}
    story.append(Paragraph(f"🌿 HealthSphere", styles['ReportTitle']))
    story.append(Paragraph(title_map.get(report_type, 'Wellness Report'), styles['ReportSubtitle']))
    
    # Report Info
    story.append(Paragraph(f"<b>Client ID:</b> {username}", styles['BodyText']))
    story.append(Paragraph(f"<b>Generated:</b> {datetime.utcnow().strftime('%B %d, %Y at %I:%M %p')}", styles['BodyText']))
    
    if report_type == 'daily':
        story.append(Paragraph(f"<b>Report Date:</b> {report_data.get('formatted_date', 'N/A')}", styles['BodyText']))
    else:
        start = report_data.get('start_date', '')[:10]
        end = report_data.get('end_date', '')[:10]
        story.append(Paragraph(f"<b>Period:</b> {start} to {end}", styles['BodyText']))
    
    story.append(Spacer(1, 20))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#e8e0d8')))
    story.append(Spacer(1, 20))
    
    # For weekly reports with detailed day-wise analysis
    if report_type == 'weekly' and 'daily_analyses' in report_data:
        # Clinical Summary Section
        clinical_summary = report_data.get('clinical_summary', {})
        
        story.append(Paragraph("📋 CLINICAL SUMMARY", styles['SectionTitle']))
        story.append(Spacer(1, 10))
        
        # Overview
        if clinical_summary.get('overview'):
            story.append(Paragraph(f"<b>Overview:</b> {clinical_summary['overview']}", styles['BodyText']))
        
        # Mood Trajectory
        if clinical_summary.get('mood_trajectory'):
            story.append(Paragraph(f"<b>Mood Trajectory:</b> {clinical_summary['mood_trajectory']}", styles['BodyText']))
        
        # Risk Assessment
        if clinical_summary.get('risk_assessment'):
            risk_text = clinical_summary['risk_assessment']
            risk_style = styles['WarningText'] if 'HIGH' in risk_text or 'ELEVATED' in risk_text else styles['BodyText']
            story.append(Paragraph(f"<b>Risk Assessment:</b> {risk_text}", risk_style))
        
        story.append(Spacer(1, 15))
        
        # Primary Concerns
        if clinical_summary.get('primary_concerns'):
            story.append(Paragraph("<b>Primary Concerns:</b>", styles['SubSectionTitle']))
            for concern in clinical_summary['primary_concerns']:
                severity_color = '#b45555' if concern.get('severity') in ['high', 'critical'] else '#c49a4a'
                story.append(Paragraph(f"• {concern['concern']} ({concern['frequency']}) - Severity: {concern.get('severity', 'moderate').upper()}", styles['InsightText']))
        
        # Recurring Patterns
        if clinical_summary.get('recurring_patterns'):
            story.append(Paragraph("<b>Recurring Patterns:</b>", styles['SubSectionTitle']))
            for pattern in clinical_summary['recurring_patterns']:
                story.append(Paragraph(f"• {pattern['pattern']} - {pattern['frequency']}", styles['InsightText']))
        
        # Positive Observations
        if clinical_summary.get('positive_observations'):
            story.append(Paragraph("<b>Positive Observations:</b>", styles['SubSectionTitle']))
            for obs in clinical_summary['positive_observations']:
                story.append(Paragraph(f"• {obs}", styles['PositiveText']))
        
        story.append(Spacer(1, 20))
        story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#e8e0d8')))
        story.append(Spacer(1, 20))
        
        # Day-by-Day Analysis
        story.append(Paragraph("📅 DAY-BY-DAY ANALYSIS", styles['SectionTitle']))
        story.append(Paragraph("<i>Detailed clinical observations and narrative for each day of the reporting period</i>", styles['SmallText']))
        story.append(Spacer(1, 15))

        # Build a narrative lookup keyed by date for quick access
        narratives_by_date = {}
        for n in report_data.get('daily_narratives', []):
            narratives_by_date[n.get('date', '')] = n

        for day_data in report_data['daily_analyses']:
            date_key = day_data.get('date', '')
            narr = narratives_by_date.get(date_key, {})

            # ── Day header box ───────────────────────────────────────────
            severity = day_data.get('severity_level', 'none')
            sev_colors = {
                'critical': '#8b1a1a', 'high': '#7a4a10',
                'moderate': '#4a5a47', 'mild': '#4a5a47', 'none': '#4a5a47'
            }
            hdr_bg = {
                'critical': '#fde8e8', 'high': '#fdf3e0',
                'moderate': '#eef2ee', 'mild': '#f5f0e8', 'none': '#f5f0e8'
            }.get(severity, '#f5f0e8')

            day_hdr_style = ParagraphStyle(
                name=f'DayHdr_{date_key}',
                fontSize=12, spaceBefore=14, spaceAfter=6,
                textColor=colors.HexColor(sev_colors.get(severity, '#4a5a47')),
                fontName='Helvetica-Bold', backColor=colors.HexColor(hdr_bg)
            )
            severity_badge = (
                f"  [{severity.upper()}]" if severity not in ('none', 'mild') else ''
            )
            story.append(Paragraph(
                f"  {day_data['formatted_date']}{severity_badge}  ",
                day_hdr_style
            ))

            if not day_data['has_data']:
                story.append(Paragraph(
                    "No client engagement recorded for this day. "
                    "No journal entries or mood check-in were logged.",
                    styles['ClinicalNote']
                ))
                story.append(Spacer(1, 8))
                continue

            # ── Narrative paragraph (the human-readable story) ───────────
            if narr.get('narrative'):
                story.append(Paragraph(narr['narrative'], styles['NarrativeText']))

            # ── Key observation bullets ──────────────────────────────────
            if narr.get('key_observations'):
                for obs in narr['key_observations']:
                    obs_clean = obs.replace('⚠️', '[ALERT]').replace('—', '-')
                    story.append(Paragraph(f"• {obs_clean}", styles['ObsBullet']))
                story.append(Spacer(1, 6))

            # ── Detected concerns (clinical detail) ─────────────────────
            if day_data.get('detected_concerns'):
                story.append(Paragraph("<b>Detected Concerns:</b>", styles['InsightText']))
                for concern in day_data['detected_concerns']:
                    sev_lbl = concern.get('severity', '').upper()
                    obs_txt = concern.get('observation', '')
                    story.append(Paragraph(
                        f"  - {concern['type']}: {obs_txt} (Severity: {sev_lbl})",
                        styles['ClinicalNote']
                    ))

            # ── Stressors ────────────────────────────────────────────────
            if day_data.get('stressors_identified'):
                stressors_text = ', '.join([s['category'] for s in day_data['stressors_identified']])
                story.append(Paragraph(f"<b>Identified Stressors:</b> {stressors_text}", styles['InsightText']))

            # ── Positive indicators ──────────────────────────────────────
            if day_data.get('positive_indicators'):
                for pos in day_data['positive_indicators']:
                    story.append(Paragraph(f"✓ {pos['observation']}", styles['PositiveText']))

            # ── Therapist note ───────────────────────────────────────────
            if narr.get('therapist_note'):
                tn = narr['therapist_note']
                tn_style = styles['AlertNote'] if narr.get('crisis_detected') else styles['TherapistNote']
                prefix = "⚑ Therapist Note: " if not narr.get('crisis_detected') else "⚠ CLINICAL ALERT — "
                story.append(Paragraph(f"{prefix}{tn}", tn_style))

            story.append(Spacer(1, 14))

        story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#e8e0d8')))
        story.append(Spacer(1, 20))

        # Clinical Recommendations
        if clinical_summary.get('clinical_recommendations'):
            story.append(Paragraph("💡 CLINICAL RECOMMENDATIONS", styles['SectionTitle']))
            for rec in clinical_summary['clinical_recommendations']:
                story.append(Paragraph(f"• {rec}", styles['InsightText']))
            story.append(Spacer(1, 15))

        # Areas to Explore
        if clinical_summary.get('areas_to_explore'):
            story.append(Paragraph("🔍 SUGGESTED AREAS TO EXPLORE IN SESSION", styles['SectionTitle']))
            for area in clinical_summary['areas_to_explore']:
                story.append(Paragraph(f"• {area}", styles['InsightText']))
            story.append(Spacer(1, 15))

    elif report_type == 'monthly' and 'daily_analyses' in report_data:
        # ════════════════════════════════════════════════════════════════════
        # RICH MONTHLY REPORT — full 30-day narrative + clinical summary
        # ════════════════════════════════════════════════════════════════════
        monthly_clinical = report_data.get('monthly_clinical_summary', {})
        summary          = report_data.get('summary', {})

        # ── Executive summary strip ──────────────────────────────────────
        story.append(Paragraph("📊 MONTHLY EXECUTIVE SUMMARY", styles['SectionTitle']))
        exec_data = [
            ['Total Journal Entries',  str(summary.get('total_entries', 0))],
            ['Days with Activity',     str(monthly_clinical.get('engagement_days', 0))],
            ['Average Mood',           f"{summary.get('average_mood', 0)}/5"],
            ['Overall Trend',          summary.get('trend', 'stable').title()],
            ['Consistency',            f"{min(100, round(summary.get('days_tracked', 0) / 30 * 100))}%"],
            ['High/Crisis Days',       str(monthly_clinical.get('crisis_days_count', 0) +
                                           monthly_clinical.get('high_days_count', 0))],
        ]
        exec_table = Table(exec_data, colWidths=[220, 200])
        exec_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#f8f6f4')),
            ('TEXTCOLOR',  (0, 0), (-1, -1), colors.HexColor('#4a5a47')),
            ('FONTNAME',   (0, 0), (0, -1),  'Helvetica-Bold'),
            ('FONTSIZE',   (0, 0), (-1, -1), 11),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 9),
            ('TOPPADDING',    (0, 0), (-1, -1), 9),
            ('LEFTPADDING',   (0, 0), (-1, -1), 14),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e8e0d8')),
        ]))
        story.append(exec_table)
        story.append(Spacer(1, 20))

        # ── Clinical overview narrative ───────────────────────────────────
        story.append(Paragraph("📋 CLINICAL OVERVIEW", styles['SectionTitle']))
        if monthly_clinical.get('overview_narrative'):
            story.append(Paragraph(monthly_clinical['overview_narrative'], styles['NarrativeText']))
        story.append(Spacer(1, 10))

        # Top emotions and stressors tables side by side
        if monthly_clinical.get('top_emotions') or monthly_clinical.get('top_stressors'):
            story.append(Paragraph("<b>Dominant Emotional Indicators (Month):</b>", styles['SubSectionTitle']))
            for emo, cnt in monthly_clinical.get('top_emotions', []):
                story.append(Paragraph(
                    f"• {emo} — detected {cnt} time{'s' if cnt != 1 else ''} across journal entries",
                    styles['InsightText']
                ))
            story.append(Spacer(1, 6))
            story.append(Paragraph("<b>Primary Recurring Stressors (Month):</b>", styles['SubSectionTitle']))
            for stressor, cnt in monthly_clinical.get('top_stressors', []):
                story.append(Paragraph(f"• {stressor} (frequency: {cnt})", styles['InsightText']))
            story.append(Spacer(1, 10))

        # Recommendations
        if monthly_clinical.get('recommendations'):
            story.append(Paragraph("💡 CLINICAL RECOMMENDATIONS", styles['SectionTitle']))
            for rec in monthly_clinical['recommendations']:
                story.append(Paragraph(f"• {rec}", styles['InsightText']))
            story.append(Spacer(1, 15))

        story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#e8e0d8')))
        story.append(Spacer(1, 10))
        story.append(PageBreak())

        # ── Day-by-day narrative section ─────────────────────────────────
        story.append(Paragraph("📅 DAY-BY-DAY CLINICAL NARRATIVE", styles['SectionTitle']))
        story.append(Paragraph(
            "<i>Each entry below describes what the user experienced on that day, "
            "derived from their journal content and mood data. Written for therapist review.</i>",
            styles['SmallText']
        ))
        story.append(Spacer(1, 16))

        narratives_by_date_m = {}
        for n in report_data.get('daily_narratives', []):
            narratives_by_date_m[n.get('date', '')] = n

        # Group days into calendar weeks for readability
        all_days     = report_data['daily_analyses']
        current_week = []
        week_num     = 1

        def _flush_week(week_days, wk_num, story, styles, narratives_by_date_m):
            if not week_days:
                return
            # Week banner
            first_d = week_days[0]['formatted_date']
            last_d  = week_days[-1]['formatted_date']
            wk_tbl = Table(
                [[f"  WEEK {wk_num}   {first_d}  –  {last_d}"]],
                colWidths=[460]
            )
            wk_tbl.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#4a5a47')),
                ('TEXTCOLOR',  (0,0), (-1,-1), colors.white),
                ('FONTNAME',   (0,0), (-1,-1), 'Helvetica-Bold'),
                ('FONTSIZE',   (0,0), (-1,-1), 11),
                ('TOPPADDING',    (0,0),(-1,-1), 8),
                ('BOTTOMPADDING', (0,0),(-1,-1), 8),
                ('LEFTPADDING',   (0,0),(-1,-1), 12),
            ]))
            story.append(wk_tbl)
            story.append(Spacer(1, 10))

            for day_data in week_days:
                date_key = day_data.get('date', '')
                narr     = narratives_by_date_m.get(date_key, {})

                severity = day_data.get('severity_level', 'none')
                sev_colors_m = {
                    'critical': '#8b1a1a', 'high': '#7a4a10',
                    'moderate': '#4a5a47', 'mild': '#4a5a47', 'none': '#4a5a47'
                }
                hdr_bg_m = {
                    'critical': '#fde8e8', 'high': '#fdf3e0',
                    'moderate': '#eef2ee', 'mild': '#f5f0e8', 'none': '#f8f8f8'
                }.get(severity, '#f8f8f8')

                day_hdr_style_m = ParagraphStyle(
                    name=f'DayHdrM_{date_key}',
                    fontSize=11, spaceBefore=12, spaceAfter=6,
                    textColor=colors.HexColor(sev_colors_m.get(severity, '#4a5a47')),
                    fontName='Helvetica-Bold', backColor=colors.HexColor(hdr_bg_m)
                )
                severity_badge_m = (
                    f"  [{severity.upper()}]"
                    if severity not in ('none', 'mild') else ''
                )
                story.append(Paragraph(
                    f"  {day_data['formatted_date']}{severity_badge_m}  ",
                    day_hdr_style_m
                ))

                if not day_data['has_data']:
                    story.append(Paragraph(
                        "No engagement recorded for this day — no journal entries or mood check-in.",
                        styles['ClinicalNote']
                    ))
                    story.append(Spacer(1, 6))
                    continue

                # Narrative paragraph
                if narr.get('narrative'):
                    story.append(Paragraph(narr['narrative'], styles['NarrativeText']))

                # Key observations
                if narr.get('key_observations'):
                    for obs in narr['key_observations']:
                        obs_clean = obs.replace('⚠️', '[!]').replace('—', '-')
                        story.append(Paragraph(f"• {obs_clean}", styles['ObsBullet']))
                    story.append(Spacer(1, 4))

                # Stressors and concerns (concise for monthly)
                if day_data.get('stressors_identified'):
                    stressors_text = ', '.join([s['category'] for s in day_data['stressors_identified']])
                    story.append(Paragraph(
                        f"Stressors identified: {stressors_text}",
                        styles['ClinicalNote']
                    ))

                if day_data.get('detected_concerns'):
                    critical_concerns = [c for c in day_data['detected_concerns']
                                         if c.get('severity') in ('high', 'critical')]
                    for concern in critical_concerns:
                        story.append(Paragraph(
                            f"Concern: {concern['type']} — {concern.get('observation', '')} "
                            f"[{concern.get('severity','').upper()}]",
                            styles['WarningText']
                        ))

                # Therapist note
                if narr.get('therapist_note'):
                    tn = narr['therapist_note']
                    tn_style = styles['AlertNote'] if narr.get('crisis_detected') else styles['TherapistNote']
                    prefix = "⚑ Note: " if not narr.get('crisis_detected') else "⚠ ALERT — "
                    story.append(Paragraph(f"{prefix}{tn}", tn_style))

                story.append(Spacer(1, 10))

            story.append(Spacer(1, 6))

        for day_data in all_days:
            current_week.append(day_data)
            if len(current_week) == 7:
                _flush_week(current_week, week_num, story, styles, narratives_by_date_m)
                current_week = []
                week_num    += 1
        # flush remaining days (week 5 partial)
        if current_week:
            _flush_week(current_week, week_num, story, styles, narratives_by_date_m)

        story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#e8e0d8')))
        story.append(Spacer(1, 20))

    else:
        # Standard report format for daily or backward compatibility
        # Summary Section
        story.append(Paragraph("📊 Summary", styles['SectionTitle']))
        
        summary = report_data.get('summary', {})
        summary_data = []
        
        if report_type == 'daily':
            summary_data = [
                ['Entries', str(summary.get('total_entries', 0))],
                ['Mood', f"{summary.get('mood_value', 'N/A')}/5" if summary.get('mood_value') else 'Not tracked'],
                ['Dominant Sentiment', summary.get('dominant_sentiment', 'N/A').title()]
            ]
        else:
            summary_data = [
                ['Total Entries', str(summary.get('total_entries', 0))],
                ['Days Tracked', str(summary.get('days_tracked', 0))],
                ['Average Mood', f"{summary.get('average_mood', 0)}/5"],
                ['Trend', summary.get('trend', 'stable').title()]
            ]
            if report_type == 'monthly':
                summary_data.append(['Consistency', f"{summary.get('consistency_percent', 0)}%"])
        
        if summary_data:
            t = Table(summary_data, colWidths=[200, 200])
            t.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#f8f6f4')),
                ('TEXTCOLOR', (0, 0), (-1, -1), colors.HexColor('#4a5a47')),
                ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
                ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, -1), 11),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 10),
                ('TOPPADDING', (0, 0), (-1, -1), 10),
                ('LEFTPADDING', (0, 0), (-1, -1), 15),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e8e0d8'))
            ]))
            story.append(t)
        
        story.append(Spacer(1, 20))
        
        # Mental Health Analysis Section (for backward compatibility)
        analysis = report_data.get('mental_health_analysis', {})
        if analysis:
            story.append(Paragraph("🧠 Mental Health Analysis", styles['SectionTitle']))
            
            # Risk Level
            risk_level = analysis.get('risk_level', 'low')
            risk_colors = {'low': '#4a8a4a', 'moderate': '#c49a4a', 'high': '#b45555'}
            risk_style = ParagraphStyle(name='RiskLevel', fontSize=12, textColor=colors.HexColor(risk_colors.get(risk_level, '#4a5a47')), fontName='Helvetica-Bold')
            story.append(Paragraph(f"Risk Level: {risk_level.upper()}", risk_style))
            story.append(Spacer(1, 10))
            
            # Detected Conditions
            conditions = analysis.get('conditions', [])
            if conditions:
                story.append(Paragraph("<b>Potential Concerns Detected:</b>", styles['BodyText']))
                for cond in conditions:
                    severity_color = '#b45555' if cond.get('severity') == 'high' else '#c49a4a'
                    cond_style = ParagraphStyle(name='Condition', fontSize=11, textColor=colors.HexColor(severity_color), leftIndent=20)
                    story.append(Paragraph(f"• {cond['name']} ({cond.get('severity', 'moderate')} severity) - {cond['description']}", cond_style))
                story.append(Spacer(1, 10))
            
            # Primary Concerns
            concerns = analysis.get('primary_concerns', [])
            if concerns:
                story.append(Paragraph("<b>Primary Concerns:</b>", styles['BodyText']))
                for concern in concerns:
                    story.append(Paragraph(f"• {concern}", styles['WarningText']))
                story.append(Spacer(1, 10))
            
            # Triggers
            triggers = analysis.get('triggers', [])
            if triggers:
                story.append(Paragraph("<b>Identified Triggers:</b>", styles['BodyText']))
                for trigger in triggers:
                    story.append(Paragraph(f"• {trigger['topic']} (on {trigger['date']})", styles['InsightText']))
                story.append(Spacer(1, 10))
            
            # Patterns
            patterns = analysis.get('patterns', [])
            if patterns:
                story.append(Paragraph("<b>Behavioral Patterns:</b>", styles['BodyText']))
                for pattern in patterns:
                    story.append(Paragraph(f"• {pattern}", styles['InsightText']))
                story.append(Spacer(1, 10))
            
            # Positive Factors
            positive = analysis.get('positive_factors', [])
            if positive:
                story.append(Paragraph("<b>Positive Factors:</b>", styles['BodyText']))
                for factor in positive:
                    story.append(Paragraph(f"• {factor}", styles['PositiveText']))
                story.append(Spacer(1, 10))
            
            story.append(Spacer(1, 10))
        
        # Insights Section
        insights = report_data.get('insights', [])
        if insights:
            story.append(Paragraph("✨ Personalized Insights", styles['SectionTitle']))
            for insight in insights:
                story.append(Paragraph(f"• {insight}", styles['InsightText']))
            story.append(Spacer(1, 15))
        
        # Sentiment Breakdown
        sentiment = report_data.get('sentiment_breakdown', {})
        if sentiment and any(sentiment.values()):
            story.append(Paragraph("📈 Sentiment Distribution", styles['SectionTitle']))
            sentiment_data = [
                ['Sentiment', 'Count', 'Percentage']
            ]
            total = sum(sentiment.values())
            for s, count in sentiment.items():
                pct = round(count / total * 100, 1) if total > 0 else 0
                sentiment_data.append([s.title(), str(count), f"{pct}%"])
            
            t = Table(sentiment_data, colWidths=[150, 100, 100])
            t.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#4a5a47')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, -1), 10),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
                ('TOPPADDING', (0, 0), (-1, -1), 8),
                ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#f8f6f4')),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e8e0d8'))
            ]))
            story.append(t)
            story.append(Spacer(1, 15))
        
        # Topics
        topics = report_data.get('topics', []) or [t[0] for t in report_data.get('top_topics', [])]
        if topics:
            story.append(Paragraph("🏷️ Topics Identified", styles['SectionTitle']))
            topics_text = ", ".join([t.title() if isinstance(t, str) else t for t in topics])
            story.append(Paragraph(topics_text, styles['BodyText']))
            story.append(Spacer(1, 15))
        
        # Recommendations
        recommendations = report_data.get('recommendations', [])
        if recommendations:
            story.append(Paragraph("💚 Recommendations", styles['SectionTitle']))
            for rec in recommendations:
                if isinstance(rec, dict):
                    story.append(Paragraph(f"<b>{rec.get('title', '')}</b>", styles['BodyText']))
                    story.append(Paragraph(rec.get('description', ''), styles['InsightText']))
                    story.append(Paragraph(f"Duration: {rec.get('duration', '')}", styles['SmallText']))
                    story.append(Spacer(1, 8))
                else:
                    story.append(Paragraph(f"• {rec}", styles['InsightText']))
            story.append(Spacer(1, 15))
    
    # Professional Help Recommendation
    analysis = report_data.get('mental_health_analysis', {}) or report_data.get('clinical_summary', {})
    risk_level = analysis.get('risk_level', 'low')
    risk_assessment = analysis.get('risk_assessment', '')
    
    if risk_level in ['moderate', 'high'] or 'HIGH' in risk_assessment or 'ELEVATED' in risk_assessment:
        story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#e8e0d8')))
        story.append(Spacer(1, 15))
        story.append(Paragraph("⚠️ Important Notice", styles['SectionTitle']))
        story.append(Paragraph("Based on the analysis of the client's journal entries, we recommend professional mental health support. This report is for informational purposes only and is not a clinical diagnosis.", styles['WarningText']))
        story.append(Spacer(1, 10))
    
    # Crisis Resources
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#e8e0d8')))
    story.append(Spacer(1, 15))
    story.append(Paragraph("🆘 Crisis Resources", styles['SectionTitle']))
    story.append(Paragraph("• National Suicide Prevention Lifeline: 988 (call or text)", styles['BodyText']))
    story.append(Paragraph("• Crisis Text Line: Text HOME to 741741", styles['BodyText']))
    story.append(Paragraph("• International Association for Suicide Prevention: https://www.iasp.info/resources/Crisis_Centres/", styles['BodyText']))
    
    # Footer
    story.append(Spacer(1, 30))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#e8e0d8')))
    story.append(Spacer(1, 10))
    story.append(Paragraph("This report was generated by HealthSphere - Your Mental Wellness Companion", styles['Footer']))
    story.append(Paragraph("This is not a clinical diagnosis. Please consult a healthcare professional for medical advice.", styles['Footer']))
    
    # Build PDF
    doc.build(story)
    buffer.seek(0)
    return buffer


# ============================================================================
# AUTH ROUTES
# ============================================================================

@app.route('/')
def home():
    return jsonify({'message': '🧠 HealthSphere API v6.0 - With Email OTP Verification', 'status': 'healthy'})



# ============================================================================
# OTP VERIFICATION ROUTES
# ============================================================================

@app.route('/api/send-otp', methods=['POST'])
def send_otp():
    """Send OTP to email for verification"""
    try:
        data = request.get_json()
        email = data.get('email', '').strip().lower()
        username = data.get('username', '').strip()
        
        if not email or not username:
            return jsonify({'error': 'Email and username are required'}), 400
        
        if not re.match(r'^[^\s@]+@[^\s@]+\.[^\s@]+$', email):
            return jsonify({'error': 'Invalid email format'}), 400
        
        if db.users.find_one({'email': email}):
            return jsonify({'error': 'Email already registered'}), 400
        
        if db.users.find_one({'username': username}):
            return jsonify({'error': 'Username already taken'}), 400
        
        recent_otp = db.otp_verifications.find_one({
            'email': email, 'created_at': {'$gt': datetime.utcnow() - timedelta(minutes=1)}
        })
        if recent_otp:
            return jsonify({'error': 'Please wait before requesting another OTP', 'wait_seconds': 60}), 429
        
        otp = generate_otp(OTP_LENGTH)
        db.otp_verifications.delete_many({'email': email})
        
        db.otp_verifications.insert_one({
            'email': email, 'username': username, 'otp': otp, 'verified': False,
            'created_at': datetime.utcnow(), 'expires_at': datetime.utcnow() + timedelta(minutes=OTP_EXPIRY_MINUTES)
        })
        
        success, message = send_otp_email(email, otp, username)
        if success:
            return jsonify({'message': 'OTP sent successfully', 'email': email, 'expires_in_minutes': OTP_EXPIRY_MINUTES}), 200
        else:
            db.otp_verifications.delete_many({'email': email})
            return jsonify({'error': f'Failed to send OTP: {message}'}), 500
    except Exception as e:
        print(f"Send OTP error: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/verify-otp', methods=['POST'])
def verify_otp():
    """Verify the OTP entered by user"""
    try:
        data = request.get_json()
        email = data.get('email', '').strip().lower()
        otp = data.get('otp', '').strip()
        
        if not email or not otp:
            return jsonify({'error': 'Email and OTP are required'}), 400
        
        success, message = verify_stored_otp(email, otp)
        if success:
            return jsonify({'verified': True, 'message': message, 'email': email}), 200
        else:
            return jsonify({'verified': False, 'error': message}), 400
    except Exception as e:
        print(f"Verify OTP error: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/resend-otp', methods=['POST'])
def resend_otp():
    """Resend OTP to email"""
    try:
        data = request.get_json()
        email = data.get('email', '').strip().lower()
        username = data.get('username', '').strip()
        
        if not email or not username:
            return jsonify({'error': 'Email and username are required'}), 400
        
        recent_otp = db.otp_verifications.find_one({
            'email': email, 'created_at': {'$gt': datetime.utcnow() - timedelta(seconds=30)}
        })
        if recent_otp:
            wait_time = 30 - int((datetime.utcnow() - recent_otp['created_at']).total_seconds())
            return jsonify({'error': f'Please wait {wait_time} seconds', 'wait_seconds': wait_time}), 429
        
        otp = generate_otp(OTP_LENGTH)
        db.otp_verifications.delete_many({'email': email})
        
        db.otp_verifications.insert_one({
            'email': email, 'username': username, 'otp': otp, 'verified': False,
            'created_at': datetime.utcnow(), 'expires_at': datetime.utcnow() + timedelta(minutes=OTP_EXPIRY_MINUTES)
        })
        
        success, message = send_otp_email(email, otp, username)
        if success:
            return jsonify({'message': 'OTP resent successfully', 'expires_in_minutes': OTP_EXPIRY_MINUTES}), 200
        else:
            return jsonify({'error': f'Failed to send OTP: {message}'}), 500
    except Exception as e:
        print(f"Resend OTP error: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/signup', methods=['POST'])
def signup():
    """Create new user account (requires verified email)"""
    try:
        data = request.get_json()
        username = data.get('username', '').strip()
        password = data.get('password', '')
        email = data.get('email', '').strip().lower()
        
        if not username or not password or not email:
            return jsonify({'error': 'Username, password, and email are required'}), 400
        
        if len(password) < 6:
            return jsonify({'error': 'Password must be at least 6 characters'}), 400
        
        # Check if email is verified
        verification = db.otp_verifications.find_one({
            'email': email, 'username': username, 'verified': True
        })
        
        if not verification:
            return jsonify({'error': 'Email not verified. Please verify your email first.'}), 400
        
        if db.users.find_one({'username': username}):
            return jsonify({'error': 'Username already exists'}), 400
        
        if db.users.find_one({'email': email}):
            return jsonify({'error': 'Email already registered'}), 400
        
        hashed_password = generate_password_hash(password)

        full_name = data.get('full_name', '').strip()
        phone     = data.get('phone', '').strip()
        age       = data.get('age', None)
        gender    = data.get('gender', 'prefer_not_to_say')
        country   = data.get('country', '').strip()
        state     = data.get('state', '').strip()

        db.users.insert_one({
            'username':       username,
            'password':       hashed_password,
            'email':          email,
            'email_verified': True,
            'full_name':      full_name,
            'phone':          phone,
            'age':            int(age) if age else None,
            'gender':         gender,
            'country':        country,
            'state':          state,
            'created_at':     datetime.utcnow()
        })
        
        # Clean up OTP record
        db.otp_verifications.delete_many({'email': email})
        
        return jsonify({'message': 'Account created successfully', 'username': username}), 201
    except Exception as e:
        print(f"Signup error: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/user/<username>', methods=['GET'])
def get_user_profile(username):
    """Return full profile + activity stats for a user."""
    try:
        user = db.users.find_one({'username': username})
        if not user:
            return jsonify({'error': 'User not found'}), 404

        journal_count = db.journals.count_documents({'username': username})
        mood_count    = db.moods.count_documents({'username': username})
        chat_count    = db.chats.count_documents({'username': username})

        moods    = list(db.moods.find({'username': username}).sort('date', 1))
        avg_mood = round(sum(m['mood_value'] for m in moods) / len(moods), 1) if moods else None
        last_mood = moods[-1] if moods else None

        pos = db.journals.count_documents({'username': username, 'sentiment': 'positive'})
        neg = db.journals.count_documents({'username': username, 'sentiment': 'negative'})
        neu = db.journals.count_documents({'username': username, 'sentiment': 'neutral'})

        # Streak calculation
        from datetime import date as _date, timedelta as _td
        today  = _date.today()
        streak = 0
        check  = today
        while True:
            day_start = datetime.combine(check, datetime.min.time())
            day_end   = datetime.combine(check + _td(days=1), datetime.min.time())
            has_mood  = db.moods.find_one({'username': username, 'date': check.isoformat()})
            has_entry = db.journals.find_one({'username': username, 'created_at': {'$gte': day_start, '$lt': day_end}})
            if has_mood or has_entry:
                streak += 1
                check  -= _td(days=1)
            else:
                break

        gender_map = {
            'male':'Male','female':'Female','non_binary':'Non-binary',
            'other':'Other','prefer_not_to_say':'Prefer not to say','':'—'
        }

        return jsonify({
            'username':       user.get('username'),
            'email':          user.get('email'),
            'full_name':      user.get('full_name') or None,
            'phone':          user.get('phone') or None,
            'age':            user.get('age') or None,
            'gender':         gender_map.get(user.get('gender',''), user.get('gender','—')),
            'country':        user.get('country') or None,
            'state':          user.get('state') or None,
            'bio':            user.get('bio') or None,
            'timezone':       user.get('timezone') or None,
            'locale':         user.get('locale') or None,
            'email_verified': user.get('email_verified', False),
            'member_since':   user.get('created_at').isoformat() if user.get('created_at') else None,
            'stats': {
                'journal_entries':        journal_count,
                'moods_logged':           mood_count,
                'chat_messages':          chat_count,
                'average_mood':           avg_mood,
                'current_streak_days':    streak,
                'sentiment_distribution': {'positive': pos, 'negative': neg, 'neutral': neu},
                'last_mood': {
                    'value': last_mood['mood_value'],
                    'label': last_mood.get('mood_label',''),
                    'date':  last_mood.get('date'),
                } if last_mood else None,
            }
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/user/<username>', methods=['PUT'])
def update_user_profile(username):
    """
    Update editable profile fields for a user.
    Only full_name, phone, age, gender, country, state are allowed.
    Email, username, password, created_at are never touched here.
    """
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400

        user = db.users.find_one({'username': username})
        if not user:
            return jsonify({'error': 'User not found'}), 404

        ALLOWED_FIELDS = {'full_name', 'phone', 'age', 'gender', 'country', 'state', 'bio', 'timezone', 'locale'}

        update = {}
        for field in ALLOWED_FIELDS:
            if field not in data:
                continue
            val = data[field]
            if field == 'age':
                if val is None or str(val).strip() == '':
                    update[field] = None
                else:
                    try:
                        parsed = int(val)
                        if parsed < 1 or parsed > 120:
                            return jsonify({'error': 'Age must be between 1 and 120'}), 400
                        update[field] = parsed
                    except (ValueError, TypeError):
                        return jsonify({'error': 'Age must be a valid number'}), 400
            elif field == 'bio' and isinstance(val, str):
                stripped = val.strip()
                if len(stripped) > 200:
                    return jsonify({'error': 'Bio must be 200 characters or fewer'}), 400
                update[field] = stripped if stripped else None
            elif isinstance(val, str):
                update[field] = val.strip() if val.strip() else None
            else:
                update[field] = val

        if not update:
            return jsonify({'error': 'No valid fields to update'}), 400

        db.users.update_one({'username': username}, {'$set': update})
        return jsonify({'message': 'Profile updated successfully'}), 200

    except Exception as e:
        print(f'[UPDATE_PROFILE ERROR] {e}')
        return jsonify({'error': str(e)}), 500


@app.route('/api/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'Invalid request'}), 400

        username = data.get('username', '').strip()
        password = data.get('password', '')

        if not username or not password:
            return jsonify({'error': 'Username and password are required'}), 400

        user = db.users.find_one({'username': username})
        if not user:
            print(f'[LOGIN] User not found in DB: {username}')
            return jsonify({'error': 'Invalid credentials'}), 401

        print(f'[LOGIN] User found: {username}, hash prefix: {str(user.get("password",""))[:10]}')

        # Safely check the password hash — handles corrupted/plain-text hashes
        try:
            password_correct = check_password_hash(user['password'], password)
        except Exception as hash_err:
            print(f'[LOGIN] Hash check exception for {username}: {hash_err}')
            # Fallback: check if password is still plain-text and rehash it
            if user.get('password') == password:
                new_hash = generate_password_hash(password)
                db.users.update_one({'_id': user['_id']}, {'$set': {'password': new_hash}})
                print(f'[LOGIN] Plain-text password rehashed for: {username}')
                password_correct = True
            else:
                return jsonify({'error': 'Invalid credentials'}), 401

        if not password_correct:
            print(f'[LOGIN] Wrong password for: {username}')
            return jsonify({'error': 'Invalid credentials'}), 401

        print(f'[LOGIN] Success: {username}')
        return jsonify({
            'message':  'Login successful',
            'username': username,
            'user_id':  str(user['_id']),
            'full_name': user.get('full_name', '')
        }), 200

    except Exception as e:
        print(f'[LOGIN ERROR] {e}')
        return jsonify({'error': 'Server error. Please try again.'}), 500



# ============================================================================
# JOURNAL ROUTES
# ============================================================================

@app.route('/api/journal/today-context/<username>', methods=['GET'])
def get_journal_today_context(username):
    """
    Returns all journal entries for a specific date (defaults to today),
    enriched with all analysis fields, for the chatbot context feature.
    """
    try:
        user = db.users.find_one({'username': username})
        if not user:
            return jsonify({'error': 'User not found'}), 404

        # Accept a ?date=YYYY-MM-DD param; default to today UTC
        date_param = request.args.get('date')
        if date_param:
            try:
                target_date = datetime.strptime(date_param, '%Y-%m-%d').date()
            except ValueError:
                return jsonify({'error': 'Invalid date format. Use YYYY-MM-DD'}), 400
        else:
            target_date = datetime.utcnow().date()

        # Build a range covering the full target day in UTC
        day_start = datetime(target_date.year, target_date.month, target_date.day, 0, 0, 0)
        day_end   = datetime(target_date.year, target_date.month, target_date.day, 23, 59, 59)

        journals = list(db.journals.find({
            'username': username,
            'timestamp': {'$gte': day_start, '$lte': day_end}
        }).sort('timestamp', 1))

        entries = []
        for j in journals:
            entries.append({
                'id':        str(j['_id']),
                'content':   j.get('content', ''),
                'entry':     j.get('content', ''),
                'sentiment': j.get('sentiment', 'neutral'),
                'timestamp': j.get('timestamp', datetime.utcnow()).isoformat(),
                'moods':     j.get('moods', []),
                'tags':      j.get('tags', []),
                'topics':    j.get('topics', []),
                'insight':   j.get('insight', ''),
                'type':      j.get('entry_type', 'regular'),
                'image_url': j.get('image_url', ''),
            })

        return jsonify({
            'date':         target_date.isoformat(),
            'username':     username,
            'entry_count':  len(entries),
            'entries':      entries,
        }), 200

    except Exception as e:
        print(f'[JOURNAL CONTEXT] Error: {e}')
        return jsonify({'error': str(e)}), 500

@app.route('/api/journal/upload-image', methods=['POST'])
def upload_journal_image():
    try:
        if 'image' not in request.files:
            return jsonify({'error': 'No image file provided'}), 400
        file = request.files['image']
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        ext = file.filename.rsplit('.', 1)[-1].lower() if '.' in file.filename else ''
        if ext not in ALLOWED_IMAGE_EXTENSIONS:
            return jsonify({'error': 'Invalid file type. Allowed: png, jpg, jpeg, gif, webp'}), 400
        filename = f"{secrets.token_hex(16)}.{ext}"
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)
        image_url = f"/api/journal/image/{filename}"
        return jsonify({'image_url': image_url}), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/journal/image/<filename>', methods=['GET'])
def serve_journal_image(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

@app.route('/api/journal', methods=['POST'])
def create_journal():
    try:
        data = request.get_json()
        username = data.get('username')
        
        # Accept both 'entry' and 'content' fields for compatibility
        content = data.get('entry', data.get('content', '')).strip()
        moods = data.get('moods', [])
        tags = data.get('tags', [])
        entry_type = data.get('type', data.get('entry_type', 'regular'))
        image_url   = data.get('image_url', '')
        custom_date = data.get('custom_date', '')     # e.g. "2025-03-15" for backdated entries
        
        # Debug logging
        print(f"[JOURNAL] Received data fields: {data.keys()}")
        print(f"[JOURNAL] Username: {username}")
        print(f"[JOURNAL] Content length: {len(content)}")
        print(f"[JOURNAL] Content preview: {content[:50]}...")
        
        # Validation
        if not content:
            print(f"[JOURNAL ERROR] Empty content received!")
            return jsonify({'error': 'Entry content is required'}), 400
        
        user = db.users.find_one({'username': username})
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # Analyze sentiment and topics from the actual entry text
        sentiment = analyze_sentiment(content)
        topics = detect_topics(content)
        
        print(f"[JOURNAL] Detected sentiment: {sentiment}")
        print(f"[JOURNAL] Detected topics: {topics}")
        
        # Generate AI insight based on sentiment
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
            'tags': tags,
            'sentiment': sentiment,
            'topics': topics,
            'insight': insight,
            'strategies': strategies,
            'entry_type': entry_type,
            'image_url': image_url,
            'timestamp':  datetime.strptime(custom_date, '%Y-%m-%d') if custom_date else datetime.utcnow(),
            'created_at': datetime.strptime(custom_date, '%Y-%m-%d') if custom_date else datetime.utcnow(),
        }
        
        result = db.journals.insert_one(journal_entry)
        print(f"[JOURNAL] Entry saved with ID: {result.inserted_id}")

        # ── Auto-log mood from journal sentiment ──────────────────────
        # Map sentiment analysis result to a numeric mood value (1-5)
        # so the dashboard mood chart updates when a journal is written.
        sentiment_to_mood = {
            'positive': {'mood_value': 4, 'mood_label': 'Good'},
            'neutral':  {'mood_value': 3, 'mood_label': 'Neutral'},
            'negative': {'mood_value': 2, 'mood_label': 'Low'},
            'crisis':   {'mood_value': 1, 'mood_label': 'Struggling'},
        }
        mood_mapping = sentiment_to_mood.get(sentiment, {'mood_value': 3, 'mood_label': 'Neutral'})
        today = datetime.utcnow().date().isoformat()
        entry_date = custom_date if custom_date else today

        if entry_date != today:
            print(f"[JOURNAL] Skipped auto-mood — backdated entry for {entry_date}, not today")
        
        else:
            existing_manual_mood = db.moods.find_one({
                'username': username,
                'date': today,
                'source': 'manual'
            })
            if not existing_manual_mood:
                db.moods.update_one(
                    {'username': username, 'date': today},
                    {'$set': {
                        'user_id': str(user['_id']),
                        'username': username,
                        'mood_value': mood_mapping['mood_value'],
                        'mood_label': mood_mapping['mood_label'],
                        'source': 'journal',
                        'date': today,
                        'timestamp': datetime.utcnow()
                    }},
                    upsert=True
                )
                print(f"[JOURNAL] Auto-logged mood: {mood_mapping['mood_label']} ({mood_mapping['mood_value']}) from sentiment: {sentiment}")
            else:
                print(f"[JOURNAL] Skipped auto-mood — manual mood already logged today")
        # ──────────────────────────────────────────────────────────────
        
        # Return the sentiment and other data
        return jsonify({
            'message': 'Journal entry saved',
            'id': str(result.inserted_id),
            'sentiment': sentiment,
            'topics': topics,
            'insight': insight,
            'coping_strategies': strategies  # Match the frontend expectation
        }), 201
        
    except Exception as e:
        print(f"[JOURNAL ERROR] Exception: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500


@app.route('/api/journal/<username>', methods=['GET'])
def get_journals(username):
    try:
        user = db.users.find_one({'username': username})
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # Build query
        query = {'username': username}
        
        # Filter by entry type if specified
        entry_type = request.args.get('type')
        if entry_type:
            query['entry_type'] = entry_type
        
        # Search functionality
        search_query = request.args.get('search')
        if search_query:
            query['content'] = {'$regex': search_query, '$options': 'i'}
        
        # Tag filter
        tag_filter = request.args.get('tag')
        if tag_filter:
            query['tags'] = tag_filter
        
        journals = list(db.journals.find(query).sort('created_at', -1).limit(500))
        
        result = []
        for j in journals:
            result.append({
                'id': str(j['_id']),
                'content': j.get('content', ''),
                'entry': j.get('content', ''),  # For backwards compatibility
                'sentiment': j.get('sentiment', 'neutral'),
                'timestamp': j.get('timestamp', datetime.utcnow()).isoformat() + 'Z',
                'moods': j.get('moods', []),
                'tags': j.get('tags', []),
                'topics': j.get('topics', []),
                'insight': j.get('insight', ''),
                'type': j.get('entry_type', 'regular'),
                'image_url': j.get('image_url', '')
            })
        
        return jsonify(result), 200
        
    except Exception as e:
        print(f"Error getting journals: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/journal/<journal_id>', methods=['DELETE'])
def delete_journal(journal_id):
    try:
        result = db.journals.delete_one({'_id': ObjectId(journal_id)})
        if result.deleted_count == 0:
            return jsonify({'error': 'Not found'}), 404
        return jsonify({'message': 'Deleted'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/journal/<journal_id>', methods=['PUT'])
def update_journal(journal_id):
    """Update the text content of an existing journal entry (edit feature)."""
    try:
        data = request.get_json()

        # Accept 'entry' or 'content' — frontend sends 'entry'
        new_content = data.get('entry', data.get('content', '')).strip()

        if not new_content:
            return jsonify({'error': 'Content cannot be empty'}), 400

        # Verify the document exists before updating
        existing = db.journals.find_one({'_id': ObjectId(journal_id)})
        if not existing:
            return jsonify({'error': 'Journal entry not found'}), 404

        # Re-run sentiment and topic analysis on the updated text
        new_sentiment = analyze_sentiment(new_content)
        new_topics    = detect_topics(new_content)

        # Regenerate insight to match new sentiment
        if new_sentiment == 'negative':
            new_insight = "It sounds like you're going through a difficult time. Remember, it's okay to not be okay."
        elif new_sentiment == 'positive':
            new_insight = "It's wonderful to hear positive reflections! Keep nurturing these moments."
        elif new_sentiment == 'crisis':
            new_insight = "Please reach out for support. You don't have to face this alone. Call 988 or text HOME to 741741."
        else:
            new_insight = "Thank you for sharing your thoughts. Reflection is a powerful tool for self-understanding."

        db.journals.update_one(
            {'_id': ObjectId(journal_id)},
            {'$set': {
                'content':    new_content,
                'sentiment':  new_sentiment,
                'topics':     new_topics,
                'insight':    new_insight,
                'updated_at': datetime.utcnow(),
            }}
        )

        print(f"[JOURNAL UPDATE] Entry {journal_id} updated — sentiment: {new_sentiment}")

        return jsonify({
            'message':   'Journal entry updated',
            'id':        journal_id,
            'content':   new_content,
            'sentiment': new_sentiment,
            'topics':    new_topics,
            'insight':   new_insight,
        }), 200

    except Exception as e:
        print(f"[JOURNAL UPDATE ERROR] {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500


@app.route('/api/journal/reanalyze/<username>', methods=['POST'])
def reanalyze_journals(username):
    """Re-run sentiment and topic analysis on all existing journal entries for a user.
    Call this once after updating the sentiment analysis keywords."""
    try:
        user = db.users.find_one({'username': username})
        if not user:
            return jsonify({'error': 'User not found'}), 404

        journals = list(db.journals.find({'username': username}))
        updated = 0
        results = []

        for j in journals:
            content = j.get('content', '')
            if not content:
                continue

            new_sentiment = analyze_sentiment(content)
            new_topics = detect_topics(content)

            # Generate updated insight
            if new_sentiment == 'negative':
                new_insight = "It sounds like you're going through a difficult time. Remember, it's okay to not be okay."
            elif new_sentiment == 'positive':
                new_insight = "It's wonderful to hear positive reflections! Keep nurturing these moments."
            elif new_sentiment == 'crisis':
                new_insight = "Please reach out for support. You don't have to face this alone. Call 988 or text HOME to 741741."
            else:
                new_insight = "Thank you for sharing your thoughts. Reflection is a powerful tool for self-understanding."

            old_sentiment = j.get('sentiment', 'neutral')

            db.journals.update_one(
                {'_id': j['_id']},
                {'$set': {
                    'sentiment': new_sentiment,
                    'topics': new_topics,
                    'insight': new_insight
                }}
            )
            updated += 1
            if old_sentiment != new_sentiment:
                results.append({
                    'id': str(j['_id']),
                    'content_preview': content[:60],
                    'old_sentiment': old_sentiment,
                    'new_sentiment': new_sentiment
                })

        return jsonify({
            'message': f'Re-analyzed {updated} entries',
            'updated_count': updated,
            'changed': len(results),
            'changes': results[:20]  # Return first 20 changes for review
        }), 200

    except Exception as e:
        print(f"[REANALYZE ERROR] {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500


@app.route('/api/journal/analytics/<username>', methods=['GET'])
def get_journal_analytics(username):
    """Get journal sentiment analytics for dashboard charts"""
    try:
        user = db.users.find_one({'username': username})
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # Get days parameter (default 7)
        days = int(request.args.get('days', 7))
        
        # Calculate date range
        end_date = datetime.utcnow()
        start_date = end_date - timedelta(days=days-1)
        
        # Get all journals in the date range
        journals = list(db.journals.find({
            'username': username,
            'timestamp': {'$gte': start_date, '$lte': end_date}
        }).sort('timestamp', 1))
        
        # Create daily sentiment data for the chart
        daily_data = []
        for i in range(days):
            current_date = start_date + timedelta(days=i)
            date_str = current_date.strftime('%Y-%m-%d')
            
            # Get journals for this day
            day_journals = [j for j in journals if j['timestamp'].strftime('%Y-%m-%d') == date_str]
            
            # Count sentiments
            positive = sum(1 for j in day_journals if j.get('sentiment') == 'positive')
            negative = sum(1 for j in day_journals if j.get('sentiment') == 'negative')
            neutral = sum(1 for j in day_journals if j.get('sentiment') == 'neutral')
            crisis = sum(1 for j in day_journals if j.get('sentiment') == 'crisis')
            
            daily_data.append({
                'date': current_date.strftime('%a'),  # Day abbreviation (Mon, Tue, etc.)
                'fullDate': current_date.strftime('%b %d'),  # Month Day (Jan 15)
                'dateStr': date_str,
                'positive': positive,
                'negative': negative + crisis,  # Combine negative and crisis
                'neutral': neutral,
                'total': len(day_journals)
            })
        
        # Get overall sentiment distribution
        total_journals = len(journals)
        sentiment_counts = {
            'positive': sum(1 for j in journals if j.get('sentiment') == 'positive'),
            'negative': sum(1 for j in journals if j.get('sentiment') in ['negative', 'crisis']),
            'neutral': sum(1 for j in journals if j.get('sentiment') == 'neutral')
        }
        
        # Get most common moods
        all_moods = []
        for j in journals:
            all_moods.extend(j.get('moods', []))
        
        mood_counts = {}
        for mood in all_moods:
            mood_counts[mood] = mood_counts.get(mood, 0) + 1
        
        top_moods = sorted(mood_counts.items(), key=lambda x: x[1], reverse=True)[:5]
        
        # Get most common topics/tags
        all_topics = []
        for j in journals:
            all_topics.extend(j.get('topics', []))
            all_topics.extend(j.get('tags', []))
        
        topic_counts = {}
        for topic in all_topics:
            if topic != 'default':
                topic_counts[topic] = topic_counts.get(topic, 0) + 1
        
        top_topics = sorted(topic_counts.items(), key=lambda x: x[1], reverse=True)[:5]
        
        return jsonify({
            'daily_data': daily_data,
            'sentiment_distribution': sentiment_counts,
            'total_entries': total_journals,
            'top_moods': [{'mood': m[0], 'count': m[1]} for m in top_moods],
            'top_topics': [{'topic': t[0], 'count': t[1]} for t in top_topics],
            'date_range': {
                'start': start_date.strftime('%Y-%m-%d'),
                'end': end_date.strftime('%Y-%m-%d')
            }
        }), 200
        
    except Exception as e:
        print(f"Error in journal analytics: {e}")
        return jsonify({'error': str(e)}), 500


# ============================================================================
# WEEK-OVER-WEEK COMPARISON ROUTE  (new — added for dashboard comparison card)
# ============================================================================

@app.route('/api/journal/week-comparison/<username>', methods=['GET'])
def get_week_comparison(username):
    """Compare current week (last 7 days) against previous week (days 8-14).
    Returns mood delta, entry delta, and positive-sentiment-% delta.
    No changes to any existing routes or logic.
    """
    try:
        user = db.users.find_one({'username': username})
        if not user:
            return jsonify({'error': 'User not found'}), 404

        now = datetime.utcnow()

        # ── Date boundaries ────────────────────────────────────────────
        cur_end   = now
        cur_start = now - timedelta(days=6)   # last 7 days inclusive
        prv_end   = now - timedelta(days=7)
        prv_start = now - timedelta(days=13)  # previous 7 days

        def fetch_journals(start, end):
            return list(db.journals.find({
                'username': username,
                'timestamp': {'$gte': start, '$lte': end}
            }))

        def fetch_moods(start, end):
            # moods may store date as string 'YYYY-MM-DD'; support both date-string and logged_at
            start_str = start.strftime('%Y-%m-%d')
            end_str   = end.strftime('%Y-%m-%d')
            # Try logged_at field first, fall back to date string range
            by_logged = list(db.moods.find({
                'username': username,
                'logged_at': {'$gte': start, '$lte': end}
            }))
            if by_logged:
                return by_logged
            # Fallback: moods stored with 'date' as string
            all_moods = list(db.moods.find({'username': username}))
            return [m for m in all_moods if start_str <= m.get('date', '') <= end_str]

        cur_journals = fetch_journals(cur_start, cur_end)
        prv_journals = fetch_journals(prv_start, prv_end)
        cur_moods    = fetch_moods(cur_start, cur_end)
        prv_moods    = fetch_moods(prv_start, prv_end)

        # ── Summarise a week's data ────────────────────────────────────
        def summarise(journals, moods):
            entries = len(journals)
            if moods:
                avg_mood = round(sum(m.get('mood_value', 0) for m in moods) / len(moods), 2)
            else:
                avg_mood = None
            pos        = sum(1 for j in journals if j.get('sentiment') == 'positive')
            neg        = sum(1 for j in journals if j.get('sentiment') in ('negative', 'crisis'))
            neu        = sum(1 for j in journals if j.get('sentiment') == 'neutral')
            total_sent = pos + neg + neu
            positive_pct = round((pos / total_sent * 100) if total_sent > 0 else 0)
            return {
                'entries':      entries,
                'avg_mood':     avg_mood,
                'positive_pct': positive_pct,
                'has_data':     entries > 0 or len(moods) > 0
            }

        cur = summarise(cur_journals, cur_moods)
        prv = summarise(prv_journals, prv_moods)

        # ── Compute deltas (None when comparison is impossible) ────────
        def delta(cur_val, prv_val):
            if cur_val is None or prv_val is None:
                return None
            return round(cur_val - prv_val, 2)

        mood_delta         = delta(cur['avg_mood'], prv['avg_mood'])
        entries_delta      = delta(cur['entries'],  prv['entries'])
        positive_pct_delta = delta(cur['positive_pct'], prv['positive_pct'])

        def direction(d):
            if d is None:  return 'same'
            if d > 0:      return 'up'
            if d < 0:      return 'down'
            return 'same'

        return jsonify({
            'has_comparison':    prv['has_data'],
            'current':           cur,
            'previous':          prv,
            'deltas': {
                'mood':             mood_delta,
                'entries':          entries_delta,
                'positive_pct':     positive_pct_delta,
                'mood_dir':         direction(mood_delta),
                'entries_dir':      direction(entries_delta),
                'positive_pct_dir': direction(positive_pct_delta)
            }
        }), 200

    except Exception as e:
        print(f'[WEEK-COMPARISON ERROR] {e}')
        return jsonify({'error': str(e)}), 500


# ============================================================================
# MOOD ROUTES
# ============================================================================

@app.route('/api/mood', methods=['POST'])
def log_mood():
    try:
        data = request.get_json()
        username = data.get('username')
        mood_value = data.get('mood_value')
        mood_label = data.get('mood_label', '')
        
        user = db.users.find_one({'username': username})
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        today = datetime.utcnow().date().isoformat()
        
        db.moods.update_one(
            {'username': username, 'date': today},
            {'$set': {'user_id': str(user['_id']), 'username': username, 'mood_value': mood_value, 'mood_label': mood_label, 'source': 'manual', 'date': today, 'timestamp': datetime.utcnow()}},
            upsert=True
        )
        
        return jsonify({'message': 'Mood logged'}), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/mood/<username>', methods=['GET'])
def get_moods(username):
    try:
        days = int(request.args.get('days', 30))
        moods = list(db.moods.find({'username': username}).sort('date', -1).limit(days))
        return jsonify([{'date': m['date'], 'value': m['mood_value'], 'label': m.get('mood_label', ''), 'source': m.get('source', 'unknown')} for m in moods]), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/stats/<username>', methods=['GET'])
def get_stats(username):
    try:
        user = db.users.find_one({'username': username})
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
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
        
        return jsonify({
            'journal_entries': journal_count, 'chat_sessions': chat_count, 'moods_logged': mood_count, 'average_mood': avg_mood,
            'today_mood': {'value': today_mood['mood_value'], 'label': today_mood.get('mood_label')} if today_mood else None,
            'sentiment_distribution': {'positive': pos, 'negative': neg, 'neutral': neu}
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


# ============================================================================
# REPORTS - DAILY, WEEKLY, MONTHLY
# ============================================================================

def generate_report_insights(journals, moods, period='weekly'):
    """Generate personalized insights based on actual journal content"""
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


@app.route('/api/reports/daily/<username>', methods=['GET'])
def daily_report(username):
    """Generate daily report for a specific date"""
    try:
        user = db.users.find_one({'username': username})
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        date_str = request.args.get('date', datetime.utcnow().date().isoformat())
        
        try:
            report_date = datetime.fromisoformat(date_str)
        except:
            report_date = datetime.utcnow()
        
        start_of_day = report_date.replace(hour=0, minute=0, second=0, microsecond=0)
        end_of_day = start_of_day + timedelta(days=1)
        
        journals = list(db.journals.find({'username': username, 'timestamp': {'$gte': start_of_day, '$lt': end_of_day}}).sort('timestamp', 1))
        mood = db.moods.find_one({'username': username, 'date': date_str})
        
        sentiments = {'positive': 0, 'negative': 0, 'neutral': 0}
        for j in journals:
            s = j.get('sentiment', 'neutral')
            if s in sentiments:
                sentiments[s] += 1
        
        entry_insights = [j.get('insight', '') for j in journals if j.get('insight')]
        
        all_topics = []
        for j in journals:
            all_topics.extend(j.get('topics', []))
        topic_counts = {}
        for t in all_topics:
            if t != 'default':
                topic_counts[t] = topic_counts.get(t, 0) + 1
        
        daily_insight = ""
        if journals:
            if sentiments['negative'] > sentiments['positive']:
                daily_insight = "Today was challenging. Remember, difficult days don't last forever. 💙"
            elif sentiments['positive'] > sentiments['negative']:
                daily_insight = "Today had positive moments! Carry that energy forward. 🌟"
            else:
                daily_insight = "A balanced day with mixed emotions. That's perfectly normal. 🌿"
        else:
            daily_insight = "No entries today. Consider writing a few sentences about how you're feeling."
        
        # Mental health analysis
        analysis = analyze_mental_health_patterns(journals, [mood] if mood else [])
        
        recommendations = []
        if journals:
            most_common_topic = max(topic_counts.keys(), key=lambda k: topic_counts[k]) if topic_counts else 'default'
            recommendations = COPING_STRATEGIES.get(most_common_topic, COPING_STRATEGIES['default'])[:3]
        else:
            recommendations = COPING_STRATEGIES['default'][:3]
        
        insights = []
        if journals:
            insights = generate_report_insights(journals, [mood] if mood else [], 'daily')
        
        return jsonify({
            'period': 'daily',
            'date': date_str,
            'formatted_date': report_date.strftime('%A, %B %d, %Y'),
            'summary': {
                'total_entries': len(journals),
                'mood_value': mood['mood_value'] if mood else None,
                'mood_label': mood.get('mood_label', '') if mood else None,
                'dominant_sentiment': max(sentiments, key=sentiments.get) if any(sentiments.values()) else 'none'
            },
            'entries': [{
                'time': j['timestamp'].strftime('%I:%M %p'),
                'preview': (j.get('content', '')[:100] + '...') if len(j.get('content', '')) > 100 else j.get('content', ''),
                'sentiment': j.get('sentiment', 'neutral'),
                'moods': j.get('moods', []),
                'insight': j.get('insight', '')
            } for j in journals],
            'topics': list(topic_counts.keys()),
            'sentiment_breakdown': sentiments,
            'daily_insight': daily_insight,
            'insights': insights,
            'entry_insights': entry_insights,
            'recommendations': recommendations,
            'mental_health_analysis': analysis
        }), 200
        
    except Exception as e:
        print(f"Daily report error: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/reports/weekly/<username>', methods=['GET'])
def weekly_report(username):
    """Generate enhanced weekly mood report with day-by-day therapist-friendly analysis"""
    try:
        user = db.users.find_one({'username': username})
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        end_date = datetime.utcnow()
        start_date = end_date - timedelta(days=7)
        
        # Fetch all data for the week
        moods = list(db.moods.find({'username': username, 'timestamp': {'$gte': start_date}}).sort('date', 1))
        journals = list(db.journals.find({'username': username, 'timestamp': {'$gte': start_date}}))
        
        # Create mood lookup by date
        mood_by_date = {m['date']: m for m in moods}
        
        # Create journal lookup by date
        journals_by_date = {}
        for j in journals:
            date_key = j['timestamp'].date().isoformat()
            if date_key not in journals_by_date:
                journals_by_date[date_key] = []
            journals_by_date[date_key].append(j)
        
        # Generate day-by-day analysis
        daily_analyses = []
        for i in range(7):
            day = start_date + timedelta(days=i)
            date_str = day.date().isoformat()
            
            day_journals = journals_by_date.get(date_str, [])
            day_mood = mood_by_date.get(date_str)
            
            day_analysis = analyze_single_day_for_report(day_journals, day_mood, date_str)
            daily_analyses.append(day_analysis)
        
        # Generate overall analysis
        mood_values = [m['mood_value'] for m in moods]
        avg_mood = round(sum(mood_values) / len(mood_values), 1) if mood_values else 0
        
        best_day = max(moods, key=lambda x: x['mood_value'])['date'] if moods else None
        worst_day = min(moods, key=lambda x: x['mood_value'])['date'] if moods else None
        
        sentiments = {'positive': 0, 'negative': 0, 'neutral': 0}
        for j in journals:
            s = j.get('sentiment', 'neutral')
            if s in sentiments:
                sentiments[s] += 1
        
        trend = 'stable'
        if len(mood_values) >= 3:
            first_half = sum(mood_values[:len(mood_values)//2]) / max(1, len(mood_values)//2)
            second_half = sum(mood_values[len(mood_values)//2:]) / max(1, len(mood_values) - len(mood_values)//2)
            if second_half > first_half + 0.5:
                trend = 'improving'
            elif second_half < first_half - 0.5:
                trend = 'declining'
        
        # Standard mental health analysis (for backward compatibility)
        analysis = analyze_mental_health_patterns(journals, moods)
        
        # Generate clinical summary
        clinical_summary = generate_weekly_clinical_summary(daily_analyses, analysis)
        
        # Get therapeutic recommendations
        therapeutic_recommendations = get_therapeutic_recommendations(analysis, daily_analyses)
        
        # ── NEW: generate narrative day summaries ─────────────────────────
        daily_narratives = []
        for i in range(7):
            day     = start_date + timedelta(days=i)
            date_str = day.date().isoformat()
            day_journals = journals_by_date.get(date_str, [])
            day_mood     = mood_by_date.get(date_str)
            narr = generate_narrative_day_summary(day_journals, day_mood, date_str)
            narr['date'] = date_str
            daily_narratives.append(narr)

        # Standard insights
        insights = generate_report_insights(journals, moods, 'weekly')
        
        # Get topic-based recommendations
        all_topics = []
        for j in journals:
            all_topics.extend(j.get('topics', []))
        topic_counts = {}
        for t in all_topics:
            if t != 'default':
                topic_counts[t] = topic_counts.get(t, 0) + 1
        
        recommendations = []
        if topic_counts:
            most_common = max(topic_counts, key=topic_counts.get)
            recommendations = COPING_STRATEGIES.get(most_common, COPING_STRATEGIES['default'])[:3]
        else:
            recommendations = COPING_STRATEGIES['default'][:3]
        
        # Calculate engagement score
        engagement = calculate_engagement_score(journals, moods, 7)
        
        return jsonify({
            'period': 'weekly',
            'start_date': start_date.isoformat(),
            'end_date': end_date.isoformat(),
            'summary': {
                'total_entries': len(journals),
                'days_tracked': len(moods),
                'average_mood': avg_mood,
                'best_day': best_day,
                'worst_day': worst_day,
                'trend': trend
            },
            'engagement': engagement,
            'mood_data': [{'date': m['date'], 'value': m['mood_value'], 'label': m.get('mood_label', '')} for m in moods],
            'sentiment_breakdown': sentiments,
            'top_topics': sorted(topic_counts.items(), key=lambda x: x[1], reverse=True)[:5],
            
            # New detailed day-by-day analysis (no personal content)
            'daily_analyses': daily_analyses,
            
            # Narrative day summaries (human-readable, therapist-grade)
            'daily_narratives': daily_narratives,
            
            # Clinical summary for therapists
            'clinical_summary': clinical_summary,
            
            # Therapeutic recommendations
            'therapeutic_recommendations': therapeutic_recommendations,
            
            # Standard fields (for backward compatibility)
            'insights': insights,
            'recommendations': recommendations,
            'mental_health_analysis': analysis
        }), 200
        
    except Exception as e:
        print(f"Weekly report error: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/reports/monthly/<username>', methods=['GET'])
def monthly_report(username):
    """Generate monthly mood report with personalized insights and day-by-day narratives"""
    try:
        user = db.users.find_one({'username': username})
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        end_date = datetime.utcnow()
        start_date = end_date - timedelta(days=30)
        
        moods = list(db.moods.find({'username': username, 'timestamp': {'$gte': start_date}}).sort('date', 1))
        journals = list(db.journals.find({'username': username, 'timestamp': {'$gte': start_date}}))
        
        mood_values = [m['mood_value'] for m in moods]
        avg_mood = round(sum(mood_values) / len(mood_values), 1) if mood_values else 0
        
        weeks = {}
        for m in moods:
            week_num = datetime.fromisoformat(m['date']).isocalendar()[1]
            if week_num not in weeks:
                weeks[week_num] = []
            weeks[week_num].append(m['mood_value'])
        
        weekly_averages = {k: round(sum(v)/len(v), 1) for k, v in weeks.items()}
        
        sentiments = {'positive': 0, 'negative': 0, 'neutral': 0}
        for j in journals:
            s = j.get('sentiment', 'neutral')
            if s in sentiments:
                sentiments[s] += 1
        
        trend = 'stable'
        if len(mood_values) >= 6:
            first_half = sum(mood_values[:len(mood_values)//2]) / max(1, len(mood_values)//2)
            second_half = sum(mood_values[len(mood_values)//2:]) / max(1, len(mood_values) - len(mood_values)//2)
            if second_half > first_half + 0.5:
                trend = 'improving'
            elif second_half < first_half - 0.5:
                trend = 'declining'
        
        # Mental health analysis
        analysis = analyze_mental_health_patterns(journals, moods)
        
        insights = generate_report_insights(journals, moods, 'monthly')
        
        all_topics = []
        for j in journals:
            all_topics.extend(j.get('topics', []))
        topic_counts = {}
        for t in all_topics:
            if t != 'default':
                topic_counts[t] = topic_counts.get(t, 0) + 1
        
        recommendations = []
        if topic_counts:
            most_common = max(topic_counts, key=topic_counts.get)
            recommendations = COPING_STRATEGIES.get(most_common, COPING_STRATEGIES['default'])[:3]
        else:
            recommendations = COPING_STRATEGIES['default'][:3]
        
        best_day = max(moods, key=lambda x: x['mood_value'])['date'] if moods else None
        worst_day = min(moods, key=lambda x: x['mood_value'])['date'] if moods else None

        # ── NEW: build day-by-day analyses and narratives for all 30 days ──
        mood_by_date     = {m['date']: m for m in moods}
        journals_by_date = {}
        for j in journals:
            dk = j['timestamp'].date().isoformat()
            journals_by_date.setdefault(dk, []).append(j)

        daily_analyses  = []
        daily_narratives = []
        for i in range(30):
            day      = start_date + timedelta(days=i)
            date_str = day.date().isoformat()
            day_journals = journals_by_date.get(date_str, [])
            day_mood     = mood_by_date.get(date_str)

            day_analysis = analyze_single_day_for_report(day_journals, day_mood, date_str)
            daily_analyses.append(day_analysis)

            narr = generate_narrative_day_summary(day_journals, day_mood, date_str)
            narr['date'] = date_str
            daily_narratives.append(narr)

        # ── NEW: monthly clinical summary (therapist-grade) ─────────────
        monthly_stats = {
            'average_mood':   avg_mood,
            'trend':          trend,
            'total_entries':  len(journals),
            'days_tracked':   len(moods),
        }
        monthly_clinical_summary = generate_monthly_clinical_summary(
            daily_analyses, daily_narratives, monthly_stats
        )

        return jsonify({
            'period': 'monthly',
            'start_date': start_date.isoformat(),
            'end_date': end_date.isoformat(),
            'summary': {
                'total_entries': len(journals),
                'days_tracked': len(moods),
                'average_mood': avg_mood,
                'best_day': best_day,
                'worst_day': worst_day,
                'trend': trend,
                'consistency_percent': min(100, round(len(moods) / 30 * 100))
            },
            'mood_data': [{'date': m['date'], 'value': m['mood_value'], 'label': m.get('mood_label', '')} for m in moods],
            'sentiment_breakdown': sentiments,
            'top_topics': sorted(topic_counts.items(), key=lambda x: x[1], reverse=True)[:5],
            'highlights': {
                'best_week': max(weekly_averages.items(), key=lambda x: x[1])[0] if weekly_averages else None,
                'worst_week': min(weekly_averages.items(), key=lambda x: x[1])[0] if weekly_averages else None
            },
            'weekly_breakdown': weekly_averages,
            # ── NEW: detailed day-by-day data ────────────────────────────
            'daily_analyses':         daily_analyses,
            'daily_narratives':       daily_narratives,
            'monthly_clinical_summary': monthly_clinical_summary,
            # ── Standard fields preserved ─────────────────────────────────
            'insights': insights,
            'recommendations': recommendations,
            'mental_health_analysis': analysis
        }), 200
        
    except Exception as e:
        print(f"Monthly report error: {e}")
        return jsonify({'error': str(e)}), 500


# ============================================================================
# DOWNLOAD REPORTS
# ============================================================================

@app.route('/api/reports/download/<report_type>/<username>', methods=['GET'])
def download_report(report_type, username):
    """Download PDF report — calls route functions directly (no test_client)"""
    try:
        user = db.users.find_one({'username': username})
        if not user:
            return jsonify({'error': 'User not found'}), 404

        # Call the route functions directly as Python callables.
        # They are plain functions decorated with @app.route; calling them
        # directly works perfectly inside an active request context and
        # avoids the test_client() isolation/auth/DB issues.
        if report_type == 'daily':
            # request.args already contains ?date= from the download URL,
            # so daily_report(username) will pick it up automatically.
            resp, status = daily_report(username)
            report_data = resp.get_json()
        elif report_type == 'weekly':
            resp, status = weekly_report(username)
            report_data = resp.get_json()
        elif report_type == 'monthly':
            resp, status = monthly_report(username)
            report_data = resp.get_json()
        else:
            return jsonify({'error': 'Invalid report type'}), 400

        if report_data is None:
            return jsonify({'error': 'Failed to generate report data'}), 500

        if 'error' in report_data:
            return jsonify(report_data), 400

        # Generate PDF
        pdf_buffer = generate_pdf_report(report_data, report_type, username)

        # Create filename
        date_suffix = datetime.utcnow().strftime('%Y%m%d')
        filename = f"HealthSphere_{report_type}_report_{username}_{date_suffix}.pdf"

        return send_file(
            pdf_buffer,
            mimetype='application/pdf',
            as_attachment=True,
            download_name=filename
        )

    except Exception as e:
        print(f"Download error: {e}")
        import traceback; traceback.print_exc()
        return jsonify({'error': str(e)}), 500


# ============================================================================
# CHAT ROUTES
# ============================================================================

def _postprocess_ai_response(response_text):
    """
    Post-process AI (Ollama) response to enforce quality guidelines:
    - Trim to max ONE question at the end
    - Detect questions even when Ollama terminates them with periods (not '?')
    - Remove excessive length
    - Clean up formatting artifacts
    """
    if not response_text or len(response_text.strip()) < 10:
        return response_text

    text = response_text.strip()

    # ── Step 1: Remove any leftover prompt artifacts ──
    for marker in ['User said:', 'Respond as Alex:', 'GUIDELINES:', 'CONTEXT:',
                    'Alex:', 'System:', 'CRITICAL:', 'Remember:']:
        if marker in text:
            idx = text.index(marker)
            # Only strip if the marker appears after significant content
            if idx > 40:
                text = text[:idx].strip()

    # ── Step 2: ENHANCED question detection ──
    # Ollama often writes questions ending with '.' instead of '?'
    # e.g. "Can you tell me more about that."
    # We detect these by matching interrogative sentence starters.

    # Patterns that indicate a sentence is a question, regardless of punctuation
    INTERROGATIVE_STARTERS = re.compile(
        r'^('
        r'can you|could you|would you|should you|'
        r'how (?:are|do|did|have|has|is|was|were|would|can|could|long|much|about|does)|'
        r'what (?:is|are|was|were|do|did|does|would|could|has|have|kind|type|about|made|makes|brings|helps)|'
        r'where (?:do|did|does|is|are|was|were)|'
        r'when (?:do|did|does|is|was|were|have|has)|'
        r'why (?:do|did|does|is|are|was|were)|'
        r'who (?:do|did|does|is|are|was|were)|'
        r'do you|does that|did you|did that|did it|'
        r'is there|are there|is it|is that|are you|'
        r'was there|were there|was it|was that|'
        r'have you|has it|has that|'
        r'will you|would it|'
        r'tell me|share with me|let me know|'
        r'i\'?d (?:like|love) to (?:know|hear|understand)|'
        r'i\'?m curious|i wonder'
        r')',
        re.IGNORECASE
    )

    def _is_question_sentence(sentence):
        """Detect if a sentence is a question, even if it ends with '.' """
        s = sentence.strip()
        if not s:
            return False
        # Obvious: ends with ?
        if s.endswith('?'):
            return True
        # Pattern-based: starts with an interrogative phrase
        if INTERROGATIVE_STARTERS.match(s):
            return True
        return False

    # Split text into sentences (split on . ! ? followed by space or end)
    raw_sentences = re.split(r'(?<=[.!?])\s+', text)
    # Also handle cases where sentences are separated by newlines
    all_sentences = []
    for s in raw_sentences:
        sub = [p.strip() for p in s.split('\n') if p.strip()]
        all_sentences.extend(sub)

    if len(all_sentences) > 1:
        # Identify all question-like sentences
        questions = [(i, s) for i, s in enumerate(all_sentences) if _is_question_sentence(s)]

        if len(questions) > 1:
            # Keep ONLY the last question; convert or drop all earlier ones
            indices_to_drop = {idx for idx, _ in questions[:-1]}
            rebuilt = []
            for i, s in enumerate(all_sentences):
                if i in indices_to_drop:
                    # Convert the question to a statement
                    cleaned = s.rstrip('?.! ')
                    # Remove interrogative openers that make no sense as statements
                    # e.g. "Can you tell me more about that" → drop entirely
                    # But "I can see this has been really hard" → keep
                    if INTERROGATIVE_STARTERS.match(cleaned):
                        # This sentence is purely a question → drop it
                        # unless it's very long (contains real content)
                        if len(cleaned.split()) >= 10:
                            # Try to salvage the content part
                            # e.g. "Can you tell me what was going through your mind during the argument"
                            # → "It might be worth reflecting on what was going through your mind during the argument."
                            rebuilt.append(cleaned + '.')
                        # else: drop short interrogative sentences silently
                    else:
                        # Not an interrogative starter — safe to keep as statement
                        rebuilt.append(cleaned + '.')
                else:
                    rebuilt.append(s)
            text = ' '.join(rebuilt)
    elif len(all_sentences) == 1:
        # Single sentence — if it's a question, that's fine (it's the only one)
        pass

    # ── Step 3: Ensure the final question has a proper question mark ──
    # After removing extra questions, the last sentence might be a question
    # that Ollama terminated with '.' — convert it to '?'
    final_sentences = re.split(r'(?<=[.!?])\s+', text)
    if final_sentences:
        last_sent = final_sentences[-1].strip()
        if _is_question_sentence(last_sent) and not last_sent.endswith('?'):
            # Convert trailing period to question mark
            corrected = last_sent.rstrip('.! ') + '?'
            text = text[:text.rfind(last_sent)] + corrected

    # Also: if there are still multiple '?' somehow, keep only the last one
    qmark_positions = [i for i, c in enumerate(text) if c == '?']
    if len(qmark_positions) > 1:
        text_list = list(text)
        for pos in qmark_positions[:-1]:
            text_list[pos] = '.'
        text = ''.join(text_list)

    # ── Step 4: Trim excessive length (keep to ~3 paragraphs max) ──
    paragraphs = [p.strip() for p in text.split('\n') if p.strip()]
    if len(paragraphs) > 4:
        text = '\n\n'.join(paragraphs[:4])

    # ── Step 5: Ensure it doesn't end abruptly mid-sentence ──
    if text and text[-1] not in '.!?':
        found = False
        for i in range(len(text) - 1, max(0, len(text) - 200), -1):
            if text[i] in '.!?':
                text = text[:i + 1]
                found = True
                break
        if not found:
            last_comma = text.rfind(',')
            last_space = text.rfind(' ')
            cut_point = max(last_comma, last_space)
            if cut_point > len(text) // 2:
                text = text[:cut_point].rstrip(',') + '.'
            else:
                text = text + '.'

    return text.strip()


@app.route('/api/chat', methods=['POST'])
def chat():
    try:
        data = request.get_json()
        message = data.get('message', '').strip()
        username = data.get('username', '').strip()
        session_id = data.get('session_id')
        journal_context = data.get('journal_context', '').strip()
        
        user = db.users.find_one({'username': username})
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # Get recent conversation history for context (limited to 6 messages for 3B model)
        conversation_history = []
        if session_id:
            conversation_history = list(db.chats.find({
                'username': username,
                'session_id': session_id
            }).sort('timestamp', -1).limit(6))
            conversation_history.reverse()  # Chronological order
        
        sentiment = analyze_sentiment(message)
        
        # Check for crisis keywords in real-time
        crisis_detected = False
        for keyword in CRISIS_KEYWORDS['severe'] + CRISIS_KEYWORDS['high']:
            if keyword in message.lower():
                crisis_detected = True
                break
        
        # Detect emotions for better context
        detected_emotions = detect_emotions_optimized(message.lower())
        emotion_context = ', '.join([e['name'] for e in detected_emotions[:2]]) if detected_emotions else 'general'
        
        # Build context-aware prompt with theme detection
        context_summary = ""
        if conversation_history:
            # Quick theme detection from recent messages
            recent_text = ' '.join([m['message'].lower() for m in conversation_history[-3:] if 'message' in m])
            recent_text += ' ' + message.lower()
            
            # ── ENHANCED: Comprehensive context detection (was only 4 categories) ──
            detected_contexts = []
            
            if any(kw in recent_text for kw in ['exam', 'test', 'study', 'grade', 'fail', 'assignment', 'semester', 'college', 'university', 'marks', 'homework']):
                detected_contexts.append("academic stress and exam/study pressure")
            if any(kw in recent_text for kw in ['parent', 'family', 'disappoint', 'proud', 'mother', 'father', 'mom', 'dad', 'expectations']):
                detected_contexts.append("family expectations and parental pressure")
            if any(kw in recent_text for kw in ['work', 'job', 'boss', 'deadline', 'office', 'coworker', 'manager', 'career', 'promotion', 'workload']):
                detected_contexts.append("work-related stress")
            if any(kw in recent_text for kw in ['relationship', 'partner', 'boyfriend', 'girlfriend', 'breakup', 'dating', 'spouse', 'husband', 'wife']):
                detected_contexts.append("relationship issues")
            # ── NEW context categories ──
            if any(kw in recent_text for kw in ['brother', 'sister', 'sibling', 'elder brother', 'older brother', 'elder sister', 'older sister', 'bhai', 'didi']):
                detected_contexts.append("sibling dynamics and conflict")
            if any(kw in recent_text for kw in ['career choice', 'want to pursue', 'wants me to become', 'engineering', 'engineer', 'finance', 'doctor', 'law', 'mba', 'arts', 'science', 'stream', 'course']):
                detected_contexts.append("career/life-path tension and differing opinions about the user's future")
            if any(kw in recent_text for kw in ['money', 'financial', 'earning', 'income', 'afford', 'salary', 'debt', 'bills', 'rent', 'expenses', 'breadwinner', 'earning member', 'financial condition']):
                detected_contexts.append("financial instability or economic pressure within the family")
            if any(kw in recent_text for kw in ['have to do', 'forced', 'no choice', 'no say', 'controlled', 'command', 'obey', 'listen to him', 'listen to her', 'cant decide', 'not allowed', 'follow his', 'follow her']):
                detected_contexts.append("loss of autonomy — the user feels they cannot make their own decisions")
            if any(kw in recent_text for kw in ['fight', 'argument', 'argued', 'fought', 'conflict', 'clash', 'yelling', 'shouting', 'confrontation']):
                detected_contexts.append("recent interpersonal conflict or fight")
            if any(kw in recent_text for kw in ['guilty', 'obligated', 'owe', 'sacrifice', 'burden', 'selfish', 'duty', 'responsible for', 'responsibility']):
                detected_contexts.append("guilt, obligation, and emotional burden")
            if any(kw in recent_text for kw in ['lonely', 'alone', 'isolated', 'no friends', 'nobody understands', 'no one cares']):
                detected_contexts.append("loneliness and social isolation")
            if any(kw in recent_text for kw in ['sleep', 'insomnia', 'cant sleep', 'up all night', 'tired', 'exhausted', 'fatigue', 'no energy']):
                detected_contexts.append("sleep disturbance and chronic fatigue")
            if any(kw in recent_text for kw in ['health', 'sick', 'pain', 'doctor', 'hospital', 'diagnosis', 'chronic', 'medication']):
                detected_contexts.append("health concerns")
            if any(kw in recent_text for kw in ['imposter', 'fraud', 'fake', 'theyll find out', 'dont deserve this', 'got lucky']):
                detected_contexts.append("imposter syndrome and self-doubt despite achievements")
            if any(kw in recent_text for kw in ['perfectionist', 'perfect', 'flawless', 'redo', 'never satisfied', 'self critical']):
                detected_contexts.append("perfectionism and unrealistic self-standards")
            if any(kw in recent_text for kw in ['overthinking', 'cant stop thinking', 'replaying', 'ruminating', 'spiraling', 'obsessing']):
                detected_contexts.append("overthinking and rumination patterns")
            if any(kw in recent_text for kw in ['numb', 'feel nothing', 'cant feel', 'empty inside', 'detached', 'dissociated']):
                detected_contexts.append("emotional numbness or dissociation")
            if any(kw in recent_text for kw in ['gaslighting', 'narcissist', 'manipulative', 'toxic relationship', 'emotional abuse', 'controlling']):
                detected_contexts.append("toxic or manipulative relationship dynamics")
            if any(kw in recent_text for kw in ['rejected', 'abandoned', 'everyone leaves', 'fear of rejection', 'replaced', 'not chosen']):
                detected_contexts.append("rejection sensitivity and abandonment fears")
            if any(kw in recent_text for kw in ['people pleaser', 'cant say no', 'doormat', 'no boundaries', 'need approval']):
                detected_contexts.append("people-pleasing and boundary struggles")
            if any(kw in recent_text for kw in ['procrastinate', 'putting off', 'cant start', 'avoidance', 'frozen', 'paralyzed']):
                detected_contexts.append("procrastination and avoidance patterns")
            if any(kw in recent_text for kw in ['meaningless', 'whats the point', 'no purpose', 'existential', 'who am i', 'life has no meaning']):
                detected_contexts.append("existential questions about meaning and purpose")
            if any(kw in recent_text for kw in ['social media', 'instagram', 'doom scrolling', 'fomo', 'phone addiction', 'screen time']):
                detected_contexts.append("social media impact on mental health")
            if any(kw in recent_text for kw in ['homesick', 'miss home', 'new city', 'far from home', 'culture shock', 'dont belong here']):
                detected_contexts.append("homesickness and displacement stress")
            if any(kw in recent_text for kw in ['caregiver', 'taking care of', 'sick parent', 'compassion fatigue', 'elderly parent']):
                detected_contexts.append("caregiver fatigue and burnout")
            if any(kw in recent_text for kw in ['in laws', 'mother in law', 'marriage pressure', 'arrange marriage', 'dowry', 'divorce']):
                detected_contexts.append("marriage or in-law related stress")
            if any(kw in recent_text for kw in ['adhd', 'autism', 'neurodivergent', 'sensory overload', 'cant focus', 'executive dysfunction', 'masking']):
                detected_contexts.append("neurodivergent-related challenges and masking fatigue")    
            
            if detected_contexts:
                context_summary = "User is discussing: " + "; ".join(detected_contexts) + ". "
        
        strategies = get_personalized_strategies(message, sentiment)
        
        # Get AI response using helper function WITH ENHANCED CONTEXT
        if crisis_detected:
            prompt = f"You are Alex, a compassionate mental health companion. The user is expressing serious distress. Respond with empathy and gently encourage them to seek professional help. User: {message}\nAlex:"
        else:
            # Separate journal context from current conversation context
            # so Ollama treats it as background notes, not as the current topic
            journal_section = ''
            if journal_context:
                journal_section = f"""

--- CLINICIAN BACKGROUND NOTES (read before session — DO NOT discuss unless user raises these topics) ---
{journal_context}

HOW TO USE THESE NOTES:
- These are background notes only — do not state their content as facts.
- When user expresses a feeling (stress, sadness, etc.), empathise first, then gently offer ONE known theme as a possible connection they can confirm or redirect.
- Example: User: "i am stressed" → "I hear you. Could this be connected to what happened with your brother, or is something else weighing on you?"
--- END BACKGROUND NOTES ---"""

            system_context = f"""You are Alex, a warm and empathetic mental health companion.
{journal_section}
CURRENT SESSION CONTEXT: {context_summary}Emotional state detected: {emotion_context}

RULES (follow these strictly):
1. Show genuine empathy and validation for what the user shared
2. Base your response ONLY on what the user said in their current message — not on background notes
3. Keep your response to 2-3 short paragraphs maximum
4. Your response must contain EXACTLY ONE question, placed at the very end
5. Do NOT ask more than one question — no "How...? What...? Are you...?" chains
6. Use ONLY question marks (?) for your one question — never end questions with periods

CRITICAL INSTRUCTION FOR ABOVE NOTES:
- You have background notes about the user's day. Use them to ask perceptive, connected questions.
- Do NOT state journal content as facts. Instead, offer it as a gentle possibility the user can confirm or redirect.

BAD (stating as fact): "It sounds like the argument with your brother is still bothering you." — User did not say this. WRONG.
BAD (ignoring journal): "What's causing your stress?" — This wastes the context entirely. WRONG.

GOOD (gentle possibility): "Is this stress connected to anything that happened today — maybe with your brother, or around your grades? Or is something else on your mind?"
GOOD (softer version): "Could this be tied to the tension you've been carrying at home, or is there something new weighing on you?"
GOOD (when user matches journal theme): User: "just had a fight" → "I'm sorry to hear that. Is this the fight with your brother that's been weighing on you, or something else that's come up today?"

The pattern is: empathy first → gently name the known theme as ONE possible option → leave the door open for something else.
Only name ONE specific theme per response. Do not list everything from the notes at once.

User said: {message}

Alex (respond to what the user said, one question only, at the end):"""
            prompt = system_context
        
        # Pass conversation history for context
        ai_response = get_ollama_response(prompt, username, conversation_history)
        
        # ── NEW: Post-process to enforce single-question rule & quality ──
        ai_response = _postprocess_ai_response(ai_response)
        
        # Save user message with session ID and role
        db.chats.insert_one({
            'user_id': str(user['_id']),
            'username': username,
            'message': message,
            'role': 'user',
            'sentiment': sentiment,
            'session_id': session_id,
            'timestamp': datetime.utcnow()
        })
        
        # Save AI response with session ID and role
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


@app.route('/api/chat/history/<username>', methods=['GET'])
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


# ============================================================================
# SESSION END ANALYSIS - NEW IMPLEMENTATION
# ============================================================================

def detect_conversation_themes(messages):
    """Detect primary themes from conversation — enhanced with granular sub-themes"""
    themes = []
    all_text = ' '.join([m['message'].lower() for m in messages])
    
    theme_keywords = {
        'Academic Stress': ['exam', 'test', 'study', 'grade', 'fail', 'pass', 'school', 'college', 'assignment', 'homework', 'quiz', 'lecture', 'course', 'semester', 'university', 'marks' , # ADD to existing 'Academic Stress' keyword list:
                           'iit', 'jee', 'neet', 'upsc', 'boards', 'board exam', 'cbse', 'icse','coaching', 'tuition', 'rank', 'percentage', 'cgpa', 'backlog','year drop', 'gap year', 'competitive exam', 'entrance exam','placement', 'campus placement', 'arrear', 'supplementary',],
        'Parental Pressure': ['parents', 'disappoint', 'proud', 'expectations', 'mom', 'dad', 'mother', 'father', 'parental', 'family', 'family members', 'make them proud', 'proud of me', 'make them happy', 'happy for me', 'approval', 'let them down', 'let my family down', 'they would be proud', 'want them to be proud', 'prove myself', 'make my parents proud', 'family honor', 'family reputation', 'family name'],
        'Performance Anxiety': ['fail', 'failed', 'have to', 'need to', 'must', 'pressure', 'perform', 'succeed', 'perfectionist', 'not good enough', 'disappointing'],
        'Self-Worth': ['worth', 'value', 'enough', 'good enough', 'worthless', 'useless', 'failure', 'hate myself', 'inadequate', 'not enough'],
        'Social Pressure': ['friends', 'others', 'everyone', 'people think', 'judged', 'embarrassed', 'social media', 'comparison', 'peer'],
        'Work Stress': [
            'work', 'job', 'boss', 'deadline', 'project', 'office', 'promotion',
            'workload', 'overtime', 'overworked', 'hr', 'human resources', 'manager',
            'employee', 'colleagues', 'coworker', 'work-life', 'professional', 'salary',
            'meeting', 'burnout', 'layoff', 'resignation', 'workplace', 'shift', 'client',
            'conference', 'appraisal', 'performance review', 'corporate', 'company'
        ],
        'Relationship Issues': ['partner', 'boyfriend', 'girlfriend', 'relationship', 'breakup', 'dating', 'spouse', 'husband', 'wife', 'ex', 'divorce', 'cheating', 'trust', 'conflict', 'argument'],
        'Financial Stress': ['money', 'bills', 'debt', 'afford', 'financial', 'rent', 'paycheck', 'broke', 'loan', 'expenses', 'savings', 'income', 'budget', 'expensive'],
        'Health Anxiety': ['sick', 'illness', 'health', 'disease', 'symptoms', 'doctor', 'medical', 'hospital', 'pain', 'treatment', 'diagnosis', 'mental health', 'therapy'],
        'Loneliness': ['alone', 'lonely', 'isolated', 'nobody', 'no friends', 'by myself', 'no one', 'disconnected', 'left out', 'excluded', 'invisible'],
        'Sleep & Fatigue': ['tired', 'exhausted', 'no sleep', 'insomnia', 'fatigue', 'drained', 'rest', 'can\'t sleep', 'restless', 'energy', 'sleeping'],
        
        # ── NEW: Granular sub-themes (replaced generic "Family Issues") ──
        'Sibling Conflict': [
            'brother', 'sister', 'sibling', 'bhai', 'didi',
            'elder brother', 'older brother', 'younger brother',
            'elder sister', 'older sister', 'younger sister',
            'fight with brother', 'fight with sister',
            'argument with brother', 'argument with sister'
        ],
        'Career-Family Tension': [
            'career choice', 'career path', 'want to pursue', 'wants me to become',
            'engineer', 'engineering', 'finance', 'doctor', 'law', 'mba',
            'stream', 'course', 'field', 'profession',
            'doesnt support my career', 'against my choice',
            'different career', 'my passion', 'my interest',
            'what i want to study', 'what i want to do',
            'forcing me to study', 'not my dream'
        ],
        'Family Financial Pressure': [
            'earning member', 'sole breadwinner', 'only income',
            'family financial', 'financial condition', 'financial situation',
            'not stable', 'financially', 'support the family',
            'depend on', 'dependent', 'provide for', 'paycheck',
            'responsibility to earn', 'need to earn',
            'financial burden', 'money problems at home',
            # ── EXPANDED: Natural user phrasings ──
            'only earning', 'earning', 'not very good',
            'financial', 'poor family', 'poor financial',
            'no money', 'low income', 'money problem',
            'cant pay', 'breadwinner', 'money issue',
            'financial problem', 'economic', 'poverty',
            'single income', 'one salary', 'sole earner',
            'hand to mouth', 'tight budget', 'family income'
        ],
        'Loss of Autonomy': [
            'have to do whatever', 'follow his command', 'follow her command',
            'no choice', 'no say', 'forced to', 'controlled',
            'cant decide', 'not allowed', 'not my decision',
            'dictates', 'tells me what to do', 'obey',
            'no freedom', 'cant choose', 'powerless',
            'trapped', 'stuck', 'no autonomy', 'no independence',
            'he decides', 'she decides', 'they decide for me'
        ],
        'Family Obligation & Guilt': [
            'feel guilty', 'obligated', 'owe them', 'sacrifice',
            'they did so much', 'feel selfish', 'cant say no',
            'duty', 'responsible for family', 'burden on family',
            'feel like a burden', 'weight on my shoulders',
            'all on me', 'too much responsibility', 'family duty',
            'indebted', 'repay them'
        ],
        # ADD to theme_keywords (line 4723)
        'Imposter Syndrome': [
            'imposter', 'impostor', 'fraud', 'fake', 'pretending', 'dont deserve this',
            'dont deserve success', 'got lucky', 'theyll find out', 'not qualified',
            'out of my league', 'everyone is smarter', 'dont belong here',
            'faking it', 'just luck', 'fluke', 'will be exposed',
            'not as good as they think', 'fooling everyone', 'undeserving'
        ],
        'Perfectionism': [
            'perfectionism', 'perfectionist', 'perfect', 'flawless', 'zero mistakes',
            'no room for error', 'has to be perfect', 'never good enough for myself',
            'cant accept less than perfect', 'obsessed with getting it right',
            'redo everything', 'start over', 'not satisfied', 'always find flaws',
            'too high standards', 'my own worst critic', 'self critical',
            'beat myself up over small things', 'one mistake ruins everything',
            'cant let it go', 'all or nothing'
        ],
        'Overthinking': [
            'overthinking', 'overthink', 'ruminating', 'rumination', 'cant stop thinking',
            'replaying', 'replaying in my head', 'going in circles', 'stuck in my head',
            'obsessing', 'obsessing over', 'mind wont stop', 'racing thoughts',
            'thoughts wont stop', 'mental loop', 'what if', 'analyzing everything',
            'second guessing', 'second guess myself', 'dwelling', 'dwelling on',
            'cant let it go', 'keeps coming back', 'spiraling', 'thought spiral',
            'brain wont shut off', 'cant turn off my brain', 'thinking too much'
        ],
        'Emotional Numbness': [
            'numb', 'numbness', 'feel nothing', 'cant feel', 'cant feel anything',
            'empty inside', 'emotionally dead', 'hollow', 'void', 'blank',
            'disconnected from feelings', 'detached', 'dissociated', 'dissociating',
            'zoned out', 'spaced out', 'going through the motions', 'on autopilot',
            'just existing', 'not living just surviving', 'flatline', 'no emotions',
            'shut down', 'emotionally shut down', 'cant cry anymore',
            'dont feel happy or sad', 'feel like a robot', 'feel like a zombie'
        ],
        'Toxic Relationships': [
            'toxic', 'toxic relationship', 'toxic friend', 'toxic partner', 'toxic ex',
            'manipulative', 'manipulation', 'gaslighting', 'gaslit', 'narcissist',
            'narcissistic', 'controlling partner', 'controlling friend',
            'emotional abuse', 'emotionally abusive', 'mind games', 'love bombing',
            'hot and cold', 'walking on eggshells', 'never my fault according to them',
            'always blaming me', 'isolating me from friends', 'codependent',
            'codependency', 'enmeshed', 'cant leave', 'trauma bond', 'trauma bonded',
            'on and off relationship', 'keeps coming back', 'breadcrumbing',
            'ghosted', 'got ghosted', 'led on', 'played me', 'used me', 'betrayed'
        ],
        'Rejection & Abandonment': [
            'rejected', 'rejection', 'fear of rejection', 'abandoned', 'abandonment',
            'everyone leaves', 'everyone leaves me', 'left behind', 'replaced',
            'not chosen', 'not picked', 'always the backup', 'second choice',
            'last priority', 'disposable', 'forgettable', 'easy to leave',
            'afraid of being left', 'afraid theyll leave', 'clingy', 'needy',
            'scared of losing them', 'push people away', 'pushing people away',
            'self sabotage', 'sabotaging relationships', 'too much for people',
            'nobody stays', 'always end up alone', 'not worth staying for'
        ],
        'People-Pleasing': [
            'people pleaser', 'people pleasing', 'cant say no', 'always say yes',
            'afraid to say no', 'dont want to upset anyone', 'avoid conflict',
            'keep the peace', 'put everyone first', 'neglect myself', 'ignore my needs',
            'doormat', 'taken advantage of', 'too nice', 'cant set boundaries',
            'no boundaries', 'weak boundaries', 'scared of confrontation',
            'need everyone to like me', 'fear of disapproval', 'validation seeking',
            'need approval', 'afraid of making anyone angry', 'apologize for everything',
            'over apologizing', 'saying sorry all the time', 'always my fault'
        ],
        'Procrastination & Avoidance': [
            'procrastinate', 'procrastinating', 'procrastination', 'putting off',
            'putting it off', 'cant start', 'cant get started', 'avoiding',
            'avoidance', 'keep delaying', 'last minute', 'leaving it to the last minute',
            'paralyzed', 'analysis paralysis', 'decision paralysis',
            'cant make a decision', 'too many choices', 'frozen', 'stuck',
            'dont know where to start', 'executive dysfunction',
            'starting but not finishing', 'abandoning projects',
            'afraid to start', 'afraid of starting', 'fear of beginning',
            'easier to avoid', 'ill do it tomorrow', 'wasting time',
            'time is running out', 'behind on everything', 'falling behind'
        ],
        'Existential Distress': [
            'whats the point', 'meaning of life', 'meaningless', 'pointless',
            'existential', 'existential crisis', 'existential dread',
            'dont know who i am', 'lost my identity', 'identity crisis',
            'who am i', 'what am i doing with my life', 'quarter life crisis',
            'midlife crisis', 'no purpose', 'no direction in life',
            'feel like im wasting my life', 'life has no meaning',
            'nothing matters', 'void', 'empty existence',
            'running out of time', 'getting old', 'aging', 'youth is gone',
            'whats it all for', 'going nowhere', 'life is passing me by',
            'stuck in a loop', 'same thing every day', 'monotonous',
            'is this all there is', 'unfulfilled', 'not living just existing'
        ],
        'Social Media Impact': [
            'social media', 'instagram', 'tiktok', 'snapchat', 'twitter',
            'facebook', 'reddit', 'doom scrolling', 'doomscrolling', 'fomo',
            'fear of missing out', 'everyone looks happy', 'online comparison',
            'comparing on social media', 'likes', 'followers', 'unfollowed',
            'blocked me', 'unfriended', 'online hate', 'internet trolls',
            'cyberbullying', 'screen time', 'phone addiction', 'addicted to phone',
            'addicted to my phone', 'cant put down my phone', 'always on my phone',
            'gaming addiction', 'video game addiction', 'cant stop scrolling',
            'wasting time online', 'virtual vs real life', 'online persona',
            'curated life', 'highlight reel', 'everyone elses life looks better'
        ],
        'Homesickness & Displacement': [
            'homesick', 'homesickness', 'miss home', 'miss my family',
            'miss my country', 'far from home', 'moved away', 'new city',
            'new country', 'dont know anyone here', 'no friends here',
            'culture shock', 'dont fit in here', 'feel like an outsider',
            'language barrier', 'feel foreign', 'dont belong here',
            'starting over', 'left everything behind', 'miss my old life',
            'miss my old friends', 'miss my school', 'miss my town',
            'everything is different', 'feel displaced', 'uprooted',
            'want to go back home', 'regret moving', 'relocation stress'
        ],
        'Caregiver Fatigue': [
            'caregiver', 'caregiving', 'taking care of', 'looking after',
            'sick parent', 'sick mother', 'sick father', 'elderly parent',
            'disabled family member', 'special needs child',
            'caregiver burnout', 'caregiver fatigue', 'compassion fatigue',
            'never get a break', 'cant leave them alone', 'always on call',
            'their health is my responsibility', 'feel guilty for resting',
            'no time for myself', 'my life revolves around their care',
            'watching them suffer', 'watching them decline', 'helpless watching',
            'emotional toll of caring', 'nobody helps me with them'
        ],
        'Marriage & In-Law Stress': [
            'marriage pressure', 'arrange marriage', 'arranged marriage',
            'forced marriage', 'in laws', 'mother in law', 'father in law',
            'in-law conflict', 'in-law pressure', 'saas', 'sasural',
            'dowry', 'dowry pressure', 'rishta', 'marriage proposal',
            'biological clock', 'settle down', 'when are you getting married',
            'everyone is getting married', 'still single', 'unmarried',
            'divorce', 'separation', 'custody', 'alimony',
            'unhappy marriage', 'loveless marriage', 'stuck in marriage',
            'married too young', 'regret getting married',
            'husband doesnt understand', 'wife doesnt understand',
            'marital problems', 'marital conflict', 'toxic marriage'
        ],    
        'Neurodivergence': [
            'adhd', 'add', 'autism', 'autistic', 'neurodivergent', 'neurodivergence',
            'on the spectrum', 'dyslexia', 'dyslexic', 'dyscalculia',
            'learning disability', 'learning difference', 'cant focus',
            'cant concentrate', 'attention deficit', 'hyperfocus',
            'executive dysfunction', 'sensory overload', 'overstimulated',
            'understimulated', 'masking', 'unmasking', 'burnout from masking',
            'social cues', 'dont understand social cues', 'meltdown',
            'shutdown', 'stimming', 'special interest', 'rejection sensitive',
            'time blind', 'time blindness', 'forget everything',
            'brain fog', 'scattered', 'disorganized', 'late to everything',
            'everyone thinks im lazy', 'not lazy just struggling',
            'diagnosed late', 'late diagnosis', 'undiagnosed'
        ],

    }

    # Theme-specific single-keyword overrides (high-signal keywords that alone confirm a theme)
    high_signal_keywords = {
        'Work Stress': ['workload', 'overworked', 'hr', 'overtime', 'burnout', 'resignation'],
        'Academic Stress': ['exam', 'assignment', 'semester', 'homework'],
        'Loneliness': ['lonely', 'isolated', 'disconnected'],
        'Financial Stress': ['debt', 'broke', 'loan'],
        'Sleep & Fatigue': ['insomnia', 'exhausted', 'fatigue'],
        # ── NEW high-signal keywords ──
        'Sibling Conflict': ['brother', 'sister', 'sibling'],
        'Career-Family Tension': ['career choice', 'wants me to become', 'want to pursue', 'engineer'],
        'Family Financial Pressure': ['earning member', 'financial condition', 'sole breadwinner', 'only earning', 'breadwinner', 'earning', 'financial situation', 'single income'],
        'Loss of Autonomy': ['have to do whatever', 'no choice', 'follow his command', 'controlled', 'powerless', 'cant decide'],
        'Family Obligation & Guilt': ['feel guilty', 'obligated', 'feel like a burden', 'duty'],
        'Parental Pressure': ['proud', 'proud of me', 'disappoint', 'expectations', 'make them proud', 'let them down', 'family members'],
        'Social Pressure': ['judged', 'embarrassed', 'people think', 'comparison'],
        'Imposter Syndrome': ['imposter', 'impostor', 'fraud', 'theyll find out', 'faking it'],
        'Perfectionism': ['perfectionism', 'perfectionist', 'flawless', 'zero mistakes', 'my own worst critic'],
        'Overthinking': ['ruminating', 'rumination', 'cant stop thinking', 'spiraling', 'replaying', 'mind wont stop'],
        'Emotional Numbness': ['numb', 'feel nothing', 'empty inside', 'dissociating', 'cant feel anything', 'emotionally dead'],
        'Toxic Relationships': ['gaslighting', 'narcissist', 'manipulative', 'toxic relationship', 'emotional abuse', 'trauma bond'],
        'Rejection & Abandonment': ['rejected', 'abandoned', 'everyone leaves', 'fear of rejection', 'push people away'],
        'People-Pleasing': ['people pleaser', 'cant say no', 'taken advantage of', 'no boundaries', 'need approval'],
        'Procrastination & Avoidance': ['procrastinate', 'procrastinating', 'avoidance', 'cant start', 'analysis paralysis'],
        'Existential Distress': ['existential', 'whats the point', 'meaningless', 'no purpose', 'identity crisis', 'who am i'],
        'Social Media Impact': ['social media', 'doom scrolling', 'fomo', 'phone addiction', 'screen time', 'gaming addiction'],
        'Homesickness & Displacement': ['homesick', 'miss home', 'far from home', 'new city', 'culture shock', 'dont belong here'],
        'Caregiver Fatigue': ['caregiver', 'sick parent', 'compassion fatigue', 'caregiver burnout', 'taking care of'],
        'Marriage & In-Law Stress': ['in laws', 'mother in law', 'marriage pressure', 'arrange marriage', 'divorce', 'dowry'],
        'Neurodivergence': ['adhd', 'autism', 'neurodivergent', 'sensory overload', 'executive dysfunction', 'dyslexia', 'cant focus'],
    }

    for theme, keywords in theme_keywords.items():
        matches = sum(1 for kw in keywords if kw in all_text)

        # A single high-signal keyword is enough to flag a theme
        high_signal_match = any(kw in all_text for kw in high_signal_keywords.get(theme, []))

        if matches >= 2 or high_signal_match:
            themes.append({
                'name': theme,
                'relevance': max(matches, 1),
                'percentage': round((max(matches, 1) / len(keywords)) * 100)
            })
    
    # Sort by relevance
    themes.sort(key=lambda x: x['relevance'], reverse=True)
    return themes[:5]  # Return top 5 themes (was 3 — allow more granularity)


def generate_session_insights(messages, emotions, themes):
    """Generate insights based on actual conversation content.
    
    ENHANCED: Now generates an insight for EVERY detected theme,
    so multi-issue sessions get comprehensive coverage.
    """
    insights = []
    
    # Theme-based insights — iterate ALL themes, not just primary
    insight_templates = {
        'Academic Stress': {
            'type': 'pressure',
            'title': 'Academic Pressure',
            'message': 'You\'re experiencing significant stress related to academic performance and exams. This is a common challenge, and addressing it is important for your wellbeing.'
        },
        'Parental Pressure': {
            'type': 'relationships',
            'title': 'Family Expectations',
            'message': 'You\'re feeling pressure to meet family expectations and gain their approval. Remember that your worth isn\'t determined by meeting others\' expectations.'
        },
        'Performance Anxiety': {
            'type': 'anxiety',
            'title': 'Fear of Failure',
            'message': 'Past experiences are creating anxiety about future performance. It\'s important to separate your self-worth from your performance.'
        },
        'Self-Worth': {
            'type': 'self-esteem',
            'title': 'Self-Worth Concerns',
            'message': 'You\'re experiencing challenges with self-worth and self-acceptance. Building self-compassion is an important journey.'
        },
        'Work Stress': {
            'type': 'pressure',
            'title': 'Occupational Stress',
            'message': 'Work-related stress is impacting your wellbeing. Setting healthy boundaries is essential for long-term health.'
        },
        'Relationship Issues': {
            'type': 'relationships',
            'title': 'Relationship Challenges',
            'message': 'You\'re navigating difficulties in your relationships. Connection quality significantly affects overall wellbeing.'
        },
        'Financial Stress': {
            'type': 'practical',
            'title': 'Financial Concerns',
            'message': 'Financial stress is weighing on you. This is a common stressor that can impact mental health significantly.'
        },
        'Social Pressure': {
            'type': 'social',
            'title': 'Social Expectations',
            'message': 'You\'re feeling pressure from social expectations or peer comparison. Remember that everyone\'s journey is different.'
        },
        'Loneliness': {
            'type': 'emotional',
            'title': 'Feelings of Isolation',
            'message': 'You\'re experiencing loneliness and feelings of isolation. Connection is essential for wellbeing.'
        },
        # ── Granular theme insights ──
        'Sibling Conflict': {
            'type': 'relationships',
            'title': 'Sibling Relationship Tension',
            'message': 'You\'re navigating conflict with a sibling. Family relationships carry deep emotional weight, and disagreements with siblings can feel particularly painful because of the history and closeness you share.'
        },
        'Career-Family Tension': {
            'type': 'pressure',
            'title': 'Career Path Conflict',
            'message': 'You\'re facing tension between your own career aspirations and what your family wants for you. This is a significant source of stress — your dreams and passions matter, even when they differ from others\' expectations.'
        },
        'Family Financial Pressure': {
            'type': 'practical',
            'title': 'Family Financial Strain',
            'message': 'Your family\'s financial situation is adding pressure to your decisions. Economic stress within the family can make career and life choices feel constrained, and that burden is real and valid.'
        },
        'Loss of Autonomy': {
            'type': 'concern',
            'title': 'Autonomy & Decision-Making',
            'message': 'You\'re expressing feelings of having limited control over your own life decisions. A sense of autonomy is a core psychological need — feeling unable to make choices for yourself can be deeply distressing.'
        },
        'Family Obligation & Guilt': {
            'type': 'emotional',
            'title': 'Obligation & Emotional Burden',
            'message': 'You\'re carrying a heavy sense of duty and obligation toward your family. While loyalty is admirable, it\'s important to recognize when obligation becomes a source of guilt that weighs you down.'
        },
        'Imposter Syndrome': {
            'type': 'self-esteem',
            'title': 'Imposter Syndrome',
            'message': 'You\'re experiencing feelings of being a fraud or not deserving your achievements. This is extremely common — studies show over 70% of people experience this. Your accomplishments are real and earned.'
        },
        'Perfectionism': {
            'type': 'pressure',
            'title': 'Perfectionism Patterns',
            'message': 'You\'re holding yourself to unrealistically high standards. Perfectionism often masquerades as motivation but actually increases anxiety and reduces productivity. "Good enough" is not failure.'
        },
        'Overthinking': {
            'type': 'anxiety',
            'title': 'Overthinking & Rumination',
            'message': 'You\'re caught in a cycle of overthinking and mental replay. This pattern is exhausting and rarely leads to solutions. Learning to interrupt the loop is a skill you can build.'
        },
        'Emotional Numbness': {
            'type': 'concern',
            'title': 'Emotional Numbness',
            'message': 'You\'re describing emotional shutdown or numbness. This is often the mind\'s protective response to overwhelming feelings. While it reduces pain, it also blocks joy. Gentle reconnection with emotions is important.'
        },
        'Toxic Relationships': {
            'type': 'relationships',
            'title': 'Toxic Relationship Dynamics',
            'message': 'You\'re navigating a relationship with manipulative or toxic dynamics. Recognizing these patterns is the first and most important step. You deserve relationships that feel safe.'
        },
        'Rejection & Abandonment': {
            'type': 'emotional',
            'title': 'Rejection Sensitivity',
            'message': 'You\'re experiencing intense fear of rejection or abandonment. These feelings often have roots in past experiences and can be worked through with awareness and support.'
        },
        'People-Pleasing': {
            'type': 'concern',
            'title': 'People-Pleasing Patterns',
            'message': 'You\'re prioritizing others\' needs at the expense of your own. Setting boundaries is not selfish — it\'s essential for sustainable relationships and your own wellbeing.'
        },
        'Procrastination & Avoidance': {
            'type': 'practical',
            'title': 'Avoidance Cycle',
            'message': 'You\'re stuck in a procrastination-guilt cycle. This often comes from perfectionism or fear of failure, not laziness. Small, imperfect starts break the pattern.'
        },
        'Existential Distress': {
            'type': 'emotional',
            'title': 'Existential Questions',
            'message': 'You\'re grappling with deep questions about meaning and purpose. This is a sign of depth and introspection, not weakness. These questions, while uncomfortable, often lead to growth.'
        },
        'Social Media Impact': {
            'type': 'practical',
            'title': 'Digital Wellness',
            'message': 'Social media is affecting how you see yourself and your life. Remember: you\'re comparing your behind-the-scenes to everyone else\'s highlight reel. Digital boundaries can help.'
        },
        'Homesickness & Displacement': {
            'type': 'emotional',
            'title': 'Homesickness & Adjustment',
            'message': 'You\'re experiencing the pain of being away from home and familiar surroundings. This grief for your old life is valid. Building small routines and connections in your new environment helps.'
        },
        'Caregiver Fatigue': {
            'type': 'concern',
            'title': 'Caregiver Burnout',
            'message': 'You\'re carrying the weight of caring for someone else, and it\'s taking a toll. Caregiver burnout is real and serious. You cannot pour from an empty cup — your needs matter too.'
        },
        'Marriage & In-Law Stress': {
            'type': 'relationships',
            'title': 'Marriage & Family Dynamics',
            'message': 'Marriage-related pressures or in-law dynamics are causing significant stress. Navigating family expectations while maintaining your own identity and boundaries is challenging but essential.'
        },
        'Neurodivergence': {
            'type': 'concern',
            'title': 'Neurodivergent Challenges',
            'message': 'You\'re navigating the unique challenges that come with neurodivergence. The world is designed for neurotypical brains, and the effort you put into daily functioning is often invisible to others. Your struggles are valid.'
        },
    }
    
    # ── ENHANCED: Add insight for EVERY detected theme ──
    if themes:
        added_types = set()
        for theme in themes:
            theme_name = theme['name']
            if theme_name in insight_templates:
                template = insight_templates[theme_name]
                # Avoid duplicate insights of the exact same title
                if template['title'] not in added_types:
                    insights.append(template)
                    added_types.add(template['title'])
    
    # Emotion-based insights (only add if emotions aren't already covered by themes)
    if emotions and len(emotions) > 0:
        top_emotion = emotions[0]['name']
        intensity = 'elevated' if emotions[0]['count'] >= 3 else 'present'
        
        # Only add emotion insight if it brings NEW info not already in theme insights
        existing_titles = {ins.get('title', '') for ins in insights}
        
        if top_emotion in ['Stress', 'Anxiety'] and f'{top_emotion} Detection' not in existing_titles:
            insights.append({
                'type': 'emotion_detection',
                'title': f'{top_emotion} Detection',
                'message': f'Your messages indicate {intensity} {top_emotion.lower()}. Recognizing these feelings is the first step toward addressing them.'
            })
        elif top_emotion in ['Sadness', 'Hopelessness'] and 'Low Mood Indicators' not in existing_titles:
            insights.append({
                'type': 'emotion_detection',
                'title': 'Low Mood Indicators',
                'message': f'You\'re expressing feelings of {top_emotion.lower()}. These feelings are valid and important to acknowledge.'
            })
        elif top_emotion in ['Guilt', 'Frustration', 'Powerlessness', 'Conflict', 'Pressure']:
            emotion_insight_title = f'{top_emotion} Detected'
            if emotion_insight_title not in existing_titles:
                emotion_messages = {
                    'Guilt': 'You\'re carrying feelings of guilt. It\'s important to examine whether this guilt is proportional and to practice self-compassion.',
                    'Frustration': 'You\'re expressing significant frustration. Identifying what you can and cannot control can help channel this energy constructively.',
                    'Powerlessness': 'You\'re feeling a sense of powerlessness. Reclaiming small choices in your daily life can help rebuild your sense of agency.',
                    'Conflict': 'Interpersonal conflict is weighing on you. Understanding both perspectives and communicating your needs can help resolve tensions.',
                    'Pressure': 'You\'re under significant pressure from expectations. Remember that your worth is not defined by meeting every expectation placed on you.'
                }
                insights.append({
                    'type': 'emotion_detection',
                    'title': emotion_insight_title,
                    'message': emotion_messages.get(top_emotion, f'You\'re experiencing {top_emotion.lower()}. Acknowledging these feelings is an important step.')
                })
    
    # Add self-reflection insight if user engaged meaningfully
    if len(messages) >= 3:
        insights.append({
            'type': 'positive',
            'title': 'Self-Reflection',
            'message': 'You engaged in meaningful self-reflection today. Taking time to process your thoughts and feelings is valuable.'
        })
    
    # Ensure at least one insight
    if not insights:
        insights.append({
            'type': 'general',
            'title': 'Self-Care',
            'message': 'Taking time for your mental health is an important act of self-care.'
        })
    
    # ── ENHANCED: Dynamic cap — at least 1 per theme + 2 extras (emotion + self-reflection)
    max_insights = max(5, len(themes) + 2) if themes else 5
    return insights[:max_insights]


def generate_contextual_recommendations(themes, emotions):
    """Generate recommendations based on detected themes and emotions"""
    recommendations = []
    
    # Theme-specific recommendations
    if themes:
        # ── ENHANCED: OLD code only used themes[0] — now loops ALL themes ──
        
        theme_recommendations = {
            'Academic Stress': [
                {
                    'priority': 'ONGOING PRIORITY',
                    'category': 'STUDY TECHNIQUES',
                    'action': 'Break study material into smaller, manageable chunks',
                    'details': 'Use the Pomodoro Technique: 25 minutes of focused study followed by 5-minute breaks. This prevents burnout and improves retention.',
                    'duration': 'Time: 25-minute study sessions'
                },
                {
                    'priority': 'MEDIUM PRIORITY',
                    'category': 'STRESS MANAGEMENT',
                    'action': 'Practice exam-specific relaxation techniques',
                    'details': 'Before studying or during breaks, take 5 deep breaths. Try progressive muscle relaxation. Visualize successful exam completion.',
                    'duration': 'Time: 5-10 minutes daily'
                }
            ],
            'Parental Pressure': [
                {
                    'priority': 'ONGOING PRIORITY',
                    'category': 'SELF-VALIDATION',
                    'action': 'Separate your self-worth from external validation',
                    'details': 'Journal about your own goals and values separate from family expectations. Identify what YOU want, not what others want for you.',
                    'duration': 'Time: 10-15 minutes daily'
                },
                {
                    'priority': 'MEDIUM PRIORITY',
                    'category': 'COMMUNICATION',
                    'action': 'Consider having an open conversation with family',
                    'details': 'When ready, express your feelings and needs using "I" statements. Example: "I feel pressured when..." rather than "You make me feel..."',
                    'duration': 'When you feel ready'
                }
            ],
            'Performance Anxiety': [
                {
                    'priority': 'ONGOING PRIORITY',
                    'category': 'COGNITIVE REFRAMING',
                    'action': 'Challenge perfectionist thinking patterns',
                    'details': 'When you catch yourself thinking "I must be perfect," replace it with "I will do my best, and that is enough."',
                    'duration': 'Daily practice'
                },
                {
                    'priority': 'MEDIUM PRIORITY',
                    'category': 'MINDFULNESS',
                    'action': 'Ground yourself in the present moment',
                    'details': 'When anxiety about performance arises, use the 5-4-3-2-1 technique: name 5 things you see, 4 you can touch, 3 you hear, 2 you smell, 1 you taste.',
                    'duration': 'Time: 2-3 minutes as needed'
                }
            ],
            'Work Stress': [
                {
                    'priority': 'ONGOING PRIORITY',
                    'category': 'BOUNDARIES',
                    'action': 'Establish clear work-life boundaries',
                    'details': 'Set specific work hours and stick to them. Turn off work notifications after hours. Create a shutdown ritual at end of workday.',
                    'duration': 'Ongoing practice'
                },
                {
                    'priority': 'MEDIUM PRIORITY',
                    'category': 'TIME MANAGEMENT',
                    'action': 'Prioritize tasks using the Eisenhower Matrix',
                    'details': 'Categorize tasks as: Urgent & Important, Important but Not Urgent, Urgent but Not Important, Neither. Focus on Important tasks first.',
                    'duration': 'Time: 10 minutes daily planning'
                }
            ],
            'Relationship Issues': [
                {
                    'priority': 'ONGOING PRIORITY',
                    'category': 'COMMUNICATION',
                    'action': 'Practice active listening and empathy',
                    'details': 'Focus on understanding before being understood. Validate others\' feelings even if you disagree with their perspective.',
                    'duration': 'During conversations'
                },
                {
                    'priority': 'MEDIUM PRIORITY',
                    'category': 'SELF-REFLECTION',
                    'action': 'Identify your relationship needs and boundaries',
                    'details': 'Journal about what you need to feel secure and valued in relationships. Communicate these needs clearly and kindly.',
                    'duration': 'Time: 15-20 minutes weekly'
                }
            ],
            'Financial Stress': [
                {
                    'priority': 'ONGOING PRIORITY',
                    'category': 'PRACTICAL STEPS',
                    'action': 'Create a simple budget and tracking system',
                    'details': 'Track expenses for one week to understand spending patterns. Identify areas to reduce spending. Consider free budgeting apps.',
                    'duration': 'Ongoing tracking'
                },
                {
                    'priority': 'MEDIUM PRIORITY',
                    'category': 'STRESS REDUCTION',
                    'action': 'Separate self-worth from financial status',
                    'details': 'Financial difficulty is a situation, not a reflection of your value. Focus on actions you can control today.',
                    'duration': 'Daily affirmation'
                }
            ],
            'Self-Worth': [
                {
                    'priority': 'ONGOING PRIORITY',
                    'category': 'SELF-COMPASSION',
                    'action': 'Practice self-compassion exercises',
                    'details': 'Treat yourself with the same kindness you\'d show a good friend. Write yourself a compassionate letter acknowledging your struggles.',
                    'duration': 'Time: 10-15 minutes, 2-3x weekly'
                },
                {
                    'priority': 'MEDIUM PRIORITY',
                    'category': 'STRENGTHS FOCUS',
                    'action': 'Identify and celebrate your strengths',
                    'details': 'List 5 things you\'re good at or proud of. Update this list weekly. Reflect on times you\'ve shown these strengths.',
                    'duration': 'Time: 10 minutes weekly'
                }
            ],
            'Loneliness': [
                {
                    'priority': 'ONGOING PRIORITY',
                    'category': 'CONNECTION',
                    'action': 'Take small steps toward social connection',
                    'details': 'Start small: message a friend, join an online community, attend one social activity. Connection builds gradually.',
                    'duration': 'One small action daily'
                },
                {
                    'priority': 'MEDIUM PRIORITY',
                    'category': 'SELF-RELATIONSHIP',
                    'action': 'Develop a positive relationship with yourself',
                    'details': 'Spend time on activities you enjoy alone. Practice self-compassion. Being comfortable alone is different from being lonely.',
                    'duration': 'Time: 20-30 minutes daily'
                }
            ],
            # ── NEW: Specific recommendations for granular themes ──
            'Sibling Conflict': [
                {
                    'priority': 'ONGOING PRIORITY',
                    'category': 'COMMUNICATION',
                    'action': 'Practice calm, assertive communication with your sibling',
                    'details': 'Use "I feel..." statements instead of "You always...". Choose a calm moment to express your perspective — not during heated arguments. Example: "I feel hurt when my choices aren\'t considered."',
                    'duration': 'When you feel ready'
                },
                {
                    'priority': 'MEDIUM PRIORITY',
                    'category': 'BOUNDARY SETTING',
                    'action': 'Identify and communicate your personal boundaries',
                    'details': 'Write down what behaviors feel acceptable and unacceptable. Boundaries aren\'t selfish — they protect the relationship long-term. Start with one small boundary and practice holding it.',
                    'duration': 'Time: 15 minutes to reflect, ongoing to practice'
                }
            ],
            'Career-Family Tension': [
                {
                    'priority': 'HIGH PRIORITY',
                    'category': 'SELF-CLARITY',
                    'action': 'Research and document your career aspirations with concrete facts',
                    'details': 'Write down WHY you want your chosen path: job prospects, earning potential, personal fulfillment, skills alignment. Having concrete information can help family members understand your perspective and take your choice seriously.',
                    'duration': 'Time: 30-60 minutes research + writing'
                },
                {
                    'priority': 'ONGOING PRIORITY',
                    'category': 'FAMILY DIALOGUE',
                    'action': 'Prepare for a structured career conversation with your family',
                    'details': 'Choose a calm time (not during conflict). Present your research. Acknowledge their concerns genuinely. Ask: "Can we explore this together?" Showing respect for their view while standing firm on yours builds bridges.',
                    'duration': 'When you feel prepared'
                },
                {
                    'priority': 'MEDIUM PRIORITY',
                    'category': 'MENTORSHIP',
                    'action': 'Seek guidance from a mentor or career counselor',
                    'details': 'Connect with someone working in your desired field. A mentor\'s real-world perspective can validate your choice and provide practical advice. Many colleges offer free career counseling services.',
                    'duration': 'Time: Schedule one conversation this week'
                }
            ],
            'Family Financial Pressure': [
                {
                    'priority': 'ONGOING PRIORITY',
                    'category': 'EMOTIONAL BOUNDARIES',
                    'action': 'Separate financial circumstances from your self-worth',
                    'details': 'Your family\'s financial situation is not your fault and does not define your value. Journal about the difference between "I want to help my family" (healthy) vs. "I must sacrifice everything" (harmful).',
                    'duration': 'Time: 10-15 minutes daily reflection'
                },
                {
                    'priority': 'MEDIUM PRIORITY',
                    'category': 'PRACTICAL PLANNING',
                    'action': 'Explore how your preferred career can also provide financial stability',
                    'details': 'Research earning potential, internship opportunities, and scholarship options in your chosen field. Financial stability and passion are not mutually exclusive — prepare a realistic plan to share with family.',
                    'duration': 'Time: 30 minutes research'
                }
            ],
            'Loss of Autonomy': [
                {
                    'priority': 'HIGH PRIORITY',
                    'category': 'SELF-ADVOCACY',
                    'action': 'Start reclaiming small decisions in your daily life',
                    'details': 'Autonomy builds gradually. Start with low-stakes choices: what you eat, how you spend your free time, what you read. Each small decision you make for yourself reinforces your sense of agency.',
                    'duration': 'Daily — start with one small choice per day'
                },
                {
                    'priority': 'ONGOING PRIORITY',
                    'category': 'ASSERTIVENESS',
                    'action': 'Practice expressing your needs respectfully but firmly',
                    'details': 'Use the "Broken Record" technique: calmly repeat your position without aggression. "I understand your concern, and I\'ve thought about this carefully. This is what I believe is right for me." You don\'t need permission to have your own goals.',
                    'duration': 'Practice in low-pressure situations first'
                }
            ],
            'Family Obligation & Guilt': [
                {
                    'priority': 'ONGOING PRIORITY',
                    'category': 'GUILT MANAGEMENT',
                    'action': 'Challenge guilt-based thinking patterns',
                    'details': 'When guilt arises, ask: "Is this guilt proportional to what I\'ve actually done?" Wanting your own life is not betrayal. Caring for yourself enables you to support others sustainably — self-sacrifice that leads to resentment helps no one.',
                    'duration': 'Time: 10 minutes reflection when guilt arises'
                },
                {
                    'priority': 'MEDIUM PRIORITY',
                    'category': 'REFRAMING',
                    'action': 'Reframe obligation as contribution rather than sacrifice',
                    'details': 'Instead of "I owe them everything," try: "I can contribute to my family AND build my own life." List ways you already contribute. Recognize that pursuing your goals can ultimately benefit your family too.',
                    'duration': 'Time: 15 minutes journaling'
                }
            ],
            'Imposter Syndrome': [
                {
                    'priority': 'ONGOING PRIORITY',
                    'category': 'EVIDENCE TRACKING',
                    'action': 'Keep an achievement log to counter imposter feelings',
                    'details': 'Write down one thing you did well each day. When imposter thoughts come, review this list. Evidence breaks the "I\'m a fraud" narrative.',
                    'duration': 'Time: 5 minutes daily'
                }
            ],
            'Perfectionism': [
                {
                    'priority': 'ONGOING PRIORITY',
                    'category': 'STANDARDS ADJUSTMENT',
                    'action': 'Practice the "good enough" principle deliberately',
                    'details': 'Choose one task daily and intentionally submit it at 80% instead of 100%. Notice that the outcome is usually fine. Perfectionism costs more than it gives.',
                    'duration': 'Daily practice'
                }
            ],
            'Overthinking': [
                {
                    'priority': 'ONGOING PRIORITY',
                    'category': 'THOUGHT INTERRUPTION',
                    'action': 'Set a "worry window" — a specific time to think, then move on',
                    'details': 'Give yourself 15 minutes to think about the issue fully. After the timer, do a physical task (walk, stretch, clean). The brain needs an exit ramp from loops.',
                    'duration': 'Time: 15-minute worry window, then redirect'
                }
            ],
            'Emotional Numbness': [
                {
                    'priority': 'ONGOING PRIORITY',
                    'category': 'EMOTIONAL RECONNECTION',
                    'action': 'Gently practice feeling through small sensory experiences',
                    'details': 'Hold something warm, listen to music you used to love, look at old photos. Don\'t force emotions — just create space for them. Numbness often lifts gradually, not all at once.',
                    'duration': 'Time: 10 minutes daily'
                }
            ],
            'Toxic Relationships': [
                {
                    'priority': 'HIGH PRIORITY',
                    'category': 'SAFETY & BOUNDARIES',
                    'action': 'Identify and document specific toxic behaviors',
                    'details': 'Write down specific incidents when you felt manipulated, gaslit, or controlled. This creates clarity when the relationship makes you doubt your own perception.',
                    'duration': 'Ongoing documentation'
                }
            ],
            'Rejection & Abandonment': [
                {
                    'priority': 'ONGOING PRIORITY',
                    'category': 'SELF-WORTH BUILDING',
                    'action': 'Build your own sense of security independent of others',
                    'details': 'Practice the affirmation: "I am whole on my own." Identify relationships where you ARE valued. One rejection does not define your worth.',
                    'duration': 'Daily reflection'
                }
            ],
            'People-Pleasing': [
                {
                    'priority': 'ONGOING PRIORITY',
                    'category': 'BOUNDARY PRACTICE',
                    'action': 'Practice saying no to one small request this week',
                    'details': 'Start tiny: decline a social invite you don\'t want, say "let me think about it" instead of instant yes. Notice that people respect boundaries more than you expect.',
                    'duration': 'One "no" per week, then increase'
                }
            ],
            'Procrastination & Avoidance': [
                {
                    'priority': 'ONGOING PRIORITY',
                    'category': 'MICRO-STARTS',
                    'action': 'Use the 2-minute rule to break avoidance',
                    'details': 'Commit to working on the avoided task for just 2 minutes. Starting is the hardest part. Often you\'ll continue once the resistance breaks.',
                    'duration': 'Time: 2 minutes to start, then reassess'
                }
            ],
            'Existential Distress': [
                {
                    'priority': 'ONGOING PRIORITY',
                    'category': 'MEANING-MAKING',
                    'action': 'Explore values through small experiments rather than big answers',
                    'details': 'Try one new activity or volunteer opportunity this week. Meaning is found through experience, not thinking. Ask: "What made me feel alive today?"',
                    'duration': 'One new experience weekly'
                }
            ],
            'Social Media Impact': [
                {
                    'priority': 'ONGOING PRIORITY',
                    'category': 'DIGITAL BOUNDARIES',
                    'action': 'Set specific screen-free times and notice how you feel',
                    'details': 'No phone for the first 30 minutes after waking and last 30 before sleeping. Unfollow accounts that trigger comparison. Follow ones that make you feel good.',
                    'duration': 'Daily practice'
                }
            ],
            'Homesickness & Displacement': [
                {
                    'priority': 'ONGOING PRIORITY',
                    'category': 'ROOTEDNESS',
                    'action': 'Create one small routine that feels like "home" in your new place',
                    'details': 'Cook a familiar recipe, call someone from home weekly, find a local spot that feels comfortable. Building anchors helps the new place feel less foreign.',
                    'duration': 'One anchor activity daily'
                }
            ],
            'Caregiver Fatigue': [
                {
                    'priority': 'HIGH PRIORITY',
                    'category': 'SELF-CARE FOR CAREGIVERS',
                    'action': 'Schedule non-negotiable rest for yourself each week',
                    'details': 'Ask someone to take over for even 2 hours. Use that time ONLY for rest or joy — not errands. You cannot care for others if you collapse first.',
                    'duration': 'Minimum 2 hours per week of protected time'
                }
            ],
            'Marriage & In-Law Stress': [
                {
                    'priority': 'ONGOING PRIORITY',
                    'category': 'BOUNDARY NAVIGATION',
                    'action': 'Identify which expectations are yours vs. imposed on you',
                    'details': 'Write two lists: "What I want from my marriage" and "What others expect from my marriage." Where they conflict is where your boundaries need work.',
                    'duration': 'Time: 15 minutes journaling'
                }
            ],
            'Neurodivergence': [
                {
                    'priority': 'ONGOING PRIORITY',
                    'category': 'ACCOMMODATION STRATEGIES',
                    'action': 'Design your environment for how YOUR brain works',
                    'details': 'Instead of forcing yourself to work like neurotypical people, adapt: use timers, body doubling, written lists, noise-canceling headphones. Work WITH your brain, not against it.',
                    'duration': 'Ongoing — experiment and adjust'
                }
            ],

        }
        
        # ── ENHANCED: Loop ALL detected themes, pick the TOP recommendation from each ──
        added_categories = set()
        for theme in themes:
            theme_name = theme['name']
            if theme_name in theme_recommendations:
                recs_for_theme = theme_recommendations[theme_name]
                for rec in recs_for_theme:
                    # Avoid duplicate categories (e.g. two themes both suggesting "COMMUNICATION")
                    if rec['category'] not in added_categories:
                        recommendations.append(rec)
                        added_categories.add(rec['category'])
                        break  # Only take the TOP recommendation per theme
    
    # Emotion-specific recommendations (add if no theme covered this emotion)
    if emotions:
        top_emotion = emotions[0]['name']
        
        emotion_recommendations = {
            'Stress': {
                'priority': 'ONGOING PRIORITY',
                'category': 'STRESS MANAGEMENT',
                'action': 'Practice daily stress-reduction techniques',
                'details': 'Try: deep breathing (4-7-8 technique), progressive muscle relaxation, or a brief mindfulness meditation.',
                'duration': 'Time: 5-10 minutes, 2x daily'
            },
            'Anxiety': {
                'priority': 'ONGOING PRIORITY',
                'category': 'ANXIETY MANAGEMENT',
                'action': 'Ground yourself when anxiety arises',
                'details': 'Use grounding techniques: deep breathing, 5-4-3-2-1 sensory exercise, or progressive muscle relaxation.',
                'duration': 'Time: 5 minutes as needed'
            },
            'Sadness': {
                'priority': 'ONGOING PRIORITY',
                'category': 'MOOD SUPPORT',
                'action': 'Engage in mood-boosting activities',
                'details': 'Even small actions help: go outside for 10 minutes, listen to uplifting music, call a friend, or do gentle exercise.',
                'duration': 'Time: 15-20 minutes daily'
            },
            # ── NEW: Recommendations for new emotion categories ──
            'Guilt': {
                'priority': 'MEDIUM PRIORITY',
                'category': 'SELF-COMPASSION',
                'action': 'Practice self-compassion when guilt arises',
                'details': 'Ask yourself: "Would I judge a friend this harshly for the same thing?" Write a compassionate letter to yourself acknowledging that setbacks are human and do not define your worth.',
                'duration': 'Time: 10 minutes when guilt surfaces'
            },
            'Frustration': {
                'priority': 'MEDIUM PRIORITY',
                'category': 'EMOTIONAL REGULATION',
                'action': 'Channel frustration into constructive action',
                'details': 'When frustrated, pause and breathe before reacting. Write down what you CAN control vs. what you cannot. Focus your energy on actionable steps.',
                'duration': 'Time: 5-10 minutes as needed'
            },
            'Powerlessness': {
                'priority': 'HIGH PRIORITY',
                'category': 'AGENCY BUILDING',
                'action': 'Reclaim small daily decisions to rebuild your sense of control',
                'details': 'Start with micro-choices: what to eat, when to study, how to spend free time. Each decision you make for yourself builds your confidence and autonomy.',
                'duration': 'Daily — one intentional choice at a time'
            },
            'Conflict': {
                'priority': 'MEDIUM PRIORITY',
                'category': 'CONFLICT RESOLUTION',
                'action': 'Practice calm communication after disagreements',
                'details': 'Wait until emotions cool before addressing the issue. Use "I feel X when Y happens" format. Listen actively to the other person\'s perspective before responding.',
                'duration': 'When you feel ready after a conflict'
            },
            'Pressure': {
                'priority': 'MEDIUM PRIORITY',
                'category': 'EXPECTATION MANAGEMENT',
                'action': 'Distinguish between helpful motivation and harmful pressure',
                'details': 'Write down whose expectations you\'re carrying. Identify which expectations are realistic and which are not. Give yourself permission to set boundaries.',
                'duration': 'Time: 15 minutes weekly reflection'
            }
        }
        
        # Only add emotion rec if the category isn't already covered by theme recs
        existing_categories = {rec.get('category', '') for rec in recommendations}
        if top_emotion in emotion_recommendations:
            em_rec = emotion_recommendations[top_emotion]
            if em_rec['category'] not in existing_categories:
                recommendations.append(em_rec)
    
    # Always add journaling as a baseline recommendation
    existing_categories = {rec.get('category', '') for rec in recommendations}
    if 'JOURNALING' not in existing_categories:
        recommendations.append({
            'priority': 'ONGOING PRIORITY',
            'category': 'JOURNALING',
            'action': 'Continue journaling about your thoughts and feelings',
            'details': 'Regular reflection supports self-awareness and emotional processing. Write freely without judgment.',
            'duration': 'Time: 10-15 minutes daily'
        })
    
    # Add mindfulness if not already present
    if not any('mindfulness' in rec.get('category', '').lower() for rec in recommendations):
        recommendations.append({
            'priority': 'MEDIUM PRIORITY',
            'category': 'MINDFULNESS',
            'action': 'Practice mindfulness or meditation',
            'details': 'Helps reduce stress and improve focus. Try guided meditations using free apps like Headspace or Calm.',
            'duration': 'Time: 5-10 minutes daily'
        })
    
    # ── ENHANCED: Dynamic cap — at least 1 per theme + baselines, cap at 8
    num_themes = len(themes) if themes else 0
    max_recs = max(4, num_themes + 2)
    return recommendations[:min(max_recs, 8)]


def calculate_session_mood(avg_sentiment, emotions):
    """Calculate overall session mood with emotion weighting"""
    
    # Base mood from sentiment score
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
    
    # Adjust for specific emotions
    if emotions and len(emotions) > 0:
        top_emotion = emotions[0]['name']
        emotion_count = emotions[0]['count']
        
        # Override neutral if strong emotions present
        if base_mood in ['neutral', 'slightly negative'] and top_emotion in ['Stress', 'Anxiety', 'Sadness']:
            if emotion_count >= 3:
                base_mood = top_emotion.lower()
            elif emotion_count >= 2:
                base_mood = f'concerned'
    
    return base_mood


def determine_mood_trend(sentiments):
    """Determine if mood improved, declined, or stayed stable during session"""
    if len(sentiments) < 3:
        return 'stable'
    
    # Compare first half vs second half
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


# ============================================================================
# ADVANCED SESSION ANALYSIS HELPERS (Therapist-Grade Report)
# ============================================================================

def analyze_sentiment_trajectory(messages, override_scores=None):
    """Analyze how sentiment evolves across the conversation — with sliding window context.
    
    If override_scores is provided (e.g., blended keyword+LLM scores from session-end),
    use those instead of re-computing keyword scores from scratch. This ensures the
    trajectory's opening/closing mood labels match the hybrid analysis.
    """
    if not messages:
        return {
            'points': [], 'pattern': 'insufficient_data',
            'opening_mood': 'unknown', 'closing_mood': 'unknown',
            'shift': 0, 'peak_negative': 0, 'peak_positive': 0
        }

    if override_scores and len(override_scores) == len(messages):
        # Use pre-computed blended scores (keyword + LLM)
        adjusted_scores = override_scores
        raw_scores = override_scores  # For raw_score field in trajectory points
    else:
        # Fallback: compute from scratch (used when called outside session-end)
        raw_scores = [analyze_mental_health_sentiment(msg['message']) for msg in messages]
        adjusted_scores = apply_sliding_window_sentiment(raw_scores, messages)
    
    trajectory = []
    for i, msg in enumerate(messages):
        score = adjusted_scores[i]
        if score > 0.1:
            label = 'positive'
        elif score < -0.1:
            label = 'negative'
        else:
            label = 'neutral'
        trajectory.append({
            'message_index': i + 1,
            'score': round(score, 3),
            'raw_score': round(raw_scores[i], 3),  # Include raw for comparison
            'label': label,
            'excerpt': msg['message'][:60] + ('...' if len(msg['message']) > 60 else '')
        })

    scores = [t['score'] for t in trajectory]
    opening = scores[0]
    closing = scores[-1]
    shift = round(closing - opening, 3)

    if len(trajectory) >= 3:
        if shift > 0.15:
            pattern = 'improving'
        elif shift < -0.15:
            pattern = 'declining'
        elif max(scores) - min(scores) > 0.4:
            pattern = 'volatile'
        else:
            pattern = 'stable'
    else:
        pattern = 'stable'

    return {
        'points': trajectory,
        'pattern': pattern,
        'opening_mood': trajectory[0]['label'],
        'closing_mood': trajectory[-1]['label'],
        'shift': shift,
        'peak_negative': round(min(scores), 3),
        'peak_positive': round(max(scores), 3)
    }


def detect_cognitive_patterns(all_text):
    """Detect cognitive distortions and maladaptive thinking patterns."""
    text_lower = all_text.lower()

    patterns_db = {
        'Catastrophizing': {
            'keywords': ['worst', 'terrible', 'awful', 'disaster', 'horrible', 'ruined', 'complete failure', 'everything is falling apart'],
            'description': 'Tendency to expect or dwell on worst-case outcomes, magnifying negative events.',
            'clinical_note': 'Client exhibits catastrophic thinking — negative outcomes are being magnified beyond realistic proportion.'
        },
        'All-or-Nothing Thinking': {
            'keywords': ['always', 'never', 'everyone', 'nobody', 'completely', 'totally', 'perfect', 'absolute failure', 'worthless', 'useless'],
            'description': 'Viewing situations in absolute, black-and-white terms with no middle ground.',
            'clinical_note': 'Dichotomous thinking patterns observed — rigid, binary framing of situations and self-evaluation.'
        },
        'Mind Reading': {
            'keywords': ['they think', 'people think', 'everyone thinks', 'they hate', "they don't care", 'they judge', 'what they must think'],
            'description': 'Assuming knowledge of others\' negative thoughts without evidence.',
            'clinical_note': 'Attribution of negative intent/thought to others observed without concrete evidence supporting it.'
        },
        'Emotional Reasoning': {
            'keywords': ['i feel like a failure', 'i feel worthless', 'i feel stupid', 'i feel like nobody cares', 'i feel hopeless', 'feel like i\'m nothing'],
            'description': 'Treating feelings as objective facts about reality.',
            'clinical_note': 'Emotions are being used as evidence for negative self-beliefs rather than as emotional states to be examined.'
        },
        'Should Statements': {
            'keywords': ['should', 'must', 'have to', 'ought to', 'need to be', 'supposed to', 'i have to be'],
            'description': 'Rigid internal rules that generate pressure, guilt, and self-criticism.',
            'clinical_note': 'Elevated use of prescriptive language ("should/must") indicating externally-imposed or perfectionist standards.'
        },
        'Personalization': {
            'keywords': ['my fault', 'because of me', 'i caused', 'i ruined', 'i made it worse', 'blame myself', 'i am to blame'],
            'description': 'Taking excessive personal responsibility for events outside one\'s control.',
            'clinical_note': 'Self-blame and personalization pattern — attributing external negative events to personal failure or inadequacy.'
        },
        'Overgeneralization': {
            'keywords': ['always like this', 'this always happens', 'nothing ever works', 'nothing ever gets better', 'things never change', 'it never works out'],
            'description': 'Drawing sweeping negative conclusions from isolated events.',
            'clinical_note': 'Overgeneralization from specific negative events to universal expectations of failure or hopelessness.'
        }
    }

    detected = []
    for name, info in patterns_db.items():
        count = sum(1 for kw in info['keywords'] if kw in text_lower)
        if count >= 1:
            detected.append({
                'pattern': name,
                'description': info['description'],
                'clinical_note': info['clinical_note'],
                'frequency': count,
                'severity': 'high' if count >= 3 else ('moderate' if count >= 2 else 'mild')
            })

    detected.sort(key=lambda x: x['frequency'], reverse=True)
    return detected[:4]


def generate_root_cause_analysis(themes, emotions, all_text, sentiment_trajectory):
    """Identify potential root causes driving the user's distress.
    
    ENHANCED: 
    - Added stressors for family dynamics, financial strain, public humiliation, sibling conflict
    - Always merges keyword-matched stressors with theme-derived root causes
    - Covers ALL detected themes, not just primary
    """
    text_lower = all_text.lower()
    root_causes = []

    stressor_map = {
        'Performance Pressure': {
            'keywords': ['fail', 'pass', 'grade', 'succeed', 'performance', 'expectation', 'standard', 'deadline', 'target', 'benchmark', 'exam', 'test', 'marks'],
            'description': 'Pressure to meet performance standards is a central driver of current distress.',
            'type': 'external_pressure'
        },
        'Self-Worth & Identity': {
            'keywords': ['worthless', 'useless', 'failure', 'not good enough', 'inadequate', 'hate myself', 'bad person', 'stupid', 'loser', 'my fault', 'blame myself'],
            'description': 'Core self-worth concerns are intensifying and driving negative emotional states.',
            'type': 'self_concept'
        },
        'Perceived Loss of Control': {
            'keywords': ["can't control", 'out of control', 'helpless', 'powerless', 'no choice', 'stuck', 'trapped', 'nothing i can do', 'forced', 'no say', 'controlled'],
            'description': 'Perceived lack of agency over circumstances is amplifying distress.',
            'type': 'autonomy'
        },
        'Interpersonal Conflict': {
            'keywords': ['argument', 'fight', 'disagree', 'conflict', 'tension', 'angry at', 'hurt by', 'betrayed', 'disappointed in', 'scolded', 'yelled', 'shouted'],
            'description': 'Unresolved interpersonal tensions are actively affecting emotional wellbeing.',
            'type': 'relationship'
        },
        'Unmet Core Needs': {
            'keywords': ['nobody listens', 'not heard', 'not understood', 'feel invisible', "don't matter", 'nobody cares', 'alone in this', 'no one cares', 'no one listens', 'no one understands', 'doesnt care about', 'dont care about me', 'efforts dont matter', 'all that matters is', 'only care about results', 'not valued', 'not appreciated', 'feel ignored', 'invisible to'],
            'description': 'Fundamental needs for validation, connection, or support appear chronically unmet.',
            'type': 'unmet_needs'
        },
        'Future Uncertainty': {
            'keywords': ['what if', 'what will happen', 'uncertain', 'worried about', 'scared of', "don't know what", 'fear of', 'future', 'what to do'],
            'description': 'Anxiety about future outcomes is a prominent driver of current emotional state.',
            'type': 'uncertainty'
        },
        'Cumulative Stress Overload': {
            'keywords': ['too much', 'overwhelmed', "can't handle", 'everything at once', 'piling up', 'breaking point', 'burnout', 'exhausted from'],
            'description': 'Multiple concurrent stressors are creating a compounding, overload effect.',
            'type': 'overload'
        },
        # ── NEW STRESSORS ──
        'Family Financial Strain': {
            'keywords': ['financial', 'earning member', 'earning', 'money', 'income', 'afford', 'debt', 'breadwinner', 'financial condition', 'not very good', 'poor', 'salary'],
            'description': 'Family economic instability is adding pressure to decisions and creating emotional burden.',
            'type': 'financial'
        },
        'Family / Sibling Dynamics': {
            'keywords': ['brother', 'sister', 'sibling', 'elder brother', 'older brother', 'scolded', 'in front of everyone', 'in front of', 'humiliated', 'embarrassed', 'public'],
            'description': 'Family relationship dynamics — particularly sibling conflict or power imbalance — are driving significant emotional distress.',
            'type': 'relationship'
        },
        'Public Humiliation / Shame': {
            'keywords': ['in front of everyone', 'in front of', 'embarrassed', 'humiliated', 'public', 'everyone saw', 'everyone there', 'ashamed', 'shame'],
            'description': 'Being criticized or shamed publicly is intensifying feelings of guilt and self-doubt.',
            'type': 'self_concept'
        },
        'Guilt & Self-Blame': {
            'keywords': ['my fault', 'guilty', 'blame myself', 'let them down', 'failed them', 'disappointed', 'ashamed', 'feel bad for', 'feel selfish', 'my failure means'],
            'description': 'Internalized guilt and self-blame are magnifying the emotional impact of external events.',
            'type': 'self_concept'
        },
        'Family Expectation Burden': {
            'keywords': ['proud', 'proud of me', 'make them proud', 'make them happy', 'family members', 'family would', 'happy for me', 'let my family', 'let them down', 'disappoint my family', 'disappoint my parents', 'expectations', 'approval', 'family honor'],
            'description': 'The desire for family approval and fear of disappointing loved ones is a significant source of emotional pressure.',
            'type': 'external_pressure'
        },
        'Imposter Syndrome': {
            'keywords': ['imposter', 'impostor', 'fraud', 'fake', 'theyll find out', 'got lucky', 'dont deserve', 'not qualified', 'fooling everyone', 'everyone is smarter'],
            'description': 'Persistent feelings of being a fraud are undermining confidence and creating chronic self-doubt.',
            'type': 'self_concept'
        },
        'Perfectionism Pressure': {
            'keywords': ['perfect', 'perfectionist', 'flawless', 'never satisfied', 'redo', 'self critical', 'not good enough for myself', 'one mistake', 'zero mistakes'],
            'description': 'Unrealistic self-imposed standards are creating a cycle of effort, dissatisfaction, and self-criticism.',
            'type': 'self_concept'
        },
        'Rumination / Overthinking': {
            'keywords': ['overthinking', 'cant stop thinking', 'replaying', 'ruminating', 'obsessing', 'spiraling', 'going in circles', 'stuck in my head', 'what if'],
            'description': 'Chronic mental replay and rumination are consuming emotional energy without reaching resolution.',
            'type': 'cognitive'
        },
        'Emotional Shutdown': {
            'keywords': ['numb', 'feel nothing', 'cant feel', 'empty inside', 'emotionally dead', 'detached', 'dissociated', 'dont care anymore', 'stopped caring'],
            'description': 'Emotional numbness suggests the nervous system has become overwhelmed and is in protective shutdown.',
            'type': 'affect_regulation'
        },
        'Toxic Relational Patterns': {
            'keywords': ['gaslighting', 'gaslit', 'manipulative', 'narcissist', 'controlling', 'emotional abuse', 'toxic relationship', 'trauma bond', 'codependent', 'love bombing'],
            'description': 'Exposure to toxic or manipulative relational dynamics is a significant driver of current distress.',
            'type': 'relationship'
        },
        'Rejection Wound': {
            'keywords': ['rejected', 'rejection', 'abandoned', 'abandonment', 'everyone leaves', 'not chosen', 'replaced', 'disposable', 'push people away', 'nobody stays'],
            'description': 'Deep fear of rejection or abandonment is driving anxiety, relationship vigilance, and self-protective withdrawal.',
            'type': 'attachment'
        },
        'Digital Overexposure': {
            'keywords': ['social media', 'doom scrolling', 'comparing online', 'instagram', 'screen time', 'phone addiction', 'fomo', 'everyone looks happy online'],
            'description': 'Excessive social media use is fueling negative self-comparison and emotional dysregulation.',
            'type': 'environmental'
        },
        'Caregiver Overload': {
            'keywords': ['caregiver', 'taking care of', 'sick parent', 'elderly parent', 'never get a break', 'watching them suffer', 'compassion fatigue', 'no help'],
            'description': 'Sustained caregiving demands without adequate support are causing emotional and physical depletion.',
            'type': 'overload'
        },
        'Marital / In-Law Pressure': {
            'keywords': ['in laws', 'mother in law', 'marriage pressure', 'arrange marriage', 'dowry', 'divorce', 'unhappy marriage', 'stuck in marriage', 'marital conflict'],
            'description': 'Marriage-related expectations or in-law dynamics are a significant source of distress.',
            'type': 'relationship'
        },
    }

    for cause_name, info in stressor_map.items():
        count = sum(1 for kw in info['keywords'] if kw in text_lower)
        if count >= 1:
            root_causes.append({
                'cause': cause_name,
                'description': info['description'],
                'type': info['type'],
                'strength': count,
                'severity': 'primary' if count >= 3 else ('secondary' if count >= 2 else 'contributing')
            })

    # ── ENHANCED: Always add theme-based root causes for ALL themes ──
    # (Previously this was a fallback that only triggered when `not root_causes`
    #  and only picked themes[0]. Now it ALWAYS runs and adds root causes for 
    #  every detected theme that isn't already covered by keyword matching.)
    if themes:
        fallback_map = {
            'Work Stress':        {'cause': 'Occupational Demands',   'description': 'Work-related demands are the primary reported source of distress.',          'type': 'occupational'},
            'Academic Stress':    {'cause': 'Academic Pressure',      'description': 'Academic performance expectations are the primary driver of distress.',       'type': 'performance'},
            'Relationship Issues':{'cause': 'Interpersonal Tension',  'description': 'Relationship difficulties are the central source of emotional distress.',     'type': 'relationship'},
            'Loneliness':         {'cause': 'Social Disconnection',   'description': 'Absence of meaningful social connection is the core driver of distress.',     'type': 'social'},
            'Financial Stress':   {'cause': 'Financial Insecurity',   'description': 'Financial concerns are generating significant ongoing psychological stress.',  'type': 'financial'},
            'Health Anxiety':     {'cause': 'Health-Related Worry',   'description': 'Health-related anxieties are contributing substantially to distress levels.',  'type': 'health'},
            'Sibling Conflict':          {'cause': 'Sibling Relationship Conflict',       'description': 'Conflict with a sibling is a primary source of interpersonal distress.',                               'type': 'relationship'},
            'Career-Family Tension':     {'cause': 'Career Path Disagreement',            'description': 'Tension between personal career aspirations and family expectations is driving significant stress.',      'type': 'autonomy'},
            'Family Financial Pressure': {'cause': 'Family Economic Instability',         'description': 'The family\'s financial instability is adding pressure to life decisions and emotional wellbeing.',       'type': 'financial'},
            'Loss of Autonomy':          {'cause': 'Perceived Loss of Self-Determination','description': 'Feeling unable to make independent life decisions is a core driver of distress.',                        'type': 'autonomy'},
            'Family Obligation & Guilt': {'cause': 'Obligation-Driven Guilt',             'description': 'A strong sense of familial duty and guilt is creating emotional burden and internal conflict.',           'type': 'self_concept'},
            'Performance Anxiety':       {'cause': 'Fear of Failure',                     'description': 'Anxiety about performance outcomes is intensifying stress and self-doubt.',                               'type': 'performance'},
            'Self-Worth':                {'cause': 'Self-Worth Crisis',                   'description': 'Deep-seated self-worth concerns are driving negative emotional patterns.',                                'type': 'self_concept'},
            'Parental Pressure':         {'cause': 'Parental Expectation Burden',         'description': 'Family expectations and parental pressure are a core source of emotional strain.',                        'type': 'external_pressure'},
            'Imposter Syndrome':           {'cause': 'Imposter Syndrome',              'description': 'Persistent self-doubt and feeling like a fraud despite evidence of competence.',                     'type': 'self_concept'},
            'Perfectionism':               {'cause': 'Maladaptive Perfectionism',      'description': 'Unrealistic internal standards are creating chronic stress and self-criticism.',                      'type': 'self_concept'},
            'Overthinking':                {'cause': 'Rumination Cycle',               'description': 'Chronic overthinking and mental replay are consuming cognitive and emotional resources.',              'type': 'cognitive'},
            'Emotional Numbness':          {'cause': 'Emotional Shutdown',             'description': 'Emotional numbness or dissociation indicates the mind is overwhelmed and has entered protective mode.','type': 'affect_regulation'},
            'Toxic Relationships':         {'cause': 'Toxic Relationship Dynamics',    'description': 'Exposure to manipulative or abusive relationship patterns is a primary driver of distress.',          'type': 'relationship'},
            'Rejection & Abandonment':     {'cause': 'Rejection/Abandonment Wound',   'description': 'Deep-seated fear of rejection or abandonment is shaping emotional responses and relationship behavior.','type': 'attachment'},
            'People-Pleasing':             {'cause': 'Boundary Deficit',              'description': 'Chronic people-pleasing and inability to set boundaries is causing emotional exhaustion.',              'type': 'self_concept'},
            'Procrastination & Avoidance': {'cause': 'Avoidance-Guilt Cycle',        'description': 'Procrastination driven by fear of failure is creating a self-reinforcing cycle of avoidance and guilt.','type': 'behavioral'},
            'Existential Distress':        {'cause': 'Meaning/Purpose Crisis',        'description': 'Existential questions about meaning, purpose, and identity are a primary source of current distress.',  'type': 'existential'},
            'Social Media Impact':         {'cause': 'Digital Overexposure',          'description': 'Unhealthy social media habits are fueling comparison, inadequacy, and emotional dysregulation.',        'type': 'environmental'},
            'Homesickness & Displacement': {'cause': 'Displacement & Uprooting',     'description': 'Being away from home and familiar support systems is causing emotional instability.',                   'type': 'environmental'},
            'Caregiver Fatigue':           {'cause': 'Caregiver Burnout',            'description': 'The sustained demands of caregiving without adequate support are causing emotional and physical depletion.','type': 'overload'},
            'Marriage & In-Law Stress':    {'cause': 'Marital/In-Law Pressure',      'description': 'Marriage-related expectations or in-law dynamics are creating significant interpersonal stress.',        'type': 'relationship'},
            'Neurodivergence':             {'cause': 'Neurodivergent Burnout',       'description': 'The effort of navigating a neurotypical world is causing exhaustion, masking fatigue, and self-doubt.',  'type': 'neurodevelopmental'},
        }
        
        # Collect existing root cause names to avoid duplicates
        existing_cause_names = {rc['cause'] for rc in root_causes}
        
        for theme in themes:
            theme_name = theme['name']
            if theme_name in fallback_map:
                info = fallback_map[theme_name]
                # Only add if not already covered by keyword-matched stressor
                if info['cause'] not in existing_cause_names:
                    # Determine severity based on theme relevance
                    relevance = theme.get('relevance', 1)
                    severity = 'primary' if relevance >= 4 else ('secondary' if relevance >= 2 else 'contributing')
                    root_causes.append({
                        **info,
                        'strength': relevance,
                        'severity': severity
                    })
                    existing_cause_names.add(info['cause'])

    root_causes.sort(key=lambda x: x['strength'], reverse=True)
    # ── ENHANCED: Dynamic cap — at least enough to cover all major issues
    max_causes = max(3, min(len(root_causes), 6))
    return root_causes[:max_causes]


def calculate_distress_score(avg_sentiment, emotions, crisis_check, themes):
    """Compute a 0–100 clinical distress score."""
    # Sentiment component (0–40): negative sentiment drives this up
    # avg_sentiment is -1 to +1; convert so -1 → 40pts, 0 → 20pts, +1 → 0pts
    sentiment_component = max(0, (-avg_sentiment + 1) / 2 * 40)

    # Emotion component (0–40): all negative emotions contribute
    negative_emotions = ['Stress', 'Anxiety', 'Sadness', 'Hopelessness', 'Anger', 'Guilt', 'Fear', 'Loneliness']
    emotion_weights   = {'Hopelessness': 8, 'Anxiety': 7, 'Sadness': 6, 'Anger': 6,
                         'Stress': 5, 'Loneliness': 5, 'Guilt': 5, 'Fear': 5}
    emotion_component = 0
    for emotion in emotions:
        if emotion['name'] in negative_emotions:
            weight = emotion_weights.get(emotion['name'], 5)
            emotion_component += min(emotion['count'] * weight, 20)
    emotion_component = min(emotion_component, 40)

    # Theme severity component (0–10): some themes inherently indicate more distress
    high_distress_themes = {'Loneliness': 8, 'Self-Worth': 7, 'Performance Anxiety': 6,
                            'Work Stress': 5, 'Relationship Issues': 5, 'Financial Stress': 5,
                            # ── NEW themes ──
                            'Loss of Autonomy': 8, 'Family Obligation & Guilt': 7,
                            'Sibling Conflict': 6, 'Career-Family Tension': 6,
                            'Family Financial Pressure': 6,
                            'Imposter Syndrome': 5, 'Perfectionism': 5, 'Overthinking': 5,
                            'Emotional Numbness': 7, 'Toxic Relationships': 8,'Rejection & Abandonment': 7, 'People-Pleasing': 4,
                            'Procrastination & Avoidance': 4, 'Existential Distress': 6,
                            'Social Media Impact': 4, 'Homesickness & Displacement': 5,
                            'Caregiver Fatigue': 7, 'Marriage & In-Law Stress': 6,
                            'Neurodivergence': 5,           
                            }
    theme_component = 0
    for theme in themes:
        theme_component = max(theme_component, high_distress_themes.get(theme['name'], 3))
    theme_component = min(theme_component, 10)

    # Crisis component (0–30)
    crisis_component = 0
    if crisis_check.get('level') == 'severe':
        crisis_component = 30
    elif crisis_check.get('level') == 'high':
        crisis_component = 15

    total = min(100, round(sentiment_component + emotion_component + theme_component + crisis_component))

    if total >= 75:
        level, color = 'Severe', '#dc2626'
    elif total >= 55:
        level, color = 'Moderate-High', '#f59e0b'
    elif total >= 30:
        level, color = 'Mild-Moderate', '#3b82f6'
    else:
        level, color = 'Low', '#10b981'

    return {'score': total, 'level': level, 'color': color}


@app.route('/api/chat/session/end', methods=['POST'])
def end_chat_session():
    """
    Analyze completed chat session and generate comprehensive summary
    This endpoint is called by the frontend when user ends a chat session
    """
    try:
        data = request.get_json()
        username = data.get('username')
        session_id = data.get('session_id')
        
        if not username or not session_id:
            return jsonify({'error': 'Missing username or session_id'}), 400
        
        # Fetch all messages from this session
        messages = list(db.chats.find({
            'username': username,
            'session_id': session_id
        }).sort('timestamp', 1))
        
        if not messages:
            return jsonify({'error': 'No messages found for this session'}), 404
        
        # Separate user and assistant messages
        user_messages = [m for m in messages if m.get('role') == 'user' or 'sentiment' in m]
        
        if len(user_messages) < 1:
            return jsonify({'error': 'No user messages found'}), 404
        
        # ============================================================================
        # SENTIMENT ANALYSIS — HYBRID: Keyword (with preprocessor) + LLM
        # ============================================================================

        # Step 1: Keyword scoring (already enhanced by preprocess_tone_context via Change 2)
        raw_sentiments = []
        for m in user_messages:
            sent_score = analyze_mental_health_sentiment(m['message'])
            raw_sentiments.append(sent_score)

        # Step 2: LLM holistic analysis (single Ollama call for entire conversation)
        llm_analysis = get_llm_session_analysis(user_messages)

        # Step 3: Blend keyword + LLM scores per message
        if llm_analysis and 'per_message_scores' in llm_analysis:
            llm_scores = llm_analysis['per_message_scores']
            if len(llm_scores) == len(raw_sentiments):
                blended_sentiments = [
                    blend_sentiment_scores(kw, llm)
                    for kw, llm in zip(raw_sentiments, llm_scores)
                ]
                print(f"   Keyword scores:  {[round(s, 2) for s in raw_sentiments]}")
                print(f"   LLM scores:      {[round(s, 2) for s in llm_scores]}")
                print(f"   Blended scores:  {[round(s, 2) for s in blended_sentiments]}")
            else:
                print(f"⚠️ LLM returned {len(llm_scores)} scores for {len(raw_sentiments)} messages — using keyword only")
                blended_sentiments = raw_sentiments
        else:
            blended_sentiments = raw_sentiments

        # Step 4: Apply sliding window contextual adjustment
        sentiments = apply_sliding_window_sentiment(blended_sentiments, user_messages)

        avg_sentiment = sum(sentiments) / len(sentiments) if sentiments else 0
        
        # ============================================================================
        # EMOTION DETECTION
        # ============================================================================
        
        all_text = ' '.join([m['message'] for m in user_messages])
        
        # Per-message emotion counting — aggregates across all messages
        # so emotions that appear in multiple messages get higher signal counts
        emotion_aggregate = {}
        for m in user_messages:
            per_msg_emotions = detect_emotions_optimized(m['message'].lower())
            for em in per_msg_emotions:
                if em['name'] in emotion_aggregate:
                    emotion_aggregate[em['name']] += em['count']
                else:
                    emotion_aggregate[em['name']] = em['count']
        emotions = sorted(
            [{'name': name, 'count': count} for name, count in emotion_aggregate.items()],
            key=lambda x: x['count'],
            reverse=True
        )
        


        # ── LLM Emotion Supplement ──
        # If the LLM detected emotions that keyword matching missed,
        # append them to the emotion list. This catches implicit emotions
        # like Disappointment from "tried hard and still failed" or
        # Helplessness from "dont know how to move forward".
        if llm_analysis and 'primary_emotions' in llm_analysis:
            existing_emotion_names = {e['name'] for e in emotions}
            for llm_em_name in llm_analysis['primary_emotions']:
                if llm_em_name not in existing_emotion_names:
                    # LLM detected an emotion keywords missed entirely
                    intensity = llm_analysis.get('emotion_intensities', {}).get(llm_em_name, 0.5)
                    signal_count = max(1, round(intensity * 5))  # Convert 0-1 intensity to 1-5 signals
                    emotions.append({
                        'name': llm_em_name,
                        'count': signal_count,
                        'source': 'llm'  # Flag for debugging/logging
                    })
                    print(f"   LLM added emotion: {llm_em_name} ({signal_count} signals, intensity {intensity})")

            # Re-sort by count after supplements
            emotions.sort(key=lambda x: x['count'], reverse=True)

        # ============================================================================
        # THEME DETECTION
        # ============================================================================
        
        themes = detect_conversation_themes(user_messages)
        
        # ============================================================================
        # GENERATE INSIGHTS
        # ============================================================================
        
        insights = generate_session_insights(user_messages, emotions, themes)
        
        # ============================================================================
        # GENERATE RECOMMENDATIONS
        # ============================================================================
        
        recommendations = generate_contextual_recommendations(themes, emotions)
        
        # ============================================================================
        # CALCULATE OVERALL MOOD
        # ============================================================================
        
        overall_mood = calculate_session_mood(avg_sentiment, emotions)
        mood_trend = determine_mood_trend(sentiments)
        
        # ============================================================================
        # CRISIS CHECK
        # ============================================================================
        
        crisis_check = check_crisis_keywords_optimized(all_text)
        
        # ============================================================================
        # ADVANCED ANALYSIS (Therapist-Grade Report)
        # ============================================================================
        
        try:
            sentiment_trajectory = analyze_sentiment_trajectory(user_messages, override_scores=sentiments)
            # ── LLM Trajectory Override ──
            # The keyword-based trajectory can be wrong when counterfactual/hypothetical
            # language causes positive keyword scores mid-conversation (e.g., "if I had
            # passed they would be proud" scores positive, making trajectory "improving").
            # The LLM sees the actual emotional arc. If they disagree, trust the LLM.
            if llm_analysis and 'trajectory' in llm_analysis:
                keyword_pattern = sentiment_trajectory.get('pattern', 'stable')
                llm_pattern = llm_analysis['trajectory']
                if keyword_pattern != llm_pattern:
                    print(f"   Trajectory override: keyword='{keyword_pattern}' → LLM='{llm_pattern}'")
                    sentiment_trajectory['pattern'] = llm_pattern
                    # If LLM says declining but keywords say opening was negative and closing
                    # was positive (due to counterfactual), also fix the mood labels
                    if llm_pattern == 'declining' and keyword_pattern == 'improving':
                        sentiment_trajectory['closing_mood'] = 'negative'
            cognitive_patterns    = detect_cognitive_patterns(all_text)
            root_causes           = generate_root_cause_analysis(themes, emotions, all_text, sentiment_trajectory)
            distress_score        = calculate_distress_score(avg_sentiment, emotions, crisis_check, themes)

            # Build a concise clinical summary paragraph
            top_emotion_name = emotions[0]['name'] if emotions else 'N/A'
            top_theme_name   = themes[0]['name']   if themes   else 'General distress'
            # ── ENHANCED: Mention all detected themes in clinical summary ──
            all_theme_names = ', '.join(t['name'] for t in themes[:5]) if themes else 'General distress'
            secondary_emotions = ', '.join(e['name'] for e in emotions[1:3]) if len(emotions) > 1 else None
            emotion_summary = f"Primary emotional state: {top_emotion_name}"
            if secondary_emotions:
                emotion_summary += f" (with {secondary_emotions})"
            clinical_summary_text = (
                f"Client presented with {distress_score['level'].lower()} distress (score: {distress_score['score']}/100). "
                f"{emotion_summary}. "
                f"Concerns discussed: {all_theme_names}. "
                f"Sentiment trajectory: {sentiment_trajectory['pattern']} "
                f"(opening: {sentiment_trajectory['opening_mood']}, closing: {sentiment_trajectory['closing_mood']}). "
                f"{'Cognitive distortions detected: ' + ', '.join(p['pattern'] for p in cognitive_patterns[:2]) + '.' if cognitive_patterns else 'No prominent cognitive distortions flagged.'}"
            )
            print(f"✅ Advanced analysis complete — Distress: {distress_score['score']}/100 ({distress_score['level']})")
            print(f"   - Trajectory: {sentiment_trajectory['pattern']} ({sentiment_trajectory['opening_mood']} -> {sentiment_trajectory['closing_mood']})")
            print(f"   - Root Causes: {[r['cause'] for r in root_causes]}")
            print(f"   - Cognitive Patterns: {[p['pattern'] for p in cognitive_patterns]}")
        except Exception as adv_err:
            import traceback
            print(f"⚠️  Advanced analysis error (non-fatal): {adv_err}")
            traceback.print_exc()
            # Safe fallbacks — core data (emotions, themes, insights) still returned
            sentiment_trajectory = {'points': [], 'pattern': mood_trend, 'opening_mood': overall_mood,
                                    'closing_mood': overall_mood, 'shift': 0,
                                    'peak_negative': round(min(sentiments) if sentiments else 0, 3),
                                    'peak_positive': round(max(sentiments) if sentiments else 0, 3)}
            cognitive_patterns    = []
            root_causes           = []
            # Estimate distress from what we DO have
            neg_score = abs(min(avg_sentiment, 0))
            raw_score = min(100, round(neg_score * 50 + len(emotions) * 5))
            if raw_score >= 75:   dist_level, dist_color = 'Severe',       '#dc2626'
            elif raw_score >= 55: dist_level, dist_color = 'Moderate-High','#f59e0b'
            elif raw_score >= 30: dist_level, dist_color = 'Mild-Moderate', '#3b82f6'
            else:                 dist_level, dist_color = 'Low',           '#10b981'
            distress_score        = {'score': raw_score, 'level': dist_level, 'color': dist_color}
            top_emotion_name      = emotions[0]['name'] if emotions else 'N/A'
            top_theme_name        = themes[0]['name']   if themes   else 'General distress'
            all_theme_names       = ', '.join(t['name'] for t in themes[:5]) if themes else 'General distress'
            clinical_summary_text = (
                f"Client presented with {dist_level.lower()} distress. "
                f"Primary emotional state: {top_emotion_name}. Concerns discussed: {all_theme_names}. "
                f"Mood trend: {mood_trend}."
            )
        
        # ============================================================================
        # SAVE SESSION SUMMARY TO DATABASE
        # ============================================================================
        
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
            'crisis_level': crisis_check['level'],
            'distress_score': distress_score,
            'sentiment_trajectory': sentiment_trajectory,
            'cognitive_patterns': cognitive_patterns,
            'root_causes': root_causes,
            'clinical_summary': clinical_summary_text
        }
        
        # Update or insert session summary
        db.session_summaries.update_one(
            {'session_id': session_id},
            {'$set': session_summary},
            upsert=True
        )
        
        # ============================================================================
        # RETURN RESPONSE
        # ============================================================================
        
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
            'crisis_resources': None,
            # Advanced fields for therapist-grade report
            'distress_score': distress_score,
            'sentiment_trajectory': sentiment_trajectory,
            'cognitive_patterns': cognitive_patterns,
            'root_causes': root_causes,
            'clinical_summary': clinical_summary_text
        }
        
        # Add crisis resources if needed
        if crisis_check['detected']:
            response_data['crisis_resources'] = {
                'message': "If you're in crisis, please reach out for immediate help.",
                'resources': [
                    {'name': 'National Suicide Prevention Lifeline', 'contact': '988',                 'description': 'Free, confidential support 24/7'},
                    {'name': 'Crisis Text Line',                      'contact': 'Text HOME to 741741', 'description': 'Free crisis counseling via text'},
                    {'name': 'Emergency Services',                    'contact': '911',                 'description': 'For immediate life-threatening situations'}
                ]
            }
        
        print(f"✅ Session {session_id} analyzed — Mood: {overall_mood}")
        print(f"   - Themes: {[t['name'] for t in themes]}")
        print(f"   - Insights: {len(insights)}  |  Recommendations: {len(recommendations)}")
        
        return jsonify(response_data), 200
        
    except Exception as e:
        print(f"❌ Session end error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route('/api/chat/journal-correlation', methods=['POST'])
def generate_journal_correlation():
    """
    Generates a Journal <-> Chat correlation report using Ollama.
    Compares what the user wrote in their journal today vs what they
    discussed in the chat session, identifying alignment, divergence,
    and emotional trajectory shifts.
    """
    try:
        data         = request.get_json()
        username     = data.get('username', '').strip()
        journal_text = data.get('journal_text', '').strip()
        chat_text    = data.get('chat_text', '').strip()
        journal_themes    = data.get('journal_themes', [])
        journal_moods     = data.get('journal_moods', [])
        journal_sentiment = data.get('journal_sentiment', 'neutral')
        entry_count       = data.get('entry_count', 0)
        date              = data.get('date', '')

        if not journal_text or not chat_text:
            return jsonify({'error': 'Both journal_text and chat_text are required'}), 400

        prompt = f"""You are a clinical mental health analyst. Compare a user's private journal entries with their therapy chat session and generate a structured correlation report.

JOURNAL ENTRIES (written today — {entry_count} total):
{journal_text[:1200]}

CHAT SESSION (what the user said to their AI therapist):
{chat_text[:1200]}

Journal metadata:
- Detected themes: {', '.join(journal_themes) if journal_themes else 'none'}
- Self-reported moods: {', '.join(journal_moods) if journal_moods else 'none'}
- Overall emotional tone: {journal_sentiment}

Generate a JSON object with EXACTLY these fields:
{{
  "alignment_score": <integer 1-10, how closely the chat session reflected the journal themes — 10 = perfect alignment>,
  "trajectory": <string, one of: "Opened up further", "Stayed surface level", "Explored new territory", "Consistent throughout", "Shifted positively", "Shifted negatively">,
  "key_insight": <string, 1-2 sentences — the single most meaningful observation about the connection between journal and session>,
  "opened_up": <string or null — if the user went deeper in the chat than in their journal, describe what. If not, null>,
  "divergent_note": <string or null — if there were significant journal themes the user did NOT bring up in the session, note them briefly. If none, null>,
  "shared_themes": <array of strings — themes that appeared in BOTH journal and chat, max 4 items>,
  "journal_only_themes": <array of strings — significant themes from journal that were absent in chat, max 3 items>,
  "recommendation": <string, 1 sentence — a gentle, personalised suggestion for the user's next journaling or therapy session based on this correlation>
}}

Return ONLY the JSON object. No explanation, no markdown fences, no preamble."""

        raw_response = get_ollama_response(prompt, username)

        # Clean and parse the JSON
        cleaned = raw_response.strip()
        # Strip markdown fences if present
        if cleaned.startswith('```'):
            lines = cleaned.split('\n')
            lines = [l for l in lines if not l.startswith('```')]
            cleaned = '\n'.join(lines).strip()

        import json as _json
        try:
            correlation = _json.loads(cleaned)
        except Exception:
            # Attempt to extract JSON object from within a larger string
            import re
            match = re.search(r'\{.*\}', cleaned, re.DOTALL)
            if match:
                correlation = _json.loads(match.group())
            else:
                # Return a minimal fallback if parsing fails
                correlation = {
                    'alignment_score': 5,
                    'trajectory': 'Consistent throughout',
                    'key_insight': 'Your journal and session shared emotional themes, suggesting consistent self-awareness.',
                    'opened_up': None,
                    'divergent_note': None,
                    'shared_themes': journal_themes[:3] if journal_themes else [],
                    'journal_only_themes': [],
                    'recommendation': 'Continue bridging your journal reflections with your therapy conversations.',
                }

        # Validate and clamp alignment_score
        score = correlation.get('alignment_score', 5)
        try:
            score = max(1, min(10, int(score)))
        except (TypeError, ValueError):
            score = 5
        correlation['alignment_score'] = score

        print(f"[CORRELATION] {username} — alignment: {score}/10, trajectory: {correlation.get('trajectory')}")
        return jsonify(correlation), 200

    except Exception as e:
        print(f'[CORRELATION ERROR] {e}')
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route('/api/chat/session/<session_id>/summary', methods=['GET'])
def get_session_summary(session_id):
    """Retrieve a saved session summary"""
    try:
        summary = db.session_summaries.find_one({'session_id': session_id})
        
        if not summary:
            return jsonify({'error': 'Session summary not found'}), 404
        
        # Convert ObjectId to string
        summary['_id'] = str(summary['_id'])
        summary['timestamp'] = summary['timestamp'].isoformat()
        
        return jsonify(summary), 200
        
    except Exception as e:
        print(f"Error retrieving session summary: {e}")
        return jsonify({'error': str(e)}), 500


# ============================================================================
# CHAT SESSIONS
# ============================================================================

@app.route('/api/chat/sessions/<username>', methods=['GET'])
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


@app.route('/api/chat/sessions', methods=['POST'])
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


@app.route('/api/chat/sessions/<session_id>', methods=['PUT'])
def update_chat_session(session_id):
    """Update chat session (title, end_time, message_count)"""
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


@app.route('/api/chat/sessions/<session_id>', methods=['GET'])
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



@app.route('/api/chat/session/<session_id>', methods=['DELETE'])
def delete_chat_session(session_id):
    try:
        # Optional ownership check
        username = None
        try:
            body = request.get_json(silent=True) or {}
            username = body.get('username') or request.args.get('username')
        except Exception:
            pass

        if username:
            existing = db.chats.find_one({'session_id': session_id})
            if existing and existing.get('username') != username:
                return jsonify({'error': 'Forbidden'}), 403

        # Delete from ALL THREE collections
        chats_result    = db.chats.delete_many({'session_id': session_id})
        summary_result  = db.session_summaries.delete_many({'session_id': session_id})
        sessions_result = db.chat_sessions.delete_many({'session_id': session_id})

        print(f'🗑 Deleted session {session_id} — '
              f'{chats_result.deleted_count} messages, '
              f'{summary_result.deleted_count} summaries, '
              f'{sessions_result.deleted_count} session records')

        return jsonify({
            'message': 'Session deleted successfully',
            'session_id': session_id,
            'deleted_count': chats_result.deleted_count,
        }), 200

    except Exception as e:
        print(f'❌ Delete session error: {e}')
        return jsonify({'error': str(e)}), 500


# ============================================================================
# DETAILED WEEK COMPARISON ENDPOINT  (NEW — does not modify any existing route)
# ============================================================================

@app.route('/api/journal/week-comparison-detail/<username>', methods=['GET'])
def get_week_comparison_detail(username):
    """
    Full clinical comparison between this week (last 7 days) and last week
    (days 8-14).  Reuses every existing analysis helper — no new dependencies.
    Zero impact on any other route.
    """
    try:
        user = db.users.find_one({'username': username})
        if not user:
            return jsonify({'error': 'User not found'}), 404

        now = datetime.utcnow()

        # ── Date windows ──────────────────────────────────────────────────────
        cur_end   = now
        cur_start = now - timedelta(days=6)
        prv_end   = now - timedelta(days=7)
        prv_start = now - timedelta(days=13)

        def fetch_journals(start, end):
            return list(db.journals.find({
                'username': username,
                'timestamp': {'$gte': start, '$lte': end}
            }).sort('timestamp', 1))

        def fetch_moods(start, end):
            start_str = start.strftime('%Y-%m-%d')
            end_str   = end.strftime('%Y-%m-%d')
            by_logged = list(db.moods.find({
                'username': username,
                'logged_at': {'$gte': start, '$lte': end}
            }))
            if by_logged:
                return by_logged
            all_moods = list(db.moods.find({'username': username}))
            return [m for m in all_moods if start_str <= m.get('date', '') <= end_str]

        cur_journals = fetch_journals(cur_start, cur_end)
        prv_journals = fetch_journals(prv_start, prv_end)
        cur_moods    = fetch_moods(cur_start, cur_end)
        prv_moods    = fetch_moods(prv_start, prv_end)

        has_comparison = len(prv_journals) > 0 or len(prv_moods) > 0

        # ── Build date-keyed lookups for day-by-day analysis ─────────────────
        def build_lookups(journals, moods, start):
            jby = {}
            for j in journals:
                dk = j['timestamp'].date().isoformat()
                jby.setdefault(dk, []).append(j)
            mby = {}
            for m in moods:
                dk = m.get('date') or (m['logged_at'].date().isoformat() if 'logged_at' in m else None)
                if dk:
                    mby[dk] = m
            return jby, mby

        cur_jby, cur_mby = build_lookups(cur_journals, cur_moods, cur_start)
        prv_jby, prv_mby = build_lookups(prv_journals, prv_moods, prv_start)

        def daily_analyses(jby, mby, start):
            out = []
            for i in range(7):
                d  = start + timedelta(days=i)
                ds = d.date().isoformat()
                out.append(analyze_single_day_for_report(jby.get(ds, []), mby.get(ds), ds))
            return out

        cur_daily = daily_analyses(cur_jby, cur_mby, cur_start)
        prv_daily = daily_analyses(prv_jby, prv_mby, prv_start)

        # ── Full mental health pattern analysis for each week ─────────────────
        cur_analysis = analyze_mental_health_patterns(cur_journals, cur_moods)
        prv_analysis = analyze_mental_health_patterns(prv_journals, prv_moods)

        # ── Clinical summaries ────────────────────────────────────────────────
        cur_clinical = generate_weekly_clinical_summary(cur_daily, cur_analysis)
        prv_clinical = generate_weekly_clinical_summary(prv_daily, prv_analysis)

        # ── Engagement scores ─────────────────────────────────────────────────
        cur_engage = calculate_engagement_score(cur_journals, cur_moods, 7)
        prv_engage = calculate_engagement_score(prv_journals, prv_moods, 7)

        # ── Metrics helper ────────────────────────────────────────────────────
        def week_metrics(journals, moods):
            entries = len(journals)
            mood_vals = [m.get('mood_value', 0) for m in moods if m.get('mood_value')]
            avg_mood  = round(sum(mood_vals) / len(mood_vals), 2) if mood_vals else None
            pos  = sum(1 for j in journals if j.get('sentiment') == 'positive')
            neg  = sum(1 for j in journals if j.get('sentiment') in ('negative', 'crisis'))
            neu  = sum(1 for j in journals if j.get('sentiment') == 'neutral')
            total_s = pos + neg + neu
            pos_pct  = round((pos / total_s * 100) if total_s > 0 else 0)
            neg_pct  = round((neg / total_s * 100) if total_s > 0 else 0)
            neu_pct  = round((neu / total_s * 100) if total_s > 0 else 0)
            days_active = len(set(j['timestamp'].date().isoformat() for j in journals))
            mood_days   = len(set(
                m.get('date') or (m['logged_at'].date().isoformat() if 'logged_at' in m else '')
                for m in moods if m.get('date') or 'logged_at' in m
            ))
            gratitude = sum(1 for j in journals if j.get('entry_type') == 'gratitude')
            # Mood trend within the week
            trend = 'stable'
            if len(mood_vals) >= 3:
                first_h  = sum(mood_vals[:len(mood_vals)//2]) / max(1, len(mood_vals)//2)
                second_h = sum(mood_vals[len(mood_vals)//2:]) / max(1, len(mood_vals) - len(mood_vals)//2)
                if second_h > first_h + 0.4:
                    trend = 'improving'
                elif second_h < first_h - 0.4:
                    trend = 'declining'
            return {
                'entries':      entries,
                'avg_mood':     avg_mood,
                'positive_pct': pos_pct,
                'negative_pct': neg_pct,
                'neutral_pct':  neu_pct,
                'days_active':  days_active,
                'mood_days':    mood_days,
                'gratitude_entries': gratitude,
                'sentiment_counts': {'positive': pos, 'negative': neg, 'neutral': neu},
                'intra_week_trend': trend,
            }

        cur_m = week_metrics(cur_journals, cur_moods)
        prv_m = week_metrics(prv_journals, prv_moods)

        def d_dir(c, p):
            if c is None or p is None: return 'same'
            if c > p: return 'up'
            if c < p: return 'down'
            return 'same'

        deltas = {
            'mood':         {'value': round(cur_m['avg_mood'] - prv_m['avg_mood'], 2) if cur_m['avg_mood'] and prv_m['avg_mood'] else None,
                             'dir':   d_dir(cur_m['avg_mood'], prv_m['avg_mood'])},
            'entries':      {'value': cur_m['entries'] - prv_m['entries'],
                             'dir':   d_dir(cur_m['entries'], prv_m['entries'])},
            'positive_pct': {'value': cur_m['positive_pct'] - prv_m['positive_pct'],
                             'dir':   d_dir(cur_m['positive_pct'], prv_m['positive_pct'])},
            'days_active':  {'value': cur_m['days_active'] - prv_m['days_active'],
                             'dir':   d_dir(cur_m['days_active'], prv_m['days_active'])},
            'mood_days':    {'value': cur_m['mood_days'] - prv_m['mood_days'],
                             'dir':   d_dir(cur_m['mood_days'], prv_m['mood_days'])},
        }

        # ── Aggregate emotions per week ────────────────────────────────────────
        def agg_emotions(journals):
            counts = {}
            for j in journals:
                for e in detect_emotions_optimized(j.get('content', '').lower()):
                    counts[e['name']] = counts.get(e['name'], 0) + e['count']
            return dict(sorted(counts.items(), key=lambda x: x[1], reverse=True))

        cur_emotions = agg_emotions(cur_journals)
        prv_emotions = agg_emotions(prv_journals)

        all_emotion_keys = set(list(cur_emotions.keys()) + list(prv_emotions.keys()))
        emotion_changes = []
        for em in sorted(all_emotion_keys):
            c_val = cur_emotions.get(em, 0)
            p_val = prv_emotions.get(em, 0)
            diff  = c_val - p_val
            if c_val > 0 or p_val > 0:
                if p_val == 0 and c_val > 0:
                    status = 'new'
                elif c_val == 0 and p_val > 0:
                    status = 'resolved'
                elif diff > 1:
                    status = 'worsened'
                elif diff < -1:
                    status = 'improved'
                else:
                    status = 'stable'
                emotion_changes.append({
                    'emotion':  em,
                    'current':  c_val,
                    'previous': p_val,
                    'delta':    diff,
                    'status':   status,
                })

        # ── Aggregate topics per week ──────────────────────────────────────────
        def agg_topics(journals):
            counts = {}
            for j in journals:
                for t in j.get('topics', []):
                    if t != 'default':
                        counts[t] = counts.get(t, 0) + 1
            return dict(sorted(counts.items(), key=lambda x: x[1], reverse=True))

        cur_topics = agg_topics(cur_journals)
        prv_topics = agg_topics(prv_journals)

        all_topic_keys = set(list(cur_topics.keys()) + list(prv_topics.keys()))
        topic_changes = []
        for tp in sorted(all_topic_keys):
            c_v = cur_topics.get(tp, 0)
            p_v = prv_topics.get(tp, 0)
            if c_v > 0 or p_v > 0:
                if p_v == 0 and c_v > 0: status = 'new'
                elif c_v == 0 and p_v > 0: status = 'resolved'
                elif c_v > p_v: status = 'increased'
                elif c_v < p_v: status = 'decreased'
                else: status = 'stable'
                topic_changes.append({'topic': tp, 'current': c_v, 'previous': p_v, 'status': status})
        topic_changes.sort(key=lambda x: max(x['current'], x['previous']), reverse=True)

        # ── Conditions detected in each week ──────────────────────────────────
        def condition_names(analysis):
            return [c['name'] for c in analysis.get('conditions', [])]

        cur_cond_names = condition_names(cur_analysis)
        prv_cond_names = condition_names(prv_analysis)
        conditions_new      = [c for c in cur_cond_names if c not in prv_cond_names]
        conditions_resolved = [c for c in prv_cond_names if c not in cur_cond_names]
        conditions_ongoing  = [c for c in cur_cond_names if c in prv_cond_names]

        # ── Behavioral patterns per week ───────────────────────────────────────
        def agg_behavioral(daily):
            obs = []
            for d in daily:
                obs.extend(d.get('behavioral_observations', []))
            counts = {}
            for o in obs:
                counts[o] = counts.get(o, 0) + 1
            return [{'observation': k, 'frequency': v} for k, v in
                    sorted(counts.items(), key=lambda x: x[1], reverse=True)]

        cur_behav = agg_behavioral(cur_daily)
        prv_behav = agg_behavioral(prv_daily)

        # ── Risk level per week ────────────────────────────────────────────────
        risk_order = {'low': 0, 'moderate': 1, 'high': 2}
        cur_risk = cur_analysis.get('risk_level', 'low')
        prv_risk = prv_analysis.get('risk_level', 'low')
        risk_dir = ('improved' if risk_order.get(cur_risk, 0) < risk_order.get(prv_risk, 0)
                    else 'worsened' if risk_order.get(cur_risk, 0) > risk_order.get(prv_risk, 0)
                    else 'stable')

        # ── Stressors per week ─────────────────────────────────────────────────
        def agg_stressors(daily):
            counts = {}
            for d in daily:
                for s in d.get('stressors_identified', []):
                    k = s['category']
                    counts[k] = counts.get(k, 0) + s.get('frequency', 1)
            return dict(sorted(counts.items(), key=lambda x: x[1], reverse=True))

        cur_stressors = agg_stressors(cur_daily)
        prv_stressors = agg_stressors(prv_daily)

        # ── Overall direction ──────────────────────────────────────────────────
        positive_signals = 0
        negative_signals = 0

        if deltas['mood']['dir'] == 'up':   positive_signals += 2
        if deltas['mood']['dir'] == 'down': negative_signals += 2
        if deltas['positive_pct']['dir'] == 'up':   positive_signals += 1
        if deltas['positive_pct']['dir'] == 'down': negative_signals += 1
        if risk_dir == 'improved':  positive_signals += 2
        if risk_dir == 'worsened':  negative_signals += 2
        improved_emotions  = sum(1 for e in emotion_changes if e['status'] in ('improved', 'resolved'))
        worsened_emotions  = sum(1 for e in emotion_changes if e['status'] in ('worsened', 'new'))
        positive_signals  += improved_emotions
        negative_signals  += worsened_emotions

        if positive_signals > negative_signals + 1:
            overall_direction = 'improving'
        elif negative_signals > positive_signals + 1:
            overall_direction = 'declining'
        else:
            overall_direction = 'stable'

        # ── Headlines ─────────────────────────────────────────────────────────
        headlines = {
            'improving': 'Measurable improvement in mental wellness this week',
            'declining':  'Some areas need attention compared to last week',
            'stable':     'Consistent mental wellness maintained across both weeks',
        }
        direction_labels = {
            'improving': 'Improving',
            'declining':  'Needs Attention',
            'stable':     'Stable',
        }

        # ── Severity count comparison ──────────────────────────────────────────
        def severity_summary(daily):
            sv = {'critical': 0, 'high': 0, 'moderate': 0, 'mild': 0, 'none': 0}
            for d in daily:
                lv = d.get('severity_level', 'none')
                sv[lv] = sv.get(lv, 0) + 1
            return sv

        cur_severity = severity_summary(cur_daily)
        prv_severity = severity_summary(prv_daily)

        # ── Days requiring attention ───────────────────────────────────────────
        cur_attn = sum(1 for d in cur_daily if d.get('requires_attention'))
        prv_attn = sum(1 for d in prv_daily if d.get('requires_attention'))

        # ── Clinical narrative ────────────────────────────────────────────────
        def build_narrative():
            lines = []
            # Mood
            if cur_m['avg_mood'] and prv_m['avg_mood']:
                diff = round(cur_m['avg_mood'] - prv_m['avg_mood'], 1)
                if abs(diff) >= 0.3:
                    direction_w = 'increased' if diff > 0 else 'decreased'
                    lines.append(f"Average mood {direction_w} by {abs(diff)} points (from {prv_m['avg_mood']}/5 to {cur_m['avg_mood']}/5).")
                else:
                    lines.append(f"Average mood remained stable at {cur_m['avg_mood']}/5.")

            # Entries
            e_diff = cur_m['entries'] - prv_m['entries']
            if e_diff > 0:
                lines.append(f"Journaling activity increased by {e_diff} entries this week, reflecting stronger emotional engagement.")
            elif e_diff < 0:
                lines.append(f"Journaling activity decreased by {abs(e_diff)} entries compared to last week.")
            else:
                lines.append("Journaling frequency remained consistent week over week.")

            # Positive sentiment
            p_diff = cur_m['positive_pct'] - prv_m['positive_pct']
            if p_diff > 5:
                lines.append(f"Positive sentiment in entries rose by {p_diff}%, indicating an improved emotional tone.")
            elif p_diff < -5:
                lines.append(f"Positive sentiment dropped by {abs(p_diff)}%, suggesting increased emotional difficulty.")

            # Risk
            if risk_dir == 'improved':
                lines.append(f"Overall risk profile improved from {prv_risk.upper()} to {cur_risk.upper()}.")
            elif risk_dir == 'worsened':
                lines.append(f"Overall risk profile escalated from {prv_risk.upper()} to {cur_risk.upper()} — closer monitoring is advised.")
            else:
                lines.append(f"Risk profile remained at {cur_risk.upper()} across both weeks.")

            # Emotions
            resolved_em = [e['emotion'] for e in emotion_changes if e['status'] == 'resolved']
            new_em      = [e['emotion'] for e in emotion_changes if e['status'] == 'new']
            improved_em = [e['emotion'] for e in emotion_changes if e['status'] == 'improved']
            worsened_em = [e['emotion'] for e in emotion_changes if e['status'] == 'worsened']

            if resolved_em:
                lines.append(f"Emotional indicators no longer detected this week: {', '.join(resolved_em)}.")
            if new_em:
                lines.append(f"New emotional indicators emerged this week: {', '.join(new_em)}.")
            if improved_em:
                lines.append(f"Improvement noted in: {', '.join(improved_em)}.")
            if worsened_em:
                lines.append(f"Intensification noted in: {', '.join(worsened_em)} — these areas warrant attention.")

            return ' '.join(lines)

        narrative = build_narrative()

        # ── Key positive developments ─────────────────────────────────────────
        positives = []
        if deltas['mood']['dir'] == 'up' and deltas['mood']['value']:
            positives.append(f"Mood improved by {deltas['mood']['value']} points")
        if deltas['positive_pct']['dir'] == 'up':
            positives.append(f"Positive entries increased by {deltas['positive_pct']['value']}%")
        if deltas['entries']['dir'] == 'up':
            positives.append(f"{deltas['entries']['value']} more journal entries this week")
        for e in emotion_changes:
            if e['status'] == 'resolved':
                positives.append(f"{e['emotion']} indicators resolved")
            elif e['status'] == 'improved':
                positives.append(f"{e['emotion']} intensity reduced")
        positives.extend(cur_clinical.get('positive_observations', [])[:2])

        # ── Areas of concern ──────────────────────────────────────────────────
        concerns = []
        if deltas['mood']['dir'] == 'down' and deltas['mood']['value']:
            concerns.append(f"Mood declined by {abs(deltas['mood']['value'])} points")
        if deltas['positive_pct']['dir'] == 'down':
            concerns.append(f"Positive entries decreased by {abs(deltas['positive_pct']['value'])}%")
        for e in emotion_changes:
            if e['status'] == 'new':
                concerns.append(f"New {e['emotion']} indicators this week")
            elif e['status'] == 'worsened':
                concerns.append(f"Increased {e['emotion']} indicators")
        if cur_attn > prv_attn:
            concerns.append(f"Days requiring clinical attention increased from {prv_attn} to {cur_attn}")

        # ── Recommendations based on comparison ───────────────────────────────
        recs = cur_clinical.get('clinical_recommendations', [])
        if overall_direction == 'improving':
            recs = ['Continue the practices that supported your improvement this week'] + recs
        elif overall_direction == 'declining':
            recs = ['Consider speaking with a mental health professional about recent changes'] + recs

        # ── Build final response ──────────────────────────────────────────────
        return jsonify({
            'has_comparison': has_comparison,
            'period': {
                'current':  {'start': cur_start.strftime('%b %d'), 'end': cur_end.strftime('%b %d'),
                             'start_iso': cur_start.strftime('%Y-%m-%d'), 'end_iso': cur_end.strftime('%Y-%m-%d'),
                             'label': 'This Week'},
                'previous': {'start': prv_start.strftime('%b %d'), 'end': prv_end.strftime('%b %d'),
                             'start_iso': prv_start.strftime('%Y-%m-%d'), 'end_iso': prv_end.strftime('%Y-%m-%d'),
                             'label': 'Last Week'},
            },
            'summary': {
                'overall_direction':  overall_direction,
                'direction_label':    direction_labels[overall_direction],
                'headline':           headlines[overall_direction],
                'clinical_narrative': narrative,
                'positive_signals':   positive_signals,
                'negative_signals':   negative_signals,
            },
            'metrics': {
                'current':  cur_m,
                'previous': prv_m,
                'deltas':   deltas,
            },
            'emotions': {
                'current':  cur_emotions,
                'previous': prv_emotions,
                'changes':  emotion_changes,
                'new_this_week':  [e['emotion'] for e in emotion_changes if e['status'] == 'new'],
                'resolved':       [e['emotion'] for e in emotion_changes if e['status'] == 'resolved'],
                'worsened':       [e['emotion'] for e in emotion_changes if e['status'] == 'worsened'],
                'improved':       [e['emotion'] for e in emotion_changes if e['status'] == 'improved'],
            },
            'topics': {
                'current':  list(cur_topics.items())[:8],
                'previous': list(prv_topics.items())[:8],
                'changes':  topic_changes[:10],
                'new_this_week': [t['topic'] for t in topic_changes if t['status'] == 'new'],
                'resolved':      [t['topic'] for t in topic_changes if t['status'] == 'resolved'],
            },
            'conditions': {
                'current':   cur_analysis.get('conditions', []),
                'previous':  prv_analysis.get('conditions', []),
                'new_this_week':  conditions_new,
                'resolved':       conditions_resolved,
                'ongoing':        conditions_ongoing,
            },
            'stressors': {
                'current':  list(cur_stressors.items())[:6],
                'previous': list(prv_stressors.items())[:6],
            },
            'behavioral': {
                'current':  cur_behav[:6],
                'previous': prv_behav[:6],
            },
            'risk': {
                'current_level':  cur_risk,
                'previous_level': prv_risk,
                'direction':      risk_dir,
                'current_assessment':  cur_clinical.get('risk_assessment', ''),
                'previous_assessment': prv_clinical.get('risk_assessment', ''),
            },
            'severity': {
                'current':  cur_severity,
                'previous': prv_severity,
                'days_needing_attention': {'current': cur_attn, 'previous': prv_attn},
            },
            'engagement': {
                'current':  cur_engage,
                'previous': prv_engage,
            },
            'clinical': {
                'current_summary':  cur_clinical,
                'previous_summary': prv_clinical,
                'key_positives':    positives[:5],
                'key_concerns':     concerns[:5],
                'recommendations':  recs[:6],
                'cur_mood_trajectory': cur_clinical.get('mood_trajectory', ''),
                'prv_mood_trajectory': prv_clinical.get('mood_trajectory', ''),
                'recurring_patterns': cur_clinical.get('recurring_patterns', []),
            },
            'daily_analyses': {
                'current':  cur_daily,
                'previous': prv_daily,
            },
        }), 200

    except Exception as e:
        print(f'[WEEK-COMPARE-DETAIL ERROR] {e}')
        import traceback; traceback.print_exc()
        return jsonify({'error': str(e)}), 500


# ============================================================================
# THEMES BY PERIOD ROUTE
# Returns top topics for day / week / month — used by the dashboard themes card.
# Zero changes to any existing routes, APIs, services, or logic.
# ============================================================================

@app.route('/api/journal/themes/<username>', methods=['GET'])
def get_journal_themes(username):
    """
    Return top journal topics grouped by a time period.

    Query param:
        period = 'day' | 'week' | 'month'   (default: 'week')

    Response shape:
        {
          "period":        "week",
          "label":         "Mar 13 – Mar 19",
          "topics": [
            { "topic": "work", "display": "Work & Career", "icon": "💼", "count": 4 },
            ...
          ],
          "total_entries": 12,
          "has_data":      true
        }
    """
    try:
        user = db.users.find_one({'username': username})
        if not user:
            return jsonify({'error': 'User not found'}), 404

        period = request.args.get('period', 'week').lower()
        if period not in ('day', 'week', 'month'):
            period = 'week'

        now = datetime.utcnow()

        if period == 'day':
            start_date = now.replace(hour=0, minute=0, second=0, microsecond=0)
            end_date   = now
            label      = 'Today'
        elif period == 'month':
            start_date = now - timedelta(days=29)
            end_date   = now
            label      = '{} – {}'.format(
                start_date.strftime('%b %d'), end_date.strftime('%b %d')
            )
        else:  # week
            start_date = now - timedelta(days=6)
            end_date   = now
            label      = '{} – {}'.format(
                start_date.strftime('%b %d'), end_date.strftime('%b %d')
            )

        journals = list(db.journals.find({
            'username':  username,
            'timestamp': {'$gte': start_date, '$lte': end_date}
        }).sort('timestamp', -1))

        # ── Count topics already stored on each journal document ─────────────
        topic_counts = {}
        for j in journals:
            for t in j.get('topics', []) + j.get('tags', []):
                if t and t != 'default':
                    topic_counts[t] = topic_counts.get(t, 0) + 1

        # ── Fallback: run detect_topics on entry text for older entries ───────
        if not topic_counts:
            for j in journals:
                text = j.get('entry', '') or j.get('content', '') or ''
                if text:
                    for t in detect_topics(text):
                        if t and t != 'default':
                            topic_counts[t] = topic_counts.get(t, 0) + 1

        # ── Human-readable display names and emoji per topic ──────────────────
        TOPIC_META = {
            'work':          {'display': 'Work & Career',   'icon': '💼'},
            'anxiety':       {'display': 'Anxiety',         'icon': '😰'},
            'sadness':       {'display': 'Sadness',         'icon': '😢'},
            'relationships': {'display': 'Relationships',   'icon': '❤️'},
            'health':        {'display': 'Health',          'icon': '🏥'},
            'finances':      {'display': 'Finances',        'icon': '💰'},
            'tired':         {'display': 'Fatigue',         'icon': '😴'},
            'overwhelmed':   {'display': 'Overwhelmed',     'icon': '🌊'},
            'crisis':        {'display': 'Crisis Support',  'icon': '🆘'},
            'positive':      {'display': 'Positivity',      'icon': '✨'},
            'gratitude':     {'display': 'Gratitude',       'icon': '🙏'},
            'sleep':         {'display': 'Sleep',           'icon': '🌙'},
            'family':        {'display': 'Family',          'icon': '👨\u200d👩\u200d👧'},
            'growth':        {'display': 'Personal Growth', 'icon': '🌱'},
        }

        sorted_topics = sorted(
            topic_counts.items(), key=lambda x: x[1], reverse=True
        )[:10]

        topics_out = []
        for topic_key, count in sorted_topics:
            meta = TOPIC_META.get(topic_key, {
                'display': topic_key.replace('_', ' ').title(),
                'icon': '💬',
            })
            topics_out.append({
                'topic':   topic_key,
                'display': meta['display'],
                'icon':    meta['icon'],
                'count':   count,
            })

        return jsonify({
            'period':        period,
            'label':         label,
            'topics':        topics_out,
            'total_entries': len(journals),
            'has_data':      len(topics_out) > 0,
        }), 200

    except Exception as e:
        print('Error in get_journal_themes: {}'.format(e))
        return jsonify({'error': str(e)}), 500


# ============================================================================
# WELLBEING INDEX ROUTE
# Comprehensive, clinically-grounded wellness analysis.
# Single new route — zero changes to any existing routes, APIs, or logic.
# ============================================================================

@app.route('/api/wellness/<username>', methods=['GET'])
def get_wellness_index(username):
    """
    Computes a Wellbeing Index (0-100) on four clinical dimensions:

      Dim 1 — Recent Mood Quality    (30 pts)
        7-day mood average (1-5 scale), normalised to 0-30.
        Uses only the last 7 days, NOT an all-time average, so the score
        is responsive to how the user is actually doing right now.

      Dim 2 — Emotional Stability    (25 pts)
        Inverse of mood variance over the last 7 days.
        Low variance = stable emotional state (good), regardless of whether
        moods are high or low.  High variance = turbulent / unpredictable.
        This dimension rewards honest logging, not positivity-washing.

      Dim 3 — Reflective Engagement  (25 pts)
        How many of the last 7 days had at least one journal entry.
        Binary per day — rewards showing up, not writing happily.
        A difficult, negative journal entry scores the same as a positive one.

      Dim 4 — Weekly Trajectory      (20 pts)
        Direction of mood change vs the prior 7 days.
        Locked (0 pts) until 14 days of data exist — no free points for
        new users.  Magnitude of change is reflected, not just direction.

    Also returns:
      - Personal baseline band (after 14+ days of mood logs)
      - Today's emotional weather (one data-derived sentence)
      - Pattern Intelligence (2-3 personalised observations)
      - 30-day heatmap (mood + entry status per day)
      - Marginal gain hints ("Do X to gain +Y pts")

    No existing routes, APIs, or DB schemas modified.
    """
    import math as _math

    try:
        user = db.users.find_one({'username': username})
        if not user:
            return jsonify({'error': 'User not found'}), 404

        now        = datetime.utcnow()
        today_str  = now.strftime('%Y-%m-%d')

        # ── 1. Fetch 30 days of mood logs ────────────────────────────────────
        all_moods_raw = list(db.moods.find({'username': username}).sort('date', -1))
        mood_by_date = {}
        for m in all_moods_raw:
            d = m.get('date', '')
            if d and d not in mood_by_date:
                mood_by_date[d] = m.get('mood_value', 0) or 0

        last_30_dates = [(now - timedelta(days=i)).strftime('%Y-%m-%d') for i in range(29, -1, -1)]
        last_30       = [{'date': d, 'mood': mood_by_date.get(d)} for d in last_30_dates]

        last_7_moods  = [x['mood'] for x in last_30[-7:] if x['mood'] is not None]
        prev_7_moods  = [x['mood'] for x in last_30[-14:-7] if x['mood'] is not None]

        # ── 2. Fetch 30 days of journals ────────────────────────────────────
        thirty_ago = now - timedelta(days=29)
        journals_30 = list(db.journals.find({
            'username':  username,
            'timestamp': {'$gte': thirty_ago, '$lte': now}
        }).sort('timestamp', -1))

        journals_by_date = {}
        for j in journals_30:
            ts = j.get('timestamp')
            if ts:
                d = ts.strftime('%Y-%m-%d')
                journals_by_date.setdefault(d, []).append(j)

        last_7_days_with_entries = sum(
            1 for i in range(6, -1, -1)
            if (now - timedelta(days=i)).strftime('%Y-%m-%d') in journals_by_date
        )

        today_journals  = journals_by_date.get(today_str, [])
        today_sentiments = [j.get('sentiment', 'neutral') for j in today_journals]
        if 'crisis' in today_sentiments or today_sentiments.count('negative') > today_sentiments.count('positive'):
            today_sentiment = 'negative'
        elif today_sentiments.count('positive') >= today_sentiments.count('negative') and today_sentiments:
            today_sentiment = 'positive'
        elif today_sentiments:
            today_sentiment = 'neutral'
        else:
            today_sentiment = None

        # ── 3. Compute dimensions ────────────────────────────────────────────

        # Dim 1: Recent Mood Quality (30 pts)
        if last_7_moods:
            avg_7        = sum(last_7_moods) / len(last_7_moods)
            dim_mood_raw = (avg_7 - 1) / 4          # 0.0 (struggling) → 1.0 (joyful)
            dim_mood_pts = round(dim_mood_raw * 30)
            dim_mood_desc = 'Avg {}/5 this week'.format(round(avg_7, 1))
        else:
            avg_7         = None
            dim_mood_raw  = None
            dim_mood_pts  = 0
            dim_mood_desc = 'No mood logs this week'

        # Dim 2: Emotional Stability (25 pts)
        if len(last_7_moods) >= 3:
            mean_7       = sum(last_7_moods) / len(last_7_moods)
            variance_7   = sum((x - mean_7) ** 2 for x in last_7_moods) / len(last_7_moods)
            stability    = max(0.0, 1.0 - (variance_7 / 4.0))   # 4 = max theoretical variance on 1-5
            dim_stab_pts = round(stability * 25)
            dim_stab_raw = round(stability, 2)
            if stability > 0.78:
                stab_label = 'Stable'
            elif stability > 0.5:
                stab_label = 'Moderate'
            else:
                stab_label = 'Variable'
            dim_stab_desc = '{} emotional pattern this week'.format(stab_label)
            dim_stab_locked = False
        elif len(last_7_moods) == 2:
            variance_7   = ((last_7_moods[0] - last_7_moods[1]) ** 2) / 2.0
            stability    = max(0.0, 1.0 - (variance_7 / 4.0))
            dim_stab_pts = round(stability * 25)
            dim_stab_raw = round(stability, 2)
            dim_stab_desc = 'Based on 2 mood logs'
            dim_stab_locked = False
        else:
            dim_stab_pts  = 0
            dim_stab_raw  = None
            dim_stab_desc = 'Need 3+ mood logs to measure'
            dim_stab_locked = True

        # Dim 3: Reflective Engagement (25 pts)
        dim_eng_pts  = round((last_7_days_with_entries / 7.0) * 25)
        dim_eng_raw  = round(last_7_days_with_entries / 7.0, 2)
        dim_eng_desc = '{}/7 days with journal entries this week'.format(last_7_days_with_entries)

        # Dim 4: Weekly Trajectory (20 pts)
        has_trajectory = len(prev_7_moods) >= 2 and len(last_7_moods) >= 2
        if has_trajectory:
            cur_avg       = sum(last_7_moods) / len(last_7_moods)
            prv_avg       = sum(prev_7_moods) / len(prev_7_moods)
            mood_delta_v  = cur_avg - prv_avg
            # Map delta -4 → 0 pts,  0 → 10 pts,  +4 → 20 pts
            dim_traj_pts  = round(max(0, min(20, 10 + mood_delta_v * 2.5)))
            dim_traj_raw  = round(mood_delta_v, 2)
            if mood_delta_v > 0.3:
                traj_dir   = 'up'
                traj_icon  = '📈'
                traj_label = 'Improving ↗'
            elif mood_delta_v < -0.3:
                traj_dir   = 'down'
                traj_icon  = '📉'
                traj_label = 'Declining ↘'
            else:
                traj_dir   = 'stable'
                traj_icon  = '〰️'
                traj_label = 'Stable →'
            dim_traj_desc = '{} (prev week avg {})'.format(traj_label, round(prv_avg, 1))
            dim_traj_locked = False
        else:
            dim_traj_pts    = 0
            dim_traj_raw    = None
            traj_dir        = 'locked'
            traj_icon       = '🔒'
            dim_traj_desc   = 'Needs 2 weeks of mood data to unlock'
            dim_traj_locked = True
            cur_avg         = avg_7
            prv_avg         = None

        wellbeing_index = min(100, dim_mood_pts + dim_stab_pts + dim_eng_pts + dim_traj_pts)

        # Grade
        if wellbeing_index >= 85:
            grade = 'Excellent'
        elif wellbeing_index >= 70:
            grade = 'Good'
        elif wellbeing_index >= 50:
            grade = 'Fair'
        elif wellbeing_index >= 30:
            grade = 'Low'
        else:
            grade = 'Critical'

        # ── 4. Personal Baseline ─────────────────────────────────────────────
        all_30_moods = [x['mood'] for x in last_30 if x['mood'] is not None]
        has_baseline = len(all_30_moods) >= 14

        if has_baseline:
            bl_avg = sum(all_30_moods) / len(all_30_moods)
            bl_var = sum((x - bl_avg) ** 2 for x in all_30_moods) / len(all_30_moods)
            bl_std = _math.sqrt(bl_var) if bl_var > 0 else 0
            # Convert to score space (0-100)
            bl_avg_score = round((bl_avg - 1) / 4 * 100)
            baseline_low  = max(0,   round(bl_avg_score - bl_std * 12))
            baseline_high = min(100, round(bl_avg_score + bl_std * 12))
            if wellbeing_index > baseline_high + 4:
                bl_context = 'above_norm'
                bl_label   = 'Above your usual range'
            elif wellbeing_index < baseline_low - 4:
                bl_context = 'below_norm'
                bl_label   = 'Below your usual range'
            else:
                bl_context = 'within_norm'
                bl_label   = 'Within your usual range'
        else:
            baseline_low  = None
            baseline_high = None
            bl_context    = 'no_data'
            bl_label      = 'Log moods for 14+ days to unlock your personal range'

        # ── 5. Today's Emotional Weather ─────────────────────────────────────
        today_mood_val = mood_by_date.get(today_str)
        mood_label_map = {5: 'Joyful', 4: 'Peaceful', 3: 'Neutral', 2: 'Low', 1: 'Struggling'}

        if today_mood_val is not None and avg_7 is not None:
            ml    = mood_label_map.get(int(round(today_mood_val)), 'Neutral')
            diff  = today_mood_val - avg_7
            if diff > 0.8:
                weather = 'Feeling {} today — noticeably better than your weekly average'.format(ml)
            elif diff < -0.8:
                weather = 'Feeling {} today — harder than your recent average. That\'s okay'.format(ml)
            else:
                weather = 'Feeling {} today — consistent with your recent pattern'.format(ml)
        elif today_mood_val is not None:
            ml      = mood_label_map.get(int(round(today_mood_val)), 'Neutral')
            weather = 'Feeling {} today — mood logged ✓'.format(ml)
        elif today_journals:
            sent_weather = {
                'positive': 'Your writing today reads as positive — something good is happening 🌱',
                'negative': 'Your writing today sounds heavy — it takes courage to put it into words',
                'neutral':  'A reflective entry today — you showed up, and that counts',
            }
            weather = sent_weather.get(today_sentiment, 'You wrote today — that counts')
        else:
            weather = 'Mood not logged yet today — a quick check-in takes one second'

        # ── 6. Pattern Intelligence ───────────────────────────────────────────
        week_journals = []
        for i in range(6, -1, -1):
            d = (now - timedelta(days=i)).strftime('%Y-%m-%d')
            week_journals.extend(journals_by_date.get(d, []))

        topic_counts_week = {}
        for j in week_journals:
            for t in j.get('topics', []):
                if t and t != 'default':
                    topic_counts_week[t] = topic_counts_week.get(t, 0) + 1

        TOPIC_PATTERNS = {
            'anxiety': {
                'obs':     'Anxiety has appeared in multiple entries this week.',
                'meaning': 'Recurring anxiety in writing is a signal worth paying attention to, not pushing through.',
                'action':  'Try box breathing (4 counts in, hold 4, out 4, hold 4) before your next entry.',
                'col': '#ff6b8a', 'icon': '😰'
            },
            'work': {
                'obs':     'Work has been the dominant theme in your writing.',
                'meaning': 'When work occupies most of your mental space, burnout risk rises quietly.',
                'action':  'Write one non-work entry this week — even one paragraph about something else.',
                'col': '#3d9eff', 'icon': '💼'
            },
            'sadness': {
                'obs':     'Sadness has come up across several entries this week.',
                'meaning': 'Naming sadness is healthy. But sustained sadness across multiple days needs support.',
                'action':  'Consider reaching out to someone you trust, or talk to the AI companion.',
                'col': '#b16fff', 'icon': '😢'
            },
            'relationships': {
                'obs':     'Relationships have been on your mind a lot this week.',
                'meaning': 'Connection quality is one of the strongest predictors of wellbeing.',
                'action':  'Identify one relationship to invest in — even a short message makes a difference.',
                'col': '#00d4e0', 'icon': '❤️'
            },
            'overwhelmed': {
                'obs':     'Feeling overwhelmed came up frequently in your writing.',
                'meaning': 'Overload usually means too many open loops — not a lack of capability.',
                'action':  'Write a quick brain dump of everything on your mind. Then pick just one thing.',
                'col': '#ffd060', 'icon': '🌊'
            },
            'tired': {
                'obs':     'Fatigue and low energy have been recurring themes.',
                'meaning': 'Chronic tiredness affects emotional regulation, mood, and decision quality.',
                'action':  'Track your sleep this week. Even one more hour shifts your baseline mood.',
                'col': '#00e5a0', 'icon': '😴'
            },
        }

        patterns = []
        for topic, meta in TOPIC_PATTERNS.items():
            if topic_counts_week.get(topic, 0) >= 2 and len(patterns) < 2:
                patterns.append({
                    'type':        'topic',
                    'icon':        meta['icon'],
                    'col':         meta['col'],
                    'observation': meta['obs'],
                    'meaning':     meta['meaning'],
                    'action':      meta['action'],
                    'topic':       topic,
                })

        # Mood vs sentiment mismatch
        if week_journals and last_7_moods and len(patterns) < 3:
            w_avg   = sum(last_7_moods) / len(last_7_moods)
            neg_ct  = sum(1 for j in week_journals if j.get('sentiment') in ('negative', 'crisis'))
            pos_ct  = sum(1 for j in week_journals if j.get('sentiment') == 'positive')
            total_w = len(week_journals)
            if w_avg >= 3.5 and total_w > 0 and neg_ct / total_w >= 0.5:
                patterns.append({
                    'type': 'mismatch', 'icon': '🔍', 'col': '#ffd060',
                    'observation': "You're logging higher moods, but your journal entries read as negative.",
                    'meaning':     "This gap can mean we're keeping things 'fine' on the surface while carrying something heavier.",
                    'action':      "Try writing honestly about what's actually bothering you — just to name it.",
                })
            elif w_avg <= 2.5 and total_w > 0 and pos_ct / total_w >= 0.5 and len(patterns) < 3:
                patterns.append({
                    'type': 'mismatch', 'icon': '💡', 'col': '#00e5a0',
                    'observation': "Your mood logs are lower, but your journal entries are more positive.",
                    'meaning':     "Writing may be helping you find perspective even on hard days. That's a real skill.",
                    'action':      "Keep writing. The practice is clearly helping.",
                })

        # Trajectory note
        if has_trajectory and traj_dir != 'stable' and len(patterns) < 3:
            if traj_dir == 'up':
                patterns.append({
                    'type': 'trajectory', 'icon': '📈', 'col': '#00e5a0',
                    'observation': 'Your mood has been climbing this week (avg {} vs {} last week).'.format(
                        round(cur_avg, 1), round(prv_avg, 1)),
                    'meaning':     'Upward trends often follow small positive changes. Something is working.',
                    'action':      'Write down what has been different this week — anchor the pattern.',
                })
            else:
                patterns.append({
                    'type': 'trajectory', 'icon': '📉', 'col': '#ff6b8a',
                    'observation': 'Your mood has been declining this week (avg {} vs {} last week).'.format(
                        round(cur_avg, 1), round(prv_avg, 1)),
                    'meaning':     'Downward trends are often temporary, but they deserve acknowledgment.',
                    'action':      "Before you sleep tonight, write one sentence about what's weighing on you.",
                })

        # Fallback when no patterns
        if not patterns:
            if last_7_days_with_entries == 0 and not last_7_moods:
                patterns.append({
                    'type': 'new_user', 'icon': '🌱', 'col': '#00e5a0',
                    'observation': 'Start logging your mood and journaling to unlock personalised insights.',
                    'meaning':     'Pattern Intelligence needs a few days of data to generate meaningful observations.',
                    'action':      'Log your mood today and write one short entry — even a sentence counts.',
                })
            elif last_7_days_with_entries >= 5:
                patterns.append({
                    'type': 'consistency', 'icon': '✨', 'col': '#00e5a0',
                    'observation': 'You journaled {} of the last 7 days.'.format(last_7_days_with_entries),
                    'meaning':     'Showing up consistently is one of the strongest predictors of long-term wellbeing.',
                    'action':      "You're building something real. Keep it going.",
                })
            else:
                patterns.append({
                    'type': 'nudge', 'icon': '💭', 'col': '#3d9eff',
                    'observation': "Not enough data yet for personalised patterns.",
                    'meaning':     'A few more days of mood logs and journal entries will unlock specific insights.',
                    'action':      'Log your mood and write a journal entry today.',
                })

        # ── 7. 30-day heatmap ────────────────────────────────────────────────
        heatmap = []
        for entry in last_30:
            d          = entry['date']
            day_js     = journals_by_date.get(d, [])
            has_entry  = len(day_js) > 0
            day_sents  = [j.get('sentiment', 'neutral') for j in day_js]
            if 'crisis' in day_sents:
                sent = 'crisis'
            elif day_sents.count('negative') > day_sents.count('positive'):
                sent = 'negative'
            elif day_sents.count('positive') > day_sents.count('negative') and day_sents:
                sent = 'positive'
            elif day_sents:
                sent = 'neutral'
            else:
                sent = None
            heatmap.append({
                'date':        d,
                'mood':        entry['mood'],
                'has_entry':   has_entry,
                'entry_count': len(day_js),
                'sentiment':   sent,
            })

        # ── 8. Marginal gain hints ────────────────────────────────────────────
        marginal_gains = []
        if dim_mood_pts < 27 and last_7_moods:
            proj_mood = ((sum(last_7_moods) + 4.0) / (len(last_7_moods) + 1) - 1) / 4 * 30
            gain = max(1, round(proj_mood - dim_mood_pts))
            marginal_gains.append({
                'action': 'Log your mood for one more day this week',
                'gain':   gain,
                'dim':    'Recent Mood'
            })
        if dim_eng_pts < 22:
            days_more = max(1, 5 - last_7_days_with_entries)
            proj_eng  = min(7, last_7_days_with_entries + days_more) / 7.0 * 25
            gain = max(1, round(proj_eng - dim_eng_pts))
            marginal_gains.append({
                'action': 'Write {} more journal entr{} this week'.format(
                    days_more, 'y' if days_more == 1 else 'ies'),
                'gain':   gain,
                'dim':    'Reflective Engagement'
            })
        marginal_gains.sort(key=lambda x: x['gain'], reverse=True)

        # ── Assemble ──────────────────────────────────────────────────────────
        return jsonify({
            'wellbeing_index': wellbeing_index,
            'grade':           grade,

            'dimensions': [
                {
                    'key':    'mood',
                    'label':  'Recent Mood',
                    'icon':   '😊',
                    'col':    '#00e5a0',
                    'pts':    dim_mood_pts,
                    'max':    30,
                    'raw':    dim_mood_raw,
                    'locked': len(last_7_moods) == 0,
                    'desc':   dim_mood_desc,
                    'unlock': 'Log your mood to unlock',
                },
                {
                    'key':    'stability',
                    'label':  'Emotional Stability',
                    'icon':   '⚖️',
                    'col':    '#3d9eff',
                    'pts':    dim_stab_pts,
                    'max':    25,
                    'raw':    dim_stab_raw,
                    'locked': dim_stab_locked,
                    'desc':   dim_stab_desc,
                    'unlock': 'Log mood on 3+ days this week',
                },
                {
                    'key':    'engagement',
                    'label':  'Reflective Engagement',
                    'icon':   '✍️',
                    'col':    '#b16fff',
                    'pts':    dim_eng_pts,
                    'max':    25,
                    'raw':    dim_eng_raw,
                    'locked': False,
                    'desc':   dim_eng_desc,
                    'unlock': None,
                },
                {
                    'key':    'trajectory',
                    'label':  'Weekly Trajectory',
                    'icon':   traj_icon,
                    'col':    '#ff6b8a',
                    'pts':    dim_traj_pts,
                    'max':    20,
                    'raw':    dim_traj_raw,
                    'locked': dim_traj_locked,
                    'desc':   dim_traj_desc,
                    'unlock': 'Journal for 2 weeks to unlock',
                },
            ],

            'baseline': {
                'available': has_baseline,
                'low':       baseline_low,
                'high':      baseline_high,
                'context':   bl_context,
                'label':     bl_label,
            },

            'today_weather':   weather,
            'today_mood':      today_mood_val,
            'today_has_entry': len(today_journals) > 0,

            'patterns':        patterns,
            'heatmap':         heatmap,
            'marginal_gains':  marginal_gains[:2],

            'days_tracked': len(all_30_moods),
            'has_data':     len(last_7_moods) > 0 or last_7_days_with_entries > 0,
        }), 200

    except Exception as e:
        import traceback
        print('Error in get_wellness_index: {}'.format(e))
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500




# ============================================================================
# MENTAL HEALTH PASSPORT — PDF GENERATOR
# New route only. Zero changes to existing routes, logic, or DB schemas.
# Endpoint: GET /api/passport/<username>?days=90&consent=true
# Returns:  application/pdf  (inline or attachment)
# ============================================================================

@app.route('/api/passport/<username>', methods=['GET'])
def generate_passport(username):
    """
    Generates a one-page clinical Mental Health Passport PDF for the user.

    Pulls from existing collections:
      db.users      — profile fields
      db.moods      — mood history for trend chart
      db.journals   — sentiment, emotions, themes, word counts
      db.moods      — average, last, streak

    No new DB collections. No changes to existing endpoints.
    Requires ?consent=true query param (explicit user opt-in).
    """
    from reportlab.pdfgen import canvas as _canvas
    from reportlab.lib.pagesizes import A4
    from reportlab.lib import colors as _colors
    from reportlab.lib.units import mm
    import math as _math

    # ── Guard: explicit consent required ─────────────────────────────────────
    if request.args.get('consent', '').lower() != 'true':
        return jsonify({'error': 'Consent required. Add ?consent=true to the request.'}), 400

    days_param = int(request.args.get('days', 90))
    if days_param not in (30, 60, 90):
        days_param = 90

    try:
        user = db.users.find_one({'username': username})
        if not user:
            return jsonify({'error': 'User not found'}), 404

        now        = datetime.utcnow()
        since      = now - timedelta(days=days_param)
        since_str  = since.strftime('%Y-%m-%d')
        today_str  = now.strftime('%Y-%m-%d')
        generated  = now.strftime('%B %d, %Y at %H:%M UTC')
        period_lbl = f'Last {days_param} days  ({since.strftime("%b %d")} – {now.strftime("%b %d, %Y")})'

        # ── Fetch mood data ──────────────────────────────────────────────────
        all_moods_raw = list(db.moods.find({'username': username}).sort('date', 1))
        mood_by_date  = {}
        for m in all_moods_raw:
            d = m.get('date', '')
            if d and d >= since_str:
                mood_by_date[d] = m.get('mood_value') or 0

        mood_values = [v for v in mood_by_date.values() if v]
        avg_mood    = round(sum(mood_values) / len(mood_values), 2) if mood_values else None
        mood_days   = len(mood_by_date)

        # Build daily mood series (one slot per day in period)
        daily_slots = []
        for i in range(days_param):
            d   = (since + timedelta(days=i)).strftime('%Y-%m-%d')
            val = mood_by_date.get(d)
            daily_slots.append({'date': d, 'val': val})

        # Aggregate into weeks for the bar chart (up to 13 weeks)
        week_buckets = []
        for i in range(0, len(daily_slots), 7):
            chunk  = daily_slots[i:i+7]
            vals   = [x['val'] for x in chunk if x['val']]
            start  = chunk[0]['date']
            label  = datetime.strptime(start, '%Y-%m-%d').strftime('%b %d')
            week_buckets.append({
                'label': label,
                'avg':   round(sum(vals)/len(vals), 2) if vals else None,
                'count': len(vals),
            })

        # Streak
        streak = 0
        check_d = datetime.strptime(today_str, '%Y-%m-%d')
        all_mood_dates = {m.get('date') for m in all_moods_raw}
        for _ in range(365):
            if check_d.strftime('%Y-%m-%d') in all_mood_dates:
                streak += 1
                check_d -= timedelta(days=1)
            else:
                break

        # ── Fetch journal data ───────────────────────────────────────────────
        journals = list(db.journals.find({
            'username':  username,
            'timestamp': {'$gte': since, '$lte': now}
        }).sort('timestamp', 1))

        total_entries = len(journals)

        # Sentiment distribution
        sent_counts = {'positive': 0, 'neutral': 0, 'negative': 0, 'crisis': 0}
        for j in journals:
            s = j.get('sentiment', 'neutral')
            sent_counts[s] = sent_counts.get(s, 0) + 1

        # Dominant emotions (moods array in each journal entry)
        emotion_counts = {}
        for j in journals:
            for mood in j.get('moods', []):
                if mood:
                    emotion_counts[mood] = emotion_counts.get(mood, 0) + 1
        top_emotions = sorted(emotion_counts.items(), key=lambda x: x[1], reverse=True)[:6]

        # Recurring themes (topics + tags)
        theme_counts = {}
        for j in journals:
            for t in list(j.get('topics', [])) + list(j.get('tags', [])):
                if t and t not in ('default', ''):
                    theme_counts[t] = theme_counts.get(t, 0) + 1
        top_themes = sorted(theme_counts.items(), key=lambda x: x[1], reverse=True)[:8]

        # Average word count per entry
        total_words = sum(len(j.get('content', '').split()) for j in journals)
        avg_words   = round(total_words / total_entries) if total_entries else 0

        # Writing consistency: days with at least one entry
        entry_dates = set()
        for j in journals:
            ts = j.get('timestamp')
            if ts:
                entry_dates.add(ts.strftime('%Y-%m-%d'))
        writing_days = len(entry_dates)

        # Wellness dimensions from recent 7-day window
        last_7 = [daily_slots[i] for i in range(max(0, len(daily_slots)-7), len(daily_slots))]
        l7_vals = [x['val'] for x in last_7 if x['val']]
        wi_score = None
        if l7_vals:
            m7 = sum(l7_vals) / len(l7_vals)
            dim_mood = round((m7 - 1) / 4 * 30)
            if len(l7_vals) >= 2:
                variance = sum((x - m7)**2 for x in l7_vals) / len(l7_vals)
                dim_stab = round(max(0.0, 1.0 - variance / 4.0) * 25)
            else:
                dim_stab = None
            seven_ago_str = (now - timedelta(days=6)).strftime('%Y-%m-%d')
            j7_days = sum(1 for d in entry_dates if d >= seven_ago_str)
            dim_eng = round(j7_days / 7 * 25)
            wi_score = dim_mood + (dim_stab or 0) + dim_eng
        else:
            dim_mood = dim_stab = dim_eng = None

        # ── Profile fields ───────────────────────────────────────────────────
        display_name = user.get('full_name') or username
        age_str      = str(user.get('age'))  if user.get('age')    else None
        gender_map   = {'male':'Male','female':'Female','non_binary':'Non-binary',
                        'other':'Other','prefer_not_to_say':'Prefer not to say','':'—'}
        gender_str   = gender_map.get(user.get('gender',''), user.get('gender')) or None
        location_str = ', '.join(filter(None, [user.get('state'), user.get('country')])) or None
        member_since = user.get('created_at').strftime('%B %Y') if user.get('created_at') else None

        # ── Build PDF with canvas ────────────────────────────────────────────
        buf    = io.BytesIO()
        W, H   = A4          # 595.27 x 841.89 pt
        c      = _canvas.Canvas(buf, pagesize=A4)

        # ── Colour palette ───────────────────────────────────────────────────
        CLR_ACCENT  = _colors.HexColor('#00c48c')   # teal-green
        CLR_BLUE    = _colors.HexColor('#3d9eff')
        CLR_ROSE    = _colors.HexColor('#ff6b8a')
        CLR_GOLD    = _colors.HexColor('#ffd060')
        CLR_VIOLET  = _colors.HexColor('#b16fff')
        CLR_INK     = _colors.HexColor('#0d1f17')   # near-black
        CLR_MUTED   = _colors.HexColor('#6b8f78')
        CLR_LIGHT   = _colors.HexColor('#f0f8f4')
        CLR_BORDER  = _colors.HexColor('#d4ede3')
        CLR_WHITE   = _colors.white
        CLR_NEG     = _colors.HexColor('#ff6b8a')
        CLR_POS     = _colors.HexColor('#00c48c')
        CLR_NEU     = _colors.HexColor('#3d9eff')
        CLR_BAR_BG  = _colors.HexColor('#e8f5ee')
        MOOD_COLORS  = [None,
                        _colors.HexColor('#ff6b8a'),  # 1 struggling
                        _colors.HexColor('#ffd060'),  # 2 low
                        _colors.HexColor('#3d9eff'),  # 3 neutral
                        _colors.HexColor('#00d4e0'),  # 4 peaceful
                        _colors.HexColor('#00c48c')]  # 5 joyful

        def hex_to_rgb(hx):
            hx = hx.lstrip('#')
            return tuple(int(hx[i:i+2],16)/255 for i in (0,2,4))

        MARGIN_L = 22*mm
        MARGIN_R = 22*mm
        BODY_W   = W - MARGIN_L - MARGIN_R
        y        = H     # current y cursor (top of page)

        # ════════════════════════════════════════════════════════════════════
        # HEADER BAND
        # ════════════════════════════════════════════════════════════════════
        HEADER_H = 52*mm
        c.setFillColor(CLR_INK)
        c.rect(0, H - HEADER_H, W, HEADER_H, fill=1, stroke=0)

        # Accent stripe
        c.setFillColor(CLR_ACCENT)
        c.rect(0, H - HEADER_H, 4*mm, HEADER_H, fill=1, stroke=0)

        # Diagonal gradient feel — subtle lighter block top-right
        c.setFillColorRGB(1,1,1,0.03)
        c.rect(W*0.55, H - HEADER_H, W*0.45, HEADER_H, fill=1, stroke=0)

        # Logo area
        c.setFillColor(CLR_ACCENT)
        c.setFont('Helvetica-Bold', 9)
        c.drawString(MARGIN_L + 2*mm, H - 14*mm, 'HEALTHSPHERE')
        c.setFillColor(CLR_WHITE)
        c.setFont('Helvetica', 7)
        c.drawString(MARGIN_L + 2*mm, H - 19*mm, 'Mental Health Companion')

        # Document title
        c.setFillColor(CLR_WHITE)
        c.setFont('Helvetica-Bold', 18)
        c.drawString(MARGIN_L + 2*mm, H - 31*mm, 'Mental Health Passport')
        c.setFont('Helvetica', 8)
        c.setFillColor(CLR_ACCENT)
        c.drawString(MARGIN_L + 2*mm, H - 38*mm, 'CONFIDENTIAL CLINICAL SUMMARY  —  PREPARED FOR THERAPEUTIC USE')

        # Right side: generated info
        c.setFillColor(CLR_WHITE)
        c.setFont('Helvetica', 7.5)
        c.drawRightString(W - MARGIN_R, H - 14*mm, f'Generated: {generated}')
        c.drawRightString(W - MARGIN_R, H - 20*mm, f'Period: {period_lbl}')
        c.drawRightString(W - MARGIN_R, H - 26*mm, f'Patient username: @{username}')
        c.setFillColor(CLR_ACCENT)
        c.setFont('Helvetica-Bold', 7)
        c.drawRightString(W - MARGIN_R, H - 34*mm, '⚠  PATIENT CONSENT OBTAINED')

        y = H - HEADER_H - 6*mm

        # ════════════════════════════════════════════════════════════════════
        # PATIENT INFO STRIP
        # ════════════════════════════════════════════════════════════════════
        STRIP_H = 22*mm
        c.setFillColor(CLR_LIGHT)
        c.roundRect(MARGIN_L, y - STRIP_H, BODY_W, STRIP_H, 4, fill=1, stroke=0)
        c.setStrokeColor(CLR_BORDER)
        c.setLineWidth(0.5)
        c.roundRect(MARGIN_L, y - STRIP_H, BODY_W, STRIP_H, 4, fill=0, stroke=1)

        # Avatar circle
        cx_av = MARGIN_L + 12*mm
        cy_av = y - STRIP_H/2
        c.setFillColor(CLR_ACCENT)
        c.circle(cx_av, cy_av, 8*mm, fill=1, stroke=0)
        c.setFillColor(CLR_WHITE)
        c.setFont('Helvetica-Bold', 14)
        init = (display_name[0] if display_name else 'U').upper()
        c.drawCentredString(cx_av, cy_av - 5, init)

        # Patient text
        tx = MARGIN_L + 24*mm
        c.setFillColor(CLR_INK)
        c.setFont('Helvetica-Bold', 11)
        c.drawString(tx, y - 9*mm, display_name)
        c.setFont('Helvetica', 7.5)
        c.setFillColor(CLR_MUTED)
        meta_parts = [f'@{username}']
        if age_str:    meta_parts.append(f'Age {age_str}')
        if gender_str and gender_str not in ('—','Prefer not to say'): meta_parts.append(gender_str)
        if location_str: meta_parts.append(location_str)
        c.drawString(tx, y - 14*mm, '   ·   '.join(meta_parts))
        if member_since:
            c.drawString(tx, y - 18.5*mm, f'Member since {member_since}')

        # Right: quick stats
        stat_x = W - MARGIN_R - 60*mm
        stat_y = y - 7*mm
        for i, (val, lbl) in enumerate([
            (str(total_entries), 'Journal Entries'),
            (str(mood_days),     'Mood Logs'),
            (f'{streak}d',       'Current Streak'),
        ]):
            sx = stat_x + i * 22*mm
            c.setFont('Helvetica-Bold', 11)
            c.setFillColor(CLR_ACCENT)
            c.drawCentredString(sx, stat_y, val)
            c.setFont('Helvetica', 6.5)
            c.setFillColor(CLR_MUTED)
            c.drawCentredString(sx, stat_y - 6*mm, lbl)

        y -= STRIP_H + 5*mm

        # ════════════════════════════════════════════════════════════════════
        # TWO-COLUMN LAYOUT  (left 58% | right 38%)
        # ════════════════════════════════════════════════════════════════════
        COL_GAP  = 5*mm
        COL_L_W  = BODY_W * 0.59
        COL_R_W  = BODY_W - COL_L_W - COL_GAP
        COL_L_X  = MARGIN_L
        COL_R_X  = MARGIN_L + COL_L_W + COL_GAP
        col_l_y  = y
        col_r_y  = y

        # ── Helper: section header ───────────────────────────────────────────
        def sec_header(cx, cy, title, icon='', w=None):
            if w is None: w = COL_L_W
            c.setFillColor(CLR_INK)
            c.setFont('Helvetica-Bold', 7)
            c.drawString(cx, cy, f'{icon}  {title}' if icon else title)
            c.setStrokeColor(CLR_BORDER)
            c.setLineWidth(0.5)
            c.line(cx, cy - 2*mm, cx + w, cy - 2*mm)
            return cy - 5.5*mm

        def pct_bar(cx, cy, pct, bar_w, bar_h, color, bg=None):
            """Draw a mini horizontal percentage bar."""
            if bg:
                c.setFillColor(bg)
                c.roundRect(cx, cy, bar_w, bar_h, 1, fill=1, stroke=0)
            fill_w = max(2, bar_w * min(1, max(0, pct)))
            c.setFillColor(color)
            c.roundRect(cx, cy, fill_w, bar_h, 1, fill=1, stroke=0)

        # ════════════════════════════════════════════════════════════════════
        # LEFT COLUMN — MOOD TREND CHART
        # ════════════════════════════════════════════════════════════════════
        col_l_y = sec_header(COL_L_X, col_l_y, 'MOOD TREND', icon='◉')

        CHART_H = 32*mm
        CHART_W = COL_L_W
        CHART_X = COL_L_X
        CHART_Y = col_l_y - CHART_H

        # Chart background
        c.setFillColor(_colors.HexColor('#f7fcf9'))
        c.roundRect(CHART_X, CHART_Y, CHART_W, CHART_H, 3, fill=1, stroke=0)
        c.setStrokeColor(CLR_BORDER)
        c.setLineWidth(0.4)
        c.roundRect(CHART_X, CHART_Y, CHART_W, CHART_H, 3, fill=0, stroke=1)

        # Grid lines (mood 1-5 mapped to chart height)
        GRID_LEVELS = [1, 2, 3, 4, 5]
        for gl in GRID_LEVELS:
            gy = CHART_Y + (gl - 1) / 4 * (CHART_H - 6*mm) + 2*mm
            c.setStrokeColor(CLR_BORDER)
            c.setLineWidth(0.25)
            c.line(CHART_X + 2*mm, gy, CHART_X + CHART_W - 2*mm, gy)
            # y-axis label
            mood_lbl_map = {1:'1', 2:'2', 3:'3', 4:'4', 5:'5'}
            c.setFillColor(CLR_MUTED)
            c.setFont('Helvetica', 5)
            c.drawString(CHART_X + 0.5*mm, gy - 1.5, mood_lbl_map[gl])

        # Plot bars
        buckets_valid = [b for b in week_buckets]
        n_buckets = len(buckets_valid)
        if n_buckets > 0:
            BAR_AREA_X = CHART_X + 5*mm
            BAR_AREA_W = CHART_W - 7*mm
            bar_w_each = BAR_AREA_W / n_buckets
            bar_inner  = bar_w_each * 0.62

            for i, bk in enumerate(buckets_valid):
                bx = BAR_AREA_X + i * bar_w_each + (bar_w_each - bar_inner) / 2
                if bk['avg'] is not None:
                    norm_h = (bk['avg'] - 1) / 4
                    bar_h  = max(1.5*mm, norm_h * (CHART_H - 10*mm))
                    bar_y  = CHART_Y + 4*mm
                    # colour by mood level
                    mi = min(5, max(1, round(bk['avg'])))
                    bar_color = MOOD_COLORS[mi]
                    # shadow / background bar
                    c.setFillColor(CLR_BAR_BG)
                    c.roundRect(bx, bar_y, bar_inner, CHART_H - 10*mm, 1.5, fill=1, stroke=0)
                    # fill bar
                    c.setFillColor(bar_color)
                    c.roundRect(bx, bar_y, bar_inner, bar_h, 1.5, fill=1, stroke=0)
                    # label above bar
                    if bar_h > 5*mm:
                        c.setFillColor(CLR_WHITE)
                        c.setFont('Helvetica-Bold', 5)
                        c.drawCentredString(bx + bar_inner/2, bar_y + bar_h - 4, f'{bk["avg"]:.1f}')
                else:
                    # no data — dotted empty bar
                    c.setFillColor(CLR_BAR_BG)
                    c.roundRect(bx, CHART_Y + 4*mm, bar_inner, 3*mm, 1, fill=1, stroke=0)

                # x-axis label every other week to avoid crowding
                if i % 2 == 0 or n_buckets <= 6:
                    c.setFillColor(CLR_MUTED)
                    c.setFont('Helvetica', 4.5)
                    c.drawCentredString(bx + bar_inner/2, CHART_Y + 1*mm, bk['label'])

        # Average line
        if avg_mood is not None and n_buckets > 0:
            avg_y = CHART_Y + 4*mm + (avg_mood - 1) / 4 * (CHART_H - 10*mm)
            c.setStrokeColor(CLR_ACCENT)
            c.setLineWidth(0.7)
            c.setDash([2, 2])
            c.line(CHART_X + 5*mm, avg_y, CHART_X + CHART_W - 2*mm, avg_y)
            c.setDash([])
            c.setFillColor(CLR_ACCENT)
            c.setFont('Helvetica-Bold', 5)
            c.drawRightString(CHART_X + CHART_W - 1*mm, avg_y + 1, f'avg {avg_mood}')

        col_l_y = CHART_Y - 4*mm

        # ── Average mood key stat ────────────────────────────────────────────
        if avg_mood is not None:
            mi = min(5, max(1, round(avg_mood)))
            mood_label_map = {1:'Struggling', 2:'Low', 3:'Neutral', 4:'Peaceful', 5:'Joyful'}
            ml = mood_label_map.get(mi, 'Neutral')
            c.setFillColor(MOOD_COLORS[mi])
            c.roundRect(COL_L_X, col_l_y - 6*mm, COL_L_W, 5.5*mm, 3, fill=1, stroke=0)
            c.setFillColor(CLR_WHITE)
            c.setFont('Helvetica-Bold', 7)
            c.drawString(COL_L_X + 3*mm, col_l_y - 3.5*mm,
                         f'Average mood: {avg_mood}/5  —  {ml}  ·  {mood_days} days tracked  ·  avg {avg_words} words/entry')
            col_l_y -= 8*mm

        col_l_y -= 2*mm

        # ════════════════════════════════════════════════════════════════════
        # LEFT — SENTIMENT DISTRIBUTION
        # ════════════════════════════════════════════════════════════════════
        col_l_y = sec_header(COL_L_X, col_l_y, 'JOURNAL SENTIMENT DISTRIBUTION', w=COL_L_W)

        sent_total = max(1, total_entries)
        SENT_DEFS  = [
            ('Positive',  sent_counts.get('positive', 0), CLR_POS),
            ('Neutral',   sent_counts.get('neutral',  0), CLR_NEU),
            ('Difficult', sent_counts.get('negative', 0) + sent_counts.get('crisis', 0), CLR_NEG),
        ]
        for (lbl, cnt, col) in SENT_DEFS:
            pct_val = cnt / sent_total
            c.setFillColor(CLR_INK)
            c.setFont('Helvetica', 7)
            c.drawString(COL_L_X, col_l_y, lbl)
            c.setFont('Helvetica-Bold', 7)
            c.setFillColor(col)
            pct_s = f'{round(pct_val*100)}%  ({cnt})'
            c.drawRightString(COL_L_X + COL_L_W, col_l_y, pct_s)
            col_l_y -= 2*mm
            pct_bar(COL_L_X, col_l_y, pct_val, COL_L_W, 3*mm, col, bg=CLR_BAR_BG)
            col_l_y -= 5*mm

        col_l_y -= 2*mm

        # ════════════════════════════════════════════════════════════════════
        # LEFT — WRITING PATTERNS
        # ════════════════════════════════════════════════════════════════════
        col_l_y = sec_header(COL_L_X, col_l_y, 'WRITING PATTERNS', w=COL_L_W)

        wp_items = [
            (f'{total_entries} entries',          'Total journal entries in period'),
            (f'{writing_days} days',              'Days with at least one entry'),
            (f'{avg_words} words',                'Average words per entry'),
            (f'{streak} day streak',              'Current consecutive-day streak'),
        ]
        for val_s, desc_s in wp_items:
            c.setFillColor(CLR_ACCENT)
            c.setFont('Helvetica-Bold', 7)
            c.drawString(COL_L_X, col_l_y, val_s)
            c.setFillColor(CLR_MUTED)
            c.setFont('Helvetica', 6.5)
            c.drawString(COL_L_X + 22*mm, col_l_y, desc_s)
            col_l_y -= 4.5*mm

        # ════════════════════════════════════════════════════════════════════
        # RIGHT COLUMN — DOMINANT EMOTIONS
        # ════════════════════════════════════════════════════════════════════
        col_r_y = sec_header(COL_R_X, col_r_y, 'DOMINANT EMOTIONS', w=COL_R_W)

        EMO_COLORS = [CLR_ACCENT, CLR_BLUE, CLR_VIOLET, CLR_GOLD, CLR_NEG, CLR_NEU]
        if top_emotions:
            max_emo = top_emotions[0][1]
            for idx, (emo, cnt) in enumerate(top_emotions):
                col_e = EMO_COLORS[idx % len(EMO_COLORS)]
                pct_e = cnt / max(1, max_emo)
                c.setFillColor(CLR_INK)
                c.setFont('Helvetica', 7)
                c.drawString(COL_R_X, col_r_y, emo.capitalize())
                c.setFillColor(col_e)
                c.setFont('Helvetica-Bold', 7)
                c.drawRightString(COL_R_X + COL_R_W, col_r_y, str(cnt))
                col_r_y -= 2*mm
                pct_bar(COL_R_X, col_r_y, pct_e, COL_R_W, 2.5*mm, col_e, bg=CLR_BAR_BG)
                col_r_y -= 5*mm
        else:
            c.setFillColor(CLR_MUTED)
            c.setFont('Helvetica', 7)
            c.drawString(COL_R_X, col_r_y, 'No emotion data in period.')
            col_r_y -= 5*mm

        col_r_y -= 3*mm

        # ════════════════════════════════════════════════════════════════════
        # RIGHT — RECURRING THEMES
        # ════════════════════════════════════════════════════════════════════
        col_r_y = sec_header(COL_R_X, col_r_y, 'RECURRING THEMES', w=COL_R_W)

        if top_themes:
            max_th = top_themes[0][1]
            CHIP_COLORS = [CLR_ACCENT, CLR_BLUE, CLR_VIOLET, CLR_GOLD, CLR_NEG,
                           CLR_NEU, CLR_ACCENT, CLR_BLUE]
            chip_x = COL_R_X
            chip_y = col_r_y
            CHIP_H = 4.5*mm
            CHIP_PAD_X = 2*mm
            for idx, (theme, cnt) in enumerate(top_themes):
                label_s = f'{theme.replace("_"," ").title()} ({cnt})'
                c.setFont('Helvetica', 6.5)
                tw = c.stringWidth(label_s, 'Helvetica', 6.5) + 2*CHIP_PAD_X
                if chip_x + tw > COL_R_X + COL_R_W:
                    chip_x = COL_R_X
                    chip_y -= CHIP_H + 1.5*mm
                chip_col = CHIP_COLORS[idx % len(CHIP_COLORS)]
                c.setFillColor(_colors.HexColor('#e8f5ee'))
                c.roundRect(chip_x, chip_y - CHIP_H + 1*mm, tw, CHIP_H, 2, fill=1, stroke=0)
                c.setFillColor(chip_col)
                c.setFont('Helvetica-Bold', 6.5)
                c.drawString(chip_x + CHIP_PAD_X, chip_y - CHIP_H + 2.5*mm, label_s)
                chip_x += tw + 2*mm
            col_r_y = chip_y - CHIP_H - 3*mm
        else:
            c.setFillColor(CLR_MUTED)
            c.setFont('Helvetica', 7)
            c.drawString(COL_R_X, col_r_y, 'No theme data in period.')
            col_r_y -= 5*mm

        col_r_y -= 4*mm

        # ════════════════════════════════════════════════════════════════════
        # RIGHT — WELLNESS DIMENSIONS (mini)
        # ════════════════════════════════════════════════════════════════════
        if dim_mood is not None:
            col_r_y = sec_header(COL_R_X, col_r_y, 'RECENT WELLNESS (7-DAY)', w=COL_R_W)

            DIM_DEFS = [
                ('Mood Quality',    dim_mood, 30, CLR_ACCENT),
                ('Stability',       dim_stab, 25, CLR_BLUE),
                ('Engagement',      dim_eng,  25, CLR_VIOLET),
            ]
            for dlbl, dval, dmax, dcol in DIM_DEFS:
                if dval is None:
                    continue
                c.setFillColor(CLR_INK)
                c.setFont('Helvetica', 6.5)
                c.drawString(COL_R_X, col_r_y, dlbl)
                c.setFont('Helvetica-Bold', 6.5)
                c.setFillColor(dcol)
                c.drawRightString(COL_R_X + COL_R_W, col_r_y, f'{dval}/{dmax}')
                col_r_y -= 2*mm
                pct_bar(COL_R_X, col_r_y, dval/dmax, COL_R_W, 2.5*mm, dcol, bg=CLR_BAR_BG)
                col_r_y -= 5.5*mm

            if wi_score is not None:
                c.setFillColor(CLR_INK)
                c.setFont('Helvetica-Bold', 7)
                c.drawString(COL_R_X, col_r_y, f'Composite score: {wi_score}/80')
                col_r_y -= 5*mm

        # ════════════════════════════════════════════════════════════════════
        # FULL-WIDTH — CLINICAL NOTES (THERAPIST USE)
        # ════════════════════════════════════════════════════════════════════
        notes_y = min(col_l_y, col_r_y) - 4*mm
        notes_y = sec_header(MARGIN_L, notes_y, 'CLINICAL NOTES  (for therapist / clinician use)', w=BODY_W)

        NOTE_BOX_H = 28*mm
        c.setFillColor(_colors.HexColor('#fafffe'))
        c.roundRect(MARGIN_L, notes_y - NOTE_BOX_H, BODY_W, NOTE_BOX_H, 3, fill=1, stroke=0)
        c.setStrokeColor(CLR_BORDER)
        c.setLineWidth(0.5)
        c.roundRect(MARGIN_L, notes_y - NOTE_BOX_H, BODY_W, NOTE_BOX_H, 3, fill=0, stroke=1)

        # Ruled lines inside notes box
        c.setStrokeColor(CLR_BORDER)
        c.setLineWidth(0.3)
        for li in range(1, 5):
            ly = notes_y - NOTE_BOX_H + li * (NOTE_BOX_H / 5)
            c.line(MARGIN_L + 4*mm, ly, MARGIN_L + BODY_W - 4*mm, ly)

        c.setFillColor(CLR_MUTED)
        c.setFont('Helvetica', 6)
        c.drawString(MARGIN_L + 4*mm, notes_y - NOTE_BOX_H + 2*mm,
                     'Session date: ____________________    Clinician: ____________________    Next review: ____________________')

        notes_y -= NOTE_BOX_H + 3*mm

        # ════════════════════════════════════════════════════════════════════
        # FOOTER
        # ════════════════════════════════════════════════════════════════════
        FOOT_Y = 10*mm
        c.setFillColor(CLR_LIGHT)
        c.rect(0, 0, W, FOOT_Y + 4*mm, fill=1, stroke=0)
        c.setStrokeColor(CLR_BORDER)
        c.setLineWidth(0.4)
        c.line(0, FOOT_Y + 4*mm, W, FOOT_Y + 4*mm)

        c.setFillColor(CLR_MUTED)
        c.setFont('Helvetica', 5.5)
        disclaimer = (
            'This document is a self-reported data summary generated by HealthSphere. '
            'It is not a clinical diagnosis or medical report. '
            'For clinical decisions, consult a licensed mental health professional. '
            'This document should be treated as confidential.'
        )
        c.drawCentredString(W/2, FOOT_Y + 1*mm, disclaimer)

        c.setFillColor(CLR_ACCENT)
        c.setFont('Helvetica-Bold', 5.5)
        c.drawString(MARGIN_L, FOOT_Y + 1*mm, 'HealthSphere  ·  healthsphere.app')
        c.setFillColor(CLR_MUTED)
        c.setFont('Helvetica', 5.5)
        c.drawRightString(W - MARGIN_R, FOOT_Y + 1*mm, f'Page 1 of 1  ·  Generated {now.strftime("%Y-%m-%d")}')

        # ── Finalise ─────────────────────────────────────────────────────────
        c.save()
        buf.seek(0)

        safe_name = ''.join(ch if ch.isalnum() else '_' for ch in username)
        filename  = f'HealthSphere_Passport_{safe_name}_{now.strftime("%Y%m%d")}.pdf'

        return send_file(
            buf,
            mimetype='application/pdf',
            as_attachment=True,
            download_name=filename
        )

    except Exception as e:
        import traceback
        print(f'[PASSPORT ERROR] {e}')
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

# ============================================================================
# SHAREABLE THERAPIST REPORT LINK
# Generates a unique, time-limited link a user can share with their therapist.
# New routes only — zero changes to any existing routes, APIs, or logic.
# ============================================================================

@app.route('/api/reports/share', methods=['POST'])
def create_shared_report():
    """
    Generate a unique, time-limited shareable link for a report.

    Expects JSON body:
        {
            "username":    "alice",
            "report_type": "weekly" | "daily" | "monthly",
            "date":        "2025-03-15"       (optional, for daily reports)
            "expires_hours": 48               (optional, default 48, max 168)
        }

    Returns:
        {
            "token":      "a3f8c2...",
            "share_url":  "https://yourapp.com/shared-report/a3f8c2...",
            "expires_at": "2025-03-17T14:30:00Z",
            "expires_in_hours": 48
        }
    """
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'Invalid request'}), 400

        username     = data.get('username', '').strip()
        report_type  = data.get('report_type', '').strip()
        date_param   = data.get('date', '')
        expires_hrs  = min(int(data.get('expires_hours', 48)), 168)  # cap at 7 days

        if not username or report_type not in ('daily', 'weekly', 'monthly'):
            return jsonify({'error': 'username and valid report_type (daily/weekly/monthly) are required'}), 400

        user = db.users.find_one({'username': username})
        if not user:
            return jsonify({'error': 'User not found'}), 404

        # ── Generate the actual report data using existing route functions ──
        # We call the existing Python functions directly (they return (Response, status))
        from flask import Response as _Resp
        try:
            if report_type == 'daily':
                # Inject ?date= into current request args if provided
                from werkzeug.datastructures import ImmutableMultiDict
                if date_param:
                    # Temporarily override request args for the daily_report function
                    original_args = request.args
                    request.args = ImmutableMultiDict({'date': date_param})
                resp_obj, status_code = daily_report(username)
                if date_param:
                    request.args = original_args
            elif report_type == 'weekly':
                resp_obj, status_code = weekly_report(username)
            else:
                resp_obj, status_code = monthly_report(username)

            report_data = resp_obj.get_json()
        except Exception as gen_err:
            print(f"[SHARE] Report generation failed: {gen_err}")
            return jsonify({'error': 'Failed to generate report data'}), 500

        if not report_data or 'error' in report_data:
            return jsonify({'error': report_data.get('error', 'Report generation failed')}), 400

        # ── Create a secure token ──
        token = secrets.token_urlsafe(32)  # 43-char URL-safe token

        now = datetime.utcnow()
        expires_at = now + timedelta(hours=expires_hrs)

        # ── Store in shared_reports collection ──
        shared_doc = {
            'token':        token,
            'username':     username,
            'report_type':  report_type,
            'date_param':   date_param or None,
            'report_data':  report_data,
            'created_at':   now,
            'expires_at':   expires_at,
            'view_count':   0,
            'max_views':    50,       # Safety cap
            'is_revoked':   False,
        }
        db.shared_reports.insert_one(shared_doc)

        # Build the share URL — frontend will interpret this route
        # In production, replace with actual domain
        base_url = request.host_url.rstrip('/')
        share_url = f"{base_url}/shared-report/{token}"

        print(f"[SHARE] Created shareable link for {username} ({report_type}) — expires {expires_at.isoformat()}")

        return jsonify({
            'token':            token,
            'share_url':        share_url,
            'expires_at':       expires_at.isoformat(),
            'expires_in_hours': expires_hrs,
            'report_type':      report_type,
        }), 201

    except Exception as e:
        print(f"[SHARE ERROR] {e}")
        import traceback; traceback.print_exc()
        return jsonify({'error': str(e)}), 500


@app.route('/api/reports/shared/<token>', methods=['GET'])
def get_shared_report(token):
    """
    Retrieve a shared report by its token.
    No authentication required — this is the whole point of sharing.
    Returns the full report data if the token is valid and not expired.
    """
    try:
        doc = db.shared_reports.find_one({'token': token})

        if not doc:
            return jsonify({'error': 'Report not found or link has expired', 'code': 'NOT_FOUND'}), 404

        if doc.get('is_revoked'):
            return jsonify({'error': 'This link has been revoked by the user', 'code': 'REVOKED'}), 410

        if doc['expires_at'] < datetime.utcnow():
            return jsonify({'error': 'This link has expired', 'code': 'EXPIRED'}), 410

        if doc.get('view_count', 0) >= doc.get('max_views', 50):
            return jsonify({'error': 'This link has reached its view limit', 'code': 'VIEW_LIMIT'}), 410

        # Increment view count
        db.shared_reports.update_one(
            {'token': token},
            {'$inc': {'view_count': 1}}
        )

        return jsonify({
            'report_type':  doc['report_type'],
            'report_data':  doc['report_data'],
            'shared_by':    doc['username'],
            'created_at':   doc['created_at'].isoformat(),
            'expires_at':   doc['expires_at'].isoformat(),
            'view_count':   doc.get('view_count', 0) + 1,
        }), 200

    except Exception as e:
        print(f"[SHARED REPORT ERROR] {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/shared-report/<token>')
def view_shared_report_page(token):
    """
    Browser-facing route: renders a beautiful standalone HTML page
    so therapists can view the shared report directly in their browser.
    No authentication required.
    """
    from markupsafe import escape as html_escape

    # ── Validate the token ──
    doc = db.shared_reports.find_one({'token': token})

    if not doc:
        return _shared_error_page('Report Not Found', 'This link may have expired or does not exist.', '🔍'), 404

    if doc.get('is_revoked'):
        return _shared_error_page('Link Revoked', 'The user who shared this report has revoked the link.', '🚫'), 410

    if doc['expires_at'] < datetime.utcnow():
        return _shared_error_page('Link Expired', 'This shared report link has expired. Please ask the user to generate a new one.', '⏰'), 410

    if doc.get('view_count', 0) >= doc.get('max_views', 50):
        return _shared_error_page('View Limit Reached', 'This link has reached its maximum number of views.', '🔒'), 410

    # Increment view count
    db.shared_reports.update_one({'token': token}, {'$inc': {'view_count': 1}})

    # ── Build the HTML page ──
    rd         = doc['report_data']
    rtype      = doc['report_type']
    shared_by  = html_escape(doc['username'])
    created    = doc['created_at'].strftime('%b %d, %Y at %I:%M %p UTC')
    expires    = doc['expires_at'].strftime('%b %d, %Y at %I:%M %p UTC')
    views      = doc.get('view_count', 0) + 1

    # Extract key data safely
    summary    = rd.get('summary', {})
    analysis   = rd.get('mental_health_analysis', {})
    clinical   = rd.get('clinical_summary', {})
    monthly_cs = rd.get('monthly_clinical_summary', {})
    sentiments = rd.get('sentiment_breakdown', {})
    insights   = rd.get('insights', [])
    recs       = rd.get('recommendations', [])
    narratives = rd.get('daily_narratives', [])
    daily_a    = rd.get('daily_analyses', [])

    # Build report title
    if rtype == 'daily':
        title = f"Daily Report — {rd.get('formatted_date', rd.get('date', 'Unknown'))}"
    elif rtype == 'weekly':
        title = "Weekly Mental Health Report"
    else:
        title = "Monthly Mental Health Overview"

    # ── Mood data summary ──
    avg_mood    = summary.get('average_mood', summary.get('mood_value', '—'))
    entries     = summary.get('total_entries', 0)
    days_tracked = summary.get('days_tracked', '—')
    trend       = summary.get('trend', '—')

    # ── Sentiment counts ──
    pos_count = sentiments.get('positive', 0)
    neg_count = sentiments.get('negative', 0)
    neu_count = sentiments.get('neutral', 0)
    total_s   = pos_count + neg_count + neu_count
    pos_pct   = round(pos_count / total_s * 100) if total_s > 0 else 0

    # ── Clinical analysis ──
    risk_level = analysis.get('risk_level', clinical.get('risk_assessment', '—'))
    conditions = analysis.get('conditions', [])

    # ── Build narratives HTML ──
    narr_html = ''
    for n in narratives[:14]:  # cap at 14 days
        if not n.get('has_data'):
            continue
        date_lbl  = n.get('date', '')
        tone      = n.get('emotional_tone', 'neutral')
        severity  = n.get('severity', 'mild')
        narrative = html_escape(n.get('narrative', ''))
        tone_colors = {'positive': '#10b981', 'negative': '#ef4444', 'mixed': '#f59e0b', 'crisis': '#dc2626'}
        tc = tone_colors.get(tone, '#6b7280')
        narr_html += f'''
        <div style="padding:14px 16px;border-radius:12px;background:rgba(128,128,128,.04);
                    border:1px solid rgba(128,128,128,.12);margin-bottom:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <span style="font-weight:700;color:#e0e7e3;font-size:13px;">{html_escape(date_lbl)}</span>
                <div style="display:flex;gap:6px;">
                    <span style="padding:2px 8px;border-radius:50px;font-size:10px;font-weight:700;
                                background:{tc}22;color:{tc};border:1px solid {tc}44;text-transform:uppercase;">{html_escape(tone)}</span>
                    <span style="padding:2px 8px;border-radius:50px;font-size:10px;font-weight:700;
                                background:rgba(128,128,128,.1);color:#9ca3af;text-transform:uppercase;">{html_escape(severity)}</span>
                </div>
            </div>
            <p style="margin:0;font-size:13px;color:#b0bab4;line-height:1.75;">{narrative}</p>
        </div>
        '''

    # ── Conditions HTML ──
    cond_html = ''
    for c in conditions[:5]:
        cond_html += f'''
        <div style="padding:10px 14px;border-radius:10px;background:rgba(239,68,68,.06);
                    border:1px solid rgba(239,68,68,.18);margin-bottom:8px;">
            <span style="font-weight:700;color:#ef4444;font-size:12px;">{html_escape(c.get('name',''))}</span>
            <span style="float:right;font-size:10px;color:#9ca3af;">{html_escape(c.get('severity',''))}</span>
            <p style="margin:4px 0 0;font-size:11px;color:#9ca3af;">{html_escape(c.get('description',''))}</p>
        </div>
        '''

    # ── Clinical overview ──
    clin_overview = html_escape(clinical.get('overview', monthly_cs.get('overview_narrative', '')))
    clin_risk     = html_escape(clinical.get('risk_assessment', str(risk_level)))
    clin_traj     = html_escape(clinical.get('mood_trajectory', ''))

    # ── Clinical recommendations ──
    clin_recs_html = ''
    clin_recs = clinical.get('clinical_recommendations', monthly_cs.get('recommendations', recs))
    for r in (clin_recs or [])[:6]:
        r_text = html_escape(r) if isinstance(r, str) else html_escape(str(r))
        clin_recs_html += f'<div style="padding:8px 12px;border-radius:8px;background:rgba(16,185,129,.06);border:1px solid rgba(16,185,129,.15);margin-bottom:6px;font-size:12px;color:#b0bab4;">• {r_text}</div>'

    # ── Primary concerns ──
    concerns_html = ''
    for pc in clinical.get('primary_concerns', [])[:4]:
        concerns_html += f'''
        <div style="padding:9px 12px;border-radius:9px;background:rgba(239,68,68,.06);border:1px solid rgba(239,68,68,.15);margin-bottom:7px;">
            <span style="font-size:12px;font-weight:700;color:#f87171;">{html_escape(pc.get('concern',''))}</span>
            <span style="font-size:10px;color:#9ca3af;margin-left:8px;">{html_escape(pc.get('frequency',''))} · {html_escape(pc.get('severity',''))}</span>
        </div>
        '''

    # ── Insights HTML ──
    insights_html = ''
    for ins in (insights or [])[:5]:
        ins_text = html_escape(ins) if isinstance(ins, str) else html_escape(ins.get('text', str(ins)))
        insights_html += f'<div style="padding:8px 12px;border-radius:8px;background:rgba(128,128,128,.05);margin-bottom:6px;font-size:12px;color:#b0bab4;border-left:3px solid #10b981;">💡 {ins_text}</div>'

    html = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>HealthSphere — Shared {rtype.title()} Report</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
  * {{ margin:0; padding:0; box-sizing:border-box; }}
  body {{
    font-family: 'Inter', -apple-system, sans-serif;
    background: #0a0f0c;
    color: #e0e7e3;
    min-height: 100vh;
    padding: 0;
  }}
  .container {{ max-width: 780px; margin: 0 auto; padding: 32px 24px 60px; }}
  .header {{
    text-align: center; padding: 36px 24px 28px;
    background: linear-gradient(135deg, rgba(16,185,129,.08), rgba(59,130,246,.05));
    border-bottom: 1px solid rgba(255,255,255,.06);
    margin-bottom: 32px; border-radius: 20px;
    border: 1px solid rgba(16,185,129,.18);
  }}
  .logo {{ font-size: 32px; margin-bottom: 12px; }}
  .header h1 {{ font-size: 22px; font-weight: 800; letter-spacing: -.3px; margin-bottom: 6px; }}
  .header .sub {{ font-size: 13px; color: #9ca3af; }}
  .badge {{
    display: inline-block; padding: 4px 12px; border-radius: 50px;
    font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .5px;
  }}
  .section {{ margin-bottom: 28px; }}
  .section-title {{
    font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: .7px;
    color: #6b7280; margin-bottom: 14px; padding-bottom: 8px;
    border-bottom: 1px solid rgba(255,255,255,.06);
  }}
  .card {{
    padding: 16px 18px; border-radius: 14px;
    background: rgba(255,255,255,.03); border: 1px solid rgba(255,255,255,.06);
    margin-bottom: 14px;
  }}
  .stat-grid {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }}
  .stat {{
    text-align: center; padding: 16px 10px; border-radius: 14px;
    background: rgba(255,255,255,.03); border: 1px solid rgba(255,255,255,.06);
  }}
  .stat .val {{ font-size: 24px; font-weight: 800; line-height: 1; }}
  .stat .lbl {{ font-size: 10px; color: #6b7280; margin-top: 6px; text-transform: uppercase; letter-spacing: .5px; }}
  .meta {{
    margin-top: 32px; padding: 16px 18px; border-radius: 14px;
    background: rgba(255,255,255,.02); border: 1px solid rgba(255,255,255,.04);
    font-size: 11px; color: #6b7280;
  }}
  .meta div {{ margin-bottom: 4px; }}
  .crisis-footer {{
    margin-top: 32px; padding: 14px 18px; border-radius: 14px;
    background: rgba(239,68,68,.06); border: 1px solid rgba(239,68,68,.18);
    text-align: center; font-size: 12px; color: #f87171;
  }}
  .sentiment-bar {{ display:flex; height:8px; border-radius:50px; overflow:hidden; margin-top:8px; }}
  .sentiment-bar div {{ height:100%; }}
  @media (max-width: 640px) {{
    .stat-grid {{ grid-template-columns: repeat(2, 1fr); }}
    .container {{ padding: 16px 14px 40px; }}
  }}
</style>
</head>
<body>
<div class="container">

  <div class="header">
    <div class="logo">🌿</div>
    <h1>{html_escape(title)}</h1>
    <p class="sub">Shared by <strong style="color:#10b981;">{shared_by}</strong> via HealthSphere</p>
    <div style="margin-top:12px;">
      <span class="badge" style="background:rgba(16,185,129,.12);color:#10b981;border:1px solid rgba(16,185,129,.3);">{rtype.upper()} REPORT</span>
    </div>
  </div>

  <!-- ── Summary Stats ── -->
  <div class="section">
    <div class="section-title">📊 Summary</div>
    <div class="stat-grid">
      <div class="stat">
        <div class="val" style="color:#10b981;">{avg_mood if avg_mood != '—' else '—'}</div>
        <div class="lbl">Avg Mood {'/5' if avg_mood != '—' else ''}</div>
      </div>
      <div class="stat">
        <div class="val" style="color:#e0e7e3;">{entries}</div>
        <div class="lbl">Journal Entries</div>
      </div>
      <div class="stat">
        <div class="val" style="color:#3b82f6;">{days_tracked}</div>
        <div class="lbl">Days Tracked</div>
      </div>
      <div class="stat">
        <div class="val" style="color:#f59e0b;">{pos_pct}%</div>
        <div class="lbl">Positive Rate</div>
      </div>
    </div>
  </div>

  <!-- ── Sentiment Distribution ── -->
  {f"""
  <div class="section">
    <div class="section-title">🌱 Sentiment Distribution</div>
    <div class="card">
      <div style="display:flex;justify-content:space-between;margin-bottom:10px;">
        <span style="font-size:12px;color:#10b981;font-weight:700;">🌱 Positive: {pos_count}</span>
        <span style="font-size:12px;color:#f59e0b;font-weight:700;">🌤️ Neutral: {neu_count}</span>
        <span style="font-size:12px;color:#ef4444;font-weight:700;">🌧️ Negative: {neg_count}</span>
      </div>
      <div class="sentiment-bar">
        <div style="width:{round(pos_count/total_s*100) if total_s else 0}%;background:#10b981;"></div>
        <div style="width:{round(neu_count/total_s*100) if total_s else 0}%;background:#f59e0b;"></div>
        <div style="width:{round(neg_count/total_s*100) if total_s else 0}%;background:#ef4444;"></div>
      </div>
    </div>
  </div>
  """ if total_s > 0 else ''}

  <!-- ── Trend ── -->
  <div class="section">
    <div class="section-title">📈 Trend & Risk</div>
    <div class="card" style="display:flex;gap:16px;flex-wrap:wrap;">
      <div style="flex:1;min-width:140px;">
        <div style="font-size:11px;color:#6b7280;margin-bottom:4px;">Mood Trend</div>
        <div style="font-size:15px;font-weight:700;color:{'#10b981' if trend=='improving' else '#ef4444' if trend=='declining' else '#f59e0b'};">
          {'📈 Improving' if trend=='improving' else '📉 Declining' if trend=='declining' else '〰️ Stable' if trend=='stable' else trend}
        </div>
      </div>
      <div style="flex:1;min-width:140px;">
        <div style="font-size:11px;color:#6b7280;margin-bottom:4px;">Risk Level</div>
        <div style="font-size:15px;font-weight:700;color:{'#ef4444' if 'high' in str(risk_level).lower() else '#f59e0b' if 'moderate' in str(risk_level).lower() else '#10b981'};">
          {html_escape(str(risk_level).title()) if risk_level != '—' else '—'}
        </div>
      </div>
    </div>
  </div>

  <!-- ── Clinical Overview ── -->
  {f"""
  <div class="section">
    <div class="section-title">🩺 Clinical Overview</div>
    <div class="card">
      <p style="font-size:13px;line-height:1.85;color:#b0bab4;">{clin_overview}</p>
    </div>
    {f'<div class="card"><div style="font-size:11px;color:#6b7280;margin-bottom:6px;">Mood Trajectory</div><p style="font-size:12px;color:#b0bab4;">{clin_traj}</p></div>' if clin_traj else ''}
    {f'<div class="card"><div style="font-size:11px;color:#6b7280;margin-bottom:6px;">Risk Assessment</div><p style="font-size:12px;color:#b0bab4;">{clin_risk}</p></div>' if clin_risk and clin_risk != '—' else ''}
  </div>
  """ if clin_overview else ''}

  <!-- ── Primary Concerns ── -->
  {f"""
  <div class="section">
    <div class="section-title">🔴 Primary Concerns</div>
    {concerns_html}
  </div>
  """ if concerns_html else ''}

  <!-- ── Conditions Detected ── -->
  {f"""
  <div class="section">
    <div class="section-title">⚠️ Condition Indicators</div>
    {cond_html}
  </div>
  """ if cond_html else ''}

  <!-- ── Day-by-Day Narratives ── -->
  {f"""
  <div class="section">
    <div class="section-title">📅 Day-by-Day Analysis</div>
    {narr_html}
  </div>
  """ if narr_html else ''}

  <!-- ── Insights ── -->
  {f"""
  <div class="section">
    <div class="section-title">💡 Insights</div>
    {insights_html}
  </div>
  """ if insights_html else ''}

  <!-- ── Clinical Recommendations ── -->
  {f"""
  <div class="section">
    <div class="section-title">💡 Clinical Recommendations</div>
    {clin_recs_html}
  </div>
  """ if clin_recs_html else ''}

  <!-- ── Meta ── -->
  <div class="meta">
    <div>📅 Report generated: {html_escape(created)}</div>
    <div>⏱️ Link expires: {html_escape(expires)}</div>
    <div>👁️ Views: {views}</div>
    <div style="margin-top:8px;color:#4b5563;">This report was generated by HealthSphere and shared voluntarily by the user.</div>
  </div>

  <!-- ── Crisis Footer ── -->
  <div class="crisis-footer">
    🤍 Crisis resources — <strong>988</strong> Suicide &amp; Crisis Lifeline · Text <strong>HOME</strong> to <strong>741741</strong>
  </div>

</div>
</body>
</html>'''

    return html, 200, {'Content-Type': 'text/html; charset=utf-8'}


def _shared_error_page(title, message, icon='❌'):
    """Render a styled error page for invalid/expired shared report links."""
    from markupsafe import escape as html_escape
    html = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>HealthSphere — {html_escape(title)}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap');
  * {{ margin:0; padding:0; box-sizing:border-box; }}
  body {{
    font-family: 'Inter', -apple-system, sans-serif;
    background: #0a0f0c; color: #e0e7e3;
    min-height: 100vh; display: flex; align-items: center; justify-content: center;
  }}
  .card {{
    text-align: center; max-width: 420px; padding: 48px 36px;
    background: rgba(255,255,255,.03); border: 1px solid rgba(255,255,255,.06);
    border-radius: 24px;
  }}
  .icon {{ font-size: 56px; margin-bottom: 20px; }}
  h1 {{ font-size: 22px; font-weight: 800; margin-bottom: 10px; }}
  p {{ font-size: 14px; color: #9ca3af; line-height: 1.7; }}
</style>
</head>
<body>
<div class="card">
  <div class="icon">{icon}</div>
  <h1>{html_escape(title)}</h1>
  <p>{html_escape(message)}</p>
  <p style="margin-top:20px;font-size:12px;color:#4b5563;">HealthSphere · Mental Health Tracking</p>
</div>
</body>
</html>'''
    return html


@app.route('/api/reports/share/<token>/revoke', methods=['POST'])
def revoke_shared_report(token):
    """
    Revoke a shared report link. Only the original user can revoke.
    Expects JSON body: { "username": "alice" }
    """
    try:
        data = request.get_json() or {}
        username = data.get('username', '').strip()

        doc = db.shared_reports.find_one({'token': token})
        if not doc:
            return jsonify({'error': 'Link not found'}), 404

        if doc['username'] != username:
            return jsonify({'error': 'Unauthorized — only the creator can revoke this link'}), 403

        db.shared_reports.update_one(
            {'token': token},
            {'$set': {'is_revoked': True}}
        )

        return jsonify({'message': 'Link revoked successfully'}), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/reports/shared-links/<username>', methods=['GET'])
def get_user_shared_links(username):
    """
    List all active (non-expired, non-revoked) shared links for a user.
    """
    try:
        user = db.users.find_one({'username': username})
        if not user:
            return jsonify({'error': 'User not found'}), 404

        now = datetime.utcnow()
        links = list(db.shared_reports.find({
            'username':   username,
            'is_revoked': False,
            'expires_at': {'$gt': now},
        }).sort('created_at', -1).limit(20))

        base_url = request.host_url.rstrip('/')

        return jsonify([{
            'token':        l['token'],
            'share_url':    f"{base_url}/shared-report/{l['token']}",
            'report_type':  l['report_type'],
            'created_at':   l['created_at'].isoformat(),
            'expires_at':   l['expires_at'].isoformat(),
            'view_count':   l.get('view_count', 0),
        } for l in links]), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/recap/<username>', methods=['POST'])
def generate_weekly_recap(username):
    """
    Generates a weekly AI therapy recap for the user.
    Streams back SSE lines:  data: {"text": "..."}
    Final line:              data: {"done": true, "recap": {...}}
    """
    try:
        user = db.users.find_one({'username': username})
        if not user:
            return jsonify({'error': 'User not found'}), 404

        # ── Fetch last 7 days of data ────────────────────────────────────────
        now    = datetime.utcnow()
        cutoff = now - timedelta(days=7)

        moods = list(db.moods.find({
            'username': username,
            'date':     {'$gte': cutoff.strftime('%Y-%m-%d')},
        }).sort('date', 1))

        journals = list(db.journals.find({
            'username':  username,
            'timestamp': {'$gte': cutoff, '$lte': now},
        }).sort('timestamp', 1))

        if not moods and not journals:
            return jsonify({'error': 'No data this week yet — journal or log a mood first'}), 400

        # ── Build context ────────────────────────────────────────────────────
        mood_names = ['', 'Struggling', 'Low', 'Neutral', 'Peaceful', 'Joyful']

        mood_summary = ', '.join(
            f"{m.get('date')}: {mood_names[round(float(m.get('mood_value', 0)))]}/{float(m.get('mood_value', 0)):.0f}"
            for m in moods
        ) if moods else 'No mood logs this week.'

        journal_lines = []
        for j in journals:
            ts      = j.get('timestamp')
            date    = ts.strftime('%a, %b %d') if ts else '?'
            snippet = (j.get('content') or '')[:280].replace('\n', ' ')
            themes  = ', '.join(
                t for t in list(j.get('topics', [])) + list(j.get('tags', []))
                if t and t not in ('default', '')
            )
            line = f"[{date}] Sentiment: {j.get('sentiment', 'neutral')}"
            if themes:
                line += f" | Themes: {themes}"
            line += f'\n"{snippet}{"…" if len(j.get("content", "")) > 280 else ""}"'
            journal_lines.append(line)

        journal_summary = '\n\n'.join(journal_lines) if journal_lines else 'No journal entries this week.'

        first_name = (user.get('full_name') or username).split()[0]

        prompt = f"""You are a warm, insightful mental health companion writing a weekly reflection for {first_name}.

Here is their data from the past 7 days:

MOOD LOGS:
{mood_summary}

JOURNAL ENTRIES:
{journal_summary}

Write a personal, therapist-style weekly recap in this EXACT JSON format (respond ONLY with valid JSON, no markdown fences):
{{
  "greeting": "A warm 1-sentence opening addressed to {first_name} by first name that acknowledges the week",
  "struggled": {{
    "headline": "3-5 word title for what was hard",
    "body": "2-3 sentences. Name the specific patterns, feelings or themes you noticed in their entries. Be direct and empathetic, not generic."
  }},
  "helped": {{
    "headline": "3-5 word title for what worked",
    "body": "2-3 sentences. What moments, actions or patterns seemed to correlate with better days? If unclear, name a strength you observed in how they wrote."
  }},
  "focus": {{
    "headline": "One specific focus for next week",
    "body": "2 sentences. A concrete, actionable suggestion tied directly to their specific patterns. Not generic advice."
  }},
  "closing": "A single warm, grounding sentence to close. No clichés."
}}"""

        # ── Stream from Anthropic ────────────────────────────────────────────
        api_key = os.getenv('ANTHROPIC_API_KEY')
        if not api_key:
            return jsonify({'error': 'ANTHROPIC_API_KEY not set in .env'}), 500

        client = _anthropic.Anthropic(api_key=api_key)

        def generate():
            full_text = ''
            with client.messages.stream(
                model='claude-sonnet-4-20250514',
                max_tokens=1000,
                messages=[{'role': 'user', 'content': prompt}],
            ) as stream:
                for text in stream.text_stream:
                    full_text += text
                    yield f"data: {_json.dumps({'text': text})}\n\n"

            # Parse and send final structured result
            try:
                raw    = full_text.replace('```json', '').replace('```', '').strip()
                parsed = _json.loads(raw)
                result = {
                    **parsed,
                    'journalCount': len(journals),
                    'moodCount':    len(moods),
                }
                yield f"data: {_json.dumps({'done': True, 'recap': result})}\n\n"
            except Exception as e:
                yield f"data: {_json.dumps({'error': str(e)})}\n\n"

        return Response(
            stream_with_context(generate()),
            mimetype='text/event-stream',
            headers={
                'Cache-Control':    'no-cache',
                'X-Accel-Buffering': 'no',
            }
        )

    except Exception as e:
        return jsonify({'error': str(e)}), 500



@app.route('/api/helpzone/review', methods=['POST'])
def submit_helpzone_review():
    data = request.get_json()
    username = data.get('username')
    technique_id = data.get('techniqueId')
    rating = data.get('rating')
    feedback = data.get('feedback', '')

    if not all([username, technique_id, rating]):
        return jsonify({'error': 'Missing required fields'}), 400
    if not (0.5 <= float(rating) <= 5.0):
        return jsonify({'error': 'Rating must be 0.5–5'}), 400

    review = {
        'username': username,
        'techniqueId': technique_id,
        'techniqueName': data.get('techniqueName', technique_id),
        'techniqueIcon': data.get('techniqueIcon', '🧘'),
        'rating': float(rating),
        'feedback': feedback.strip(),
        'timestamp': datetime.utcnow()
    }
    result = db.helpzone_reviews.insert_one(review)
    review['_id'] = str(result.inserted_id)
    review['timestamp'] = review['timestamp'].isoformat()
    return jsonify({'success': True, 'review': review}), 201


@app.route('/api/helpzone/reviews', methods=['GET'])
def get_helpzone_reviews():
    technique_id = request.args.get('techniqueId')
    query = {'techniqueId': technique_id} if technique_id else {}
    reviews = list(db.helpzone_reviews.find(query).sort('timestamp', -1).limit(200))
    for r in reviews:
        r['_id'] = str(r['_id'])
        if isinstance(r.get('timestamp'), datetime):
            r['timestamp'] = r['timestamp'].timestamp() * 1000  # JS-compatible ms
    return jsonify({'reviews': reviews}), 200





# ============================================================================
# MAIN
# ============================================================================

if __name__ == '__main__':
    print("=" * 60)
    print("🧠 HealthSphere Backend v6.0 - With Email OTP Verification")
    print("=" * 60)
    print("✨ Features:")
    print("   - Personalized coping strategies")
    print("   - Mental health pattern analysis")
    print("   - Daily, Weekly, Monthly reports")
    print("   - Downloadable PDF reports")
    print("   - Condition detection (depression, anxiety, burnout)")
    print("   - AI Chat with Ollama")
    print("   - Email OTP Verification")
    print("   - NEW: Day-by-day therapist-friendly weekly reports")
    print("   - NEW: Shareable therapist report links (time-limited)")
    print("=" * 60)
    
    
    # Check email configuration
    if app.config['MAIL_USERNAME'] and app.config['MAIL_PASSWORD']:
        print("✅ Email configuration found!")
    else:
        print("⚠️  Email not configured! Add these to .env:")
        print("   MAIL_USERNAME=your-email@gmail.com")
        print("   MAIL_PASSWORD=your-app-password")
    
    
    # OTP indexes
    try:
        db.otp_verifications.create_index([('email', 1)])
        db.otp_verifications.create_index([('expires_at', 1)], expireAfterSeconds=0)
        print("✅ OTP indexes created!")
    except Exception as e:
        print(f"⚠️  OTP index creation: {e}")

    # MongoDB Connection Check
    try:
        db.chat_sessions.create_index([('username', 1), ('end_time', -1)])
        db.chats.create_index([('session_id', 1), ('timestamp', 1)])
        print("✅ Session indexes created!")
    except Exception as e:
        print(f"⚠️  Index creation: {e}")
    
    # Session summary indexes
    try:
        db.session_summaries.create_index([('session_id', 1)])
        db.session_summaries.create_index([('username', 1), ('timestamp', -1)])
        print("✅ Session summary indexes created!")
    except Exception as e:
        print(f"⚠️  Session summary index creation: {e}")

    try:
        db.chat_sessions.create_index([('session_id', 1)], unique=True)
        print('✅ chat_sessions.session_id index created!')
    except Exception as e:
        print(f'⚠️  chat_sessions index: {e}')    

    # Shared reports indexes (auto-expire shared links)
    try:
        db.shared_reports.create_index([('token', 1)], unique=True)
        db.shared_reports.create_index([('username', 1), ('created_at', -1)])
        db.shared_reports.create_index([('expires_at', 1)], expireAfterSeconds=0)
        print("✅ Shared reports indexes created!")
    except Exception as e:
        print(f"⚠️  Shared reports index creation: {e}")

    # ── Auto-fix: Re-hash any plain-text passwords left in the database ──
    try:
        fixed_count = 0
        for u in db.users.find({}, {'username': 1, 'password': 1}):
            pwd = u.get('password', '')
            # Werkzeug hashes always start with 'pbkdf2:' or 'scrypt:'
            if pwd and not pwd.startswith('pbkdf2:') and not pwd.startswith('scrypt:'):
                new_hash = generate_password_hash(pwd)
                db.users.update_one({'_id': u['_id']}, {'$set': {'password': new_hash}})
                fixed_count += 1
                print(f'  🔧 Re-hashed password for user: {u["username"]}')
        if fixed_count > 0:
            print(f'✅ Fixed {fixed_count} plain-text password(s) in database!')
        else:
            print('✅ All passwords are properly hashed.')
    except Exception as e:
        print(f'⚠️  Password migration check failed: {e}')


    # Ollama Connection Check
    print("-" * 60)
    print(f"🤖 Checking Ollama connection (Model: {OLLAMA_MODEL})...")
    ollama_ok, ollama_msg = check_ollama_connection()
    if ollama_ok:
        print(f"✅ Ollama connected! {ollama_msg}")
    else:
        print(f"⚠️  Ollama not available: {ollama_msg}")
        print("   Chat will use fallback responses.")
        print("   To enable AI chat:")


    # Add before app.run(...):
    try:
        pc_profile_count = db.pc_profiles.count_documents({})
        pc_msg_count     = db.pc_messages.count_documents({})
        print(f"✅ PeerConnect ready! {pc_profile_count} profiles, {pc_msg_count} messages in DB.")
    except Exception as e:
        print(f"⚠️  PeerConnect DB check failed: {e}")    
       
    print("-" * 60)
    
    print("🚀 Server: http://localhost:5000")
    print("=" * 60)
    
    app.run(debug=True, port=5000, host='0.0.0.0')