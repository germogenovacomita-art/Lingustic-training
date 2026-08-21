const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '..', 'lexicon.db'));
db.pragma('journal_mode = WAL');

// ── Схема ────────────────────────────────────────────────────────────
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS decks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT,
  language_from TEXT NOT NULL DEFAULT 'en',
  language_to TEXT NOT NULL DEFAULT 'ru',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS cards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  deck_id INTEGER NOT NULL REFERENCES decks(id) ON DELETE CASCADE,
  term TEXT NOT NULL,
  translation TEXT NOT NULL,
  example TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS card_progress (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  card_id INTEGER NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  repetitions INTEGER NOT NULL DEFAULT 0,
  ease_factor REAL NOT NULL DEFAULT 2.5,
  interval_days REAL NOT NULL DEFAULT 0,
  due_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_reviewed_at TEXT,
  UNIQUE(user_id, card_id)
);

CREATE INDEX IF NOT EXISTS idx_cards_deck ON cards(deck_id);
CREATE INDEX IF NOT EXISTS idx_progress_due ON card_progress(user_id, due_at);
`);

// ── Автозаполнение демо-данными ─────────────────────────────────────
// На бесплатных тарифах хостинга (например Render Free) нет доступа к Shell,
// поэтому seed-скрипт нельзя запустить вручную. Вместо этого при первом
// старте сервера, если колод ещё нет, создаём одну демо-колоду автоматически.
// Это безопасно повторять — если колоды уже есть, ничего не делается.
const decksCount = db.prepare('SELECT COUNT(*) as n FROM decks').get().n;
if (decksCount === 0) {
  const insertDeck = db.prepare(
    `INSERT INTO decks (title, description, language_from, language_to) VALUES (?, ?, ?, ?)`
  );
  const insertCard = db.prepare(
    `INSERT INTO cards (deck_id, term, translation, example) VALUES (?, ?, ?, ?)`
  );
  const insertUser = db.prepare(`INSERT INTO users (name) VALUES (?)`);

  const deckId = insertDeck.run(
    'Деловая лексика: переговоры',
    'Термины и выражения для деловых переговоров',
    'en', 'ru'
  ).lastInsertRowid;

  const demoCards = [
    ['to reach a consensus', 'достичь консенсуса', 'We finally reached a consensus after a long discussion.'],
    ['to table a proposal', 'вынести предложение на обсуждение', "Let's table this proposal for the next meeting."],
    ['deadlock', 'тупик (в переговорах)', 'The negotiations hit a deadlock.'],
    ['to make concessions', 'идти на уступки', 'Both sides had to make concessions.'],
    ['non-disclosure agreement', 'соглашение о неразглашении', 'Please sign the non-disclosure agreement first.'],
    ['stakeholder', 'заинтересованная сторона', 'All stakeholders must approve the deal.'],
    ['to close the deal', 'заключить сделку', 'We closed the deal after months of talks.'],
    ['leverage', 'рычаг влияния', 'We have little leverage in this negotiation.'],
  ];
  for (const [term, translation, example] of demoCards) {
    insertCard.run(deckId, term, translation, example);
  }

  insertUser.run('Тестовый студент');
  console.log('Автозаполнение: создана демо-колода и тестовый пользователь.');
}

module.exports = db;
