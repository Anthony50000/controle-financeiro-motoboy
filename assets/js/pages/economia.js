/**
 * Página: Economia
 * - Período selecionável
 * - Economia = receitas - despesas pagas
 * - Taxa de economia (%)
 * - Evolução mensal (gráfico)
 */

(function () {
  window.App = window.App || {};
  const App = window.App;

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function monthKey(date) {
    const d = new Date(date);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    return `${y}-${m}`;
  }

  function listMonthsBetween(start, end) {
    const s = new Date(start.getFullYear(), start.getMonth(), 1);
    const e = new Date(end.getFullYear(), end.getMonth(), 1);
    const out = [];
    for (let d = new Date(s); d <= e; d.setMonth(d.getMonth() + 1)) {
      out.push(monthKey(d));
    }
    return out;
  }

  function computeTotals(startISO, endISO) {
    const start = App.utils.parseISODate(startISO);
    const end = App.utils.parseISODate(endISO);
    if (!start || !end) return null;

    const s = App.utils.startOfDay(start);
    const e = App.utils.endOfDay(end);

    let income = 0;
    App.storage.getIncomes().forEach((i) => {
      const dt = App.utils.parseISODate(i.date);
      if (!dt || dt < s || dt > e) return;
      income += i.amountCents || 0;
    });

    let paidExpenses = 0;
    App.storage.getExpenses().forEach((ex) => {
      if (!ex.paid) return;
      const dt = App.utils.parseISODate(ex.dueDate);
      if (!dt || dt < s || dt > e) return;
      paidExpenses += ex.amountCents || 0;
    });

    const saved = income - paidExpenses;
    const rate = income > 0 ? (saved / income) * 100 : 0;
    return { income, paidExpenses, saved, rate };
  }

  function renderEvolution(startISO, endISO) {
    const canvas = document.getElementById("chartEconomia");
    if (!canvas) return;

    const start = App.utils.parseISODate(startISO);
    const end = App.utils.parseISODate(endISO);
    if (!start || !end) {
      App.charts.lineChart(canvas, [], []);
      return;
    }

    const months = listMonthsBetween(start, end);
    const labels = months.map((m) => m.slice(5) + "/" + m.slice(0, 4)); // MM/YYYY

    const values = months.map((m) => {
      const { start: ms, end: me } = (function () {
        const [y, mm] = m.split("-").map((x) => Number(x));
        return { start: new Date(y, mm - 1, 1), end: new Date(y, mm, 0) };
      })();

      const sISO = App.utils.toISODate(ms);
      const eISO = App.utils.toISODate(me);
      const t = computeTotals(sISO, eISO);
      return (t ? t.saved : 0) / 100;
    });

    App.charts.lineChart(canvas, labels, values);
  }

  function apply(startISO, endISO) {
    const msg = document.getElementById("msgEconomia");
    App.ui.hideMessage(msg);

    if (!App.utils.isValidISODate(startISO) || !App.utils.isValidISODate(endISO)) {
      App.ui.showMessage(msg, "Informe um período válido.", "error");
      return;
    }
    if (startISO > endISO) {
      App.ui.showMessage(msg, "O início não pode ser maior que o fim.", "error");
      return;
    }

    const t = computeTotals(startISO, endISO);
    if (!t) return;

    setText("eReceitas", App.money.format(t.income));
    setText("eDespesasPagas", App.money.format(t.paidExpenses));
    setText("eEconomia", App.money.format(t.saved));
    setText("eTaxa", `${t.rate.toFixed(1)}% de economia`);

    renderEvolution(startISO, endISO);
  }

  document.addEventListener("DOMContentLoaded", () => {
    const root = document.querySelector('[data-page="economia"]');
    if (!root) return;

    const startInput = document.getElementById("inicioEconomia");
    const endInput = document.getElementById("fimEconomia");

    // Default: últimos 30 dias
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 29);
    startInput.value = App.utils.toISODate(start);
    endInput.value = App.utils.toISODate(end);

    apply(startInput.value, endInput.value);

    document.getElementById("btnHojeEconomia").addEventListener("click", () => {
      const e = new Date();
      const s = new Date();
      s.setDate(e.getDate() - 29);
      startInput.value = App.utils.toISODate(s);
      endInput.value = App.utils.toISODate(e);
      apply(startInput.value, endInput.value);
    });

    document.getElementById("formEconomia").addEventListener("submit", (ev) => {
      ev.preventDefault();
      apply(startInput.value, endInput.value);
    });
  });
})();





