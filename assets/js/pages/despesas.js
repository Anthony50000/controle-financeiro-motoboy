/**
 * Página: Despesas (v2)
 * Requisitos atendidos:
 * - Categoria, valor, vencimento
 * - Pago / Não pago
 * - Atrasadas e próximas
 * - Vincular a conta OU cartão
 * - Marcar como pago
 * - Gráfico por categoria (%)
 */

(function () {
  window.App = window.App || {};
  const App = window.App;

  function setDefaultDate() {
    const input = document.getElementById("vencimentoDespesa");
    if (!input) return;
    if (!input.value) input.value = App.utils.todayISO();
  }

  function fillAccountsSelect() {
    const sel = document.getElementById("contaDespesa");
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

  function fillCardsSelect() {
    const sel = document.getElementById("cartaoDespesa");
    if (!sel) return;
    const accounts = App.storage.getAccounts();
    const byAccId = new Map(accounts.map((a) => [a.id, a]));

    const cards = App.storage.getCreditCards();
    sel.innerHTML = "";
    cards.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c.id;
      const acc = byAccId.get(c.accountId);
      const accName = acc ? acc.name : "Conta";
      opt.textContent = `${c.name} • ${accName}`;
      sel.appendChild(opt);
    });

    // UX: se não houver cartões cadastrados, força pagamento por conta
    const tipoSel = document.getElementById("tipoPagamentoDespesa");
    const optCard = tipoSel ? tipoSel.querySelector('option[value="card"]') : null;
    if (optCard) {
      optCard.disabled = cards.length === 0;
      if (cards.length === 0 && tipoSel.value === "card") {
        tipoSel.value = "account";
      }
    }
  }

  function syncPaymentTypeUI() {
    const tipo = document.getElementById("tipoPagamentoDespesa").value;
    const wrapCartao = document.getElementById("wrapCartaoDespesa");
    const selConta = document.getElementById("contaDespesa");
    const selCartao = document.getElementById("cartaoDespesa");

    if (tipo === "card") {
      if (wrapCartao) wrapCartao.style.display = "block";
      if (selConta) selConta.disabled = true;
      if (selCartao) selCartao.disabled = false;
    } else {
      if (wrapCartao) wrapCartao.style.display = "none";
      if (selConta) selConta.disabled = false;
      if (selCartao) selCartao.disabled = true;
    }
  }

  function calcAlerts(expenses) {
    const today = App.utils.parseISODate(App.utils.todayISO());
    const next7 = new Date(today);
    next7.setDate(today.getDate() + 7);

    let overdue = 0;
    let upcoming = 0;

    expenses.forEach((e) => {
      if (e.paid) return;
      const due = App.utils.parseISODate(e.dueDate);
      if (!due) return;
      if (due < today) overdue += 1;
      else if (due >= today && due <= next7) upcoming += 1;
    });

    return { overdue, upcoming };
  }

  function renderCategory() {
    const tbody = document.getElementById("tbodyDespesasCategoria");
    const empty = document.getElementById("despesasCategoriaVazio");
    const canvas = document.getElementById("chartDespesasCategoria");
    if (!tbody || !empty || !canvas) return;

    const expenses = App.storage.getExpenses();
    tbody.innerHTML = "";

    if (!expenses.length) {
      empty.style.display = "block";
      App.charts.pieChart(canvas, [], []);
      return;
    }
    empty.style.display = "none";

    const totals = new Map();
    expenses.forEach((e) => {
      const key = e.category || "Outros";
      totals.set(key, (totals.get(key) || 0) + (e.amountCents || 0));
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

  function renderList() {
    const list = document.getElementById("listaDespesas");
    const vazio = document.getElementById("despesasVazio");
    const pill = document.getElementById("despesasResumoPill");
    if (!list || !vazio || !pill) return;

    const accounts = App.storage.getAccounts();
    const cards = App.storage.getCreditCards();
    const accById = new Map(accounts.map((a) => [a.id, a]));
    const cardById = new Map(cards.map((c) => [c.id, c]));

    const expenses = App.storage.getExpenses();
    pill.textContent = `${expenses.length} despesas`;

    // alertas
    const { overdue, upcoming } = calcAlerts(expenses);
    const elOver = document.getElementById("qtdAtrasadas");
    const elUp = document.getElementById("qtdProximas");
    if (elOver) elOver.textContent = String(overdue);
    if (elUp) elUp.textContent = String(upcoming);

    list.innerHTML = "";
    if (!expenses.length) {
      vazio.style.display = "block";
      return;
    }
    vazio.style.display = "none";

    const todayISO = App.utils.todayISO();

    expenses.forEach((e) => {
      const li = document.createElement("li");
      li.className = "list-item";

      const title = document.createElement("div");
      title.className = "list-item-title";

      const dueBR = App.utils.formatDateBR(App.utils.parseISODate(e.dueDate));
      const status = e.paid ? "Pago" : "Não pago";
      const acc = e.accountId ? accById.get(e.accountId) : null;
      const card = e.cardId ? cardById.get(e.cardId) : null;

      const via = e.paymentType === "card" ? `Cartão: ${card ? card.name : "—"}` : `Conta: ${acc ? acc.name : "—"}`;

      title.textContent = `${dueBR} • ${e.category} • ${App.money.format(e.amountCents)} • ${status}`;

      const sub = document.createElement("div");
      sub.className = "list-item-sub";
      const overdueTag = !e.paid && e.dueDate < todayISO ? " • ATRASADA" : "";
      const note = e.notes ? ` • ${e.notes}` : "";
      sub.textContent = `${via}${overdueTag}${note}`;

      const actions = document.createElement("div");
      actions.className = "list-item-actions";

      const btnPaid = document.createElement("button");
      btnPaid.type = "button";
      btnPaid.className = "btn btn-tertiary";
      btnPaid.textContent = e.paid ? "Marcar não pago" : "Marcar pago";
      btnPaid.addEventListener("click", () => {
        App.storage.setExpensePaid({ id: e.id, paid: !e.paid });
        renderAll();
      });

      const btnDel = document.createElement("button");
      btnDel.type = "button";
      btnDel.className = "btn btn-danger";
      btnDel.textContent = "Excluir";
      btnDel.addEventListener("click", () => {
        const ok = confirm("Excluir esta despesa? Essa ação não pode ser desfeita.");
        if (!ok) return;
        App.storage.deleteExpense(e.id);
        renderAll();
      });

      actions.appendChild(btnPaid);
      actions.appendChild(btnDel);
      li.appendChild(title);
      li.appendChild(sub);
      li.appendChild(actions);
      list.appendChild(li);
    });
  }

  function renderAll() {
    fillAccountsSelect();
    fillCardsSelect();
    syncPaymentTypeUI();
    renderCategory();
    renderList();
  }

  document.addEventListener("DOMContentLoaded", () => {
    const root = document.querySelector('[data-page="despesas"]');
    if (!root) return;

    const form = document.getElementById("formDespesa");
    const msg = document.getElementById("msgDespesa");
    const btnLimpar = document.getElementById("btnLimparDespesas");

    setDefaultDate();
    renderAll();

    document.getElementById("tipoPagamentoDespesa").addEventListener("change", syncPaymentTypeUI);

    if (btnLimpar) {
      btnLimpar.addEventListener("click", () => {
        App.ui.hideMessage(msg);
        document.getElementById("valorDespesa").value = "";
        document.getElementById("obsDespesa").value = "";
        document.getElementById("statusDespesa").value = "unpaid";
        document.getElementById("tipoPagamentoDespesa").value = "account";
        syncPaymentTypeUI();
        setDefaultDate();
      });
    }

    if (!form) return;
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      App.ui.hideMessage(msg);

      const dueDate = document.getElementById("vencimentoDespesa").value;
      const amount = document.getElementById("valorDespesa").value;
      const category = document.getElementById("categoriaDespesa").value;
      const paid = document.getElementById("statusDespesa").value === "paid";
      const paymentType = document.getElementById("tipoPagamentoDespesa").value;
      const accountId = document.getElementById("contaDespesa").value;
      const cardId = document.getElementById("cartaoDespesa").value;
      const notes = document.getElementById("obsDespesa").value;

      const result = App.storage.addExpense({
        category,
        amountReais: amount,
        dueDate,
        paid,
        paymentType,
        accountId,
        cardId,
        notes,
      });

      if (!result.ok) {
        App.ui.showMessage(msg, result.error, "error");
        return;
      }

      App.ui.showMessage(msg, "Despesa registrada com sucesso.", "success");
      document.getElementById("valorDespesa").value = "";
      document.getElementById("obsDespesa").value = "";
      document.getElementById("statusDespesa").value = "unpaid";
      document.getElementById("tipoPagamentoDespesa").value = "account";
      syncPaymentTypeUI();
      setDefaultDate();
      renderAll();
    });
  });
})();


