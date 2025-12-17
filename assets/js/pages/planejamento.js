/**
 * Página: Planejamento Financeiro (mensal)
 * Armazena planejamento dentro de budgets[] (mesmo objeto usado em Orçamento).
 */

(function () {
  window.App = window.App || {};
  const App = window.App;

  function getBudgetByMonth(month) {
    const budgets = App.storage.getBudgets();
    return budgets.find((b) => b.month === month) || null;
  }

  function getActualForMonth(month) {
    const range = App.utils.monthRange(month);
    if (!range) return { incomeCents: 0, expenseCents: 0, savingsCents: 0, netCents: 0 };
    const { start, end } = range;
    const totals = App.reports.totalsForRange(start, end);
    // Para “economia” aqui usamos o saldo (receitas - despesas)
    return {
      incomeCents: totals.ganhosCentavos,
      expenseCents: totals.despesasCentavos,
      savingsCents: Math.max(0, totals.lucroCentavos),
      netCents: totals.lucroCentavos,
    };
  }

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function recalcUI(month) {
    const b = getBudgetByMonth(month);
    if (!b) {
      setText("saldoOrcamento", App.money.format(0));
      setText("faltaEconomia", App.money.format(0));
      setText("statusPlanejamento", "Sem planejamento");
      App.charts.groupedBarChart(document.getElementById("chartPlanejadoReal"), ["Receitas", "Despesas", "Economia"], [0, 0, 0], [0, 0, 0]);
      return;
    }

    const plannedIncome = b.expectedIncomeCents || 0;
    const plannedExpense = b.expectedExpensesCents || 0;
    const desiredSavings = b.desiredSavingsCents || 0;

    const balance = plannedIncome - plannedExpense - desiredSavings;
    setText("saldoOrcamento", App.money.format(balance));

    const possibleSavings = Math.max(0, plannedIncome - plannedExpense);
    const missing = Math.max(0, desiredSavings - possibleSavings);
    setText("faltaEconomia", App.money.format(missing));

    const status = balance >= 0 ? "OK" : "Ajustar";
    setText("statusPlanejamento", status);

    const actual = getActualForMonth(month);
    App.charts.groupedBarChart(
      document.getElementById("chartPlanejadoReal"),
      ["Receitas", "Despesas", "Economia"],
      [plannedIncome / 100, plannedExpense / 100, desiredSavings / 100],
      [actual.incomeCents / 100, actual.expenseCents / 100, actual.savingsCents / 100],
      "Planejado",
      "Real"
    );
  }

  document.addEventListener("DOMContentLoaded", () => {
    const root = document.querySelector('[data-page="planejamento"]');
    if (!root) return;

    const form = document.getElementById("formPlanejamento");
    const msg = document.getElementById("msgPlanejamento");
    const monthInput = document.getElementById("mesPlanejamento");

    // Default: mês atual
    if (!monthInput.value) monthInput.value = App.utils.monthNow();

    function loadMonthToForm(month) {
      const b = getBudgetByMonth(month);
      if (!b) {
        document.getElementById("receitaEsperada").value = "";
        document.getElementById("despesaEsperada").value = "";
        document.getElementById("economiaDesejada").value = "";
        return;
      }
      document.getElementById("receitaEsperada").value = (b.expectedIncomeCents / 100).toFixed(2);
      document.getElementById("despesaEsperada").value = (b.expectedExpensesCents / 100).toFixed(2);
      document.getElementById("economiaDesejada").value = (b.desiredSavingsCents / 100).toFixed(2);
    }

    loadMonthToForm(monthInput.value);
    recalcUI(monthInput.value);

    document.getElementById("btnCarregarPlanejamento").addEventListener("click", () => {
      App.ui.hideMessage(msg);
      loadMonthToForm(monthInput.value);
      recalcUI(monthInput.value);
    });

    monthInput.addEventListener("change", () => {
      App.ui.hideMessage(msg);
      loadMonthToForm(monthInput.value);
      recalcUI(monthInput.value);
    });

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      App.ui.hideMessage(msg);

      const month = monthInput.value;
      const expectedIncome = document.getElementById("receitaEsperada").value;
      const expectedExpenses = document.getElementById("despesaEsperada").value;
      const desiredSavings = document.getElementById("economiaDesejada").value;

      const existing = getBudgetByMonth(month);
      const payload = {
        id: existing?.id,
        month,
        expectedIncome,
        expectedExpenses,
        desiredSavings,
        incomeByCategory: existing?.incomeByCategory || [],
        expenseByCategory: existing?.expenseByCategory || [],
      };

      const result = App.storage.upsertBudget(payload);
      if (!result.ok) {
        App.ui.showMessage(msg, result.error, "error");
        return;
      }

      App.ui.showMessage(msg, "Planejamento salvo.", "success");
      recalcUI(month);
    });
  });
})();



