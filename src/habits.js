const Habits = (() => {
  const KEY = 'tracker.habits';
  let items = Storage.read(KEY, []);

  function persist() {
    Storage.write(KEY, items);
  }

  function computeStreak(completions) {
    const set = new Set(completions);
    let streak = 0;
    let cursor = Util.todayISO();
    // якщо сьогодні ще не відмічено, стрік рахуємо від вчора
    if (!set.has(cursor)) {
      cursor = Util.isoDaysAgo(1);
    }
    while (set.has(cursor)) {
      streak += 1;
      const d = new Date(cursor + 'T00:00:00');
      d.setDate(d.getDate() - 1);
      cursor = d.toISOString().slice(0, 10);
    }
    return streak;
  }

  function addHabit(name) {
    items.push({
      id: Util.genId(),
      name,
      createdAt: new Date().toISOString(),
      archived: false,
      completions: [],
    });
    persist();
  }

  function toggleToday(id) {
    const habit = items.find((h) => h.id === id);
    if (!habit) return;
    const today = Util.todayISO();
    const idx = habit.completions.indexOf(today);
    if (idx === -1) habit.completions.push(today);
    else habit.completions.splice(idx, 1);
    persist();
  }

  function remove(id) {
    items = items.filter((h) => h.id !== id);
    persist();
  }

  function archive(id) {
    const habit = items.find((h) => h.id === id);
    if (habit) habit.archived = !habit.archived;
    persist();
  }

  function historyStrip(completions, days) {
    const set = new Set(completions);
    let html = '';
    for (let i = days - 1; i >= 0; i--) {
      const iso = Util.isoDaysAgo(i);
      html += `<div class="streak-day ${set.has(iso) ? 'filled' : ''}" title="${iso}"></div>`;
    }
    return html;
  }

  function render(container) {
    const active = items.filter((h) => !h.archived);
    const archived = items.filter((h) => h.archived);
    const today = Util.todayISO();

    container.innerHTML = `
      <h1>Звички</h1>
      <div class="card">
        <form id="habit-form" class="form-row">
          <input type="text" id="habit-name" placeholder="Нова звичка, напр. Пити воду" required />
          <button class="btn" type="submit">Додати</button>
        </form>
        <ul class="list" id="habit-list">
          ${
            active.length
              ? active
                  .map((h) => {
                    const done = h.completions.includes(today);
                    const streak = computeStreak(h.completions);
                    return `
                    <li class="list-item ${done ? 'done' : ''}" data-id="${h.id}">
                      <div class="checkbox ${done ? 'checked' : ''}" data-action="toggle">${done ? '✓' : ''}</div>
                      <div class="title">
                        <div class="name">${Util.escapeHtml(h.name)}</div>
                        <div class="streak-strip">${historyStrip(h.completions, 14)}</div>
                      </div>
                      <span class="badge">🔥 ${streak}</span>
                      <button class="btn-icon" data-action="archive" title="Архівувати">📥</button>
                      <button class="btn-icon" data-action="delete" title="Видалити">✕</button>
                    </li>`;
                  })
                  .join('')
              : '<div class="empty-state">Ще немає звичок — додайте першу вище.</div>'
          }
        </ul>
      </div>
      ${
        archived.length
          ? `<div class="card">
              <h2>Архів</h2>
              <ul class="list">
                ${archived
                  .map(
                    (h) => `
                  <li class="list-item done" data-id="${h.id}">
                    <div class="title"><div class="name">${Util.escapeHtml(h.name)}</div></div>
                    <button class="btn-icon" data-action="archive" title="Повернути">↩</button>
                    <button class="btn-icon" data-action="delete" title="Видалити">✕</button>
                  </li>`
                  )
                  .join('')}
              </ul>
            </div>`
          : ''
      }
    `;

    container.querySelector('#habit-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = container.querySelector('#habit-name');
      const name = input.value.trim();
      if (!name) return;
      addHabit(name);
      render(container);
    });

    container.querySelectorAll('.list-item').forEach((el) => {
      const id = el.dataset.id;
      el.querySelector('[data-action="toggle"]')?.addEventListener('click', () => {
        toggleToday(id);
        render(container);
      });
      el.querySelector('[data-action="archive"]')?.addEventListener('click', () => {
        archive(id);
        render(container);
      });
      el.querySelector('[data-action="delete"]')?.addEventListener('click', () => {
        if (confirm('Видалити цю звичку назавжди?')) {
          remove(id);
          render(container);
        }
      });
    });
  }

  function getSummary() {
    const active = items.filter((h) => !h.archived);
    const today = Util.todayISO();
    const doneToday = active.filter((h) => h.completions.includes(today)).length;
    return { total: active.length, doneToday, items: active };
  }

  return { render, getSummary, toggleToday };
})();
