# Documentação Técnica

## 1. Apresentação do Projeto
**Sistema**: Financeiro do Entregador (Web)  
**Versão**: 1.0 (offline-first, sem autenticação)  
**Público-alvo**: Entregadores que desejam registrar receitas e despesas, acompanhar saldo, metas e orçamento.

## 2. Escopo da Versão 1 (MVP)
- Cadastrar **contas** (banco, nome, saldo)
- Cadastrar **cartões de crédito** (vinculado a uma conta, limite, usado, vencimento)
- Registrar **receitas** (data, valor, categoria, conta, observação)
- Registrar **despesas** (categoria, valor, vencimento, pago/não pago, conta ou cartão)
- Calcular **saldo** automaticamente (receitas - despesas)
- Exibir **relatórios e gráficos**:
  - Categorias (%)
  - Desempenho mensal (comparação com mês anterior)
  - Orçamento (planejado vs real)
  - Economia (taxa e evolução)
- Exibir **metas** e **planejamento financeiro**

### Fora do escopo (v1)
- Autenticação/login
- Sincronização com servidor
- Banco de dados e API

## 3. Tecnologias e Justificativa
- **HTML5**: estrutura semântica e acessível.
- **CSS3 (mobile-first)**: layout otimizado para celular (ambiente típico do entregador).
- **JavaScript puro (vanilla)**: atende restrição de “sem frameworks”.
- **localStorage**: persistência local simples e compatível com o MVP offline.
- **Java (estrutura)**: diretório `backend/` preparado para evolução futura em Spring Boot.

## 4. Arquitetura (Front-end)
Abordagem modular simples (sem bundlers):
- `assets/js/core.js`: utilitários (datas, formatação, ids, etc.).
- `assets/js/storage.js`: camada de persistência (`localStorage`) e migração de dados.
- `assets/js/reports.js`: cálculos (totais e resumos).
- `assets/js/ui.js`: helpers de interface (mensagens, export, menu).
- `assets/js/charts.js`: gráfico simples em `canvas`.
- `assets/js/pages/*.js`: controladores por página.

## 5. Persistência (localStorage)
Modelo principal:
- **`accounts`**
- **`creditCards`**
- **`incomes`**
- **`expenses`**
- **`goals`**
- **`budgets`**

### Modelo (v1)
- Conta:
  - `id` (string)
  - `bankName` (string)
  - `name` (string)
  - `balanceCents` (int)
- Cartão:
  - `id` (string)
  - `accountId` (string)
  - `name` (string)
  - `limitCents` (int)
  - `usedCents` (int)
  - `dueDay` (int 1..28)
- Receita:
  - `id` (string)
  - `accountId` (string)
  - `date` (YYYY-MM-DD)
  - `category` (string)
  - `amountCents` (int)
  - `notes` (string)
- Despesa:
  - `id` (string)
  - `paymentType` ("account" | "card")
  - `accountId` (string)
  - `cardId` (string|null)
  - `dueDate` (YYYY-MM-DD)
  - `paid` (boolean)
  - `paidDate` (YYYY-MM-DD|null)
  - `category` (string)
  - `amountCents` (int)
  - `notes` (string)
  - `createdAt` (ISO datetime)

### Migração automática
Caso existam dados antigos (protótipo inicial), o sistema converte:
- `corridas` → `incomes`
- `despesas` → `expenses`
- valores em reais → centavos

## 6. Regras de Negócio
- Receitas:
\[
\text{receitas} = \sum(\text{incomes.amount})
\]
- Despesas:
\[
\text{despesas} = \sum(\text{expenses.amount})
\]
- Saldo:
\[
\text{saldo} = \text{receitas} - \text{despesas}
\]

## 7. Relatórios (Cálculos)
- **Resumo por período**: filtra corridas/despesas por intervalo de datas (inclusivo) e soma.
- **Resumo diário**: lista todas as datas do período e calcula ganho/despesa/lucro por dia.
- **Resumo semanal**: considera **segunda a domingo** (padrão definido no projeto).
- **Resumo mensal**: calcula últimos meses com base no calendário.

## 8. Execução e Testes Manuais
1. Abrir `index.html` (ou usar servidor local conforme `README.md`).
2. Registrar receitas em `pages/receitas.html`.
3. Registrar despesas em `pages/despesas.html`.
4. Validar relatórios em `pages/relatorios.html`, `pages/desempenho.html`, `pages/orcamento.html` e `pages/economia.html`.
5. Verificar persistência: recarregar a página e confirmar dados mantidos.

## 9. Estrutura do Backend (Preparação)
O diretório `backend/` contém um projeto Maven **Spring Boot** com classes placeholder:
- `controller/`: endpoints futuros
- `service/`: regras de negócio futuras
- `model/`: entidades de domínio

Na v1, o backend **não é utilizado** pelo front-end.

## 10. Limitações Conhecidas (v1)
- Dados ficam no navegador do usuário (sem sincronização).
- Não há autenticação nem controle por múltiplos usuários.
- Gráfico é simples (objetivo didático).

## 11. Evolução Recomendada
- Implementar API REST (CRUD + relatórios).
- Persistência com banco (PostgreSQL/MySQL) via JPA.
- Exportação filtrada (por período/categoria).
- Relatórios por categoria e “custo por km” (se o usuário registrar km).


