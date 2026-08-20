const express = require('express');
const cors = require('cors');
const db = require('./db');
const { reviewCard } = require('./sm2');

const app = express();
app.use(cors());
app.use(express.json());

// ── Пользователи ─────────────────────────────────────────────────────
app.post('/api/users', (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'name обязателен' });
  const info = db.prepare('INSERT INTO users (name) VALUES (?)').run(name);
  res.status(201).json({ id: info.lastInsertRowid, name });
});

app.get('/api/users', (req, res) => {
  res.json(db.prepare('SELECT * FROM users ORDER BY id').all());
});

// ── Колоды ───────────────────────────────────────────────────────────
app.post('/api/decks', (req, res) => {
  const { title, description, language_from, language_to } = req.body;
  if (!title) return res.status(400).json({ error: 'title обязателен' });
  const info = db.prepare(
    `INSERT INTO decks (title, description, language_from, language_to)
     VALUES (?, ?, ?, ?)`
  ).run(title, description || null, language_from || 'en', language_to || 'ru');
  res.status(201).json({ id: info.lastInsertRowid });
});

app.get('/api/decks', (req, res) => {
  const decks = db.prepare(`
    SELECT d.*, COUNT(c.id) as card_count
    FROM decks d LEFT JOIN cards c ON c.deck_id = d.id
    GROUP BY d.id ORDER BY d.id
  `).all();
  res.json(decks);
});

app.delete('/api/decks/:id', (req, res) => {
  db.prepare('DELETE FROM decks WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

// ── Карточки ─────────────────────────────────────────────────────────
app.post('/api/decks/:deckId/cards', (req, res) => {
  const { term, translation, example } = req.body;
  if (!term || !translation) {
    return res.status(400).json({ error: 'term и translation обязательны' });
  }
  const info = db.prepare(
    `INSERT INTO cards (deck_id, term, translation, example) VALUES (?, ?, ?, ?)`
  ).run(req.params.deckId, term, translation, example || null);
  res.status(201).json({ id: info.lastInsertRowid });
});

app.get('/api/decks/:deckId/cards', (req, res) => {
  res.json(
    db.prepare('SELECT * FROM cards WHERE deck_id = ? ORDER BY id').all(req.params.deckId)
  );
});

// ── Тренировка: карточки "на сегодня" ───────────────────────────────
// Возвращает карточки, которые либо ещё не изучались, либо due_at <= сейчас.
app.get('/api/users/:userId/due', (req, res) => {
  const { userId } = req.params;
  const { deckId, limit } = req.query;

  const params = [userId];
  let deckFilter = '';
  if (deckId) {
    deckFilter = 'AND c.deck_id = ?';
    params.push(deckId);
  }

  const rows = db.prepare(`
    SELECT
      c.id as card_id, c.term, c.translation, c.example, c.deck_id,
      p.repetitions, p.ease_factor, p.interval_days, p.due_at
    FROM cards c
    LEFT JOIN card_progress p ON p.card_id = c.id AND p.user_id = ?
    WHERE (p.due_at IS NULL OR p.due_at <= datetime('now')) ${deckFilter}
    ORDER BY (p.due_at IS NULL) DESC, p.due_at ASC
    LIMIT ?
  `).all(...params, Number(limit) || 20);

  res.json(rows);
});

// ── Отправка результата ответа ──────────────────────────────────────
app.post('/api/users/:userId/review', (req, res) => {
  const { userId } = req.params;
  const { cardId, quality } = req.body;

  if (cardId === undefined || quality === undefined) {
    return res.status(400).json({ error: 'cardId и quality обязательны' });
  }
  if (quality < 0 || quality > 5) {
    return res.status(400).json({ error: 'quality должен быть от 0 до 5' });
  }

  let progress = db.prepare(
    'SELECT * FROM card_progress WHERE user_id = ? AND card_id = ?'
  ).get(userId, cardId);

  if (!progress) {
    progress = { repetitions: 0, ease_factor: 2.5, interval_days: 0 };
  }

  const updated = reviewCard(progress, quality);

  db.prepare(`
    INSERT INTO card_progress (user_id, card_id, repetitions, ease_factor, interval_days, due_at, last_reviewed_at)
    VALUES (@userId, @cardId, @repetitions, @ease_factor, @interval_days, @due_at, datetime('now'))
    ON CONFLICT(user_id, card_id) DO UPDATE SET
      repetitions = @repetitions,
      ease_factor = @ease_factor,
      interval_days = @interval_days,
      due_at = @due_at,
      last_reviewed_at = datetime('now')
  `).run({ userId, cardId, ...updated });

  res.json(updated);
});

// ── Статистика по пользователю ──────────────────────────────────────
app.get('/api/users/:userId/stats', (req, res) => {
  const { userId } = req.params;
  const totals = db.prepare(`
    SELECT
      COUNT(*) as total_cards,
      SUM(CASE WHEN p.repetitions > 0 THEN 1 ELSE 0 END) as learned_at_least_once,
      SUM(CASE WHEN p.due_at <= datetime('now') OR p.due_at IS NULL THEN 1 ELSE 0 END) as due_now
    FROM cards c
    LEFT JOIN card_progress p ON p.card_id = c.id AND p.user_id = ?
  `).get(userId);
  res.json(totals);
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Lexicon API запущен на http://localhost:${PORT}`));

module.exports = app;
