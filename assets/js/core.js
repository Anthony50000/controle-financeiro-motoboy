/**
 * Controle Financeiro do Entregador (v1)
 * Core: utilitários, formatação e helpers (Vanilla JS)
 *
 * Observação acadêmica:
 * - Mantemos o código bem comentado, simples e extensível.
 * - Sem frameworks e sem build step.
 */

(function () {
  // Namespace único para evitar variáveis globais soltas.
  window.App = window.App || {};

  const App = window.App;

  App.utils = {
    /**
     * Seletores curtos (retornam null se não existir).
     */
    qs(selector, root = document) {
      return root.querySelector(selector);
    },
    qsa(selector, root = document) {
      return Array.from(root.querySelectorAll(selector));
    },

    /**
     * Data em formato ISO do input[type=date]: YYYY-MM-DD
     */
    todayISO() {
      const d = new Date();
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    },

    isValidISODate(iso) {
      if (!iso || typeof iso !== "string") return false;
      // Validação simples: 2025-12-16
      if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
      const dt = new Date(`${iso}T00:00:00`);
      return !Number.isNaN(dt.getTime());
    },

    parseISODate(iso) {
      // Converte para Date no fuso local (início do dia).
      if (!App.utils.isValidISODate(iso)) return null;
      return new Date(`${iso}T00:00:00`);
    },

    startOfDay(date) {
      const d = new Date(date);
      d.setHours(0, 0, 0, 0);
      return d;
    },

    endOfDay(date) {
      const d = new Date(date);
      d.setHours(23, 59, 59, 999);
      return d;
    },

    /**
     * Formata Date -> dd/mm/aaaa (padrão BR).
     */
    formatDateBR(date) {
      const d = new Date(date);
      const day = String(d.getDate()).padStart(2, "0");
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const y = d.getFullYear();
      return `${day}/${m}/${y}`;
    },

    /**
     * Retorna YYYY-MM-DD a partir de um Date.
     */
    toISODate(date) {
      const d = new Date(date);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    },

    /**
     * Gera datas (YYYY-MM-DD) do intervalo inclusive.
     */
    listISODateRange(start, end) {
      const s = App.utils.startOfDay(start);
      const e = App.utils.startOfDay(end);
      const out = [];
      for (let d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) {
        out.push(App.utils.toISODate(d));
      }
      return out;
    },

    /**
     * Início da semana (segunda-feira).
     */
    startOfWeekMonday(date) {
      const d = App.utils.startOfDay(date);
      const day = d.getDay(); // 0=domingo ... 6=sábado
      const diff = (day === 0 ? -6 : 1) - day; // ajusta para segunda
      d.setDate(d.getDate() + diff);
      return d;
    },

    /**
     * Helpers de mês (YYYY-MM) para evitar duplicação entre páginas.
     */
    monthNow() {
      const d = new Date();
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      return `${y}-${m}`;
    },

    monthRange(month) {
      const [y, m] = String(month || "").split("-").map((x) => Number(x));
      if (!Number.isFinite(y) || !Number.isFinite(m)) return null;
      const start = new Date(y, m - 1, 1);
      const end = new Date(y, m, 0);
      return { start, end };
    },

    previousMonth(month) {
      const mr = App.utils.monthRange(month);
      if (!mr) return null;
      const d = new Date(mr.start);
      d.setMonth(d.getMonth() - 1);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      return `${y}-${m}`;
    },
  };

  App.money = {
    /**
     * Parser robusto para valores monetários digitados pelo usuário.
     * Aceita:
     * - "1500" | "1500.50" | "1500,50"
     * - "1.500,50" (pt-BR) | "1,500.50" (en-US)
     * - "R$ 1.500,50"
     */
    parseReais(value) {
      if (typeof value === "number") {
        return Number.isFinite(value) ? value : null;
      }

      if (value === null || value === undefined) return null;
      let s = String(value).trim();
      if (!s) return null;

      // Mantém dígitos, separadores e sinal
      s = s.replace(/[^\d.,-]/g, "");
      if (!s) return null;

      const hasComma = s.includes(",");
      const hasDot = s.includes(".");

      if (hasComma && hasDot) {
        // Decide qual é o separador decimal pelo último que aparece.
        const lastComma = s.lastIndexOf(",");
        const lastDot = s.lastIndexOf(".");
        if (lastComma > lastDot) {
          // "1.234,56" -> remove milhares "." e troca "," por "."
          s = s.replace(/\./g, "").replace(",", ".");
        } else {
          // "1,234.56" -> remove milhares ","
          s = s.replace(/,/g, "");
        }
      } else if (hasComma && !hasDot) {
        // "1234,56" -> troca por "."
        s = s.replace(",", ".");
      } else {
        // Apenas "." ou nenhum separador: mantém
      }

      const n = Number.parseFloat(s);
      return Number.isFinite(n) ? n : null;
    },

    /**
     * Converte valor em reais (number) para centavos (int) com arredondamento.
     */
    toCents(valueNumber) {
      const n = App.money.parseReais(valueNumber);
      if (!Number.isFinite(n)) return null;
      if (n <= 0) return null;
      return Math.round(n * 100);
    },

    /**
     * Converte reais para centavos permitindo zero e números negativos
     * (útil para saldo de conta).
     */
    toCentsSigned(valueNumber) {
      const n = App.money.parseReais(valueNumber);
      if (!Number.isFinite(n)) return null;
      return Math.round(n * 100);
    },

    /**
     * Converte reais para centavos permitindo zero (>= 0).
     */
    toCentsNonNegative(valueNumber) {
      const n = App.money.parseReais(valueNumber);
      if (!Number.isFinite(n)) return null;
      if (n < 0) return null;
      return Math.round(n * 100);
    },

    /**
     * Formata centavos para BRL.
     */
    format(cents) {
      const n = Number(cents || 0) / 100;
      return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    },
  };

  App.ids = {
    /**
     * Gera id estável (usa crypto quando disponível).
     */
    newId() {
      if (window.crypto && typeof window.crypto.randomUUID === "function") {
        return window.crypto.randomUUID();
      }
      // Fallback simples (suficiente para app offline acadêmico)
      return `id_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
    },
  };
})();




