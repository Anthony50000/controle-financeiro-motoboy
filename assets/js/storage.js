/**
 * Camada de persistência (localStorage) — v2
 *
 * Regras:
 * - Todo dado fica no localStorage (offline)
 * - Modelo principal (v2):
 *   - accounts[]
 *   - creditCards[]
 *   - incomes[]  (Receitas)
 *   - expenses[] (Despesas)
 *   - goals[]
 *   - budgets[]
 *
 * Compatibilidade:
 * - Se existirem dados antigos em 'corridas' e 'despesas', migramos para o modelo v2.
 * - Mantemos wrappers (getCorridas/addCorrida etc.) para evitar quebrar telas durante a refatoração.
 */

(function () {
  window.App = window.App || {};
  const App = window.App;

  // Chaves do modelo novo
  const KEY_ACCOUNTS = "accounts";
  const KEY_CREDIT_CARDS = "creditCards";
  const KEY_INCOMES = "incomes";
  const KEY_EXPENSES = "expenses";
  const KEY_GOALS = "goals";
  const KEY_BUDGETS = "budgets";

  // Chaves legadas (protótipo antigo)
  const KEY_CORRIDAS_LEGACY = "corridas";
  const KEY_DESPESAS_LEGACY = "despesas";

  function nowISO() {
    return new Date().toISOString();
  }

  function safeParse(json, fallback) {
    try {
      const data = JSON.parse(json);
      return data ?? fallback;
    } catch {
      return fallback;
    }
  }

  function loadArray(key) {
    const raw = localStorage.getItem(key);
    const arr = safeParse(raw, []);
    return Array.isArray(arr) ? arr : [];
  }

  function saveArray(key, arr) {
    localStorage.setItem(key, JSON.stringify(arr));
  }

  function findById(items, id) {
    return items.find((x) => x && x.id === id) || null;
  }

  function upsertById(items, item) {
    const idx = items.findIndex((x) => x && x.id === item.id);
    if (idx >= 0) items[idx] = item;
    else items.push(item);
    return items;
  }

  function ensureDefaultAccount() {
    const accounts = loadArray(KEY_ACCOUNTS);
    if (accounts.length) return accounts[0].id;

    const id = App.ids.newId();
    const acc = {
      id,
      bankName: "Carteira",
      name: "Carteira",
      balanceCents: 0,
      createdAt: nowISO(),
      updatedAt: nowISO(),
    };
    saveArray(KEY_ACCOUNTS, [acc]);
    return id;
  }

  function normalizeAccounts(accounts) {
    return accounts
      .map((a) => {
        const name = (a?.name || a?.accountName || "").toString().trim();
        const bankName = (a?.bankName || "").toString().trim();
        const balanceCents = Number.isInteger(a?.balanceCents)
          ? a.balanceCents
          : App.money.toCentsSigned(a?.currentBalance ?? a?.balance ?? 0);

        if (!name) return null;
        return {
          id: a?.id || App.ids.newId(),
          bankName: bankName || "Banco",
          name,
          balanceCents: Number.isInteger(balanceCents) ? balanceCents : 0,
          createdAt: a?.createdAt || nowISO(),
          updatedAt: nowISO(),
        };
      })
      .filter(Boolean);
  }

  function normalizeCreditCards(cards) {
    return cards
      .map((c) => {
        const name = (c?.name || c?.cardName || "").toString().trim();
        const accountId = (c?.accountId || "").toString().trim();
        const limitCents = Number.isInteger(c?.limitCents) ? c.limitCents : App.money.toCentsNonNegative(c?.creditLimit ?? 0);
        const usedCents = Number.isInteger(c?.usedCents) ? c.usedCents : App.money.toCentsNonNegative(c?.usedLimit ?? 0);
        const dueDay = Number(c?.dueDay ?? c?.dueDate ?? 10);
        if (!name || !accountId) return null;
        if (!Number.isFinite(dueDay) || dueDay < 1 || dueDay > 28) return null;

        return {
          id: c?.id || App.ids.newId(),
          accountId,
          name,
          limitCents: Number.isInteger(limitCents) ? Math.max(0, limitCents) : 0,
          usedCents: Number.isInteger(usedCents) ? Math.max(0, usedCents) : 0,
          dueDay: Math.floor(dueDay),
          createdAt: c?.createdAt || nowISO(),
          updatedAt: nowISO(),
        };
      })
      .filter(Boolean);
  }

  function normalizeIncomes(incomes) {
    return incomes
      .map((i) => {
        const date = i?.date || i?.data;
        if (!App.utils.isValidISODate(date)) return null;
        const category = (i?.category || i?.categoria || "Delivery").toString().trim() || "Delivery";
        const notes = (i?.notes || i?.obs || "").toString().trim();

        let amountCents = Number.isInteger(i?.amountCents) ? i.amountCents : null;
        if (amountCents === null) {
          const v = Number(i?.valorCentavos ?? i?.valor);
          if (Number.isFinite(v)) {
            amountCents = Number.isInteger(i?.valorCentavos) ? i.valorCentavos : Math.round(v * 100);
          }
        }
        if (!Number.isInteger(amountCents) || amountCents <= 0) return null;

        const accountId = (i?.accountId || "").toString().trim() || null;

        return {
          id: i?.id || App.ids.newId(),
          accountId,
          date,
          category,
          amountCents,
          notes,
          createdAt: i?.createdAt || i?.criadoEm || nowISO(),
          updatedAt: nowISO(),
        };
      })
      .filter(Boolean);
  }

  function normalizeExpenses(expenses) {
    return expenses
      .map((e) => {
        // v2: dueDate, v1: data
        const dueDate = e?.dueDate || e?.data;
        if (!App.utils.isValidISODate(dueDate)) return null;

        const category = (e?.category || e?.categoria || "").toString().trim();
        if (!category) return null;

        let amountCents = Number.isInteger(e?.amountCents) ? e.amountCents : null;
        if (amountCents === null) {
          const v = Number(e?.valorCentavos ?? e?.valor);
          if (Number.isFinite(v)) {
            amountCents = Number.isInteger(e?.valorCentavos) ? e.valorCentavos : Math.round(v * 100);
          }
        }
        if (!Number.isInteger(amountCents) || amountCents <= 0) return null;

        const paymentType = e?.paymentType === "card" ? "card" : "account";
        const accountId = (e?.accountId || "").toString().trim() || null;
        const cardId = (e?.cardId || "").toString().trim() || null;
        const paid = Boolean(e?.paid ?? true); // legado assume pago
        const paidDate = e?.paidDate && App.utils.isValidISODate(e.paidDate) ? e.paidDate : null;
        const notes = (e?.notes || "").toString().trim();

        return {
          id: e?.id || App.ids.newId(),
          paymentType,
          accountId,
          cardId,
          category,
          amountCents,
          dueDate,
          paid,
          paidDate,
          notes,
          createdAt: e?.createdAt || e?.criadoEm || nowISO(),
          updatedAt: nowISO(),
        };
      })
      .filter(Boolean);
  }

  function normalizeGoals(goals) {
    return goals
      .map((g) => {
        const name = (g?.name || g?.goalName || "").toString().trim();
        if (!name) return null;
        const targetCents = Number.isInteger(g?.targetCents) ? g.targetCents : App.money.toCents(g?.targetValue ?? 0);
        const startDate = g?.startDate && App.utils.isValidISODate(g.startDate) ? g.startDate : App.utils.todayISO();
        const endDate = g?.endDate && App.utils.isValidISODate(g.endDate) ? g.endDate : null;
        const accountId = (g?.accountId || "").toString().trim() || null;
        if (!Number.isInteger(targetCents) || targetCents <= 0) return null;

        return {
          id: g?.id || App.ids.newId(),
          name,
          targetCents,
          startDate,
          endDate,
          accountId,
          createdAt: g?.createdAt || nowISO(),
          updatedAt: nowISO(),
        };
      })
      .filter(Boolean);
  }

  function normalizeBudgets(budgets) {
    return budgets
      .map((b) => {
        const month = (b?.month || "").toString().trim(); // YYYY-MM
        if (!/^\d{4}-\d{2}$/.test(month)) return null;

        const expectedIncomeCents = Number.isInteger(b?.expectedIncomeCents) ? b.expectedIncomeCents : App.money.toCentsNonNegative(b?.expectedIncome ?? 0);
        const expectedExpensesCents = Number.isInteger(b?.expectedExpensesCents) ? b.expectedExpensesCents : App.money.toCentsNonNegative(b?.expectedExpenses ?? 0);
        const desiredSavingsCents = Number.isInteger(b?.desiredSavingsCents) ? b.desiredSavingsCents : App.money.toCentsNonNegative(b?.desiredSavings ?? 0);

        const incomeByCategory = Array.isArray(b?.incomeByCategory) ? b.incomeByCategory : [];
        const expenseByCategory = Array.isArray(b?.expenseByCategory) ? b.expenseByCategory : [];

        return {
          id: b?.id || App.ids.newId(),
          month,
          expectedIncomeCents: Number.isInteger(expectedIncomeCents) ? expectedIncomeCents : 0,
          expectedExpensesCents: Number.isInteger(expectedExpensesCents) ? expectedExpensesCents : 0,
          desiredSavingsCents: Number.isInteger(desiredSavingsCents) ? desiredSavingsCents : 0,
          incomeByCategory: incomeByCategory
            .map((x) => {
              const category = (x?.category || "").toString().trim();
              const plannedCents = Number.isInteger(x?.plannedCents) ? x.plannedCents : App.money.toCentsNonNegative(x?.planned ?? 0);
              return { category, plannedCents: Number.isInteger(plannedCents) ? plannedCents : 0 };
            })
            .filter((x) => x.category),
          expenseByCategory: expenseByCategory
            .map((x) => {
              const category = (x?.category || "").toString().trim();
              const plannedCents = Number.isInteger(x?.plannedCents) ? x.plannedCents : App.money.toCentsNonNegative(x?.planned ?? 0);
              return { category, plannedCents: Number.isInteger(plannedCents) ? plannedCents : 0 };
            })
            .filter((x) => x.category),
          createdAt: b?.createdAt || nowISO(),
          updatedAt: nowISO(),
        };
      })
      .filter(Boolean);
  }

  function loadNormalized(key, normalizer) {
    const normalized = normalizer(loadArray(key));
    saveArray(key, normalized);
    return normalized;
  }

  function migrateLegacyToV2() {
    // Se já existe modelo novo preenchido, não faz migração por cima.
    const existingIncomes = loadArray(KEY_INCOMES);
    const existingExpenses = loadArray(KEY_EXPENSES);

    const defaultAccountId = ensureDefaultAccount();

    if (!existingIncomes.length) {
      const legacyCorridas = loadArray(KEY_CORRIDAS_LEGACY);
      if (legacyCorridas.length) {
        const migrated = normalizeIncomes(
          legacyCorridas.map((c) => ({
            id: c?.id,
            data: c?.data,
            valorCentavos: c?.valorCentavos,
            valor: c?.valor,
            obs: c?.obs,
            categoria: "Delivery",
            accountId: defaultAccountId,
            criadoEm: c?.criadoEm,
          }))
        );
        saveArray(KEY_INCOMES, migrated);
      }
    }

    if (!existingExpenses.length) {
      const legacyDespesas = loadArray(KEY_DESPESAS_LEGACY);
      if (legacyDespesas.length) {
        const migrated = normalizeExpenses(
          legacyDespesas.map((d) => ({
            id: d?.id,
            data: d?.data,
            categoria: d?.categoria,
            valorCentavos: d?.valorCentavos,
            valor: d?.valor,
            paymentType: "account",
            accountId: defaultAccountId,
            paid: true,
            criadoEm: d?.criadoEm,
          }))
        );
        saveArray(KEY_EXPENSES, migrated);
      }
    }
  }

  // Migra uma vez por load (seguro porque só cria dados se o v2 estiver vazio)
  migrateLegacyToV2();

  function sortDescByISODate(items, field) {
    const f = field;
    return items.sort((a, b) => ((a?.[f] || "") < (b?.[f] || "") ? 1 : (a?.[f] || "") > (b?.[f] || "") ? -1 : 0));
  }

  function updateAccountBalance(accountId, deltaCents) {
    if (!accountId) return;
    const accounts = loadNormalized(KEY_ACCOUNTS, normalizeAccounts);
    const acc = findById(accounts, accountId);
    if (!acc) return;
    const next = { ...acc, balanceCents: (acc.balanceCents || 0) + deltaCents, updatedAt: nowISO() };
    saveArray(KEY_ACCOUNTS, upsertById(accounts, next));
  }

  function updateCardUsed(cardId, deltaCents) {
    if (!cardId) return;
    const cards = loadNormalized(KEY_CREDIT_CARDS, normalizeCreditCards);
    const card = findById(cards, cardId);
    if (!card) return;
    const nextUsed = Math.max(0, (card.usedCents || 0) + deltaCents);
    const next = { ...card, usedCents: nextUsed, updatedAt: nowISO() };
    saveArray(KEY_CREDIT_CARDS, upsertById(cards, next));
  }

  App.storage = {
    keys: {
      accounts: KEY_ACCOUNTS,
      creditCards: KEY_CREDIT_CARDS,
      incomes: KEY_INCOMES,
      expenses: KEY_EXPENSES,
      goals: KEY_GOALS,
      budgets: KEY_BUDGETS,
      // legado:
      corridasLegacy: KEY_CORRIDAS_LEGACY,
      despesasLegacy: KEY_DESPESAS_LEGACY,
    },

    // --- Accounts (Contas) ---
    getAccounts() {
      const accounts = loadNormalized(KEY_ACCOUNTS, normalizeAccounts);
      // Garantia: sempre ter ao menos uma conta base
      if (!accounts.length) ensureDefaultAccount();
      return loadNormalized(KEY_ACCOUNTS, normalizeAccounts);
    },

    addAccount({ bankName, name, currentBalanceReais }) {
      const nm = (name || "").toString().trim();
      if (!nm) return { ok: false, error: "Informe o nome da conta." };
      const bn = (bankName || "").toString().trim() || "Banco";
      const cents = App.money.toCentsSigned(currentBalanceReais);
      if (!Number.isInteger(cents)) return { ok: false, error: "Saldo inválido." };

      const item = {
        id: App.ids.newId(),
        bankName: bn,
        name: nm,
        balanceCents: cents,
        createdAt: nowISO(),
        updatedAt: nowISO(),
      };
      const accounts = loadNormalized(KEY_ACCOUNTS, normalizeAccounts);
      accounts.push(item);
      saveArray(KEY_ACCOUNTS, accounts);
      return { ok: true, item };
    },

    updateAccount({ id, bankName, name, currentBalanceReais }) {
      const accounts = loadNormalized(KEY_ACCOUNTS, normalizeAccounts);
      const acc = findById(accounts, id);
      if (!acc) return { ok: false, error: "Conta não encontrada." };

      const nm = (name || "").toString().trim();
      if (!nm) return { ok: false, error: "Informe o nome da conta." };
      const bn = (bankName || "").toString().trim() || "Banco";
      const cents = App.money.toCentsSigned(currentBalanceReais);
      if (!Number.isInteger(cents)) return { ok: false, error: "Saldo inválido." };

      const next = { ...acc, bankName: bn, name: nm, balanceCents: cents, updatedAt: nowISO() };
      saveArray(KEY_ACCOUNTS, upsertById(accounts, next));
      return { ok: true, item: next };
    },

    deleteAccount(id) {
      const incomes = loadNormalized(KEY_INCOMES, normalizeIncomes);
      const expenses = loadNormalized(KEY_EXPENSES, normalizeExpenses);
      const cards = loadNormalized(KEY_CREDIT_CARDS, normalizeCreditCards);
      const hasLink =
        incomes.some((x) => x.accountId === id) ||
        expenses.some((x) => x.accountId === id) ||
        cards.some((x) => x.accountId === id);
      if (hasLink) return { ok: false, error: "Não é possível excluir: existe vínculo com receitas/despesas/cartões." };

      const accounts = loadNormalized(KEY_ACCOUNTS, normalizeAccounts);
      const next = accounts.filter((a) => a.id !== id);
      saveArray(KEY_ACCOUNTS, next);
      return { ok: true };
    },

    // --- Credit Cards (Cartões) ---
    getCreditCards() {
      return loadNormalized(KEY_CREDIT_CARDS, normalizeCreditCards);
    },

    addCreditCard({ accountId, name, limitReais, usedReais, dueDay }) {
      const accId = (accountId || "").toString().trim();
      if (!accId) return { ok: false, error: "Selecione a conta do cartão." };
      const nm = (name || "").toString().trim();
      if (!nm) return { ok: false, error: "Informe o nome do cartão." };

      const limitCents = App.money.toCentsNonNegative(limitReais);
      const usedCents = App.money.toCentsNonNegative(usedReais);
      const dd = Number(dueDay);
      if (!Number.isInteger(limitCents)) return { ok: false, error: "Limite inválido." };
      if (!Number.isInteger(usedCents)) return { ok: false, error: "Limite usado inválido." };
      if (!Number.isFinite(dd) || dd < 1 || dd > 28) return { ok: false, error: "Vencimento deve ser entre 1 e 28." };

      const item = {
        id: App.ids.newId(),
        accountId: accId,
        name: nm,
        limitCents,
        usedCents,
        dueDay: Math.floor(dd),
        createdAt: nowISO(),
        updatedAt: nowISO(),
      };

      const cards = loadNormalized(KEY_CREDIT_CARDS, normalizeCreditCards);
      cards.push(item);
      saveArray(KEY_CREDIT_CARDS, cards);
      return { ok: true, item };
    },

    updateCreditCard({ id, accountId, name, limitReais, usedReais, dueDay }) {
      const cards = loadNormalized(KEY_CREDIT_CARDS, normalizeCreditCards);
      const card = findById(cards, id);
      if (!card) return { ok: false, error: "Cartão não encontrado." };

      const accId = (accountId || "").toString().trim();
      if (!accId) return { ok: false, error: "Selecione a conta do cartão." };
      const nm = (name || "").toString().trim();
      if (!nm) return { ok: false, error: "Informe o nome do cartão." };
      const limitCents = App.money.toCentsNonNegative(limitReais);
      const usedCents = App.money.toCentsNonNegative(usedReais);
      const dd = Number(dueDay);
      if (!Number.isInteger(limitCents)) return { ok: false, error: "Limite inválido." };
      if (!Number.isInteger(usedCents)) return { ok: false, error: "Limite usado inválido." };
      if (!Number.isFinite(dd) || dd < 1 || dd > 28) return { ok: false, error: "Vencimento deve ser entre 1 e 28." };

      const next = { ...card, accountId: accId, name: nm, limitCents, usedCents, dueDay: Math.floor(dd), updatedAt: nowISO() };
      saveArray(KEY_CREDIT_CARDS, upsertById(cards, next));
      return { ok: true, item: next };
    },

    deleteCreditCard(id) {
      const expenses = loadNormalized(KEY_EXPENSES, normalizeExpenses);
      const hasLink = expenses.some((x) => x.cardId === id);
      if (hasLink) return { ok: false, error: "Não é possível excluir: existem despesas vinculadas a este cartão." };

      const cards = loadNormalized(KEY_CREDIT_CARDS, normalizeCreditCards);
      saveArray(KEY_CREDIT_CARDS, cards.filter((c) => c.id !== id));
      return { ok: true };
    },

    // --- Incomes (Receitas) ---
    getIncomes() {
      const items = loadNormalized(KEY_INCOMES, normalizeIncomes);
      return sortDescByISODate(items, "date");
    },

    addIncome({ date, category, amountReais, notes, accountId }) {
      if (!App.utils.isValidISODate(date)) return { ok: false, error: "Data inválida." };
      const cat = (category || "").toString().trim() || "Delivery";
      const cents = App.money.toCents(amountReais);
      if (!Number.isInteger(cents)) return { ok: false, error: "Valor deve ser maior que 0." };

      const accId = (accountId || "").toString().trim() || null;

      const item = {
        id: App.ids.newId(),
        accountId: accId,
        date,
        category: cat,
        amountCents: cents,
        notes: (notes || "").toString().trim(),
        createdAt: nowISO(),
        updatedAt: nowISO(),
      };

      const incomes = loadNormalized(KEY_INCOMES, normalizeIncomes);
      incomes.push(item);
      saveArray(KEY_INCOMES, incomes);

      // Atualiza saldo da conta (se informada)
      if (accId) updateAccountBalance(accId, cents);

      return { ok: true, item };
    },

    deleteIncome(id) {
      const incomes = loadNormalized(KEY_INCOMES, normalizeIncomes);
      const item = findById(incomes, id);
      if (!item) return { ok: false, error: "Receita não encontrada." };
      saveArray(KEY_INCOMES, incomes.filter((x) => x.id !== id));
      if (item.accountId) updateAccountBalance(item.accountId, -item.amountCents);
      return { ok: true };
    },

    // --- Expenses (Despesas) ---
    getExpenses() {
      const items = loadNormalized(KEY_EXPENSES, normalizeExpenses);
      return sortDescByISODate(items, "dueDate");
    },

    addExpense({ category, amountReais, dueDate, paid, paymentType, accountId, cardId, notes }) {
      const cat = (category || "").toString().trim();
      if (!cat) return { ok: false, error: "Informe a categoria." };
      if (!App.utils.isValidISODate(dueDate)) return { ok: false, error: "Vencimento inválido." };
      const cents = App.money.toCents(amountReais);
      if (!Number.isInteger(cents)) return { ok: false, error: "Valor deve ser maior que 0." };

      const type = paymentType === "card" ? "card" : "account";
      let accId = (accountId || "").toString().trim() || null;
      let cId = (cardId || "").toString().trim() || null;

      if (type === "card") {
        if (!cId) return { ok: false, error: "Selecione o cartão." };
        const card = findById(loadNormalized(KEY_CREDIT_CARDS, normalizeCreditCards), cId);
        if (!card) return { ok: false, error: "Cartão inválido." };
        accId = card.accountId; // associação automática com a conta do cartão
      } else {
        if (!accId) return { ok: false, error: "Selecione a conta." };
      }

      const isPaid = Boolean(paid);
      const paidDate = isPaid ? App.utils.todayISO() : null;

      const item = {
        id: App.ids.newId(),
        paymentType: type,
        accountId: accId,
        cardId: type === "card" ? cId : null,
        category: cat,
        amountCents: cents,
        dueDate,
        paid: isPaid,
        paidDate,
        notes: (notes || "").toString().trim(),
        createdAt: nowISO(),
        updatedAt: nowISO(),
      };

      const expenses = loadNormalized(KEY_EXPENSES, normalizeExpenses);
      expenses.push(item);
      saveArray(KEY_EXPENSES, expenses);

      // Regras de saldo/limite:
      if (type === "account") {
        if (isPaid) updateAccountBalance(accId, -cents);
      } else {
        // Ao lançar no cartão, aumenta limite usado
        updateCardUsed(cId, cents);
        // Se já lançar como pago, considera o pagamento imediato (baixa no cartão e na conta)
        if (isPaid) {
          updateCardUsed(cId, -cents);
          updateAccountBalance(accId, -cents);
        }
      }

      return { ok: true, item };
    },

    setExpensePaid({ id, paid }) {
      const expenses = loadNormalized(KEY_EXPENSES, normalizeExpenses);
      const exp = findById(expenses, id);
      if (!exp) return { ok: false, error: "Despesa não encontrada." };

      const nextPaid = Boolean(paid);
      if (exp.paid === nextPaid) return { ok: true, item: exp };

      const next = {
        ...exp,
        paid: nextPaid,
        paidDate: nextPaid ? App.utils.todayISO() : null,
        updatedAt: nowISO(),
      };

      saveArray(KEY_EXPENSES, upsertById(expenses, next));

      // Ajustes contábeis simples
      if (exp.paymentType === "account") {
        updateAccountBalance(exp.accountId, nextPaid ? -exp.amountCents : exp.amountCents);
      } else if (exp.paymentType === "card") {
        // No cartão: quando "paga", baixa o usado e baixa na conta vinculada.
        // Quando desfaz pagamento, volta a aumentar usado e devolve na conta.
        updateCardUsed(exp.cardId, nextPaid ? -exp.amountCents : exp.amountCents);
        updateAccountBalance(exp.accountId, nextPaid ? -exp.amountCents : exp.amountCents);
      }

      return { ok: true, item: next };
    },

    deleteExpense(id) {
      const expenses = loadNormalized(KEY_EXPENSES, normalizeExpenses);
      const exp = findById(expenses, id);
      if (!exp) return { ok: false, error: "Despesa não encontrada." };

      // Reverte impactos (se necessários)
      if (exp.paymentType === "account") {
        if (exp.paid) updateAccountBalance(exp.accountId, exp.amountCents);
      } else if (exp.paymentType === "card") {
        // A despesa no cartão aumenta usedCents APENAS quando está "não paga".
        // Se estiver paga, usedCents já foi baixado ao marcar como pago.
        if (!exp.paid) updateCardUsed(exp.cardId, -exp.amountCents);
        if (exp.paid) updateAccountBalance(exp.accountId, exp.amountCents);
      }

      saveArray(KEY_EXPENSES, expenses.filter((x) => x.id !== id));
      return { ok: true };
    },

    // --- Goals (Metas) ---
    getGoals() {
      return loadNormalized(KEY_GOALS, normalizeGoals);
    },

    addGoal({ name, targetReais, startDate, endDate, accountId }) {
      const nm = (name || "").toString().trim();
      if (!nm) return { ok: false, error: "Informe o nome da meta." };
      const cents = App.money.toCents(targetReais);
      if (!Number.isInteger(cents)) return { ok: false, error: "Valor alvo inválido." };
      const sd = startDate && App.utils.isValidISODate(startDate) ? startDate : App.utils.todayISO();
      const ed = endDate && App.utils.isValidISODate(endDate) ? endDate : null;
      const accId = (accountId || "").toString().trim() || null;

      const item = { id: App.ids.newId(), name: nm, targetCents: cents, startDate: sd, endDate: ed, accountId: accId, createdAt: nowISO(), updatedAt: nowISO() };
      const goals = loadNormalized(KEY_GOALS, normalizeGoals);
      goals.push(item);
      saveArray(KEY_GOALS, goals);
      return { ok: true, item };
    },

    deleteGoal(id) {
      const goals = loadNormalized(KEY_GOALS, normalizeGoals);
      saveArray(KEY_GOALS, goals.filter((g) => g.id !== id));
      return { ok: true };
    },

    // --- Budgets / Planning (Orçamento + Planejamento) ---
    getBudgets() {
      return loadNormalized(KEY_BUDGETS, normalizeBudgets);
    },

    upsertBudget(budget) {
      const budgets = loadNormalized(KEY_BUDGETS, normalizeBudgets);
      const normalized = normalizeBudgets([budget])[0];
      if (!normalized) return { ok: false, error: "Orçamento inválido." };
      saveArray(KEY_BUDGETS, upsertById(budgets, normalized));
      return { ok: true, item: normalized };
    },

    // ---- Compatibilidade (LEGADO) ----
    // Corridas -> Receitas
    getCorridas() {
      // Converte incomes (v2) para o shape v1 (para telas antigas).
      return this.getIncomes().map((i) => ({
        id: i.id,
        data: i.date,
        valorCentavos: i.amountCents,
        obs: i.notes,
        criadoEm: i.createdAt,
      }));
    },

    addCorrida({ data, valorReais, obs }) {
      // Categoria default e sem vínculo obrigatório
      return this.addIncome({ date: data, category: "Delivery", amountReais: valorReais, notes: obs, accountId: ensureDefaultAccount() });
    },

    deleteCorrida(id) {
      return this.deleteIncome(id);
    },

    // Despesas v1 (data/categoria/valor) -> expenses v2 (dueDate/paid)
    getDespesas() {
      return this.getExpenses().map((e) => ({
        id: e.id,
        data: e.dueDate,
        categoria: e.category,
        valorCentavos: e.amountCents,
        criadoEm: e.createdAt,
      }));
    },

    addDespesa({ data, categoria, valorReais }) {
      return this.addExpense({
        category: categoria,
        amountReais: valorReais,
        dueDate: data,
        paid: true,
        paymentType: "account",
        accountId: ensureDefaultAccount(),
      });
    },

    deleteDespesa(id) {
      return this.deleteExpense(id);
    },
  };
})();




