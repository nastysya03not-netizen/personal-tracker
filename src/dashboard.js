const Dashboard = (() => {
  function habitsWidget(container) {
    const { total, doneToday, items } = Habits.getSummary();
    return `
      <div class="card">
        <div class="card-head">
          <h2>Звички</h2>
          <a class="widget-link" href="#/habits">Всі →</a>
        </div>
        <div class="stat-row"><div class="stat"><span class="value">${doneToday}/${total}</span><span class="label">виконано сьогодні</span></div></div>
        ${
          items.length
            ? `<ul class="list">
                ${items
                  .slice(0, 5)
                  .map((h) => {
                    const done = h.completions.includes(Util.todayISO());
                    return `
                    <li class="list-item ${done ? 'done' : ''}" data-widget="habit" data-id="${h.id}">
                      <div class="checkbox ${done ? 'checked' : ''}" data-action="toggle">${done ? '✓' : ''}</div>
                      <div class="title"><div class="name">${Util.escapeHtml(h.name)}</div></div>
                    </li>`;
                  })
                  .join('')}
              </ul>`
            : '<div class="empty-state">Немає звичок.</div>'
        }
      </div>`;
  }

  function tasksWidget() {
    const { openCount, top } = Tasks.getSummary();
    return `
      <div class="card">
        <div class="card-head">
          <h2>Завдання</h2>
          <a class="widget-link" href="#/tasks">Всі →</a>
        </div>
        <div class="stat-row"><div class="stat"><span class="value">${openCount}</span><span class="label">відкритих завдань</span></div></div>
        ${
          top.length
            ? `<ul class="list">
                ${top
                  .map(
                    (t) => `
                  <li class="list-item" data-widget="task" data-id="${t.id}">
                    <div class="checkbox" data-action="toggle"></div>
                    <div class="title"><div class="name">${Util.escapeHtml(t.title)}</div></div>
                    <span class="badge ${t.priority}">${t.priority === 'high' ? 'Високий' : t.priority === 'medium' ? 'Середній' : 'Низький'}</span>
                  </li>`
                  )
                  .join('')}
              </ul>`
            : '<div class="empty-state">Немає відкритих завдань 🎉</div>'
        }
      </div>`;
  }

  function moodWidget() {
    const { todayEntry, trend, emoji } = Mood.getSummary();
    return `
      <div class="card">
        <div class="card-head">
          <h2>Настрій</h2>
          <a class="widget-link" href="#/mood">Всі →</a>
        </div>
        ${
          todayEntry
            ? `<div class="stat-row"><div class="stat"><span class="value">${emoji[todayEntry.score]}</span><span class="label">сьогоднішній настрій</span></div></div>`
            : `<div class="empty-state">Ще не відмічено сьогодні. <a class="widget-link" href="#/mood">Відмітити →</a></div>`
        }
        <div class="trend" style="height:36px;">
          ${trend.map((b) => `<div class="trend-bar ${b.score ? '' : 'empty'}" style="height:${b.score ? b.score * 20 : 4}%"></div>`).join('')}
        </div>
      </div>`;
  }

  function financeWidget() {
    const { totals, breakdown } = Finance.getSummary();
    return `
      <div class="card">
        <div class="card-head">
          <h2>Фінанси</h2>
          <a class="widget-link" href="#/finance">Всі →</a>
        </div>
        <div class="stat-row">
          <div class="stat"><span class="value" style="color:var(--success)">${Util.formatMoney(totals.income)}</span><span class="label">дохід</span></div>
          <div class="stat"><span class="value" style="color:var(--danger)">${Util.formatMoney(totals.expense)}</span><span class="label">витрати</span></div>
        </div>
        ${
          breakdown.length
            ? breakdown
                .map(
                  (b) => `
              <div class="bar-row">
                <span class="bar-label">${Util.escapeHtml(b.category)}</span>
                <div class="bar-track"><div class="bar-fill" style="width:${b.pct}%"></div></div>
                <span class="bar-value">${Util.formatMoney(b.amount)}</span>
              </div>`
                )
                .join('')
            : '<div class="empty-state">Немає витрат цього місяця.</div>'
        }
      </div>`;
  }

  function render(container) {
    container.innerHTML = `
      <h1>Дашборд</h1>
      <div class="grid">
        ${habitsWidget()}
        ${tasksWidget()}
        ${moodWidget()}
        ${financeWidget()}
      </div>
    `;

    container.querySelectorAll('[data-widget="habit"] [data-action="toggle"]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.closest('.list-item').dataset.id;
        Habits.toggleToday(id);
        render(container);
      });
    });

    container.querySelectorAll('[data-widget="task"] [data-action="toggle"]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.closest('.list-item').dataset.id;
        Tasks.toggleComplete(id);
        render(container);
      });
    });
  }

  return { render };
})();
