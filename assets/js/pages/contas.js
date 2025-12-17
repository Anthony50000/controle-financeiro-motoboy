/**
 * Página: Contas
 * - Criar, editar e excluir contas
 * - Contas são usadas como base de vínculo para receitas, despesas e cartões
 */

(function () {
  window.App = window.App || {};
  const App = window.App;

  let editingId = null;

  function setFormMode(isEditing) {
    const title = document.getElementById("tituloFormConta");
    const btnCancel = document.getElementById("btnCancelarEdicaoConta");
    const btnSave = document.getElementById("btnSalvarConta");

    if (title) title.textContent = isEditing ? "Editar conta" : "Adicionar conta";
    if (btnCancel) btnCancel.style.display = isEditing ? "inline-flex" : "none";
    if (btnSave) btnSave.textContent = isEditing ? "Salvar alterações" : "Salvar";
  }

  function clearForm() {
    document.getElementById("bancoConta").value = "";
    document.getElementById("nomeConta").value = "";
    document.getElementById("saldoConta").value = "";
  }

  function render() {
    const list = document.getElementById("listaContas");
    const empty = document.getElementById("contasVazio");
    if (!list || !empty) return;

    const accounts = App.storage.getAccounts();
    list.innerHTML = "";

    if (!accounts.length) {
      empty.style.display = "block";
      return;
    }
    empty.style.display = "none";

    accounts.forEach((a) => {
      const li = document.createElement("li");
      li.className = "list-item";

      const title = document.createElement("div");
      title.className = "list-item-title";
      title.textContent = `${a.name} • ${a.bankName}`;

      const sub = document.createElement("div");
      sub.className = "list-item-sub";
      sub.textContent = `Saldo: ${App.money.format(a.balanceCents)}`;

      const actions = document.createElement("div");
      actions.className = "list-item-actions";

      const btnEdit = document.createElement("button");
      btnEdit.type = "button";
      btnEdit.className = "btn btn-tertiary";
      btnEdit.textContent = "Editar";
      btnEdit.addEventListener("click", () => {
        editingId = a.id;
        setFormMode(true);
        document.getElementById("bancoConta").value = a.bankName;
        document.getElementById("nomeConta").value = a.name;
        document.getElementById("saldoConta").value = (a.balanceCents / 100).toFixed(2);
        window.scrollTo({ top: 0, behavior: "smooth" });
      });

      const btnDel = document.createElement("button");
      btnDel.type = "button";
      btnDel.className = "btn btn-danger";
      btnDel.textContent = "Excluir";
      btnDel.addEventListener("click", () => {
        const ok = confirm("Excluir esta conta? (Não será possível se houver vínculos com receitas/despesas/cartões)");
        if (!ok) return;
        const result = App.storage.deleteAccount(a.id);
        if (!result.ok) {
          alert(result.error);
          return;
        }
        if (editingId === a.id) {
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
    const root = document.querySelector('[data-page="contas"]');
    if (!root) return;

    const form = document.getElementById("formConta");
    const msg = document.getElementById("msgConta");
    const btnCancel = document.getElementById("btnCancelarEdicaoConta");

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

      const bankName = document.getElementById("bancoConta").value;
      const name = document.getElementById("nomeConta").value;
      const saldo = document.getElementById("saldoConta").value;

      const result = editingId
        ? App.storage.updateAccount({ id: editingId, bankName, name, currentBalanceReais: saldo })
        : App.storage.addAccount({ bankName, name, currentBalanceReais: saldo });

      if (!result.ok) {
        App.ui.showMessage(msg, result.error, "error");
        return;
      }

      App.ui.showMessage(msg, editingId ? "Conta atualizada." : "Conta cadastrada.", "success");
      editingId = null;
      setFormMode(false);
      clearForm();
      render();
    });
  });
})();





