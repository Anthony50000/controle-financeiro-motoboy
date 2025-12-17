/**
 * Layout (Sidebar + Mobile toggle)
 * - Desktop: sidebar fixa
 * - Mobile: sidebar colapsável (hamburger + overlay)
 * - Realça página ativa via [data-page]
 */

(function () {
  window.App = window.App || {};
  const App = window.App;

  function inPagesFolder() {
    return location.pathname.replace(/\\/g, "/").includes("/pages/");
  }

  function hrefFor(key) {
    const inPages = inPagesFolder();
    const dash = inPages ? "../index.html" : "index.html";
    const p = (name) => (inPages ? `${name}.html` : `pages/${name}.html`);

    const map = {
      dashboard: dash,
      contas: p("contas"),
      cartoes: p("cartoes"),
      receitas: p("receitas"),
      despesas: p("despesas"),
      orcamento: p("orcamento"),
      planejamento: p("planejamento"),
      metas: p("metas"),
      relatorios: p("relatorios"),
      economia: p("economia"),
      desempenho: p("desempenho"),
      dicas: p("dicas"),
    };

    return map[key] || dash;
  }

  function iconSvg(name) {
    const common = 'width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
    const icons = {
      dashboard: `<svg ${common}><path d="M3 12l9-9 9 9"></path><path d="M9 21V9h6v12"></path></svg>`,
      contas: `<svg ${common}><path d="M3 7h18"></path><path d="M6 7v14"></path><path d="M18 7v14"></path><path d="M6 21h12"></path><path d="M9 11h3"></path><path d="M9 15h3"></path></svg>`,
      cartoes: `<svg ${common}><rect x="3" y="6" width="18" height="12" rx="2"></rect><path d="M3 10h18"></path><path d="M7 15h4"></path></svg>`,
      receitas: `<svg ${common}><path d="M12 2v20"></path><path d="M17 7l-5-5-5 5"></path><path d="M7 17h10"></path></svg>`,
      despesas: `<svg ${common}><path d="M12 2v20"></path><path d="M7 17l5 5 5-5"></path><path d="M7 7h10"></path></svg>`,
      orcamento: `<svg ${common}><path d="M3 3v18h18"></path><path d="M7 14l3-3 3 2 5-6"></path></svg>`,
      planejamento: `<svg ${common}><path d="M4 7h16"></path><path d="M7 4v6"></path><path d="M17 4v6"></path><rect x="4" y="7" width="16" height="14" rx="2"></rect><path d="M8 11h4"></path><path d="M8 15h8"></path></svg>`,
      metas: `<svg ${common}><circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 3"></path></svg>`,
      relatorios: `<svg ${common}><path d="M4 19V5"></path><path d="M8 19V9"></path><path d="M12 19V12"></path><path d="M16 19V7"></path><path d="M20 19V10"></path></svg>`,
      economia: `<svg ${common}><path d="M12 1v22"></path><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7H14a3.5 3.5 0 0 1 0 7H6"></path></svg>`,
      dicas: `<svg ${common}><path d="M9 18h6"></path><path d="M10 22h4"></path><path d="M12 2a7 7 0 0 0-4 12c.5.5 1 1.5 1 2h6c0-.5.5-1.5 1-2A7 7 0 0 0 12 2z"></path></svg>`,
    };
    return icons[name] || icons.dashboard;
  }

  function buildSidebar(activeKey) {
    const items = [
      { key: "dashboard", label: "Dashboard" },
      { key: "contas", label: "Contas" },
      { key: "cartoes", label: "Cartões" },
      { key: "receitas", label: "Receitas" },
      { key: "despesas", label: "Despesas" },
      { key: "orcamento", label: "Orçamento" },
      { key: "planejamento", label: "Planejamento" },
      { key: "metas", label: "Metas" },
      { key: "relatorios", label: "Relatórios" },
      { key: "economia", label: "Economia" },
    ];

    const links = items
      .map((it) => {
        const active = it.key === activeKey ? " is-active" : "";
        return `
          <a class="sidebar-link${active}" href="${hrefFor(it.key)}" data-nav="${it.key}">
            <span class="sidebar-icon" aria-hidden="true">${iconSvg(it.key)}</span>
            <span class="sidebar-label">${it.label}</span>
          </a>
        `;
      })
      .join("");

    // "Dicas" fica fora do menu principal, mas continua acessível.
    const tipsActive = activeKey === "dicas" ? " is-active" : "";

    return `
      <div class="sidebar-inner">
        <div class="sidebar-brand">
          <div class="sidebar-brand-title">Financeiro</div>
          <div class="sidebar-brand-sub">Entregador</div>
        </div>
        <nav class="sidebar-nav" aria-label="Navegação">
          ${links}
          <div class="sidebar-sep"></div>
          <a class="sidebar-link${tipsActive}" href="${hrefFor("dicas")}" data-nav="dicas">
            <span class="sidebar-icon" aria-hidden="true">${iconSvg("dicas")}</span>
            <span class="sidebar-label">Dicas</span>
          </a>
        </nav>
      </div>
    `;
  }

  function getActiveKey() {
    const page = document.querySelector("[data-page]")?.getAttribute("data-page");
    if (page) return page;
    // fallback por URL
    const base = location.pathname.replace(/\\/g, "/").split("/").pop() || "index.html";
    const map = {
      "index.html": "dashboard",
      "contas.html": "contas",
      "cartoes.html": "cartoes",
      "receitas.html": "receitas",
      "despesas.html": "despesas",
      "orcamento.html": "orcamento",
      "planejamento.html": "planejamento",
      "metas.html": "metas",
      "relatorios.html": "relatorios",
      "economia.html": "economia",
      "desempenho.html": "desempenho",
      "dicas.html": "dicas",
    };
    return map[base] || "dashboard";
  }

  function ensureHamburgerButton() {
    const headerContainer = document.querySelector(".app-header .container");
    if (!headerContainer) return;
    if (headerContainer.querySelector(".sidebar-toggle")) return;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "icon-btn sidebar-toggle";
    btn.setAttribute("aria-label", "Abrir menu");
    btn.innerHTML =
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6h16"></path><path d="M4 12h16"></path><path d="M4 18h16"></path></svg>';
    headerContainer.prepend(btn);

    // Garante que o título/subtítulo fiquem agrupados (evita quebrar layout do header).
    if (!headerContainer.querySelector(".header-text")) {
      const wrap = document.createElement("div");
      wrap.className = "header-text";
      // Move tudo, exceto o botão, para dentro do wrapper.
      Array.from(headerContainer.children).forEach((child) => {
        if (child === btn) return;
        wrap.appendChild(child);
      });
      headerContainer.appendChild(wrap);
    }
  }

  function ensureOverlay(shell) {
    let overlay = shell.querySelector(".sidebar-overlay");
    if (overlay) return overlay;
    overlay = document.createElement("div");
    overlay.className = "sidebar-overlay";
    shell.appendChild(overlay);
    return overlay;
  }

  function closeSidebar() {
    document.body.classList.remove("sidebar-open");
  }

  function toggleSidebar() {
    document.body.classList.toggle("sidebar-open");
  }

  function attachEvents() {
    const toggle = document.querySelector(".sidebar-toggle");
    if (toggle) toggle.addEventListener("click", toggleSidebar);

    const shell = document.querySelector(".app-shell");
    if (!shell) return;

    const overlay = ensureOverlay(shell);
    overlay.addEventListener("click", closeSidebar);

    // Ao clicar em links no mobile, fecha o menu.
    shell.querySelectorAll(".sidebar-link").forEach((a) => {
      a.addEventListener("click", () => {
        closeSidebar();
      });
    });

    // Se entrar em desktop, garante aberto "normal" (sem classe mobile).
    window.addEventListener("resize", () => {
      if (window.innerWidth >= 900) closeSidebar();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeSidebar();
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    const shell = document.querySelector(".app-shell");
    const sidebar = document.querySelector("#appSidebar");
    if (!shell || !sidebar) return;

    const active = getActiveKey();
    sidebar.innerHTML = buildSidebar(active);

    ensureHamburgerButton();
    attachEvents();

    // Exibe o "content offset" para leitores de tela
    shell.classList.add("is-ready");
  });
})();


