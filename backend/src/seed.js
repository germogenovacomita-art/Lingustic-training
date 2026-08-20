const db = require('./db');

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

const cards = [
  ['to reach a consensus', 'достичь консенсуса', 'We finally reached a consensus after a long discussion.'],
  ['to table a proposal', 'вынести предложение на обсуждение', 'Let\'s table this proposal for the next meeting.'],
  ['deadlock', 'тупик (в переговорах)', 'The negotiations hit a deadlock.'],
  ['to make concessions', 'идти на уступки', 'Both sides had to make concessions.'],
  ['non-disclosure agreement', 'соглашение о неразглашении', 'Please sign the non-disclosure agreement first.'],
  ['stakeholder', 'заинтересованная сторона', 'All stakeholders must approve the deal.'],
  ['to close the deal', 'заключить сделку', 'We closed the deal after months of talks.'],
  ['leverage', 'рычаг влияния', 'We have little leverage in this negotiation.'],
];

for (const [term, translation, example] of cards) {
  insertCard.run(deckId, term, translation, example);
}

const userId = insertUser.run('Тестовый студент').lastInsertRowid;

console.log(`Готово: колода #${deckId}, ${cards.length} карточек, пользователь #${userId}`);
