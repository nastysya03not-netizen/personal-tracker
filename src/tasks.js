const Tasks = (() => {
  const KEY = 'tracker.tasks';
  let items = Storage.read(KEY, []);
  let showCompleted = true;

  const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 };
  const PRIORITY_LABEL = { high: 'Високий', medium: 'Середній', low: 'Низький' };

  function persist() {
    Storage.write(KEY, items);
  }

  function addTask({ title, priority, dueDate }) {
    items.push({
      id: Util.genId(),
      title,
      priority,
      dueDate: dueDate || undefined,
      completed: false,
      completedAt: undefined,
      createdAt: new Date().toISOString(),
    });
    persist();
  }

  function toggleComplete(id) {
    const t = items.find((x) => x.id === id);
    if (!t) return;
    t.completed = !t.completed;
    t.completedAt = t.completed ? new Date().toISOString() : undefined;
    persist();
  }

  function remove(id) {
    items = items.filter((x) => x.id !== id);
    persist();
  }

  function isOverdue(t) {
    return !t.completed && t.dueDate && t.dueDate < Util.todayISO();
  }

  function sorted(list) {
    return [...list].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (PRIORITY_ORDER[a.priority] !== PRIORITY_ORDER[b.priority]) {
        return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
      }
      return (a.dueDate || '9999').localeCompare(b.dueDate || '9999');
    });
  }

  function render(container) {
    const visible = sorted(showCompleted ? items : items.filter((t) => !t.completed));

    container.innerHTML = `
      <h1>Завдання</h1>
      <div class="card">
        <form id="task-form" class="form-row">
          <input type="text" id="task-title" placeholder="Що потрібно зробити?" required />
          <select id="task-priority">
            <option value="high">Високий</option>
            <option value="medium" selected>Середній</option>
            <option value="low">Низький</option>
          </select>
          <input type="date" id="task-due" />
          <button class="btn" type="submit">Додати</button>
        </form>
        <div class="form-row" style="margin-bottom:8px;">
          <button class="tab-btn ${showCompleted ? 'active' : ''}" id="toggle-completed">
            ${showCompleted ? 'Показано всі' : 'Показано лише активні'}
          </button>
        </div>
        <ul class="list" id="task-list">
          ${
            visible.length
              ? visible
                  .map((t) => {
                    const overdue = isOverdue(t);
                    return `
                    <li class="list-item ${t.completed ? 'done' : ''}" data-id="${t.id}">
                      <div class="checkbox ${t.completed ? 'checked' : ''}" data-action="toggle">${t.completed ? '✓' : ''}</div>
                      <div class="title">
                        <div class="name ${t.completed ? 'strike' : ''}">${Util.escapeHtml(t.title)}</div>
                        ${t.dueDate ? `<div class="meta">До ${Util.formatDateHuman(t.dueDate)}</div>` : ''}
                      </div>
                      ${overdue ? '<span class="badge overdue">Прострочено</span>' : ''}
                      <span class="badge ${t.priority}">${PRIORITY_LABEL[t.priority]}</span>
                      <button class="btn-icon" data-action="delete" title="Видалити">✕</button>
                    </li>`;
                  })
                  .join('')
              : '<div class="empty-state">Немає завдань — додайте перше вище.</div>'
          }
        </ul>
      </div>
    `;

    container.querySelector('#task-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const title = container.querySelector('#task-title').value.trim();
      if (!title) return;
      const priority = container.querySelector('#task-priority').value;
      const dueDate = container.querySelector('#task-due').value;
      addTask({ title, priority, dueDate });
      render(container);
    });

    container.querySelector('#toggle-completed').addEventListener('click', () => {
      showCompleted = !showCompleted;
      render(container);
    });

    container.querySelectorAll('.list-item').forEach((el) => {
      const id = el.dataset.id;
      el.querySelector('[data-action="toggle"]')?.addEventListener('click', () => {
        toggleComplete(id);
        render(container);
      });
      el.querySelector('[data-action="delete"]')?.addEventListener('click', () => {
        if (confirm('Видалити це завдання?')) {
          remove(id);
          render(container);
        }
      });
    });
  }

  function getSummary() {
    const open = items.filter((t) => !t.completed);
    const top = sorted(open).slice(0, 5);
    return { openCount: open.length, top };
  }

  return { render, getSummary, toggleComplete };
})();
