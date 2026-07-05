const Finance = (() => {
  const KEY = 'tracker.finance';
  let items = Storage.read(KEY, []);
  const CATEGORIES = ['Їжа', 'Транспорт', 'Житло', 'Розваги', 'Здоров\'я', 'Інше'];

  function persist() {
    Storage.write(KEY, items);
  }

  function addTransaction({ type, amount, category, date, note }) {
    items.push({
      id: Util.genId(),
      type,
      amount: Number(amount),
      category,
      date: date || Util.todayISO(),
      note,
      createdAt: new Date().toISOString(),
    });
    persist();
  }

  function remove(id) {
    items = items.filter((t) => t.id !== id);
    persist();
  }

  function currentMonthPrefix() {
    return Util.todayISO().slice(0, 7); // "YYYY-MM"
  }

  function monthTransactions(prefix = currentMonthPrefix()) {
    return items.filter((t) => t.date.startsWith(prefix));
  }

  function monthTotals(prefix = currentMonthPrefix()) {
    const monthly = monthTransactions(prefix);
    const income = monthly.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = monthly.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    return { income, expense, net: income - expense };
  }

  function categoryBreakdown(prefix = currentMonthPrefix()) {
    const monthly = monthTransactions(prefix).filter((t) => t.type === 'expense');
    const totals = {};
    monthly.forEach((t) => {
      totals[t.category] = (totals[t.category] || 0) + t.amount;
    });
    const total = Object.values(totals).reduce((s, v) => s + v, 0);
    return Object.entries(totals)
      .sort((a, b) => b[1] - a[1])
      .map(([category, amount]) => ({ category, amount, pct: total ? Math.round((amount / total) * 100) : 0 }));
  }

  function sortedDesc() {
    return [...items].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }

  function render(container) {
    const totals = monthTotals();
    const breakdown = categoryBreakdown();
    const history = sortedDesc();

    container.innerHTML = `
      <h1>Фінанси</h1>
      <div class="card">
        <form id="finance-form" class="form-row">
          <select id="tx-type">
            <option value="expense">Витрата</option>
            <option value="income">Дохід</option>
          </select>
          <input type="number" id="tx-amount" placeholder="Сума" min="0" step="0.01" required />
          <select id="tx-category">
            ${CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join('')}
          </select>
          <input type="date" id="tx-date" value="${Util.todayISO()}" />
          <input type="text" id="tx-note" placeholder="Нотатка (необов'язково)" />
          <button class="btn" type="submit">Додати</button>
        </form>
      </div>
      <div class="card">
        <h2>Цей місяць</h2>
        <div class="stat-row">
          <div class="stat"><span class="value" style="color:var(--success)">${Util.formatMoney(totals.income)}</span><span class="label">Дохід</span></div>
          <div class="stat"><span class="value" style="color:var(--danger)">${Util.formatMoney(totals.expense)}</span><span class="label">Витрати</span></div>
          <div class="stat"><span class="value">${Util.formatMoney(totals.net)}</span><span class="label">Баланс</span></div>
        </div>
      </div>
      <div class="card">
        <h2>Витрати по категоріях</h2>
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
            : '<div class="empty-state">Ще немає витрат цього місяця.</div>'
        }
      </div>
      <div class="card">
        <h2>Історія транзакцій</h2>
        <ul class="list">
          ${
            history.length
              ? history
                  .map(
                    (t) => `
                <li class="list-item" data-id="${t.id}">
                  <div class="title">
                    <div class="name">${Util.escapeHtml(t.category)}${t.note ? ` — ${Util.escapeHtml(t.note)}` : ''}</div>
                    <div class="meta">${Util.formatDateHuman(t.date)}</div>
                  </div>
                  <span class="badge ${t.type === 'income' ? 'low' : 'high'}" style="color:${t.type === 'income' ? 'var(--success)' : 'var(--danger)'}">
                    ${t.type === 'income' ? '+' : '-'}${Util.formatMoney(t.amount)}
                  </span>
                  <button class="btn-icon" data-action="delete" title="Видалити">✕</button>
                </li>`
                  )
                  .join('')
              : '<div class="empty-state">Ще немає транзакцій.</div>'
          }
        </ul>
      </div>
    `;

    container.querySelector('#finance-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const amount = container.querySelector('#tx-amount').value;
      if (!amount || Number(amount) <= 0) return;
      addTransaction({
        type: container.querySelector('#tx-type').value,
        amount,
        category: container.querySelector('#tx-category').value,
        date: container.querySelector('#tx-date').value,
        note: container.querySelector('#tx-note').value.trim(),
      });
      render(container);
    });

    container.querySelectorAll('[data-action="delete"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.closest('.list-item').dataset.id;
        if (confirm('Видалити цю транзакцію?')) {
          remove(id);
          render(container);
        }
      });
    });
  }

  function getSummary() {
    return { totals: monthTotals(), breakdown: categoryBreakdown().slice(0, 3) };
  }

  return { render, getSummary };
})();
