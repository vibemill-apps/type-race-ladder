import sqlite3
import os
from flask import Flask, g, render_template, jsonify, request

app = Flask(__name__)
app.secret_key = os.environ.get('FLASK_SECRET_KEY', 'dev-secret-key')
DATABASE = os.path.join(app.instance_path, 'leaderboard.db')

def get_db():
    if 'db' not in g:
        g.db = sqlite3.connect(DATABASE)
        g.db.row_factory = sqlite3.Row
    return g.db

@app.teardown_appcontext
def close_db(exception):
    db = g.pop('db', None)
    if db is not None:
        db.close()

def init_db():
    os.makedirs(app.instance_path, exist_ok=True)
    with app.app_context():
        db = get_db()
        db.execute('''
            CREATE TABLE IF NOT EXISTS scores (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                initials TEXT NOT NULL,
                wpm REAL NOT NULL,
                accuracy REAL NOT NULL,
                race_time REAL NOT NULL,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        db.commit()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/leaderboard')
def leaderboard():
    db = get_db()
    rows = db.execute('SELECT initials, wpm, accuracy, race_time, timestamp FROM scores ORDER BY wpm DESC LIMIT 10').fetchall()
    return jsonify([dict(row) for row in rows])

@app.route('/api/score', methods=['POST'])
def submit_score():
    data = request.get_json()
    initials = data.get('initials', '').strip().upper()[:3]
    wpm = data.get('wpm', 0)
    accuracy = data.get('accuracy', 0)
    race_time = data.get('race_time', 0)
    if not initials or wpm <= 0:
        return jsonify({'error': 'Invalid score'}), 400
    db = get_db()
    db.execute('INSERT INTO scores (initials, wpm, accuracy, race_time) VALUES (?, ?, ?, ?)',
               (initials, wpm, accuracy, race_time))
    db.commit()
    return jsonify({'status': 'ok'})

if __name__ == '__main__':
    init_db()
    app.run(debug=True)
# nudge
# fix later
