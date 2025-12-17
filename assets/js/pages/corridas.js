/**
 * Página: Corridas
 * - Cadastrar corrida (data, valor, observação)
 * - Listar e permitir excluir
 */

(function () {
  window.App = window.App || {};
  const App = window.App;

  function setDefaultDate() {
    const input = document.getElementById("dataCorrida");
    if (!input) return;
    if (!input.value) input.value = App.utils.todayISO();
  }

  function render() {
    const list = document.getElementById("listaCorridas");
    const vazio = document.getElementById("corridasVazio");
    const pill = document.getElementById("corridasResumoPill");
    if (!list || !vazio || !pill) return;

    const corridas = App.storage.getCorridas();
    pill.textContent = `${corridas.length} corridas`;

    list.innerHTML = "";
    if (!corridas.length) {
      vazio.style.display = "block";
      return;
    }
    vazio.style.display = "none";

    corridas.forEach((c) => {
      const li = document.createElement("li");
      li.className = "list-item";

      const title = document.createElement("div");
      title.className = "list-item-title";
      title.textContent = `${App.utils.formatDateBR(App.utils.parseISODate(c.data))} • ${App.money.format(c.valorCentavos)}`;

      const sub = document.createElement("div");
      sub.className = "list-item-sub";
      sub.textContent = c.obs ? c.obs : "Sem observação.";

      const actions = document.createElement("div");
      actions.className = "list-item-actions";

      const btnDel = document.createElement("button");
      btnDel.type = "button";
      btnDel.className = "btn btn-danger";
      btnDel.textContent = "Excluir";
      btnDel.addEventListener("click", () => {
        const ok = confirm("Excluir esta corrida? Essa ação não pode ser desfeita.");
        if (!ok) return;
        App.storage.deleteCorrida(c.id);
        render();
      });

      actions.appendChild(btnDel);
      li.appendChild(title);
      li.appendChild(sub);
      li.appendChild(actions);
      list.appendChild(li);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    const root = document.querySelector('[data-page="corridas"]');
    if (!root) return;

    const form = document.getElementById("formCorrida");
    const msg = document.getElementById("msgCorrida");
    const btnLimpar = document.getElementById("btnLimparCorridas");

    setDefaultDate();
    render();

    if (btnLimpar) {
      btnLimpar.addEventListener("click", () => {
        App.ui.hideMessage(msg);
        document.getElementById("valorCorrida").value = "";
        document.getElementById("obsCorrida").value = "";
        setDefaultDate();
      });
    }

    if (!form) return;
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      App.ui.hideMessage(msg);

      const data = document.getElementById("dataCorrida").value;
      const valor = document.getElementById("valorCorrida").value;
      const obs = document.getElementById("obsCorrida").value;

      const result = App.storage.addCorrida({
        data,
        valorReais: valor,
        obs,
      });

      if (!result.ok) {
        App.ui.showMessage(msg, result.error, "error");
        return;
      }

      App.ui.showMessage(msg, "Corrida registrada com sucesso.", "success");
      document.getElementById("valorCorrida").value = "";
      document.getElementById("obsCorrida").value = "";
      setDefaultDate();
      render();
    });
  });
})();


