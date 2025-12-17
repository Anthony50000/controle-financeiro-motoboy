/**
 * Página: Metas
 * - Progresso automático: (receitas) - (despesas pagas) dentro do período
 * - Opcional: filtrar por conta
 */

(function () {
  window.App = window.App || {};
  const App = window.App;

  function setDefaultDates() {
    const start = document.getElementById("inicioMeta");
    if (start && !start.value) start.value = App.utils.todayISO();
  }

  function fillAccountsSelect() {
    const sel = document.getElementById("contaMeta");
    if (!sel) return;
    const accounts = App.storage.getAccounts();
    // mantém primeira opção "Todas"
    sel.querySelectorAll("option:not(:first-child)").forEach((o) => o.remove());
    accounts.forEach((a) => {
      const opt = document.createElement("option");
      opt.value = a.id;
      opt.textContent = `${a.name} (${a.bankName})`;
      sel.appendChild(opt);
    });
  }

  function computeSaved(goal) {
    const start = App.utils.parseISODate(goal.startDate);
    const end = goal.endDate ? App.utils.parseISODate(goal.endDate) : App.utils.parseISODate(App.utils.todayISO());
    if (!start || !end) return 0;

    const s = App.utils.startOfDay(start);
    const e = App.utils.endOfDay(end);

    const accountId = goal.accountId || null;

    let income = 0;
    App.storage.getIncomes().forEach((i) => {
      if (accountId && i.accountId !== accountId) return;
      const dt = App.utils.parseISODate(i.date);
      if (!dt || dt < s || dt > e) return;
      income += i.amountCents || 0;
    });

    let paidExpenses = 0;
    App.storage.getExpenses().forEach((ex) => {
      if (!ex.paid) return;
      if (accountId && ex.accountId !== accountId) return;
      const dt = App.utils.parseISODate(ex.dueDate);
      if (!dt || dt < s || dt > e) return;
      paidExpenses += ex.amountCents || 0;
    });

    return Math.max(0, income - paidExpenses);
  }

  function render() {
    const list = document.getElementById("listaMetas");
    const empty = document.getElementById("metasVazio");
    if (!list || !empty) return;

    const goals = App.storage.getGoals();
    list.innerHTML = "";

    if (!goals.length) {
      empty.style.display = "block";
      return;
    }
    empty.style.display = "none";

    const accounts = App.storage.getAccounts();
    const accById = new Map(accounts.map((a) => [a.id, a]));

    goals.forEach((g) => {
      const saved = computeSaved(g);
      const pct = Math.min(100, (saved / (g.targetCents || 1)) * 100);
      const remaining = Math.max(0, (g.targetCents || 0) - saved);

      const li = document.createElement("li");
      li.className = "list-item";

      const title = document.createElement("div");
      title.className = "list-item-title";
      title.textContent = g.name;

      const sub = document.createElement("div");
      sub.className = "list-item-sub";
      const acc = g.accountId ? accById.get(g.accountId) : null;
      const accTxt = acc ? ` • Conta: ${acc.name}` : "";
      const endTxt = g.endDate ? ` até ${App.utils.formatDateBR(App.utils.parseISODate(g.endDate))}` : "";
      sub.textContent = `Período: ${App.utils.formatDateBR(App.utils.parseISODate(g.startDate))}${endTxt}${accTxt}`;

      const metrics = document.createElement("div");
      metrics.className = "list-item-sub";
      metrics.textContent = `Guardado: ${App.money.format(saved)} • Falta: ${App.money.format(remaining)} • ${pct.toFixed(1)}%`;

      const progress = document.createElement("div");
      progress.className = "progress";
      const fill = document.createElement("div");
      fill.className = "progress-fill";
      fill.style.width = `${pct.toFixed(1)}%`;
      progress.appendChild(fill);

      const actions = document.createElement("div");
      actions.className = "list-item-actions";

      const btnDel = document.createElement("button");
      btnDel.type = "button";
      btnDel.className = "btn btn-danger";
      btnDel.textContent = "Excluir";
      btnDel.addEventListener("click", () => {
        const ok = confirm("Excluir esta meta?");
        if (!ok) return;
        App.storage.deleteGoal(g.id);
        render();
      });

      actions.appendChild(btnDel);
      li.appendChild(title);
      li.appendChild(sub);
      li.appendChild(metrics);
      li.appendChild(progress);
      li.appendChild(actions);
      list.appendChild(li);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    const root = document.querySelector('[data-page="metas"]');
    if (!root) return;

    const form = document.getElementById("formMeta");
    const msg = document.getElementById("msgMeta");
    const btnLimpar = document.getElementById("btnLimparMeta");

    setDefaultDates();
    fillAccountsSelect();
    render();

    btnLimpar.addEventListener("click", () => {
      App.ui.hideMessage(msg);
      document.getElementById("nomeMeta").value = "";
      document.getElementById("valorMeta").value = "";
      document.getElementById("fimMeta").value = "";
      document.getElementById("contaMeta").value = "";
      setDefaultDates();
    });

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      App.ui.hideMessage(msg);

      const name = document.getElementById("nomeMeta").value;
      const target = document.getElementById("valorMeta").value;
      const startDate = document.getElementById("inicioMeta").value;
      const endDate = document.getElementById("fimMeta").value;
      const accountId = document.getElementById("contaMeta").value;

      const result = App.storage.addGoal({
        name,
        targetReais: target,
        startDate,
        endDate: endDate || null,
        accountId: accountId || null,
      });

      if (!result.ok) {
        App.ui.showMessage(msg, result.error, "error");
        return;
      }

      App.ui.showMessage(msg, "Meta cadastrada.", "success");
      document.getElementById("nomeMeta").value = "";
      document.getElementById("valorMeta").value = "";
      document.getElementById("fimMeta").value = "";
      document.getElementById("contaMeta").value = "";
      setDefaultDates();
      render();
    });
  });
})();





