const BASE = 'http://localhost:4000/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Ошибка запроса: ${res.status}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  getDecks: () => request('/decks'),
  createDeck: (data) => request('/decks', { method: 'POST', body: JSON.stringify(data) }),
  getCards: (deckId) => request(`/decks/${deckId}/cards`),
  createCard: (deckId, data) =>
    request(`/decks/${deckId}/cards`, { method: 'POST', body: JSON.stringify(data) }),
  getDueCards: (userId, deckId, limit = 20) =>
    request(`/users/${userId}/due?deckId=${deckId}&limit=${limit}`),
  submitReview: (userId, cardId, quality) =>
    request(`/users/${userId}/review`, {
      method: 'POST',
      body: JSON.stringify({ cardId, quality }),
    }),
  getStats: (userId) => request(`/users/${userId}/stats`),
};
