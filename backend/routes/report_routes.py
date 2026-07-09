from flask import Blueprint, request, jsonify, send_file
from datetime import datetime, timedelta
from services.report_service import *
from services.pdf_service import generate_pdf_report
from config import app, db

report_bp = Blueprint('report', __name__)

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
    """Generate monthly mood report with personalized insights"""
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
                'consistency_percent': round(len(moods) / 30 * 100)
            },
            'mood_data': [{'date': m['date'], 'value': m['mood_value'], 'label': m.get('mood_label', '')} for m in moods],
            'sentiment_breakdown': sentiments,
            'top_topics': sorted(topic_counts.items(), key=lambda x: x[1], reverse=True)[:5],
            'highlights': {
                'best_week': max(weekly_averages.items(), key=lambda x: x[1])[0] if weekly_averages else None,
                'worst_week': min(weekly_averages.items(), key=lambda x: x[1])[0] if weekly_averages else None
            },
            'weekly_breakdown': weekly_averages,
            'insights': insights,
            'recommendations': recommendations,
            'mental_health_analysis': analysis
        }), 200
        
    except Exception as e:
        print(f"Monthly report error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/reports/download/<report_type>/<username>', methods=['GET'])
def download_report(report_type, username):
    """Download PDF report"""
    try:
        user = db.users.find_one({'username': username})
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # Get the report data
        if report_type == 'daily':
            date_str = request.args.get('date', datetime.utcnow().date().isoformat())
            with app.test_client() as client:
                response = client.get(f'/api/reports/daily/{username}?date={date_str}')
                report_data = response.get_json()
        elif report_type == 'weekly':
            with app.test_client() as client:
                response = client.get(f'/api/reports/weekly/{username}')
                report_data = response.get_json()
        elif report_type == 'monthly':
            with app.test_client() as client:
                response = client.get(f'/api/reports/monthly/{username}')
                report_data = response.get_json()
        else:
            return jsonify({'error': 'Invalid report type'}), 400
        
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
        return jsonify({'error': str(e)}), 500

