# Backend (Java) — Estrutura Preparada para API Spring Boot (Futuro)

Este diretório contém uma **estrutura inicial** de backend Java, preparada para evoluir para uma API REST com Spring Boot.

## Objetivo (v1)
- A versão 1 do projeto é **front-end offline** com `localStorage`.
- O backend **não é obrigatório** para executar a aplicação nesta etapa.

## Estrutura Sugerida
```
backend/
  pom.xml
  src/main/java/br/edu/uninter/controlefinanceiro/
    ControleFinanceiroApplication.java
    controller/
      RideController.java
      ExpenseController.java
      ReportController.java
    service/
      RideService.java
      ExpenseService.java
      ReportService.java
    model/
      Ride.java
      Expense.java
```

## Próximos Passos (quando for implementar a API)
- Criar endpoints CRUD:
  - `POST /api/rides`
  - `GET /api/rides`
  - `POST /api/expenses`
  - `GET /api/expenses`
- Criar endpoints de relatório:
  - `GET /api/reports/daily?start=YYYY-MM-DD&end=YYYY-MM-DD`
  - `GET /api/reports/monthly?monthsBack=6`
- Adicionar persistência (JPA + banco) e DTOs.


