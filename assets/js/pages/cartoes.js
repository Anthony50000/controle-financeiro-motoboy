/**
 * Página: Cartões de Crédito
 * - Cartão vinculado a 1 conta
 * - CRUD básico (criar/editar/excluir)
 */

(function () {
  window.App = window.App || {};
  const App = window.App;

  let editingId = null;

  function fillAccountsSelect() {
    const sel = document.getElementById("contaCartao");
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

  function setFormMode(isEditing) {
    const title = document.getElementById("tituloFormCartao");
    const btnCancel = document.getElementById("btnCancelarEdicaoCartao");
    const btnSave = document.getElementById("btnSalvarCartao");

    if (title) title.textContent = isEditing ? "Editar cartão" : "Adicionar cartão";
    if (btnCancel) btnCancel.style.display = isEditing ? "inline-flex" : "none";
    if (btnSave) btnSave.textContent = isEditing ? "Salvar alterações" : "Salvar";
  }

  function clearForm() {
    document.getElementById("nomeCartao").value = "";
    document.getElementById("limiteCartao").value = "";
    document.getElementById("usadoCartao").value = "0";
    document.getElementById("vencimentoCartao").value = "10";
  }

  function render() {
    const list = document.getElementById("listaCartoes");
    const empty = document.getElementById("cartoesVazio");
    if (!list || !empty) return;

    const accounts = App.storage.getAccounts();
    const accById = new Map(accounts.map((a) => [a.id, a]));
    const cards = App.storage.getCreditCards();

    list.innerHTML = "";
    if (!cards.length) {
      empty.style.display = "block";
      return;
    }
    empty.style.display = "none";

    cards.forEach((c) => {
      const li = document.createElement("li");
      li.className = "list-item";

      const title = document.createElement("div");
      title.className = "list-item-title";
      const acc = accById.get(c.accountId);
      const accName = acc ? `${acc.name}` : "Conta";
      title.textContent = `${c.name} • ${accName}`;

      const sub = document.createElement("div");
      sub.className = "list-item-sub";
      const limite = App.money.format(c.limitCents);
      const usado = App.money.format(c.usedCents);
      const disponivel = App.money.format(Math.max(0, (c.limitCents || 0) - (c.usedCents || 0)));
      sub.textContent = `Limite: ${limite} • Usado: ${usado} • Disponível: ${disponivel} • Venc.: dia ${c.dueDay}`;

      const actions = document.createElement("div");
      actions.className = "list-item-actions";

      const btnEdit = document.createElement("button");
      btnEdit.type = "button";
      btnEdit.className = "btn btn-tertiary";
      btnEdit.textContent = "Editar";
      btnEdit.addEventListener("click", () => {
        editingId = c.id;
        setFormMode(true);
        fillAccountsSelect();
        document.getElementById("contaCartao").value = c.accountId;
        document.getElementById("nomeCartao").value = c.name;
        document.getElementById("limiteCartao").value = (c.limitCents / 100).toFixed(2);
        document.getElementById("usadoCartao").value = (c.usedCents / 100).toFixed(2);
        document.getElementById("vencimentoCartao").value = String(c.dueDay);
        window.scrollTo({ top: 0, behavior: "smooth" });
      });

      const btnDel = document.createElement("button");
      btnDel.type = "button";
      btnDel.className = "btn btn-danger";
      btnDel.textContent = "Excluir";
      btnDel.addEventListener("click", () => {
        const ok = confirm("Excluir este cartão? (Não será possível se houver despesas vinculadas)");
        if (!ok) return;
        const result = App.storage.deleteCreditCard(c.id);
        if (!result.ok) {
          alert(result.error);
          return;
        }
        if (editingId === c.id) {
          editingId = null;
          setFormMode(false);
          clearForm();
        }
        render();
      });

      actions.appendChild(btnEdit);
      actions.appendChild(btnDel);
      li.appendChild(title);
      li.appendChild(sub);
      li.appendChild(actions);
      list.appendChild(li);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    const root = document.querySelector('[data-page="cartoes"]');
    if (!root) return;

    const form = document.getElementById("formCartao");
    const msg = document.getElementById("msgCartao");
    const btnCancel = document.getElementById("btnCancelarEdicaoCartao");

    fillAccountsSelect();
    setFormMode(false);
    render();

    btnCancel.addEventListener("click", () => {
      editingId = null;
      setFormMode(false);
      clearForm();
      App.ui.hideMessage(msg);
    });

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      App.ui.hideMessage(msg);

      const accountId = document.getElementById("contaCartao").value;
      const name = document.getElementById("nomeCartao").value;
      const limit = document.getElementById("limiteCartao").value;
      const used = document.getElementById("usadoCartao").value;
      const dueDay = document.getElementById("vencimentoCartao").value;

      const result = editingId
        ? App.storage.updateCreditCard({ id: editingId, accountId, name, limitReais: limit, usedReais: used, dueDay })
        : App.storage.addCreditCard({ accountId, name, limitReais: limit, usedReais: used, dueDay });

      if (!result.ok) {
        App.ui.showMessage(msg, result.error, "error");
        return;
      }

      App.ui.showMessage(msg, editingId ? "Cartão atualizado." : "Cartão cadastrado.", "success");
      editingId = null;
      setFormMode(false);
      clearForm();
      fillAccountsSelect();
      render();
    });
  });
})();





