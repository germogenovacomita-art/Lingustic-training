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
  term TEXT NOT NULL,          -- слово/фраза на исходном языке
  translation TEXT NOT NULL,   -- перевод
  example TEXT,                -- пример употребления (опционально)
  created_at TEXT DEFAULT (datetime('now'))
);

-- Прогресс конкретного пользователя по конкретной карточке (алгоритм SM-2)
CREATE TABLE IF NOT EXISTS card_progress (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  card_id INTEGER NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  repetitions INTEGER NOT NULL DEFAULT 0,   -- сколько раз подряд успешно вспомнили
  ease_factor REAL NOT NULL DEFAULT 2.5,    -- коэффициент лёгкости (SM-2)
  interval_days REAL NOT NULL DEFAULT 0,    -- текущий интервал в днях
  due_at TEXT NOT NULL DEFAULT (datetime('now')), -- когда карточка снова "созреет"
  last_reviewed_at TEXT,
  UNIQUE(user_id, card_id)
);

CREATE INDEX IF NOT EXISTS idx_cards_deck ON cards(deck_id);
CREATE INDEX IF NOT EXISTS idx_progress_due ON card_progress(user_id, due_at);
`);

module.exports = db;
