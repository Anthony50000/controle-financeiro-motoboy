/**
 * Relatórios e cálculos (saldo, totais e resumos)
 * - Total = soma(receitas) - soma(despesas)
 * - Resumo diário/semanal/mensal para apoiar "View Reports"
 */

(function () {
  window.App = window.App || {};
  const App = window.App;

  function sumCents(items, getter) {
    return items.reduce((acc, it) => acc + (Number(getter(it)) || 0), 0);
  }

  function filterByRangeISO(items, start, end) {
    if (!start || !end) return [];
    const s = App.utils.startOfDay(start);
    const e = App.utils.endOfDay(end);

    return items.filter((it) => {
      const dt = App.utils.parseISODate(it.data);
      if (!dt) return false;
      return dt >= s && dt <= e;
    });
  }

  function totalsForRange(start, end) {
    const incomes = App.storage.getIncomes();
    const expenses = App.storage.getExpenses();

    const incomesF = filterByRangeISO(
      incomes.map((i) => ({ data: i.date, valorCentavos: i.amountCents })),
      start,
      end
    );
    const expensesF = filterByRangeISO(
      // Para relatórios, consideramos o vencimento como data principal.
      expenses.map((e) => ({ data: e.dueDate, valorCentavos: e.amountCents, paid: e.paid })),
      start,
      end
    );

    const ganhos = sumCents(incomesF, (c) => c.valorCentavos);
    const gastos = sumCents(expensesF, (d) => d.valorCentavos);
    return {
      ganhosCentavos: ganhos,
      despesasCentavos: gastos,
      lucroCentavos: ganhos - gastos,
      corridasCount: incomesF.length,
      despesasCount: expensesF.length,
    };
  }

  function dailySummary(start, end) {
    const incomes = App.storage.getIncomes();
    const expenses = App.storage.getExpenses();

    const days = App.utils.listISODateRange(start, end);
    const byDay = days.map((iso) => {
      const incomesDia = incomes.filter((c) => c.date === iso);
      const expensesDia = expenses.filter((d) => d.dueDate === iso);
      const ganhos = sumCents(incomesDia, (c) => c.amountCents);
      const gastos = sumCents(expensesDia, (d) => d.amountCents);
      return {
        dataISO: iso,
        ganhosCentavos: ganhos,
        despesasCentavos: gastos,
        lucroCentavos: ganhos - gastos,
        corridasCount: incomesDia.length,
        despesasCount: expensesDia.length,
      };
    });

    return byDay;
  }

  function weeklySummary(weeksBack = 4) {
    const today = new Date();
    const start = App.utils.startOfWeekMonday(today);
    start.setDate(start.getDate() - (weeksBack - 1) * 7);

    // Monta semanas consecutivas (segunda -> domingo)
    const out = [];
    for (let i = 0; i < weeksBack; i++) {
      const s = new Date(start);
      s.setDate(start.getDate() + i * 7);
      const e = new Date(s);
      e.setDate(e.getDate() + 6);

      // Para a última semana, limitamos o fim até hoje (evita "semana futura").
      const isLast = i === weeksBack - 1;
      const endActual = isLast ? today : e;
      const t = totalsForRange(s, endActual);
      out.push({
        inicio: App.utils.toISODate(s),
        fim: App.utils.toISODate(endActual),
        ...t,
      });
    }
    return out;
  }

  function monthlySummary(monthsBack = 6) {
    const today = new Date();
    const out = [];
    for (let i = monthsBack - 1; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const start = new Date(d.getFullYear(), d.getMonth(), 1);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
      const t = totalsForRange(start, end);
      out.push({
        ano: start.getFullYear(),
        mes: start.getMonth() + 1,
        inicio: App.utils.toISODate(start),
        fim: App.utils.toISODate(end),
        ...t,
      });
    }
    return out;
  }

  App.reports = {
    totalsForRange,
    dailySummary,
    weeklySummary,
    monthlySummary,

    /**
     * Totais por categoria (Receitas ou Despesas) em um período.
     * type: 'income' | 'expense'
     */
    totalsByCategory(type, start, end) {
      const s = App.utils.startOfDay(start);
      const e = App.utils.endOfDay(end);
      const out = new Map();

      if (type === "income") {
        App.storage.getIncomes().forEach((i) => {
          const dt = App.utils.parseISODate(i.date);
          if (!dt || dt < s || dt > e) return;
          const key = i.category || "Outros";
          out.set(key, (out.get(key) || 0) + (i.amountCents || 0));
        });
      } else {
        App.storage.getExpenses().forEach((ex) => {
          const dt = App.utils.parseISODate(ex.dueDate);
          if (!dt || dt < s || dt > e) return;
          const key = ex.category || "Outros";
          out.set(key, (out.get(key) || 0) + (ex.amountCents || 0));
        });
      }

      return Array.from(out.entries())
        .map(([category, cents]) => ({ category, cents }))
        .sort((a, b) => b.cents - a.cents);
    },

    getTodayTotals() {
      const t = new Date();
      return totalsForRange(t, t);
    },

    getMonthToDateTotals() {
      const today = new Date();
      const start = new Date(today.getFullYear(), today.getMonth(), 1);
      return totalsForRange(start, today);
    },
  };
})();




