/**
 * Página: Relatórios
 * - Resumo por período (ganhos, despesas, lucro)
 * - Tabela diária
 * - Gráfico simples (lucro por dia)
 * - Export CSV/JSON
 */

(function () {
  window.App = window.App || {};
  const App = window.App;

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function setPeriodTotals(start, end) {
    const t = App.reports.totalsForRange(start, end);
    setText("periodGanhos", App.money.format(t.ganhosCentavos));
    setText("periodDespesas", App.money.format(t.despesasCentavos));
    setText("periodLucro", App.money.format(t.lucroCentavos));
    setText("periodReceitasCount", `${t.corridasCount} receitas`);
    setText("periodDespesasCount", `${t.despesasCount} despesas`);
  }

  function renderCategoryCharts(start, end) {
    const cIn = document.getElementById("chartReceitasPeriodo");
    const cEx = document.getElementById("chartDespesasPeriodo");
    if (!cIn || !cEx) return;

    const incomes = App.reports.totalsByCategory("income", start, end);
    const expenses = App.reports.totalsByCategory("expense", start, end);

    App.charts.pieChart(
      cIn,
      incomes.map((x) => x.category),
      incomes.map((x) => x.cents / 100)
    );

    App.charts.pieChart(
      cEx,
      expenses.map((x) => x.category),
      expenses.map((x) => x.cents / 100)
    );
  }

  function renderDailyTable(start, end) {
    const tbody = document.getElementById("tbodyDiario");
    const empty = document.getElementById("diarioVazio");
    if (!tbody || !empty) return;

    const rows = App.reports.dailySummary(start, end);
    tbody.innerHTML = "";

    if (!rows.length) {
      empty.style.display = "block";
      return;
    }
    empty.style.display = "none";

    rows.forEach((r) => {
      const tr = document.createElement("tr");
      const dt = App.utils.parseISODate(r.dataISO);
      const registros = `${r.corridasCount} / ${r.despesasCount}`;

      tr.innerHTML = `
        <td>${App.utils.formatDateBR(dt)}</td>
        <td>${App.money.format(r.ganhosCentavos)}</td>
        <td>${App.money.format(r.despesasCentavos)}</td>
        <td>${App.money.format(r.lucroCentavos)}</td>
        <td>${registros}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  function renderChart(start, end) {
    const canvas = document.getElementById("chartLucroDia");
    if (!canvas) return;

    const rows = App.reports.dailySummary(start, end);
    const labels = rows.map((r) => r.dataISO.slice(8)); // dia do mês (dd)
    const values = rows.map((r) => r.lucroCentavos / 100);
    App.charts.barChart(canvas, labels, values, { barGap: 6 });
  }

  function renderWeeklyTable() {
    const tbody = document.getElementById("tbodySemanal");
    if (!tbody) return;
    const weeks = App.reports.weeklySummary(4);
    tbody.innerHTML = "";

    weeks.forEach((w) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${w.inicio} → ${w.fim}</td>
        <td>${App.money.format(w.ganhosCentavos)}</td>
        <td>${App.money.format(w.despesasCentavos)}</td>
        <td>${App.money.format(w.lucroCentavos)}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  function renderMonthlyTable() {
    const tbody = document.getElementById("tbodyMensal");
    if (!tbody) return;
    const months = App.reports.monthlySummary(6);
    tbody.innerHTML = "";

    months.forEach((m) => {
      const mm = String(m.mes).padStart(2, "0");
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${mm}/${m.ano}</td>
        <td>${App.money.format(m.ganhosCentavos)}</td>
        <td>${App.money.format(m.despesasCentavos)}</td>
        <td>${App.money.format(m.lucroCentavos)}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  function applyRange(startISO, endISO) {
    const msg = document.getElementById("msgRelatorios");
    App.ui.hideMessage(msg);

    if (!App.utils.isValidISODate(startISO) || !App.utils.isValidISODate(endISO)) {
      App.ui.showMessage(msg, "Informe início e fim válidos.", "error");
      return;
    }

    const start = App.utils.parseISODate(startISO);
    const end = App.utils.parseISODate(endISO);
    if (start > end) {
      App.ui.showMessage(msg, "O início não pode ser maior que o fim.", "error");
      return;
    }

    setPeriodTotals(start, end);
    renderDailyTable(start, end);
    renderChart(start, end);
    renderCategoryCharts(start, end);
  }

  function exportCSV() {
    const receitas = App.storage.getIncomes().map((i) => ({
      id: i.id,
      data: i.date,
      categoria: i.category,
      contaId: i.accountId || "",
      valor: (i.amountCents / 100).toFixed(2),
      obs: i.notes,
    }));
    const despesas = App.storage.getExpenses().map((e) => ({
      id: e.id,
      vencimento: e.dueDate,
      categoria: e.category,
      valor: (e.amountCents / 100).toFixed(2),
      pago: e.paid ? "SIM" : "NÃO",
      tipo: e.paymentType,
      contaId: e.accountId || "",
      cartaoId: e.cardId || "",
    }));

    const csvReceitas = App.ui.arrayToCSV(receitas);
    const csvDespesas = App.ui.arrayToCSV(despesas);

    if (csvReceitas) App.ui.download("receitas.csv", csvReceitas, "text/csv;charset=utf-8");
    if (csvDespesas) App.ui.download("despesas.csv", csvDespesas, "text/csv;charset=utf-8");
  }

  function exportJSON() {
    const receitas = App.storage.getIncomes();
    const despesas = App.storage.getExpenses();
    App.ui.download("receitas.json", JSON.stringify(receitas, null, 2), "application/json;charset=utf-8");
    App.ui.download("despesas.json", JSON.stringify(despesas, null, 2), "application/json;charset=utf-8");
  }

  document.addEventListener("DOMContentLoaded", () => {
    const root = document.querySelector('[data-page="relatorios"]');
    if (!root) return;

    const startInput = document.getElementById("startDate");
    const endInput = document.getElementById("endDate");
    const form = document.getElementById("formPeriodo");
    const msg = document.getElementById("msgRelatorios");

    // Defaults: últimos 7 dias
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 6);
    if (startInput) startInput.value = App.utils.toISODate(start);
    if (endInput) endInput.value = App.utils.toISODate(end);

    applyRange(startInput.value, endInput.value);
    renderWeeklyTable();
    renderMonthlyTable();

    document.getElementById("btnHoje").addEventListener("click", () => {
      const t = App.utils.todayISO();
      startInput.value = t;
      endInput.value = t;
      applyRange(t, t);
      renderWeeklyTable();
      renderMonthlyTable();
    });

    document.getElementById("btnSemana").addEventListener("click", () => {
      const e = new Date();
      const s = new Date();
      s.setDate(e.getDate() - 6);
      startInput.value = App.utils.toISODate(s);
      endInput.value = App.utils.toISODate(e);
      applyRange(startInput.value, endInput.value);
      renderWeeklyTable();
      renderMonthlyTable();
    });

    document.getElementById("btnMes").addEventListener("click", () => {
      const now = new Date();
      const s = new Date(now.getFullYear(), now.getMonth(), 1);
      const e = new Date();
      startInput.value = App.utils.toISODate(s);
      endInput.value = App.utils.toISODate(e);
      applyRange(startInput.value, endInput.value);
      renderWeeklyTable();
      renderMonthlyTable();
    });

    document.getElementById("btnLimparFiltro").addEventListener("click", () => {
      App.ui.hideMessage(msg);
      startInput.value = "";
      endInput.value = "";
      setText("periodGanhos", App.money.format(0));
      setText("periodDespesas", App.money.format(0));
      setText("periodLucro", App.money.format(0));
      setText("periodReceitasCount", "0 receitas");
      setText("periodDespesasCount", "0 despesas");
      document.getElementById("tbodyDiario").innerHTML = "";
      document.getElementById("diarioVazio").style.display = "block";
      renderChart(new Date(), new Date()); // limpa (com dados vazios vira baseline)
      renderCategoryCharts(new Date(), new Date());
      renderWeeklyTable();
      renderMonthlyTable();
    });

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      App.ui.hideMessage(msg);
      applyRange(startInput.value, endInput.value);
      renderWeeklyTable();
      renderMonthlyTable();
    });

    document.getElementById("exportCSV").addEventListener("click", exportCSV);
    document.getElementById("exportJSON").addEventListener("click", exportJSON);
  });
})();


