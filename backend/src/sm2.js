/**
 * Алгоритм интервального повторения SM-2 (SuperMemo-2).
 *
 * quality — оценка студента, насколько легко он вспомнил карточку:
 *   0 — не вспомнил вообще ("не помню")
 *   3 — вспомнил с трудом ("трудно")
 *   4 — вспомнил нормально ("хорошо")
 *   5 — вспомнил сразу и легко ("легко")
 *
 * На входе — текущее состояние прогресса по карточке, на выходе —
 * новое состояние (interval_days, repetitions, ease_factor, due_at).
 */
function reviewCard(progress, quality) {
  let { repetitions, ease_factor: ef, interval_days: interval } = progress;

  if (quality < 3) {
    // Забыл карточку — начинаем цикл повторений заново,
    // но ease_factor не обнуляем, только слегка снижаем (ниже).
    repetitions = 0;
    interval = 1; // покажем снова уже завтра (можно сделать "через несколько минут" для строгого режима)
  } else {
    repetitions += 1;
    if (repetitions === 1) {
      interval = 1;
    } else if (repetitions === 2) {
      interval = 6;
    } else {
      interval = Math.round(interval * ef);
    }
  }

  // Обновление ease factor по формуле SM-2
  ef = ef + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  if (ef < 1.3) ef = 1.3; // нижняя граница, чтобы карточка не "залипала" совсем

  const dueAt = new Date(Date.now() + interval * 24 * 60 * 60 * 1000);

  return {
    repetitions,
    ease_factor: Number(ef.toFixed(2)),
    interval_days: interval,
    due_at: dueAt.toISOString(),
  };
}

module.exports = { reviewCard };
