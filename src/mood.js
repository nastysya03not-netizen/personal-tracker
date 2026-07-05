const Mood = (() => {
  const KEY = 'tracker.mood';
  let items = Storage.read(KEY, []);
  const EMOJI = { 1: '😞', 2: '🙁', 3: '😐', 4: '🙂', 5: '😄' };

  function persist() {
    Storage.write(KEY, items);
  }

  function upsertToday(score, note) {
    const today = Util.todayISO();
    const existing = items.find((m) => m.date === today);
    if (existing) {
      existing.score = score;
      existing.note = note;
    } else {
      items.push({ id: Util.genId(), date: today, score, note, createdAt: new Date().toISOString() });
    }
    persist();
  }

  function remove(id) {
    items = items.filter((m) => m.id !== id);
    persist();
  }

  function sortedDesc() {
    return [...items].sort((a, b) => b.date.localeCompare(a.date));
  }

  function trend(days) {
    const byDate = new Map(items.map((m) => [m.date, m.score]));
    const bars = [];
    for (let i = days - 1; i >= 0; i--) {
      const iso = Util.isoDaysAgo(i);
      bars.push({ date: iso, score: byDate.get(iso) || 0 });
    }
    return bars;
  }

  function renderTrend(days) {
    return trend(days)
      .map(
        (b) =>
          `<div class="trend-bar ${b.score ? '' : 'empty'}" style="height:${b.score ? b.score * 20 : 4}%" title="${b.date}: ${b.score || '—'}"></div>`
      )
      .join('');
  }

  function render(container) {
    const today = Util.todayISO();
    const todayEntry = items.find((m) => m.date === today);
    const history = sortedDesc();

    container.innerHTML = `
      <h1>Настрій</h1>
      <div class="card">
        <h2>Як настрій сьогодні?</h2>
        <form id="mood-form">
          <div class="mood-scale">
            ${[1, 2, 3, 4, 5]
              .map(
                (s) =>
                  `<button type="button" class="mood-btn ${todayEntry?.score === s ? 'selected' : ''}" data-score="${s}">${EMOJI[s]}</button>`
              )
              .join('')}
          </div>
          <div class="form-row">
            <input type="text" id="mood-note" placeholder="Нотатка (необов'язково)" value="${Util.escapeHtml(todayEntry?.note || '')}" />
            <button class="btn" type="submit">Зберегти</button>
          </div>
        </form>
      </div>
      <div class="card">
        <h2>Тренд за 14 днів</h2>
        <div class="trend">${renderTrend(14)}</div>
      </div>
      <div class="card">
        <h2>Історія</h2>
        <ul class="list">
          ${
            history.length
              ? history
                  .map(
                    (m) => `
                <li class="list-item" data-id="${m.id}">
                  <div class="title">
                    <div class="name">${EMOJI[m.score]} ${Util.formatDateHuman(m.date)}</div>
                    ${m.note ? `<div class="meta">${Util.escapeHtml(m.note)}</div>` : ''}
                  </div>
                  <button class="btn-icon" data-action="delete" title="Видалити">✕</button>
                </li>`
                  )
                  .join('')
              : '<div class="empty-state">Ще немає записів настрою.</div>'
          }
        </ul>
      </div>
    `;

    let selectedScore = todayEntry?.score || 0;
    container.querySelectorAll('.mood-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedScore = Number(btn.dataset.score);
        container.querySelectorAll('.mood-btn').forEach((b) => b.classList.toggle('selected', Number(b.dataset.score) === selectedScore));
      });
    });

    container.querySelector('#mood-form').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!selectedScore) {
        alert('Оберіть оцінку настрою');
        return;
      }
      const note = container.querySelector('#mood-note').value.trim();
      upsertToday(selectedScore, note);
      render(container);
    });

    container.querySelectorAll('[data-action="delete"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.closest('.list-item').dataset.id;
        if (confirm('Видалити цей запис настрою?')) {
          remove(id);
          render(container);
        }
      });
    });
  }

  function getSummary() {
    const today = Util.todayISO();
    const todayEntry = items.find((m) => m.date === today);
    return { todayEntry, trend: trend(7), emoji: EMOJI };
  }

  return { render, getSummary };
})();
