<div align="center">

<img src="frontend/public/brand/logo.png" alt="BuyNest" width="170">

**Um pedido, cinco microsserviços, uma saga e a tela se atualizando sozinha.**

E-commerce B2B multi-tenant com backoffice de catálogo, estoque, pedidos e pagamentos.<br>
Cada serviço usa a arquitetura que o seu problema pede.

![.NET 10](https://img.shields.io/badge/.NET-10-512BD4?logo=dotnet&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![RabbitMQ](https://img.shields.io/badge/RabbitMQ-4-FF6600?logo=rabbitmq&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

[Destaques](#destaques) · [Rodar em 3 comandos](#rodar-em-3-comandos) · [Demo](#demo-na-vercel) · [Telas](#telas) · [Arquitetura](#2-arquitetura) · [Decisões](#3-decisões-e-o-que-elas-custam) · [Testes](#8-testes)

</div>

---

## Destaques

- **Saga com compensação**: se o estoque faltar ou o pagamento for recusado, o pedido é desfeito sozinho. [Ver o fluxo](#fluxo-de-um-pedido)
- **Mensagem não se perde nem se repete**: Outbox para publicar, Inbox para consumir. [Ver como](#como-uma-mensagem-não-se-perde)
- **Isolamento entre empresas em duas barreiras**: filtro no EF Core e Row-Level Security no PostgreSQL. [Ver as camadas](#isolamento-entre-empresas)
- **Cobrança protegida contra repetição**: chave de idempotência, webhook assinado e reconciliação. [Ver o pagamento](#7-pagamentos)
- **Tela ao vivo**: cada passo do pedido chega por SignalR, sem recarregar a página.

## Rodar em 3 comandos

Com o Docker instalado:

```bash
git clone https://github.com/gui-silva-github/buynest-microservices.git && cd buynest-microservices
./scripts/generate-jwt-keys.sh
docker compose --profile frontend up -d --build
```

Abra http://localhost:3000 e clique em **Cadastre sua empresa**. Portas, modo debug e observabilidade estão em
[Como rodar](#5-como-rodar).

## Demo na Vercel

Cinco serviços, RabbitMQ e Redis não cabem em uma hospedagem gratuita. Por isso a pasta [demo/](demo) traz **o mesmo produto
em um único app Next.js**, com Supabase e pagamentos em modo teste, para experimentar sem instalar nada.

| | Projeto principal | Demo |
|---|---|---|
| **Onde** | `backend/` e `frontend/` | [`demo/`](demo) |
| **Objetivo** | Mostrar a arquitetura de microsserviços | Mostrar o produto funcionando |
| **Backend** | 5 serviços .NET e gateway | API do Next.js e funções SQL |
| **Pedido** | Saga com mensagens no RabbitMQ | Transação única no PostgreSQL |
| **Tempo real** | SignalR | Supabase Realtime |
| **Isolamento entre empresas** | Filtro no EF Core e RLS | RLS |

A demo **não executa os microsserviços**: ela é uma implementação separada, com as mesmas telas e regras de negócio. Como rodar e
publicar está no [README da demo](demo/README.md).

## Telas

<details>
<summary><b>Ver as 14 telas do backoffice</b></summary>
<br>

<table>
  <tr>
    <td width="50%" align="center"><b>1. Login</b><br><img width="1855" height="926" alt="Captura de tela de 2026-12-27 03-35-47" src="https://github.com/user-attachments/assets/0939e99c-e8f0-46f1-87e4-737fa78674ba" />
      <img width="1855" height="926" alt="Captura de tela de 2026-12-27 03-37-54" src="https://github.com/user-attachments/assets/ffd53173-5431-4844-8ac6-f40e5f6c2923" />
</td>
    <td width="50%" align="center"><b>2. Cadastro da empresa</b><br>
    <img width="1855" height="926" alt="Captura de tela de 2026-12-27 03-38-19" src="https://github.com/user-attachments/assets/170dcbc4-2616-4e66-b8bd-4bc0a9e605d7" />
    <img width="1855" height="926" alt="Captura de tela de 2026-12-27 03-38-58" src="https://github.com/user-attachments/assets/fb2cac57-2429-4371-bfcc-84999808eb3b" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center"><b>3. Painel</b><br>
    <img width="1855" height="926" alt="Captura de tela de 2026-12-27 03-40-21" src="https://github.com/user-attachments/assets/eaac9263-e452-4e26-a226-eeda5d7ce044" />
    <img width="1855" height="926" alt="Captura de tela de 2026-12-27 03-40-44" src="https://github.com/user-attachments/assets/69569a2d-3f92-4710-9f5c-b5f4d43e9237" />
    </td>
    <td width="50%" align="center"><b>4. Linguagem, Tema escuro e Logout</b><br>
      <img width="341" height="85" alt="Captura de tela de 2026-12-27 04-01-47" src="https://github.com/user-attachments/assets/1ee09003-055b-4fa0-96a3-71d60023ed9a" />
      <img width="313" height="83" alt="Captura de tela de 2026-12-27 03-41-27" src="https://github.com/user-attachments/assets/7b35de58-776b-4bae-90cb-977b54a86ba5" />
      <img width="341" height="93" alt="Captura de tela de 2026-12-27 04-00-53" src="https://github.com/user-attachments/assets/da9b5c63-2080-463f-b2ad-b3b3178264eb" />
</td>
  </tr>
  <tr>
    <td width="50%" align="center"><b>5. Catálogo</b><br>
    <img width="1851" height="915" alt="Captura de tela de 2026-12-27 03-43-05" src="https://github.com/user-attachments/assets/589dd514-8cb5-4bed-8ab0-247e07617abb" />
      <img width="1851" height="915" alt="Captura de tela de 2026-12-27 03-59-42" src="https://github.com/user-attachments/assets/f050f667-2c6e-4eda-b8ad-433a980c28e6" />
<img width="1851" height="915" alt="Captura de tela de 2026-12-27 03-59-54" src="https://github.com/user-attachments/assets/f6ff1944-b348-4266-a541-bda8d6d22501" />
    </td>
    <td width="50%" align="center"><b>6. Cadastro/Edição de produto</b><br><img width="1851" height="915" alt="Captura de tela de 2026-12-27 03-43-36" src="https://github.com/user-attachments/assets/18af9df4-2e15-4f73-ae89-f322aa99133c" />
  <img width="1851" height="915" alt="Captura de tela de 2026-12-27 03-43-56" src="https://github.com/user-attachments/assets/02af3139-569c-45d8-aa32-5721b0e253af" />
      <img width="1851" height="915" alt="Captura de tela de 2026-12-27 03-58-16" src="https://github.com/user-attachments/assets/519c8d73-ee73-4cf5-9c09-f3996766d758" />
<img width="1851" height="915" alt="Captura de tela de 2026-12-27 03-58-47" src="https://github.com/user-attachments/assets/4329ab48-6751-4b10-8323-fa7a70a1afa8" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center"><b>7. Bloqueio com motivo</b><br>
    <img width="1851" height="915" alt="Captura de tela de 2026-12-27 03-44-41" src="https://github.com/user-attachments/assets/5dcff6bf-dd0b-4d24-9b00-646392656c04" />
    <img width="1851" height="915" alt="Captura de tela de 2026-12-27 03-44-54" src="https://github.com/user-attachments/assets/56f79c5a-fc66-46fc-8729-b70bae6dacd8" />
    </td>
    <td width="50%" align="center"><b>8. Histórico de status</b><br>
      <img width="1851" height="915" alt="Captura de tela de 2026-12-27 03-46-19" src="https://github.com/user-attachments/assets/ce8a35b7-c15e-4faa-b010-55a3b02d8e8e" />
      <img width="1851" height="915" alt="Captura de tela de 2026-12-27 03-45-31" src="https://github.com/user-attachments/assets/23194809-79cc-4473-ab92-c4d28ae030ef" />
</td>
  </tr>
  <tr>
    <td width="50%" align="center"><b>9. Estoque</b><br>
    <img width="1851" height="915" alt="image" src="https://github.com/user-attachments/assets/2fbef10a-ec9c-45e2-a350-92072c985526" />
    </td>
    <td width="50%" align="center"><b>10. Saldo e movimentações</b><br>
<img width="1851" height="915" alt="Captura de tela de 2026-12-27 03-49-17" src="https://github.com/user-attachments/assets/31ebfc71-ddf3-449c-af06-000403714082" />
      <img width="1851" height="915" alt="Captura de tela de 2026-12-27 03-48-59" src="https://github.com/user-attachments/assets/1e57dec5-2091-4797-b7b9-9c4ee59608ad" />
<img width="1851" height="915" alt="Captura de tela de 2026-12-27 03-48-37" src="https://github.com/user-attachments/assets/5a1941e1-724e-4dc6-8e04-5a267be1a3d1" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center"><b>11. Novo pedido</b><br><img width="1851" height="915" alt="Captura de tela de 2026-12-27 03-50-04" src="https://github.com/user-attachments/assets/db57ca14-c1cc-41aa-ad5f-cf9e732b7c8e" />
      <img width="1851" height="915" alt="Captura de tela de 2026-12-27 03-51-44" src="https://github.com/user-attachments/assets/38fea830-5e0a-48b2-80c2-b582e0ccf6ad" />
    </td>
    <td width="50%" align="center"><b>12. Pedido e linha do tempo</b><br><img width="1851" height="915" alt="Captura de tela de 2026-12-27 03-52-19" src="https://github.com/user-attachments/assets/c16a911e-5856-4539-9aea-00e46af4a13a" />
      <img width="1851" height="915" alt="Captura de tela de 2026-12-27 03-54-08" src="https://github.com/user-attachments/assets/9639f692-0144-4d27-b65d-b3bee25c8f42" /></td>
  </tr>
  <tr>
    <td width="50%" align="center"><b>13. Usuários</b><br>
    <img width="1851" height="915" alt="Captura de tela de 2026-12-27 03-55-28" src="https://github.com/user-attachments/assets/e79a1b03-1706-4b36-99b8-c6a7733c3988" />
<img width="1851" height="915" alt="Captura de tela de 2026-12-27 03-55-42" src="https://github.com/user-attachments/assets/aa187488-01c3-4102-95fb-3cc4b4252aeb" />
    </td>
    <td width="50%" align="center"><b>14. Pagamentos</b><br>
      <img width="1851" height="915" alt="Captura de tela de 2026-12-27 03-56-08" src="https://github.com/user-attachments/assets/0cd9ad1c-a6a5-4032-b517-8d8c8af589a5" />
    </td>
  </tr>
</table>

<img src="docs/demo.gif" alt="Demonstração do BuyNest: da entrada ao pedido confirmado" width="880">

</details>

## Sumário

1. [O que o sistema faz](#1-o-que-o-sistema-faz)
2. [Arquitetura](#2-arquitetura)
3. [Decisões e o que elas custam](#3-decisões-e-o-que-elas-custam)
4. [O que levar para outro projeto](#4-o-que-levar-para-outro-projeto)
5. [Como rodar](#5-como-rodar)
6. [Configuração](#6-configuração)
7. [Pagamentos](#7-pagamentos)
8. [Testes](#8-testes)
9. [Estrutura do repositório](#9-estrutura-do-repositório)
10. [Limites conhecidos](#10-limites-conhecidos)

---

## 1. O que o sistema faz

| Área | O que entrega |
|---|---|
| **Empresas** | Quem cadastra a empresa vira administrador. Uma empresa nunca vê os dados de outra |
| **Catálogo** | SKU único por empresa, bloqueio com motivo, histórico de status e primeira página em cache |
| **Estoque** | Saldo, reservas e movimentações que nunca são alteradas, com alerta de estoque mínimo |
| **Pedidos** | Resposta imediata (`202 Accepted`) e linha do tempo ao vivo de cada passo |
| **Pagamentos** | Cartão e Pix, com Stripe em modo teste ou provedor simulado |
| **Backoffice** | Painel com indicadores, tema claro e escuro, português e inglês, aviso ao sair sem salvar |

---

## 2. Arquitetura

```mermaid
flowchart TB
    web["Backoffice<br/>React 19"]
    gw["API Gateway<br/>Ocelot :5000"]

    subgraph servicos["Microsserviços .NET 10"]
        direction LR
        identity["Identity<br/>:5001"]
        catalog["Catalog<br/>:5002"]
        inventory["Inventory<br/>:5003"]
        ordering["Ordering + saga<br/>:5004"]
        payment["Payment<br/>:5005"]
    end

    mq{{"RabbitMQ"}}
    pg[("PostgreSQL<br/>um banco por serviço")]
    redis[("Redis")]
    stripe["Stripe ou simulador"]

    web -->|"HTTP e WebSocket"| gw
    gw --> servicos
    ordering -->|"HTTP: preço oficial"| catalog
    catalog <-.-> mq
    inventory <-.-> mq
    ordering <-.-> mq
    payment <-.-> mq
    servicos --> pg
    catalog -->|"cache"| redis
    ordering -->|"backplane do SignalR"| redis
    payment -->|"HTTP + Polly"| stripe
```

Linha cheia é chamada direta; linha tracejada é mensagem.

<details>
<summary>Ver o diagrama detalhado</summary>
<br>
<div align="center"><img src="docs/design-system.png" alt="Diagrama detalhado da arquitetura do BuyNest" width="700"></div>
</details>

Pense em uma praça de alimentação: o **gateway** é a entrada única, cada **serviço** é um restaurante com a própria
cozinha e a própria despensa, e o **RabbitMQ** é o painel de senhas. Quem pede não fica parado no balcão.

Uma fronteira está bem desenhada quando cada informação tem **um dono só**:

| Serviço | Porta | O que só ele sabe | Estilo | Por que esse estilo |
|---|---|---|---|---|
| **Identity** | 5001 | Senhas (em hash) e emissão do token | Minimal API | É quase só gravação e leitura |
| **Catalog** | 5002 | O preço oficial | DDD em camadas + CQRS | Tem as regras mais ricas, e ler é diferente de escrever |
| **Inventory** | 5003 | Quantas unidades estão livres | Hexagonal | O mesmo caso de uso chega por tela e por fila |
| **Ordering** | 5004 | Em que etapa cada pedido está | Camadas leves + saga | O difícil é coordenar os outros |
| **Payment** | 5005 | O que o provedor respondeu | Vertical Slice | Cada funcionalidade tem um gatilho diferente |

O navegador só conhece o **gateway** (Ocelot, porta 5000), que cuida de rotas, limite de requisições, circuit breaker e
WebSocket. Três regras valem para o sistema inteiro:

1. Ninguém entra sem passar pelo gateway.
2. Nenhum serviço lê o banco de outro.
3. Só existe uma chamada HTTP entre serviços: o Ordering pergunta o preço ao Catalog. O resto são mensagens.

### Fluxo de um pedido

```mermaid
sequenceDiagram
    autonumber
    actor U as Backoffice
    participant O as Ordering
    participant S as Saga
    participant I as Inventory
    participant P as Payment

    U->>O: POST /api/orders
    Note over O: busca o preço oficial no Catalog
    O-->>U: 202 Accepted (Pendente)
    O-)S: OrderSubmitted
    S-)I: ReserveStock

    alt Falta estoque
        I-)S: StockReservationFailed
        S-)O: OrderCancelled
    else Estoque reservado
        I-)S: StockReserved
        S-)P: RequestPayment
        Note over P: cobra no provedor
        alt Pagamento aprovado
            P-)S: PaymentApproved
            S-)I: ConfirmStock
            S-)O: OrderConfirmed
        else Pagamento recusado
            P-)S: PaymentRejected
            S-)I: ReleaseStock (compensação)
            S-)O: OrderCancelled
        end
    end

    O-)U: SignalR atualiza a tela a cada passo
```

A saga roda dentro do Ordering e guarda uma linha por pedido. Estes são os estados possíveis:

```mermaid
stateDiagram-v2
    direction LR
    state "Reservando estoque" as ReservingStock
    state "Aguardando pagamento" as AwaitingPayment
    state "Concluído" as Completed
    state "Cancelado" as Cancelled

    [*] --> ReservingStock: pedido criado
    ReservingStock --> AwaitingPayment: estoque reservado
    ReservingStock --> Cancelled: sem estoque ou 5 min sem resposta
    AwaitingPayment --> Completed: pagamento aprovado
    AwaitingPayment --> Cancelled: pagamento recusado
    Completed --> [*]
    Cancelled --> [*]
```

Se faltar estoque ou o pagamento for recusado, a saga **compensa**: devolve a reserva e cancela o pedido. Se o Inventory
não responder em 5 minutos, o pedido também é cancelado, e uma reserva que chegue atrasada é devolvida.

`POST /api/orders` aceita o cabeçalho **`Idempotency-Key`**: repetir a chamada com a mesma chave devolve o mesmo pedido;
a mesma chave com outro carrinho recebe `409`.

Dois detalhes da ordem dos passos: o estoque vem **antes** da cobrança porque devolver uma reserva é fácil, e devolver
dinheiro já é outra operação. A cobrança é o ponto sem volta: antes dela a saga desfaz, depois dela insiste.

### Como uma mensagem não se perde

Gravar no banco e publicar na fila são duas operações: se o serviço cair entre elas, o pedido existiria sem ninguém
saber. Com a **Outbox**, a mensagem é gravada na mesma transação do dado e enviada depois. Com a **Inbox**, quem recebe
anota o que já processou e ignora repetições.

```mermaid
flowchart LR
    subgraph origem["Quem publica"]
        direction TB
        uc["Caso de uso"] --> tx[("Uma transação:<br/>dado + Outbox")]
        tx --> env["Envio em segundo plano"]
    end
    env --> mq{{"RabbitMQ"}}
    subgraph destino["Quem consome"]
        direction TB
        inbox{"Já está<br/>na Inbox?"}
        inbox -->|"sim"| skip["Ignora"]
        inbox -->|"não"| tx2[("Uma transação:<br/>efeito + Inbox")]
    end
    mq --> inbox
```

Se o consumo falhar, há mais três tentativas (0,2 s, 1 s e 3 s) antes de a mensagem ir para a fila de erro.

### Isolamento entre empresas

O identificador da empresa vem do **token**, nunca do corpo da requisição, e passa por duas barreiras:

```mermaid
flowchart LR
    req["Requisição<br/>com JWT"] --> ctx["Empresa lida<br/>do token"]
    ctx --> ef["1. Filtro global<br/>do EF Core"]
    ef --> rls["2. Row-Level Security<br/>do PostgreSQL"]
    rls --> rows[("Só as linhas<br/>da empresa")]
```

A segunda barreira vale até para SQL escrito à mão que esqueça o filtro. Ela protege as tabelas de Catalog, Inventory,
Ordering e Payment. Consumidores de fila e tarefas agendadas não têm token e enxergam todas as empresas, por isso exigem
cuidado extra no código.

### Sessão e segurança

- O **token de acesso** (RS256, 15 min) fica só na memória do navegador. O **refresh token** (7 dias) vai em cookie
  `httpOnly`, é trocado a cada uso, e reapresentar um antigo encerra a sessão inteira.
- Só o Identity tem a chave **privada**. Os outros serviços conferem o token com a pública e não conseguem emitir um.
- O login tem limite próprio no gateway: 10 tentativas por minuto por IP.

### Stack

| Camada | Tecnologias |
|---|---|
| Backend | .NET 10 · ASP.NET Core · EF Core + PostgreSQL · MediatR · FluentValidation · MassTransit + RabbitMQ · Redis · SignalR · Ocelot · Polly · OpenTelemetry · Stripe |
| Frontend | React 19 · TypeScript · Vite · Ant Design · React Query · Formik + Yup · RxJS · SignalR · i18next |
| Qualidade | xUnit · MassTransit Test Harness · Testcontainers · Vitest + Testing Library · Playwright · ESLint |
| Infra | Docker · Docker Compose |

---

## 3. Decisões e o que elas custam

Não existe arquitetura melhor, existe a melhor para o contexto. Estas são as doze decisões que mais pesam no projeto.

| # | Decisão | Problema que resolve | O que custa |
|---|---|---|---|
| 1 | Um estilo por serviço | Evita excesso no simples e falta no complexo | Mais padrões para o time aprender |
| 2 | Um banco por serviço, um só motor | Autonomia sem multiplicar a operação | Sem `JOIN` entre serviços |
| 3 | Gateway único | O frontend não conhece a topologia | Mais um salto e um ponto crítico |
| 4 | HTTP só para o preço | O preço nunca vem do navegador | O Ordering depende do Catalog no ar |
| 5 | Saga orquestrada | Consistência sem transação distribuída | Estados intermediários visíveis |
| 6 | Outbox e Inbox | Evento não se perde nem se repete | Três tabelas a mais por banco |
| 7 | Concorrência otimista | A última unidade não é vendida duas vezes | Quem perde a corrida tenta de novo |
| 8 | Tenant no JWT + filtro global + Row-Level Security | Uma empresa não vê dados de outra | Cuidado extra onde não há token |
| 9 | Cache só da primeira página | A tela mais aberta responde rápido | Invalidar a cada escrita |
| 10 | Provedor de pagamento por Strategy | Desenvolver sem conta no Stripe | Manter um simulador fiel |
| 11 | Webhook mais reconciliação | Pix e 3D Secure terminam fora da requisição | Dois caminhos que podem competir |
| 12 | SignalR para avisar, HTTP para confirmar | Tela viva sem confiar só na entrega do aviso | Uma busca a mais no fim do pedido |

A escolha mais cara foi dividir em microsserviços, e parte do motivo é **didática**: mostrar cinco estilos funcionando
juntos. Em um produto novo, com time pequeno, os mesmos módulos em um monólito seriam um começo mais barato.

---

## 4. O que levar para outro projeto

Copiar as doze decisões seria um erro: cada uma só se paga quando o problema dela existe.

| Se o seu sistema é | Comece com | Leve daqui | Deixe de fora |
|---|---|---|---|
| Cadastro interno | Monólito, Minimal API | Formato único de erro, paginação, validação nos dois lados | Filas, saga, gateway |
| SaaS B2B | Monólito modular | Tenant no token, filtro global, papéis, histórico | Microsserviços no início |
| Loja virtual | Monólito modular com fila | Reserva de estoque, saga, webhook, reconciliação | Cinco bancos no primeiro dia |
| Integração com parceiros | Vertical Slice | Outbox, Inbox, assinatura, simulador que falha | DDD rico |

**HTTP ou mensagem?** Uma pergunta decide: *preciso da resposta para continuar?* Se sim, HTTP. Se não, mensagem.

---

## 5. Como rodar

**Pré-requisitos:** Docker com Compose v2+. Para rodar fora do Docker: .NET SDK 10 e Node.js 20+.
As portas `5432`, `5672`, `15672`, `6379`, `5000` e `3000` precisam estar livres.

### Opção A: tudo no Docker

```bash
git clone https://github.com/gui-silva-github/buynest-microservices.git
cd buynest-microservices
./scripts/generate-jwt-keys.sh                    # só na primeira vez: cria o .env com as suas chaves do JWT
docker compose --profile frontend up -d --build   # backend + backoffice (sem o --profile, só o backend)
```

| O quê | URL |
|---|---|
| Backoffice | http://localhost:3000 (só com `--profile frontend`) |
| API Gateway | http://localhost:5000 |
| RabbitMQ Management | http://localhost:15672 (guest/guest) |

Não há usuário pré-cadastrado: na tela de login, clique em **Cadastre sua empresa**.

```bash
docker compose logs -f ordering-api   # logs de um serviço
docker compose down                   # para tudo (-v também apaga os dados do Postgres)
```

### Opção B: infraestrutura no Docker e serviços locais (debug)

```bash
docker compose -f docker-compose.infra.yml up -d    # Postgres, RabbitMQ, Redis

# backend: um terminal por serviço (ou "Multiple startup projects" no Visual Studio/Rider)
# em cada terminal, na raiz, carregue as chaves do JWT (geradas por ./scripts/generate-jwt-keys.sh)
export Jwt__PublicKey="$(grep '^JWT_PUBLIC_KEY=' .env | cut -d= -f2-)"
export Jwt__PrivateKey="$(grep '^JWT_PRIVATE_KEY=' .env | cut -d= -f2-)"   # só o Identity precisa
cd backend
dotnet run --project src/Services/Identity/Buynest.Identity.Api     # :5001
dotnet run --project src/Services/Catalog/Buynest.Catalog.Api       # :5002
dotnet run --project src/Services/Inventory/Buynest.Inventory.Api   # :5003
dotnet run --project src/Services/Ordering/Buynest.Ordering.Api     # :5004
dotnet run --project src/Services/Payment/Buynest.Payment.Api       # :5005
dotnet run --project src/Gateway/Buynest.Gateway                    # :5000

# frontend
cd frontend && npm install && npm run dev                           # :5173
```

Cada API expõe **Swagger** em `http://localhost:500X/swagger`.

### Acompanhando o que acontece

- **Tela do pedido**: a linha do tempo mostra cada passo da saga assim que ele acontece.
- **Logs**: `docker compose logs -f ordering-api inventory-api payment-api`
- **Mensagens**: RabbitMQ Management → aba *Queues*.
- **Saúde**: cada serviço responde `/health` (com o banco e a mensageria) e `/health/live` (só o processo). O Redis fica
  de fora: sem ele, o sistema continua funcionando, só que sem cache.
- **Traces** de um pedido por todos os serviços, em http://localhost:16686:
  ```bash
  OTEL_EXPORTER_OTLP_ENDPOINT=http://jaeger:4317 docker compose --profile observability up -d
  ```

### Banco de dados

Cada serviço aplica as próprias **migrations** ao subir. Um banco criado por uma versão anterior (`EnsureCreated`) é
adotado: a primeira migration é marcada como aplicada e só as seguintes rodam. Para criar outra:

```bash
cd backend && dotnet tool restore
dotnet ef migrations add NomeDaMudanca --project src/Services/Payment/Buynest.Payment.Api -o Persistence/Migrations
```

---

## 6. Configuração

Variáveis do `.env` na raiz (lido pelo Docker Compose; veja `.env.example`). Com `dotnet run`, use
`dotnet user-secrets` com as chaves equivalentes.

| Variável | Chave .NET | Padrão | Descrição |
|---|---|---|---|
| `JWT_PRIVATE_KEY` | `Jwt:PrivateKey` | vazio | **Obrigatória.** Chave RSA que assina o JWT (só o Identity recebe). Gere o par com `./scripts/generate-jwt-keys.sh` |
| `JWT_PUBLIC_KEY` | `Jwt:PublicKey` | vazio | **Obrigatória.** Chave que confere o JWT, em todos os serviços |
| `SESSION_SECURE_COOKIE` | `Session:SecureCookie` | `false` | `true` quando o acesso for por https |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | igual | vazio | Para onde enviar os traces; vazio desliga |
| `PAYMENT_PROVIDER` | `PaymentGateway:Provider` | `Fake` | `Fake` (simulador) ou `Stripe` |
| `STRIPE_SECRET_KEY` | `Stripe:SecretKey` | vazio | Secret key do Stripe em modo teste (`sk_test_...`) |
| `STRIPE_PUBLISHABLE_KEY` | `Stripe:PublishableKey` | vazio | Opcional: chave pública (`pk_test_...`) entregue ao front |
| `STRIPE_ALLOW_LIVE_MODE` | `Stripe:AllowLiveMode` | `false` | Precisa ser `true` para aceitar chave `sk_live_` (cobrança real) |
| `STRIPE_WEBHOOK_SECRET` | `Stripe:WebhookSecret` | vazio | Segredo de assinatura dos webhooks (`whsec_...`) |

No frontend, `frontend/.env` define `VITE_GATEWAY_URL` (padrão `http://localhost:5000`), usado pelo proxy do Vite.

> ⚠️ Segredos ficam no `.env` (fora do Git) ou em `user-secrets`. Nunca coloque chaves em `appsettings.json`.

---

## 7. Pagamentos

O provedor é escolhido por configuração (`PaymentGateway:Provider`):

| Provedor | Uso | Comportamento |
|---|---|---|
| `Fake` (padrão) | desenvolvimento offline | falha 25% das chamadas (exercita o Polly), recusa valores acima de R$ 5.000 e cartões "Declined" |
| `Stripe` | integração real em **modo teste** | cria um **PaymentIntent** e recebe o resultado por **webhook assinado** |

Cartão costuma ter resposta na hora. Pix e 3D Secure dependem do cliente, então o pagamento fica **pendente** e dois
caminhos podem concluí-lo:

```mermaid
flowchart TD
    rp["RequestPayment"] --> charge["Cobra no provedor"]
    charge -->|"aprovado"| ok["PaymentApproved"]
    charge -->|"recusado"| no["PaymentRejected"]
    charge -->|"Pix ou 3D Secure"| pend["Pendente"]
    pend --> wh["Webhook assinado<br/>do Stripe"]
    pend --> rec["Reconciliação<br/>a cada 30 s"]
    wh --> dec{"Resultado"}
    rec --> dec
    dec -->|"pago"| ok
    dec -->|"recusado ou 30 min sem pagar"| no
```

Se os dois chegarem juntos, a concorrência otimista deixa só um gravar.

Garantias:

- O número do cartão **nunca** passa pelo backend: o frontend envia só um `PaymentMethod` (`pm_...`).
- Cada cobrança usa uma **IdempotencyKey**: um retry nunca cobra duas vezes.
- Os webhooks validam a **assinatura** (`Stripe-Signature`) e são **idempotentes** (cada evento é processado uma vez).

### Habilitando o Stripe

1. Crie uma conta em https://dashboard.stripe.com, ative o **Test mode** e copie a *Secret key* (`sk_test_...`).
2. Suba com o encaminhador de webhooks:
   ```bash
   # no .env: PAYMENT_PROVIDER=Stripe e STRIPE_SECRET_KEY=sk_test_...
   docker compose --profile stripe up -d --build
   docker compose logs stripe-cli    # copie o "whsec_..." para STRIPE_WEBHOOK_SECRET no .env
   docker compose up -d payment-api  # recria o Payment com o segredo do webhook
   ```
3. Crie um pedido no **cartão**. Com a chave publicável, o formulário é o do Stripe (use `4242 4242 4242 4242`); sem ela, a
   tela oferece os cartões de teste (aprovado, recusado, saldo insuficiente ou expirado), como no modo `Fake`.

O `stripe-cli` encaminha os eventos para `gateway:8080/api/payments/webhooks/stripe`.

---

## 8. Testes

| Camada | O que cobre | Ferramentas |
|---|---|---|
| Unidade (backend) | Domínio, saga e regras de arquitetura | xUnit, MassTransit Test Harness |
| Integração | Comportamento com um PostgreSQL de verdade | Testcontainers |
| Componente (frontend) | Componentes, sessão e utilitários | Vitest, Testing Library |
| Ponta a ponta | O sistema pelo navegador | Playwright |

O [CI](.github/workflows) roda build, lint e testes do backend e do frontend e o build das imagens Docker a cada push na
`main` e a cada PR. O Playwright fica de fora e é executado localmente. A [demo](demo/README.md#testes) tem testes e workflow
próprios, que só rodam quando ela muda.

```bash
cd backend  && dotnet test Buynest.slnx    # unidade (domínio, saga, arquitetura) e integração (requer o Docker)
cd frontend && npm test                    # unitários e de componente (Vitest)
cd frontend && npm run e2e                 # Playwright (requer o backend no ar; na 1ª vez: npx playwright install chromium)
cd frontend && npm run i18n:check          # mesmas chaves em pt-BR e en-US
cd frontend && npm run lint && npm run typecheck
```

Só os de unidade: `dotnet test tests/Buynest.UnitTests`. O e2e cadastra uma empresa nova a cada execução; para rodá-lo
contra o backoffice do Docker, defina `E2E_BASE_URL=http://localhost:3000`.

---

## 9. Estrutura do repositório

```
buynest-microservices/
├─ backend/
│  ├─ Buynest.slnx
│  ├─ Directory.Build.props        # configuração comum a todos os projetos
│  ├─ Directory.Packages.props     # versões centralizadas dos pacotes
│  ├─ Dockerfile                   # genérico (ARG PROJECT / ASSEMBLY)
│  ├─ src/
│  │  ├─ BuildingBlocks/           # SharedKernel, Contracts (eventos) e BuildingBlocks (JWT, erros, mensageria)
│  │  ├─ Gateway/Buynest.Gateway
│  │  └─ Services/                 # Identity, Catalog, Inventory, Ordering, Payment
│  └─ tests/                      # Buynest.UnitTests e Buynest.IntegrationTests (Testcontainers)
├─ frontend/
│  ├─ src/{api,auth,components,contexts,hooks,i18n,pages,realtime,routes,types,utils}
│  ├─ e2e/
│  └─ Dockerfile + nginx.conf
├─ demo/                           # versão em Next.js + Supabase, publicada na Vercel
├─ docs/                           # GIF de demonstração e diagrama detalhado
├─ scripts/                        # geração das chaves do JWT
├─ .github/workflows/              # CI
├─ docker-compose.yml              # sistema completo
└─ docker-compose.infra.yml        # apenas Postgres, RabbitMQ e Redis
```

---

## 10. Limites conhecidos

- O fluxo com o Stripe real e mais de uma cópia do Ordering ainda não foram exercitados.
- O Compose publica as portas do PostgreSQL, do RabbitMQ e do Redis com senhas padrão. É prático na máquina local; em um
  servidor, só o gateway e o frontend devem ser públicos, e o banco precisa de um usuário próprio.
- **Licenças:** o projeto usa o MassTransit 8 e o MediatR 12, que são abertos. As versões seguintes (9 e 13) mudaram de
  modelo: confira as condições antes de atualizar.

---

<div align="center">

_Histórico da v.1, desenvolvida em repositório privado_

<img width="1000" height="200" alt="Captura de tela de 2026-12-27 04-34-50" src="https://github.com/user-attachments/assets/9b43c77f-c360-4044-adc2-8c58e4b95018" />
<img width="1000" height="200" alt="Captura de tela de 2026-12-27 04-36-09" src="https://github.com/user-attachments/assets/20f054d1-26ab-489c-ab2b-21bb6be112bd" />
<img width="1000" height="200" alt="Captura de tela de 2026-12-27 04-36-43" src="https://github.com/user-attachments/assets/cf4d7cb0-7b60-4dbb-bc02-33ec8606b3c3" />

Feito por [Guilherme Silva](https://github.com/gui-silva-github)

</div>
