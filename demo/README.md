<div align="center">

<img src="public/brand/logo.png" alt="BuyNest" width="170">

**Produto, estoque, pedido e pagamento em um único app Next.js.**

E-commerce B2B multiempresa, pronto para a Vercel, com Supabase e Stripe em modo teste.

</div>

> **Esta é a demo do [BuyNest](../README.md).** O projeto principal usa microsserviços em .NET, com RabbitMQ e saga. Aqui estão as
> mesmas telas e regras de negócio em um só app, para publicar sem manter essa infraestrutura no ar.

| Painel | Pedido com Pix no celular |
|---|---|
| <img src="docs/painel.png" alt="Painel" width="640"> | <img src="docs/pedido-celular.png" alt="Pedido com Pix no celular" width="220"> |

## Como rodar no computador

Precisa de Node 22 e Docker. Nenhuma conta é necessária: o pagamento começa no modo simulado.

```bash
cd demo
npm install
npm run db:start    # Supabase local, com as migrations (a primeira vez baixa as imagens)
npm run env:local   # cria o .env.local
npm run dev
```

Abra http://localhost:3000/register e cadastre uma empresa. `npm run db:stop` desliga o banco e guarda os dados.

## Fluxo de demonstração

1. Cadastre a empresa, um produto e uma entrada de estoque.
2. Faça um pedido com o cartão aprovado: ele é confirmado e o estoque baixa.
3. Repita com um cartão recusado: ele é cancelado e a reserva volta.
4. Repita com Pix: o QR Code aparece e o simulador aprova depois de 20 segundos.
5. Peça mais do que há em estoque: o pedido nasce cancelado e nada é cobrado.

## Pagamentos

| `PAYMENT_PROVIDER` | O que acontece |
|---|---|
| `Fake` (padrão) | Simulador interno, sem conta. Recusa cartão acima de R$ 5.000,00 |
| `Stripe` | API do Stripe em **modo teste**. O dinheiro não é real |

Chaves `sk_live_`, `rk_live_` e `pk_live_` são recusadas ao iniciar, nos dois modos.

### Ligar o Stripe em modo teste

1. No [painel do Stripe](https://dashboard.stripe.com/test/apikeys), em modo teste, copie as chaves `pk_test_` e `sk_test_`.
2. Preencha `PAYMENT_PROVIDER=Stripe`, `STRIPE_SECRET_KEY` e `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`.
3. Crie o webhook para `https://SEU-DOMINIO/api/payments/webhooks/stripe` com os eventos `payment_intent.succeeded`,
   `payment_intent.payment_failed` e `payment_intent.canceled`. Copie o `whsec_` para `STRIPE_WEBHOOK_SECRET`.
   No computador: `stripe listen --forward-to localhost:3000/api/payments/webhooks/stripe`.
4. O Pix depende de liberação na conta. Se a sua tiver, use `STRIPE_PIX_ENABLED=true`; sem isso, a opção fica desativada.

Cartões de teste (validade futura e CVC quaisquer): `4242 4242 4242 4242` aprova, `4000 0000 0000 9995` recusa por saldo
e `4000 0025 0000 3155` pede autenticação 3D Secure.

## Publicar na Vercel

**Supabase**

1. Crie o projeto, de preferência em São Paulo, e guarde a senha do banco em um gerenciador de senhas.
2. Em Authentication, desligue o cadastro público e mantenha e-mail e senha. O cadastro passa pela API do app.
3. Ative `pg_cron` em Database > Extensions.
4. Aplique as migrations:
   ```bash
   npx supabase login
   npx supabase link
   npx supabase db push
   ```
5. Rode o Security Advisor. O aviso sobre as funções `SECURITY DEFINER` liberadas para usuários logados é esperado: elas
   conferem usuário, perfil e empresa.

**Vercel**

1. Importe o repositório e, em **Root Directory**, escolha `demo`. O `vercel.json` já define a região (São Paulo) e o cron diário.
2. Cadastre as variáveis do [.env.example](.env.example). `APP_URL` é o endereço público e `CRON_SECRET` sai de
   `openssl rand -hex 32`.
3. Não use o banco de produção nos deploys de preview: a secret key dá acesso total aos dados.

As variáveis `NEXT_PUBLIC_` entram no build: depois de mudar uma delas, publique de novo. O plano Hobby da Vercel é para uso
pessoal e não comercial, e o projeto gratuito do Supabase pausa após uma semana sem uso.

## Como funciona

```
navegador ──► Next.js na Vercel ──► funções SQL no Supabase
    ▲              │      ▲
    │              ▼      │ webhook
    │            Stripe ──┘
    └── Realtime (cada passo do pedido)
```

- **Isolamento:** a RLS filtra toda leitura pela empresa da sessão. O navegador não escreve em nenhuma tabela.
- **Sem venda acima do estoque:** pedido, itens e reserva são gravados na mesma transação, com a linha do estoque travada.
- **Sem cobrança em dobro:** a mesma `Idempotency-Key` devolve o mesmo pedido, e o Stripe recebe uma chave por pedido.
- **Uma só porta de decisão:** cobrança, webhook, consulta da tela e prazo passam por `apply_payment_result`. A primeira
  decisão vale; dinheiro que chega depois de uma recusa é estornado.
- **Prazo:** `pg_cron` aprova o Pix simulado e cancela pendências de 30 minutos. O cron diário da Vercel confere no Stripe
  o que algum webhook perdido deixou para trás.

| Pasta | Conteúdo |
|---|---|
| `supabase/migrations` | Tabelas, RLS e regras de negócio |
| `src/app` | Páginas e API |
| `src/features` | Telas, validação e servidor de cada área |
| `src/lib` | Supabase, HTTP, pagamentos e utilidades |

## Testes

```bash
npm run lint && npm run typecheck && npm run i18n:check && npm test
npm run test:db                     # regras e concorrência, no Supabase local
npm run build && npm run e2e        # fluxo completo em desktop e celular
```

`test:db` apaga o que cria. O `e2e` deixa empresas de exemplo no banco local; `npx supabase db reset` limpa tudo.

## Limites conhecidos

- O e-mail não é verificado: o cadastro confirma a conta na hora.
- O cookie de sessão pode ser lido por JavaScript, como no padrão do `@supabase/ssr`. Por isso o app não injeta HTML.
- O aviso de alterações não salvas cobre links, menu e fechar a aba, mas não o botão "voltar" do navegador.
- O limite de cadastros por IP confia no `x-forwarded-for` que a Vercel reescreve. Em outra hospedagem, configure o proxy.
