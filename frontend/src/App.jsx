import { useEffect, useState, useCallback } from 'react';
import { api } from './api';
import Gauge from './Gauge';
import './App.css';

// TODO: заменить на реальную авторизацию. Для MVP — фиксированный студент.
const CURRENT_USER_ID = 1;

// Оценки качества ответа для алгоритма SM-2
const QUALITY_OPTIONS = [
  { quality: 0, label: 'Не помню', sub: 'снова завтра', cls: 'q0' },
  { quality: 3, label: 'Трудно', sub: 'скоро повторим', cls: 'q3' },
  { quality: 4, label: 'Хорошо', sub: 'интервал растёт', cls: 'q4' },
  { quality: 5, label: 'Легко', sub: 'надолго усвоено', cls: 'q5' },
];

function estimateMastery(card) {
  // Грубая оценка "усвоенности" карточки для дуги — по накопленному интервалу.
  if (!card.interval_days) return 0;
  return Math.min(1, Math.log2(card.interval_days + 1) / Math.log2(60));
}

export default function App() {
  const [screen, setScreen] = useState('decks'); // decks | study
  const [decks, setDecks] = useState([]);
  const [activeDeck, setActiveDeck] = useState(null);
  const [queue, setQueue] = useState([]);
  const [flipped, setFlipped] = useState(false);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDecks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [deckList, userStats] = await Promise.all([
        api.getDecks(),
        api.getStats(CURRENT_USER_ID),
      ]);
      setDecks(deckList);
      setStats(userStats);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDecks();
  }, [loadDecks]);

  async function openDeck(deck) {
    setActiveDeck(deck);
    setFlipped(false);
    setLoading(true);
    setError(null);
    try {
      const due = await api.getDueCards(CURRENT_USER_ID, deck.id, 30);
      setQueue(due);
      setScreen('study');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function answer(quality) {
    const current = queue[0];
    if (!current) return;
    try {
      await api.submitReview(CURRENT_USER_ID, current.card_id, quality);
    } catch (e) {
      setError(e.message);
    }
    setFlipped(false);
    setQueue((q) => q.slice(1));
  }

  function backToDecks() {
    setScreen('decks');
    setActiveDeck(null);
    loadDecks();
  }

  const current = queue[0];

  return (
    <div className="app">
      <header className="header">
        <div>
          <div className="brand">
            лексика<span>.</span>
          </div>
          <div className="subtitle">RU · EN · ZH — нефтегазовый перевод</div>
        </div>
      </header>

      {error && (
        <div style={{ color: 'var(--rust-bright)', fontSize: 13, marginBottom: 12 }}>
          Ошибка: {error}
        </div>
      )}

      {screen === 'decks' && (
        <DecksScreen
          decks={decks}
          stats={stats}
          loading={loading}
          onOpen={openDeck}
        />
      )}

      {screen === 'study' && (
        <StudyScreen
          deck={activeDeck}
          queue={queue}
          current={current}
          flipped={flipped}
          setFlipped={setFlipped}
          onAnswer={answer}
          onBack={backToDecks}
        />
      )}
    </div>
  );
}

function DecksScreen({ decks, stats, loading, onOpen }) {
  return (
    <>
      {stats && (
        <div className="stats-strip">
          <div className="stat-chip">
            <div className="value">{stats.total_cards ?? 0}</div>
            <div className="label">карточек</div>
          </div>
          <div className="stat-chip">
            <div className="value">{stats.due_now ?? 0}</div>
            <div className="label">на сегодня</div>
          </div>
          <div className="stat-chip">
            <div className="value">{stats.learned_at_least_once ?? 0}</div>
            <div className="label">изучено</div>
          </div>
        </div>
      )}

      {loading && <div style={{ color: 'var(--text-muted)' }}>Загрузка…</div>}

      <div className="deck-list">
        {decks.map((deck) => (
          <button key={deck.id} className="deck-card" onClick={() => onOpen(deck)}>
            <div>
              <div className="title">{deck.title}</div>
              <div className="meta">{deck.card_count} карточек</div>
            </div>
            <div className="pair">
              {deck.language_from.toUpperCase()} → {deck.language_to.toUpperCase()}
            </div>
          </button>
        ))}
        {!loading && decks.length === 0 && (
          <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>
            Колод пока нет. Добавьте колоду через API или seed-скрипт.
          </div>
        )}
      </div>
    </>
  );
}

function StudyScreen({ deck, queue, current, flipped, setFlipped, onAnswer, onBack }) {
  return (
    <>
      <div className="study-meta">
        <button className="back-btn" onClick={onBack}>← к колодам</button>
        <span>{deck?.title} · осталось {queue.length}</span>
      </div>

      {!current && (
        <div className="empty-state">
          <svg width="56" height="56" viewBox="0 0 56 56" className="icon-dial">
            <circle cx="28" cy="28" r="24" fill="none" stroke="var(--line)" strokeWidth="2" />
            <path d="M28 28 L28 12" stroke="var(--teal-bright)" strokeWidth="2" strokeLinecap="round" />
            <circle cx="28" cy="28" r="2.5" fill="var(--teal-bright)" />
          </svg>
          <div className="title">На сегодня всё повторено</div>
          <div>Возвращайтесь позже — карточки «созреют» по расписанию.</div>
          <button className="primary-btn" onClick={onBack}>К списку колод</button>
        </div>
      )}

      {current && (
        <>
          <div className="card-stage">
            <div
              className={`tag-card ${flipped ? 'flipped' : ''}`}
              onClick={() => setFlipped((f) => !f)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setFlipped((f) => !f); }}
              aria-label="Карточка. Нажмите, чтобы перевернуть"
            >
              <div className="flip-inner">
                <div className="tag-face front">
                  <span className="rivet-tl" />
                  <span className="rivet-tr" />
                  <Gauge value={estimateMastery(current)} />
                  <div className="tag-label">Термин</div>
                  <div className="tag-term">{current.term}</div>
                  <div className="tag-hint">нажмите, чтобы перевернуть</div>
                </div>
                <div className="tag-face back">
                  <span className="rivet-tl" />
                  <span className="rivet-tr" />
                  <div className="tag-label">Перевод</div>
                  <div className="tag-translation">{current.translation}</div>
                  {current.example && <div className="tag-example">{current.example}</div>}
                </div>
              </div>
            </div>
          </div>

          <div className="quality-row">
            {QUALITY_OPTIONS.map((opt) => (
              <button
                key={opt.quality}
                className={`quality-btn ${opt.cls}`}
                onClick={() => onAnswer(opt.quality)}
                disabled={!flipped}
                title={!flipped ? 'Сначала переверните карточку' : ''}
              >
                {opt.label}
                <span className="sub">{opt.sub}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}
