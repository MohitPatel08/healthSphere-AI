from flask import Blueprint, request, jsonify
from services.journal_service import *

journal_bp = Blueprint('journal', __name__)

@journal_bp.route('/api/journal', methods=['POST'])
def create_journal():
    try:
        data = request.get_json()
        result, error = create_journal_entry(
            data.get('username'),
            data.get('content', '').strip(),
            data.get('moods', []),
            data.get('entry_type', 'regular')
        )
        if error:
            return jsonify({'error': error}), 404
        return jsonify({**{'message': 'Journal entry saved'}, **result}), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@journal_bp.route('/api/journal/<username>', methods=['GET'])
def get_journals(username):
    try:
        result, error = get_user_journals(username, request.args.get('type'))
        if error:
            return jsonify({'error': error}), 404
        return jsonify(result), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@journal_bp.route('/api/journal/<journal_id>', methods=['DELETE'])
def delete_journal(journal_id):
    try:
        success, message = delete_journal_entry(journal_id)
        if not success:
            return jsonify({'error': message}), 404
        return jsonify({'message': message}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@journal_bp.route('/api/mood', methods=['POST'])
def log_mood_route():
    try:
        data = request.get_json()
        result, error = log_mood(data.get('username'), data.get('mood_value'), data.get('mood_label', ''))
        if error:
            return jsonify({'error': error}), 404
        return jsonify(result), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@journal_bp.route('/api/mood/<username>', methods=['GET'])
def get_moods_route(username):
    try:
        days = int(request.args.get('days', 30))
        result, error = get_user_moods(username, days)
        if error:
            return jsonify({'error': error}), 404
        return jsonify(result), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@journal_bp.route('/api/stats/<username>', methods=['GET'])
def get_stats_route(username):
    try:
        result, error = get_user_stats(username)
        if error:
            return jsonify({'error': error}), 404
        return jsonify(result), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500
