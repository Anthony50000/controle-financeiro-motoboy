/**
 * Página: Receitas
 * Requisitos atendidos:
 * - Adicionar receitas manualmente
 * - Categorizar receitas
 * - Vincular receita a uma conta
 * - Visualizar receitas por categoria e em porcentagem (tabela + gráfico)
 */

(function () {
  window.App = window.App || {};
  const App = window.App;

  const CATEGORIAS_PADRAO = ["Delivery", "Extra", "Bônus", "Outros"];

  function setDefaultDate() {
    const input = document.getElementById("dataReceita");
    if (!input) return;
    if (!input.value) input.value = App.utils.todayISO();
  }

  function fillAccountsSelect() {
    const sel = document.getElementById("contaReceita");
    if (!sel) return;
    const accounts = App.storage.getAccounts();
    sel.innerHTML = "";
    accounts.forEach((a) => {
      const opt = document.createElement("option");
      opt.value = a.id;
      opt.textContent = `${a.name} (${a.bankName})`;
      sel.appendChild(opt);
    });
  }

  function ensureCategoriesSelect() {
    const sel = document.getElementById("categoriaReceita");
    if (!sel) return;
    // Se alguém remover opções no HTML, garantimos as padrão.
    const existing = Array.from(sel.options).map((o) => o.value);
    if (existing.length) return;
    CATEGORIAS_PADRAO.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c;
      opt.textContent = c;
      sel.appendChild(opt);
    });
  }

  function renderList() {
    const list = document.getElementById("listaReceitas");
    const vazio = document.getElementById("receitasVazio");
    const pill = document.getElementById("receitasResumoPill");
    if (!list || !vazio || !pill) return;

    const accounts = App.storage.getAccounts();
    const byId = new Map(accounts.map((a) => [a.id, a]));

    const incomes = App.storage.getIncomes();
    pill.textContent = `${incomes.length} receitas`;

    list.innerHTML = "";
    if (!incomes.length) {
      vazio.style.display = "block";
      return;
    }
    vazio.style.display = "none";

    incomes.forEach((i) => {
      const li = document.createElement("li");
      li.className = "list-item";

      const title = document.createElement("div");
      title.className = "list-item-title";
      const acc = i.accountId ? byId.get(i.accountId) : null;
      const accName = acc ? `${acc.name}` : "Sem conta";
      title.textContent = `${App.utils.formatDateBR(App.utils.parseISODate(i.date))} • ${i.category} • ${App.money.format(i.amountCents)} • ${accName}`;

      const sub = document.createElement("div");
      sub.className = "list-item-sub";
      sub.textContent = i.notes ? i.notes : "Sem observação.";

      const actions = document.createElement("div");
      actions.className = "list-item-actions";

      const btnDel = document.createElement("button");
      btnDel.type = "button";
      btnDel.className = "btn btn-danger";
      btnDel.textContent = "Excluir";
      btnDel.addEventListener("click", () => {
        const ok = confirm("Excluir esta receita? Essa ação não pode ser desfeita.");
        if (!ok) return;
        App.storage.deleteIncome(i.id);
        renderAll();
      });

      actions.appendChild(btnDel);
      li.appendChild(title);
      li.appendChild(sub);
      li.appendChild(actions);
      list.appendChild(li);
    });
  }

  function renderByCategory() {
    const tbody = document.getElementById("tbodyReceitasCategoria");
    const empty = document.getElementById("receitasCategoriaVazio");
    const canvas = document.getElementById("chartReceitasCategoria");
    if (!tbody || !empty || !canvas) return;

    const incomes = App.storage.getIncomes();
    tbody.innerHTML = "";

    if (!incomes.length) {
      empty.style.display = "block";
      App.charts.pieChart(canvas, [], []);
      return;
    }
    empty.style.display = "none";

    const totals = new Map();
    incomes.forEach((i) => {
      const key = i.category || "Outros";
      totals.set(key, (totals.get(key) || 0) + (i.amountCents || 0));
    });

    const rows = Array.from(totals.entries())
      .map(([category, cents]) => ({ category, cents }))
      .sort((a, b) => b.cents - a.cents);

    const totalCents = rows.reduce((s, r) => s + r.cents, 0) || 1;
    rows.forEach((r) => {
      const tr = document.createElement("tr");
      const pct = (r.cents / totalCents) * 100;
      tr.innerHTML = `
        <td>${r.category}</td>
        <td>${App.money.format(r.cents)}</td>
        <td>${pct.toFixed(1)}%</td>
      `;
      tbody.appendChild(tr);
    });

    App.charts.pieChart(
      canvas,
      rows.map((r) => r.category),
      rows.map((r) => r.cents / 100)
    );
  }

  function renderAll() {
    fillAccountsSelect();
    ensureCategoriesSelect();
    renderList();
    renderByCategory();
  }

  document.addEventListener("DOMContentLoaded", () => {
    const root = document.querySelector('[data-page="receitas"]');
    if (!root) return;

    const form = document.getElementById("formReceita");
    const msg = document.getElementById("msgReceita");
    const btnLimpar = document.getElementById("btnLimparReceita");

    setDefaultDate();
    renderAll();

    if (btnLimpar) {
      btnLimpar.addEventListener("click", () => {
        App.ui.hideMessage(msg);
        document.getElementById("valorReceita").value = "";
        document.getElementById("obsReceita").value = "";
        setDefaultDate();
      });
    }

    if (!form) return;
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      App.ui.hideMessage(msg);

      const date = document.getElementById("dataReceita").value;
      const amount = document.getElementById("valorReceita").value;
      const category = document.getElementById("categoriaReceita").value;
      const accountId = document.getElementById("contaReceita").value;
      const notes = document.getElementById("obsReceita").value;

      const result = App.storage.addIncome({
        date,
        category,
        amountReais: amount,
        notes,
        accountId,
      });

      if (!result.ok) {
        App.ui.showMessage(msg, result.error, "error");
        return;
      }

      App.ui.showMessage(msg, "Receita registrada com sucesso.", "success");
      document.getElementById("valorReceita").value = "";
      document.getElementById("obsReceita").value = "";
      setDefaultDate();
      renderAll();
    });
  });
})();





