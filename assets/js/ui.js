/**
 * UI helpers (sem frameworks)
 * - Mensagens de feedback
 * - Ativação do menu inferior
 * - Download/Export (CSV/JSON)
 */

(function () {
  window.App = window.App || {};
  const App = window.App;

  function showMessage(el, text, type = "success") {
    if (!el) return;
    el.textContent = text;
    el.classList.remove("is-hidden", "success", "error");
    el.classList.add(type);
  }

  function hideMessage(el) {
    if (!el) return;
    el.textContent = "";
    el.classList.add("is-hidden");
    el.classList.remove("success", "error");
  }


  function download(filename, content, mime = "text/plain;charset=utf-8") {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function arrayToCSV(rows) {
    if (!rows || !rows.length) return "";
    const keys = Object.keys(rows[0]);
    const lines = [keys.join(",")];
    rows.forEach((r) => {
      const line = keys
        .map((k) => {
          const v = r[k] === undefined || r[k] === null ? "" : String(r[k]);
          // Escapa campos com vírgula, aspas ou quebra de linha
          if (/[,"\n]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
          return v;
        })
        .join(",");
      lines.push(line);
    });
    return lines.join("\n");
  }

  App.ui = {
    showMessage,
    hideMessage,
    download,
    arrayToCSV,
  };
})();




