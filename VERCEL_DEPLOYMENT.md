# Guia de Deployment no Vercel com Web Analytics

Este documento descreve como fazer o deployment da aplicação "Financeiro do Entregador" no Vercel com Web Analytics habilitado.

## Pré-requisitos

- Conta no Vercel (crie em [vercel.com/signup](https://vercel.com/signup) se não tiver)
- Git instalado
- Node.js e npm instalados
- CLI do Vercel instalado

### Instalar a CLI do Vercel

```bash
npm i -g vercel
```

## Passo 1: Preparar o Repositório

Este projeto já está configurado com as dependências necessárias para Web Analytics:

- O pacote `@vercel/analytics` foi adicionado ao `package.json`
- O script de analytics foi incluído em todas as páginas HTML (`index.html` e todas as páginas em `pages/`)

Para verificar que tudo está em ordem:

```bash
npm install
```

## Passo 2: Habilitar Web Analytics no Dashboard do Vercel

1. Acesse [vercel.com/dashboard](https://vercel.com/dashboard)
2. Selecione seu projeto (ou crie um novo)
3. Clique na aba **Analytics**
4. Clique em **Enable** para ativar Web Analytics

> **📝 Nota:** A ativação do Web Analytics adicionará novas rotas `/_vercel/insights/*` após o próximo deployment.

## Passo 3: Fazer o Deployment

### Opção A: Deploy via CLI (Recomendado)

```bash
vercel deploy --prod
```

Siga as instruções do CLI:
- Confirme o projeto
- Selecione a pasta raiz (./primary)
- Escolha se deseja conectar um repositório Git

### Opção B: Conectar Repositório Git

1. Faça push do seu código para um repositório Git (GitHub, GitLab, Bitbucket)
2. No dashboard do Vercel, clique em **New Project**
3. Selecione seu repositório
4. Configure as definições de build (se necessário)
5. Clique em **Deploy**

## Passo 4: Verificar se Analytics Está Funcionando

Após o deployment:

1. Acesse seu site em produção (URL fornecida pelo Vercel)
2. Abra o **DevTools** do navegador (F12)
3. Vá para a aba **Network**
4. Procure por uma requisição para `/_vercel/insights/view`
5. Você deve ver uma requisição POST bem-sucedida

Se a requisição aparecer, o Web Analytics está funcionando corretamente!

## Passo 5: Visualizar os Dados

Após alguns dias com usuários visitando seu site:

1. Vá para seu [dashboard do Vercel](https://vercel.com/dashboard)
2. Selecione seu projeto
3. Clique na aba **Analytics**
4. Explore os dados em tempo real

## O Que o Analytics Rastreia

O Vercel Web Analytics coleta:
- **Visualizações de Página**: Cada vez que um usuário acessa uma página
- **Duração da Sessão**: Tempo que o usuário passa no seu site
- **Dispositivo/Navegador**: Tipo de dispositivo e navegador usado
- **Localização Geográfica**: País/região do usuário (aproximada)
- **Origem do Tráfego**: De onde o usuário veio

## Como o Analytics Foi Implementado

Para este projeto vanilla HTML/CSS/JS, o analytics foi implementado através de:

1. **Script tag no HTML**: Adicionado à todas as páginas:
```html
<!-- Vercel Web Analytics -->
<script>
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
</script>
<script defer src="/_vercel/insights/script.js"></script>
```

2. **Pacote @vercel/analytics**: Instalado como dependência (opcional para HTML puro, mas útil para futuras integrações)

## Solução de Problemas

### O script não está fazendo requisições
- Verifique se o Web Analytics está habilitado no dashboard
- Aguarde alguns minutos após fazer o deployment
- Limpe o cache do navegador

### As rotas de analytics retornam 404
- Certifique-se de que está em produção (não em preview)
- Verifique o dashboard para confirmar que Web Analytics está ativo

### Ver erros no console
- Abra o DevTools
- Verifique se há erros JavaScript que possam estar bloqueando o script

## Próximos Passos

- Configure eventos customizados (disponível para planos Pro/Enterprise)
- Use os dados para otimizar a experiência do usuário
- Considere adicionar Google Analytics para análises mais profundas
- Monitore o desempenho em tempo real

## Recursos Adicionais

- [Documentação oficial do Vercel Web Analytics](https://vercel.com/docs/analytics)
- [Guia de Deployment do Vercel](https://vercel.com/docs/deployment)
- [Referência da API @vercel/analytics](https://vercel.com/docs/analytics/package)

---

**Nota**: Este projeto é uma aplicação vanilla HTML/CSS/JavaScript. Para futuras integrações com frameworks como Next.js, React, Vue, etc., consulte a documentação específica do Vercel para seu framework.
