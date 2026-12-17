import hashlib
import hmac
import os

import mysql.connector
from dotenv import load_dotenv
from flask import Flask, jsonify, render_template, request, session   

load_dotenv()


app = Flask(__name__)
app.secret_key = os.getenv('SECRET_KEY')

DIFFICULTIES = {'Rookie', 'Normal', 'Veteran'}



def read_score(data, need_difficulty=True):
    # Validates the incoming score data
    if not isinstance(data, dict):
        return None, 'Expected a JSON body'
    name = str(data.get('name', '')).strip()[:15] or 'Player'
    score = data.get('score')
    if not isinstance(score, int) or isinstance(score, bool) or score < 0:
        return None, 'score must be a non-negative integer'
    clean = {'name': name, 'score': score}
    if need_difficulty:
        if data.get('difficulty') not in DIFFICULTIES:
            return None, 'difficulty must be Rookie, Normal or Veteran'
        clean['difficulty'] = data['difficulty']
    return clean, None


def get_db():
    return mysql.connector.connect(
        host=os.getenv('MYSQL_HOST', 'localhost'),
        user=os.getenv('MYSQL_USER', 'root'),
        password=os.getenv('MYSQL_PASSWORD', ''),
        database=os.getenv('MYSQL_DB', 'eagle_eyes'),
        time_zone='+00:00',   # shows browser times in UTC
    )


def make_hash(password):
    """Turn a password into 'salt$hash' for the admins table."""
    salt = os.urandom(16).hex()
    hashed = hashlib.pbkdf2_hmac('sha256', password.encode(), bytes.fromhex(salt), 200000).hex()
    return salt + '$' + hashed


def check_password(stored, password):
    # Checks if the provided password matches the stored hash
    if '$' not in stored:
        return False
    salt, saved_hash = stored.split('$')
    new_hash = hashlib.pbkdf2_hmac('sha256', password.encode(), bytes.fromhex(salt), 200000).hex()
    return hmac.compare_digest(new_hash, saved_hash)



@app.route('/')
def home():
    return render_template('index.html')


@app.route('/admin')                               
def admin_page():
    return render_template('admin.html')



@app.route('/api/leaderboard')
def leaderboard():
    difficulty = request.args.get('difficulty', 'Normal')
    limit = request.args.get('limit', 10, type=int)
    if difficulty not in DIFFICULTIES:
        return jsonify(error='Unknown difficulty'), 400
    limit = max(1, min(limit or 10, 100))

    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    cursor.execute(
        'SELECT id, name, score, created_at AS date FROM scores '
        'WHERE difficulty = %s ORDER BY score DESC, id ASC LIMIT %s',
        (difficulty, limit),
    )
    rows = cursor.fetchall()
    conn.close()
    return jsonify(rows)


@app.route('/api/scores', methods=['POST'])
def add_score():
    data, error = read_score(request.get_json(silent=True))
    if error:
        return jsonify(error=error), 400

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        'INSERT INTO scores (name, score, difficulty) VALUES (%s, %s, %s)',
        (data['name'], data['score'], data['difficulty']),
    )
    conn.commit()
    new_id = cursor.lastrowid

    cursor.execute(
        'SELECT COUNT(*) FROM scores WHERE difficulty = %s AND score > %s',
        (data['difficulty'], data['score']),
    )
    rank = cursor.fetchone()[0] + 1
    conn.close()
    return jsonify(id=new_id, rank=rank), 201



@app.route('/api/admin/login', methods=['POST'])
def admin_login():
    data = request.get_json(silent=True) or {}
    username = str(data.get('username', ''))
    password = str(data.get('password', ''))

    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    cursor.execute('SELECT password_hash FROM admins WHERE username = %s', (username,))
    admin = cursor.fetchone()
    conn.close()

    if admin and check_password(admin['password_hash'], password):
        session['admin'] = True
        return jsonify(ok=True)

    return jsonify(error='Wrong username or password'), 401


@app.route('/api/admin/logout', methods=['POST'])
def admin_logout():
    session.clear()
    return jsonify(ok=True)


@app.route('/api/admin/check')
def admin_check():
    return jsonify(admin=session.get('admin', False))



@app.route('/api/scores/<int:score_id>', methods=['PUT'])
def edit_score(score_id):
    if not session.get('admin'):                    
        return jsonify(error='Admin login required'), 401

    data, error = read_score(request.get_json(silent=True), need_difficulty=False)
    if error:
        return jsonify(error=error), 400

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('SELECT id FROM scores WHERE id = %s', (score_id,))
    if cursor.fetchone() is None:
        conn.close()
        return jsonify(error='Score not found'), 404

    cursor.execute(
        'UPDATE scores SET name = %s, score = %s WHERE id = %s',
        (data['name'], data['score'], score_id),
    )
    conn.commit()
    conn.close()
    return jsonify(updated=score_id)


@app.route('/api/scores/<int:score_id>', methods=['DELETE'])
def delete_score(score_id):
    if not session.get('admin'):                    
        return jsonify(error='Admin login required'), 401

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('DELETE FROM scores WHERE id = %s', (score_id,))
    conn.commit()
    found = cursor.rowcount > 0
    conn.close()
    if not found:
        return jsonify(error='Score not found'), 404
    return jsonify(deleted=score_id)


if __name__ == '__main__':
    app.run(debug=True)