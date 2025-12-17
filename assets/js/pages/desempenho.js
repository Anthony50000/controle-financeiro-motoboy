/**
 * Página: Desempenho Mensal
 * - Totais do mês
 * - Comparação com mês anterior
 * - Gráfico dos últimos meses
 */

(function () {
  window.App = window.App || {};
  const App = window.App;

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function computeTotals(month) {
    const range = App.utils.monthRange(month);
    if (!range) return { income: 0, expense: 0, net: 0, savings: 0 };
    const { start, end } = range;
    const t = App.reports.totalsForRange(start, end);
    return {
      income: t.ganhosCentavos,
      expense: t.despesasCentavos,
      net: t.lucroCentavos,
      savings: Math.max(0, t.lucroCentavos),
    };
  }

  function render(month) {
    const msg = document.getElementById("msgDesempenho");
    App.ui.hideMessage(msg);

    const cur = computeTotals(month);
    const prevKey = App.utils.previousMonth(month);
    const prev = prevKey ? computeTotals(prevKey) : { income: 0, expense: 0, net: 0, savings: 0 };

    setText("dReceitas", App.money.format(cur.income));
    setText("dDespesas", App.money.format(cur.expense));
    setText("dSaldo", App.money.format(cur.net));
    setText("dEconomia", App.money.format(cur.savings));

    const delta = cur.net - prev.net;
    setText("dVarSaldo", App.money.format(delta));
    const pct = prev.net !== 0 ? (delta / prev.net) * 100 : 0;
    setText("dVarPct", prev.net !== 0 ? `${pct.toFixed(1)}%` : "—");

    // Indicador simples
    if (cur.net < 0) {
      App.ui.showMessage(msg, "Saldo do mês está negativo. Revise despesas e orçamento.", "error");
    }

    // Gráfico últimos 6 meses (saldo)
    const months = App.reports.monthlySummary(6);
    const labels = months.map((m) => `${String(m.mes).padStart(2, "0")}/${m.ano}`);
    const values = months.map((m) => m.lucroCentavos / 100);
    App.charts.barChart(document.getElementById("chartPerformanceMes"), labels, values, { barGap: 10 });
  }

  document.addEventListener("DOMContentLoaded", () => {
    const root = document.querySelector('[data-page="desempenho"]');
    if (!root) return;

    const monthInput = document.getElementById("mesDesempenho");
    if (!monthInput.value) monthInput.value = App.utils.monthNow();

    render(monthInput.value);

    monthInput.addEventListener("change", () => {
      render(monthInput.value);
    });
  });
})();



