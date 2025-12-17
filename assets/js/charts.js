/**
 * Gráficos simples (opcional recomendado)
 * Implementação: canvas 2D (sem bibliotecas).
 */

(function () {
  window.App = window.App || {};
  const App = window.App;

  function clear(ctx, w, h) {
    ctx.clearRect(0, 0, w, h);
  }

  function colors() {
    // Paleta adaptada para layout claro (conteúdo) e sidebar escura.
    return {
      text: "rgba(16,24,40,0.78)",
      grid: "rgba(16,24,40,0.14)",
      panel: "rgba(16,24,40,0.04)",
      positive: "rgba(18, 183, 106, 0.85)",
      negative: "rgba(217, 45, 32, 0.80)",
      primary: "rgba(44, 123, 229, 0.9)",
    };
  }

  function setupCanvas(canvas, defaultW = 320, defaultH = 180) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Ajuste de nitidez para telas retina (evita blur)
    const ratio = window.devicePixelRatio || 1;
    const cssW = canvas.clientWidth || defaultW;
    const cssH = canvas.clientHeight || defaultH;

    canvas.width = Math.floor(cssW * ratio);
    canvas.height = Math.floor(cssH * ratio);

    // Reseta transform para não acumular escala em múltiplos renders
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(ratio, ratio);

    return { ctx, w: cssW, h: cssH };
  }

  function palette(i) {
    const colors = [
      "rgba(44, 123, 229, 0.9)",
      "rgba(54, 211, 153, 0.9)",
      "rgba(255, 190, 92, 0.9)",
      "rgba(255, 90, 106, 0.9)",
      "rgba(167, 139, 250, 0.9)",
      "rgba(56, 189, 248, 0.9)",
      "rgba(248, 113, 113, 0.9)",
      "rgba(163, 230, 53, 0.9)",
    ];
    return colors[i % colors.length];
  }

  /**
   * Desenha um gráfico de barras (valores podem ser positivos/negativos).
   */
  function barChart(canvas, labels, values, opts = {}) {
    if (!canvas) return;
    const s = setupCanvas(canvas, 320, 180);
    if (!s) return;
    const { ctx, w, h } = s;

    const padding = 18;
    const chartW = w - padding * 2;
    const chartH = h - padding * 2;
    const barGap = opts.barGap ?? 8;

    const maxAbs = Math.max(1, ...values.map((v) => Math.abs(v)));
    const maxY = maxAbs;
    const minY = -maxAbs;

    // baseline (0)
    const zeroY = padding + (maxY / (maxY - minY)) * chartH;

    clear(ctx, w, h);

    const c = colors();

    // Fundo
    ctx.fillStyle = c.panel;
    ctx.fillRect(padding, padding, chartW, chartH);

    // Linha do zero
    ctx.strokeStyle = c.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding, zeroY);
    ctx.lineTo(padding + chartW, zeroY);
    ctx.stroke();

    const count = Math.max(1, values.length);
    const barW = Math.max(6, (chartW - barGap * (count - 1)) / count);

    values.forEach((v, i) => {
      const x = padding + i * (barW + barGap);
      const yVal = (v - minY) / (maxY - minY); // 0..1
      const y = padding + (1 - yVal) * chartH;
      const barTop = Math.min(y, zeroY);
      const barHeight = Math.abs(zeroY - y);

      ctx.fillStyle = v >= 0 ? c.positive : c.negative;
      ctx.fillRect(x, barTop, barW, barHeight);

      // Label simplificada (apenas alguns)
      if (count <= 10 || i === 0 || i === count - 1 || i === Math.floor(count / 2)) {
        ctx.fillStyle = c.text;
        ctx.font = "11px system-ui, -apple-system, Segoe UI, Roboto, Arial";
        ctx.textAlign = "center";
        ctx.fillText(labels[i] || "", x + barW / 2, h - 6);
      }
    });
  }

  /**
   * Gráfico de pizza (percentual).
   * - labels/values devem ter o mesmo tamanho
   */
  function pieChart(canvas, labels, values) {
    if (!canvas) return;
    const s = setupCanvas(canvas, 320, 220);
    if (!s) return;
    const { ctx, w, h } = s;

    clear(ctx, w, h);
    const c = colors();

    const total = (values || []).reduce((a, b) => a + (Number(b) || 0), 0);
    if (!total) {
      // estado vazio
      ctx.fillStyle = c.panel;
      ctx.fillRect(12, 12, w - 24, h - 24);
      ctx.fillStyle = c.text;
      ctx.font = "12px system-ui, -apple-system, Segoe UI, Roboto, Arial";
      ctx.textAlign = "center";
      ctx.fillText("Sem dados", w / 2, h / 2);
      return;
    }

    const cx = w / 2;
    const cy = h / 2;
    const r = Math.min(w, h) * 0.35;

    let angle = -Math.PI / 2;
    values.forEach((v, i) => {
      const val = Math.max(0, Number(v) || 0);
      const slice = (val / total) * Math.PI * 2;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, angle, angle + slice);
      ctx.closePath();
      ctx.fillStyle = palette(i);
      ctx.fill();

      angle += slice;
    });

    // furo central (estilo donut simples)
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.58, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.fill();

    ctx.fillStyle = c.text;
    ctx.font = "12px system-ui, -apple-system, Segoe UI, Roboto, Arial";
    ctx.textAlign = "center";
    ctx.fillText("Total", cx, cy - 2);
    ctx.font = "700 13px system-ui, -apple-system, Segoe UI, Roboto, Arial";
    ctx.fillText(String(labels?.length || 0) + " cat.", cx, cy + 16);
  }

  /**
   * Gráfico de linha simples (evolução).
   */
  function lineChart(canvas, labels, values) {
    if (!canvas) return;
    const s = setupCanvas(canvas, 320, 200);
    if (!s) return;
    const { ctx, w, h } = s;

    clear(ctx, w, h);
    const c = colors();

    const padding = 18;
    const chartW = w - padding * 2;
    const chartH = h - padding * 2;

    const vals = (values || []).map((v) => Number(v) || 0);
    if (!vals.length) {
      ctx.fillStyle = c.panel;
      ctx.fillRect(12, 12, w - 24, h - 24);
      ctx.fillStyle = c.text;
      ctx.font = "12px system-ui, -apple-system, Segoe UI, Roboto, Arial";
      ctx.textAlign = "center";
      ctx.fillText("Sem dados", w / 2, h / 2);
      return;
    }

    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const span = Math.max(1, max - min);

    // Fundo
    ctx.fillStyle = c.panel;
    ctx.fillRect(padding, padding, chartW, chartH);

    ctx.strokeStyle = c.primary;
    ctx.lineWidth = 2;
    ctx.beginPath();

    vals.forEach((v, i) => {
      const x = padding + (i * chartW) / Math.max(1, vals.length - 1);
      const y = padding + (1 - (v - min) / span) * chartH;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Pontos
    ctx.fillStyle = c.primary;
    vals.forEach((v, i) => {
      const x = padding + (i * chartW) / Math.max(1, vals.length - 1);
      const y = padding + (1 - (v - min) / span) * chartH;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    });

    // Labels (primeiro/meio/último)
    const count = vals.length;
    const idxs = new Set([0, Math.floor(count / 2), count - 1]);
    ctx.fillStyle = c.text;
    ctx.font = "11px system-ui, -apple-system, Segoe UI, Roboto, Arial";
    ctx.textAlign = "center";
    Array.from(idxs).forEach((i) => {
      const x = padding + (i * chartW) / Math.max(1, count - 1);
      ctx.fillText(labels?.[i] || "", x, h - 6);
    });
  }

  /**
   * Barras agrupadas (ex.: Planejado vs Real).
   */
  function groupedBarChart(canvas, labels, aValues, bValues, aLabel = "Planejado", bLabel = "Real") {
    if (!canvas) return;
    const s = setupCanvas(canvas, 320, 220);
    if (!s) return;
    const { ctx, w, h } = s;

    clear(ctx, w, h);
    const c = colors();

    const padding = 18;
    const chartW = w - padding * 2;
    const chartH = h - padding * 2;
    const count = Math.max(1, labels.length);

    const vals = [...(aValues || []), ...(bValues || [])].map((v) => Math.abs(Number(v) || 0));
    const max = Math.max(1, ...vals);

    // Fundo
    ctx.fillStyle = c.panel;
    ctx.fillRect(padding, padding, chartW, chartH);

    const groupW = chartW / count;
    const barW = Math.max(6, groupW * 0.28);

    for (let i = 0; i < count; i++) {
      const a = Number(aValues?.[i]) || 0;
      const b = Number(bValues?.[i]) || 0;

      const x0 = padding + i * groupW + groupW * 0.20;
      const ah = (Math.abs(a) / max) * chartH;
      const bh = (Math.abs(b) / max) * chartH;

      ctx.fillStyle = "rgba(16,24,40,0.12)";
      ctx.fillRect(x0, padding + (chartH - ah), barW, ah);

      ctx.fillStyle = c.positive;
      ctx.fillRect(x0 + barW + 6, padding + (chartH - bh), barW, bh);

      // label simples
      if (count <= 6 || i === 0 || i === count - 1) {
        ctx.fillStyle = c.text;
        ctx.font = "11px system-ui, -apple-system, Segoe UI, Roboto, Arial";
        ctx.textAlign = "center";
        ctx.fillText(labels[i] || "", padding + i * groupW + groupW / 2, h - 6);
      }
    }

    // legenda mínima
    ctx.font = "11px system-ui, -apple-system, Segoe UI, Roboto, Arial";
    ctx.textAlign = "left";
    ctx.fillStyle = c.text;
    ctx.fillText(`${aLabel} (cinza) • ${bLabel} (verde)`, padding, 14);
  }

  App.charts = { barChart, pieChart, lineChart, groupedBarChart };
})();


