/**
 * Página: Orçamento
 * - Orçamento por categoria (receitas e despesas)
 * - Planejado vs Real
 * - Indicadores de estouro e percentuais
 */

(function () {
  window.App = window.App || {};
  const App = window.App;

  function getBudget(month) {
    const budgets = App.storage.getBudgets();
    return budgets.find((b) => b.month === month) || null;
  }

  function upsertBudget(month, incomeByCategory, expenseByCategory) {
    const existing = getBudget(month);
    const payload = {
      id: existing?.id,
      month,
      expectedIncomeCents: existing?.expectedIncomeCents || 0,
      expectedExpensesCents: existing?.expectedExpensesCents || 0,
      desiredSavingsCents: existing?.desiredSavingsCents || 0,
      incomeByCategory,
      expenseByCategory,
    };
    return App.storage.upsertBudget(payload);
  }

  function getActualByCategory(month) {
    const range = App.utils.monthRange(month);
    if (!range) return { income: new Map(), expense: new Map() };
    const { start, end } = range;
    const income = App.reports.totalsByCategory("income", start, end);
    const expense = App.reports.totalsByCategory("expense", start, end);
    return {
      income: new Map(income.map((x) => [x.category, x.cents])),
      expense: new Map(expense.map((x) => [x.category, x.cents])),
    };
  }

  function renderPlannedLists(month) {
    const b = getBudget(month);
    const incomePlanned = b?.incomeByCategory || [];
    const expensePlanned = b?.expenseByCategory || [];

    const ulIn = document.getElementById("listaReceitaOrc");
    const ulEx = document.getElementById("listaDespesaOrc");
    const emptyIn = document.getElementById("receitaOrcVazio");
    const emptyEx = document.getElementById("despesaOrcVazio");

    ulIn.innerHTML = "";
    ulEx.innerHTML = "";

    if (!incomePlanned.length) emptyIn.style.display = "block";
    else emptyIn.style.display = "none";

    if (!expensePlanned.length) emptyEx.style.display = "block";
    else emptyEx.style.display = "none";

    incomePlanned.forEach((x) => {
      const li = document.createElement("li");
      li.className = "list-item";
      li.innerHTML = `
        <div class="list-item-title">${x.category}</div>
        <div class="list-item-sub">Planejado: ${App.money.format(x.plannedCents)}</div>
      `;
      const actions = document.createElement("div");
      actions.className = "list-item-actions";
      const del = document.createElement("button");
      del.type = "button";
      del.className = "btn btn-danger";
      del.textContent = "Remover";
      del.addEventListener("click", () => {
        const next = incomePlanned.filter((i) => i.category !== x.category);
        upsertBudget(month, next, expensePlanned);
        renderAll(month);
      });
      actions.appendChild(del);
      li.appendChild(actions);
      ulIn.appendChild(li);
    });

    expensePlanned.forEach((x) => {
      const li = document.createElement("li");
      li.className = "list-item";
      li.innerHTML = `
        <div class="list-item-title">${x.category}</div>
        <div class="list-item-sub">Planejado: ${App.money.format(x.plannedCents)}</div>
      `;
      const actions = document.createElement("div");
      actions.className = "list-item-actions";
      const del = document.createElement("button");
      del.type = "button";
      del.className = "btn btn-danger";
      del.textContent = "Remover";
      del.addEventListener("click", () => {
        const next = expensePlanned.filter((i) => i.category !== x.category);
        upsertBudget(month, incomePlanned, next);
        renderAll(month);
      });
      actions.appendChild(del);
      li.appendChild(actions);
      ulEx.appendChild(li);
    });
  }

  function renderBudgetTable(month) {
    const tbody = document.getElementById("tbodyOrcamento");
    if (!tbody) return;
    tbody.innerHTML = "";

    const b = getBudget(month);
    const plannedIncome = b?.incomeByCategory || [];
    const plannedExpense = b?.expenseByCategory || [];
    const actual = getActualByCategory(month);

    // Unifica categorias (planejado + real)
    const catIncome = new Set([...plannedIncome.map((x) => x.category), ...actual.income.keys()]);
    const catExpense = new Set([...plannedExpense.map((x) => x.category), ...actual.expense.keys()]);

    function row(tipo, category, plannedCents, actualCents) {
      const remaining = plannedCents - actualCents;
      const pct = plannedCents > 0 ? (actualCents / plannedCents) * 100 : (actualCents > 0 ? 999 : 0);
      const overspent = tipo === "Despesa" && plannedCents > 0 && actualCents > plannedCents;
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${tipo}</td>
        <td>${category}</td>
        <td>${App.money.format(plannedCents)}</td>
        <td>${App.money.format(actualCents)}</td>
        <td>${App.money.format(remaining)}</td>
        <td>${plannedCents > 0 ? pct.toFixed(0) + "%" : "-"}</td>
      `;
      if (overspent) tr.style.background = "rgba(255, 90, 106, 0.10)";
      tbody.appendChild(tr);
    }

    Array.from(catIncome).forEach((category) => {
      const planned = plannedIncome.find((x) => x.category === category)?.plannedCents || 0;
      const real = actual.income.get(category) || 0;
      row("Receita", category, planned, real);
    });

    Array.from(catExpense).forEach((category) => {
      const planned = plannedExpense.find((x) => x.category === category)?.plannedCents || 0;
      const real = actual.expense.get(category) || 0;
      row("Despesa", category, planned, real);
    });
  }

  function renderChart(month) {
    const canvas = document.getElementById("chartOrcamento");
    if (!canvas) return;
    const b = getBudget(month);
    const plannedExpense = b?.expenseByCategory || [];
    const actual = getActualByCategory(month);

    // Top 5 despesas por real
    const rows = Array.from(actual.expense.entries())
      .map(([category, cents]) => ({ category, cents }))
      .sort((a, b) => b.cents - a.cents)
      .slice(0, 5);

    const labels = rows.map((r) => r.category);
    const planned = rows.map((r) => (plannedExpense.find((x) => x.category === r.category)?.plannedCents || 0) / 100);
    const real = rows.map((r) => (r.cents || 0) / 100);
    App.charts.groupedBarChart(canvas, labels, planned, real, "Planejado", "Real");
  }

  function renderAll(month) {
    renderPlannedLists(month);
    renderBudgetTable(month);
    renderChart(month);
  }

  document.addEventListener("DOMContentLoaded", () => {
    const root = document.querySelector('[data-page="orcamento"]');
    if (!root) return;

    const monthInput = document.getElementById("mesOrcamento");
    const msg = document.getElementById("msgOrcamento");

    if (!monthInput.value) monthInput.value = App.utils.monthNow();

    function ensureBudget(month) {
      if (getBudget(month)) return;
      const payload = {
        month,
        expectedIncomeCents: 0,
        expectedExpensesCents: 0,
        desiredSavingsCents: 0,
        incomeByCategory: [],
        expenseByCategory: [],
      };
      App.storage.upsertBudget(payload);
    }

    ensureBudget(monthInput.value);
    renderAll(monthInput.value);

    monthInput.addEventListener("change", () => {
      App.ui.hideMessage(msg);
      ensureBudget(monthInput.value);
      renderAll(monthInput.value);
    });

    document.getElementById("formAddReceitaCat").addEventListener("submit", (ev) => {
      ev.preventDefault();
      App.ui.hideMessage(msg);
      const month = monthInput.value;
      ensureBudget(month);
      const cat = document.getElementById("catReceitaOrc").value.trim();
      const val = document.getElementById("valReceitaOrc").value;
      if (!cat) return App.ui.showMessage(msg, "Informe a categoria.", "error");
      const cents = App.money.toCents(val);
      if (!Number.isInteger(cents)) return App.ui.showMessage(msg, "Valor inválido.", "error");

      const b = getBudget(month);
      const next = (b.incomeByCategory || []).filter((x) => x.category !== cat);
      next.push({ category: cat, plannedCents: cents });
      upsertBudget(month, next, b.expenseByCategory || []);
      document.getElementById("catReceitaOrc").value = "";
      document.getElementById("valReceitaOrc").value = "";
      renderAll(month);
    });

    document.getElementById("formAddDespesaCat").addEventListener("submit", (ev) => {
      ev.preventDefault();
      App.ui.hideMessage(msg);
      const month = monthInput.value;
      ensureBudget(month);
      const cat = document.getElementById("catDespesaOrc").value.trim();
      const val = document.getElementById("valDespesaOrc").value;
      if (!cat) return App.ui.showMessage(msg, "Informe a categoria.", "error");
      const cents = App.money.toCents(val);
      if (!Number.isInteger(cents)) return App.ui.showMessage(msg, "Valor inválido.", "error");

      const b = getBudget(month);
      const next = (b.expenseByCategory || []).filter((x) => x.category !== cat);
      next.push({ category: cat, plannedCents: cents });
      upsertBudget(month, b.incomeByCategory || [], next);
      document.getElementById("catDespesaOrc").value = "";
      document.getElementById("valDespesaOrc").value = "";
      renderAll(month);
    });
  });
})();



