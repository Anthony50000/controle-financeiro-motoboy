/**
 * Página: Dashboard (index.html)
 */

(function () {
  window.App = window.App || {};
  const App = window.App;

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  document.addEventListener("DOMContentLoaded", () => {
    // Garantia: só roda se estiver no dashboard
    const root = document.querySelector('[data-page="dashboard"]');
    if (!root) return;

    const hoje = App.reports.getTodayTotals();
    setText("dashHojeGanhos", App.money.format(hoje.ganhosCentavos));
    setText("dashHojeDespesas", App.money.format(hoje.despesasCentavos));
    setText("dashHojeLucro", App.money.format(hoje.lucroCentavos));

    const mes = App.reports.getMonthToDateTotals();
    setText("dashMesGanhos", App.money.format(mes.ganhosCentavos));
    setText("dashMesDespesas", App.money.format(mes.despesasCentavos));
    setText("dashMesLucro", App.money.format(mes.lucroCentavos));
  });
})();




