# Financeiro do Entregador (Web)

Sistema web simples e **mobile-first** para controle financeiro de entregadores (offline-first, sem autenticação).

## Objetivo
Permitir que o usuário:
- Registre **receitas** (data, valor, categoria, conta, observação)
- Registre **despesas** (categoria, valor, vencimento, pago/não pago, conta ou cartão)
- Cadastre **contas** e **cartões de crédito**
- Acompanhe **saldo**, relatórios e gráficos (categorias, desempenho mensal, orçamento, economia)
- Defina **metas** e faça **planejamento financeiro**

## Tecnologias (obrigatórias)
- **HTML5**
- **CSS3** (mobile-first)
- **JavaScript puro** (vanilla)
- **localStorage** para persistência
- **Backend Java**: estrutura preparada para futura API Spring Boot (ver `backend/`)

## Estrutura de Pastas
```
controle-financeiro-entregadores/
  index.html
  pages/
    receitas.html
    corridas.html          # legado: redireciona para receitas
    despesas.html
    relatorios.html
    menu.html
    contas.html
    cartoes.html
    metas.html
    planejamento.html
    orcamento.html
    desempenho.html
    economia.html
    dicas.html
  assets/
    css/
      styles.css
    js/
      core.js
      storage.js
      reports.js
      ui.js
      charts.js
      pages/
        dashboard.js
        receitas.js
        despesas.js
        relatorios.js
        contas.js
        cartoes.js
        metas.js
        planejamento.js
        orcamento.js
        desempenho.js
        economia.js
  docs/
    usecase-diagram.puml
    usecase-diagram.md
    documentacao-tecnica.md
  backend/               # estrutura para futura API (Spring Boot)
```

## Como Executar (Front-end)
Como é um projeto estático, você pode abrir o `index.html` diretamente no navegador.

Recomendação (servidor local) — evita bloqueios de CORS e melhora a experiência:

### Opção A: Python (se disponível)
```bash
python -m http.server 8000
```
Abra `http://localhost:8000`.

### Opção B: VS Code Live Server
- Instale a extensão **Live Server**
- Clique em **Go Live**

## Persistência (localStorage)
Modelo principal:
- **`accounts`**
- **`creditCards`**
- **`incomes`**
- **`expenses`**
- **`goals`**
- **`budgets`**

Compatibilidade: se existirem dados antigos em **`corridas`** e **`despesas`**, o sistema faz **migração automática** para o modelo novo.

## Regras de Negócio (Resumo)
- **Receitas**: soma das receitas.
- **Despesas**: soma das despesas (por vencimento).
- **Saldo**:
\[
\text{saldo} = \text{receitas} - \text{despesas}
\]

## Modelagem (Caso de Uso)
Ver:
- `docs/usecase-diagram.md` (descrição)
- `docs/usecase-diagram.puml` (PlantUML)

## Evolução (Próximas Versões)
Sugestões para continuidade do projeto:
- API Spring Boot (CRUD de receitas/despesas/contas/cartões e relatórios)
- Sincronização multi-dispositivo
- Exportação filtrada por período/categoria
- Relatórios por categoria e por tipo de receita (Delivery/Extra/Bônus etc.)


