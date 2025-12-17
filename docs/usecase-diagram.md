# Diagrama de Caso de Uso (Descrição)

## Ator
- **Entregador**: usuário que registra receitas e despesas, acompanha saldo e consulta relatórios/economia/dicas.

## Casos de Uso
- **Cadastrar Receita**: registra uma receita com **data**, **valor**, **categoria**, **conta** e **observação** (opcional).
- **Cadastrar Despesa**: registra uma despesa com **categoria**, **valor**, **vencimento**, **status** (pago/não pago) e forma de pagamento (**conta** ou **cartão**).
- **Gerenciar Contas**: cria/edita/exclui contas para vínculos.
- **Gerenciar Cartões de Crédito**: cadastra cartões vinculados a uma conta e registra despesas do cartão.
- **Definir Metas**: cria metas e acompanha progresso.
- **Planejar Orçamento**: define planejamento mensal e orçamento por categoria (planejado vs real).
- **Calcular Saldo**: calcula automaticamente o resultado financeiro do período.
- **Visualizar Relatórios**: exibe resumos e gráficos (categorias, desempenho, orçamento).
- **Visualizar Economia**: exibe economia (receitas - despesas pagas), taxa e evolução.
- **Visualizar Dicas**: apresenta recomendações básicas de organização e planejamento financeiro.

## Relacionamentos (include)
- **Calcular Saldo** é incluído por:
  - **Cadastrar Receita**
  - **Cadastrar Despesa**
  - **Visualizar Relatórios**

## Regra de Negócio Principal
\[
\text{saldo} = \text{receitas} - \text{despesas}
\]

## Arquivo PlantUML
- O diagrama está em `docs/usecase-diagram.puml` (pode ser renderizado em ferramentas PlantUML).


