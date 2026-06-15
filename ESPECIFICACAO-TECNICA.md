# Especificação Técnica — CaseCellShop Backend

> **Documento de especificação apenas.** Este arquivo define o que deve ser implementado. Nenhum código de produção está incluído aqui.

| Campo | Valor |
|---|---|
| **Projeto** | CaseCellShop — Mini-serviço de catálogo e checkout assíncrono |
| **Nível** | Sênior Backend |
| **Stack preferencial** | Node.js 20+ · TypeScript 5+ · Fastify 5 |
| **Versão do spec** | 1.0.0 |
| **Data** | 2026-06-14 |

---

## Sumário

1. [Visão geral e objetivo](#1-visão-geral-e-objetivo)
2. [Escopo e simplificações](#2-escopo-e-simplificações)
3. [Critérios de aceite (rastreabilidade)](#3-critérios-de-aceite-rastreabilidade)
4. [Arquitetura de alto nível](#4-arquitetura-de-alto-nível)
5. [Stack tecnológica e dependências](#5-stack-tecnológica-e-dependências)
6. [Estrutura de pastas do repositório](#6-estrutura-de-pastas-do-repositório)
7. [Modelo de domínio e dados](#7-modelo-de-domínio-e-dados)
8. [Contrato da API (OpenAPI)](#8-contrato-da-api-openapi)
9. [Regras de negócio](#9-regras-de-negócio)
10. [Cache de catálogo](#10-cache-de-catálogo)
11. [Checkout assíncrono e fila](#11-checkout-assíncrono-e-fila)
12. [Concorrência e consistência de estoque](#12-concorrência-e-consistência-de-estoque)
13. [Idempotência](#13-idempotência)
14. [Worker simulado (integração ERP)](#14-worker-simulado-integração-erp)
15. [Observabilidade](#15-observabilidade)
16. [Configuração e variáveis de ambiente](#16-configuração-e-variáveis-de-ambiente)
17. [Docker Compose (opcional, recomendado)](#17-docker-compose-opcional-recomendado)
18. [Estratégia de testes automatizados](#18-estratégia-de-testes-automatizados)
19. [Documentação de entrega (README e PROMPTS.md)](#19-documentação-de-entrega-readme-e-promptsmd)
20. [Plano de implementação passo a passo](#20-plano-de-implementação-passo-a-passo)
21. [Trade-offs, limitações e decisões arquiteturais](#21-trade-offs-limitações-e-decisões-arquiteturais)
22. [Checklist final de entrega](#22-checklist-final-de-entrega)

---

## 1. Visão geral e objetivo

### 1.1 Problema

A CaseCellShop precisa de um serviço backend mínimo que:

- Exponha o **catálogo de produtos** com **cache** para reduzir latência e carga no repositório.
- Inicie um **checkout assíncrono** que responda imediatamente com identificador do pedido.
- Permita **consultar o status** do processamento do pedido.
- Demonstre competências sênior em **cache**, **observabilidade**, **consistência sob concorrência** e **processamento assíncrono**.

### 1.2 O que NÃO é objetivo

| Fora de escopo | Justificativa |
|---|---|
| Autenticação / autorização | Desafio focado em backend core, não em IAM |
| Pagamento real | Simulação de checkout; sem gateway |
| Deploy em produção | Entrega local executável |
| Front-end | Apenas API REST |
| Integração real com ERP | Worker simulado com estados e latência artificial |
| Conta real Datadog | Referência conceitual; métricas expostas localmente |

### 1.3 Entregáveis esperados

| Artefato | Obrigatório |
|---|---|
| Repositório GitHub público | Sim |
| Código executável localmente | Sim |
| `README.md` com decisões, trade-offs, instruções e exemplo Datadog | Sim |
| `PROMPTS.md` com prompts de IA utilizados | Sim |
| OpenAPI / contrato equivalente | Sim |
| Testes automatizados | Sim |
| Este documento (`ESPECIFICACAO-TECNICA.md`) | Sim (base do desenvolvimento) |

---

## 2. Escopo e simplificações

Todas as simplificações abaixo **devem ser documentadas no README** na seção "Simplificações do desafio técnico".

| Área | Simplificação adotada | Impacto aceito |
|---|---|---|
| Persistência | Dados em memória (produtos, pedidos, idempotência) | Perda de dados ao reiniciar o processo |
| Fila | Fila in-process com `EventEmitter` + fila em memória **ou** Redis local via Docker | Sem garantia de entrega após crash (se in-process) |
| ERP | Worker com `setTimeout` simulando latência e falhas aleatórias | Não reflete contrato real de ERP |
| Pagamento | Status `PAYMENT_PENDING` → `PROCESSING` sem gateway | Fluxo de estados apenas demonstrativo |
| Multi-tenant / usuários | Pedido anônimo identificado só por `orderId` | Sem isolamento por cliente |
| Catálogo | Seed fixo de 5–10 produtos na inicialização | Sem CRUD administrativo |

---

## 3. Critérios de aceite (rastreabilidade)

Cada item do desafio mapeado para seção deste spec e artefato de verificação.

### 3.1 Back-end — API, cache e contrato

| # | Critério | Seção | Como verificar |
|---|---|---|---|
| B1 | `GET /products` retorna produtos e usa cache com TTL | [§10](#10-cache-de-catálogo) | Teste de cache hit/miss + header `X-Cache` |
| B2 | `POST /checkout` retorna `202 Accepted` com `orderId` e `status` | [§8](#8-contrato-da-api-openapi), [§11](#11-checkout-assíncrono-e-fila) | Teste de integração + OpenAPI |
| B3 | `GET /orders/{orderId}/status` acompanha processamento | [§8](#8-contrato-da-api-openapi), [§11](#11-checkout-assíncrono-e-fila) | Teste de transição de estados |
| B4 | OpenAPI com schemas de sucesso e erro | [§8](#8-contrato-da-api-openapi) | `GET /docs` ou arquivo `openapi.yaml` |

### 3.2 Observabilidade

| # | Critério | Seção | Como verificar |
|---|---|---|---|
| O1 | Logs estruturados com `correlationId`/`requestId` e `orderId` | [§15.1](#151-logs-estruturados) | Inspecionar stdout JSON |
| O2 | Métricas: cache hit/miss, checkout, fila | [§15.2](#152-métricas) | `GET /metrics` (Prometheus) |
| O3 | Trace/span real ou stub justificado | [§15.3](#153-tracing-distribuído) | Spans no log ou OTLP local |
| O4 | README com dashboard/alerta/runbook Datadog | [§19.1](#191-readmemd) | Seção dedicada no README |

### 3.3 Concorrência, assíncrono e entrega

| # | Critério | Seção | Como verificar |
|---|---|---|---|
| C1 | Checkout evita overselling (estoque) | [§12](#12-concorrência-e-consistência-de-estoque) | Teste de concorrência paralelo |
| C2 | Idempotência para retries/duplo clique | [§13](#13-idempotência) | Teste com mesmo `Idempotency-Key` |
| C3 | Worker simulando envio ao ERP | [§14](#14-worker-simulado-integração-erp) | Logs + transição para `SENT_TO_ERP` |
| C4 | Testes: regra de negócio, cache, concorrência | [§18](#18-estratégia-de-testes-automatizados) | `npm test` verde |
| C5 | README: decisões, trade-offs, limitações, run, prompts IA | [§19](#19-documentação-de-entrega-readme-e-promptsmd) | Revisão manual |

---

## 4. Arquitetura de alto nível

### 4.1 Diagrama de componentes

```mermaid
flowchart TB
    subgraph Client
        HTTP[Cliente HTTP / curl / Postman]
    end

    subgraph API["API Layer (Fastify)"]
        MW_LOG[Middleware: correlationId + logging]
        MW_MET[Middleware: métricas HTTP]
        MW_TRACE[Middleware: tracing spans]
        R_PROD[GET /products]
        R_CHK[POST /checkout]
        R_STS[GET /orders/:id/status]
        R_MET[GET /metrics]
        R_DOC[GET /docs + /openapi.json]
    end

    subgraph App["Application Layer"]
        PS[ProductService]
        OS[OrderService]
        CS[CheckoutService]
    end

    subgraph Infra["Infrastructure Layer"]
        CACHE[(Cache TTL<br/>in-memory ou Redis)]
        REPO_P[(ProductRepository<br/>in-memory)]
        REPO_O[(OrderRepository<br/>in-memory)]
        REPO_IDEM[(IdempotencyStore<br/>in-memory)]
        QUEUE[(Job Queue<br/>in-process ou BullMQ+Redis)]
        WORKER[ErpWorker<br/>simulado]
    end

    HTTP --> MW_LOG --> MW_MET --> MW_TRACE
    MW_TRACE --> R_PROD & R_CHK & R_STS & R_MET & R_DOC

    R_PROD --> PS
    R_CHK --> CS
    R_STS --> OS

    PS --> CACHE
    PS --> REPO_P
    CS --> REPO_O
    CS --> REPO_P
    CS --> REPO_IDEM
    CS --> QUEUE
    OS --> REPO_O

    QUEUE --> WORKER
    WORKER --> REPO_O
```

### 4.2 Fluxo de requisição — GET /products

```mermaid
sequenceDiagram
    participant C as Cliente
    participant API as Fastify
    participant PS as ProductService
    participant Cache as Cache TTL
    participant Repo as ProductRepository

    C->>API: GET /products
    API->>API: Gerar/propagar correlationId
    API->>PS: listProducts()
    PS->>Cache: get("products:all")
    alt Cache HIT
        Cache-->>PS: produtos
        PS-->>API: produtos + cacheHit=true
    else Cache MISS
        Cache-->>PS: null
        PS->>Repo: findAll()
        Repo-->>PS: produtos
        PS->>Cache: set("products:all", TTL)
        PS-->>API: produtos + cacheHit=false
    end
    API->>API: metric: cache_hit ou cache_miss
    API-->>C: 200 + X-Cache: HIT|MISS
```

### 4.3 Fluxo de requisição — POST /checkout

```mermaid
sequenceDiagram
    participant C as Cliente
    participant API as Fastify
    participant CS as CheckoutService
    participant Idem as IdempotencyStore
    participant Repo as ProductRepository
    participant OR as OrderRepository
    participant Q as Queue
    participant W as ErpWorker

    C->>API: POST /checkout + Idempotency-Key
    API->>CS: startCheckout(payload, idempotencyKey)

    alt Idempotency Key já processada
        CS->>Idem: get(key)
        Idem-->>CS: resposta cacheada
        CS-->>API: 202 + mesmo orderId
    else Nova requisição
        CS->>Repo: reserveStock(items) [atômico]
        alt Estoque insuficiente
            Repo-->>CS: erro
            CS-->>API: 409 Conflict
        else Estoque reservado
            CS->>OR: createOrder(PENDING)
            CS->>Idem: save(key, response)
            CS->>Q: enqueue(processOrder, orderId)
            CS-->>API: 202 Accepted
        end
    end

    API-->>C: 202 + orderId + status

    Q->>W: processar job
    W->>OR: updateStatus(PROCESSING)
    W->>W: simular latência ERP
    W->>OR: updateStatus(SENT_TO_ERP | FAILED)
```

### 4.4 Princípios arquiteturais

| Princípio | Aplicação |
|---|---|
| **Separação de camadas** | Routes → Services → Repositories/Infra |
| **Fail fast na API** | Validação de schema na borda (Fastify JSON Schema) |
| **Observabilidade by design** | correlationId propagado em log, métrica e span |
| **Consistência forte no estoque** | Reserva atômica síncrona antes do 202 |
| **Processamento frágil isolado** | Falhas do ERP não revertem reserva; pedido vai para `FAILED` |
| **Idempotência na borda** | `Idempotency-Key` obrigatório no checkout |

---

## 5. Stack tecnológica e dependências

### 5.1 Runtime e linguagem

| Item | Versão mínima | Notas |
|---|---|---|
| Node.js | 20 LTS | `engines` no `package.json` |
| TypeScript | 6.x | Já configurado em `tsconfig.json` |
| npm | 10+ | Lockfile commitado |

### 5.2 Dependências de produção (a adicionar)

| Pacote | Finalidade |
|---|---|
| `fastify` | HTTP server (já instalado) |
| `@fastify/swagger` | Geração OpenAPI |
| `@fastify/swagger-ui` | UI em `/docs` |
| `pino` | Logs estruturados (já incluso no Fastify) |
| `prom-client` | Métricas Prometheus em `/metrics` |
| `@opentelemetry/api` | API de tracing |
| `@opentelemetry/sdk-node` | SDK de tracing |
| `@opentelemetry/auto-instrumentations-node` | Instrumentação automática HTTP |
| `uuid` ou `crypto.randomUUID` | Geração de IDs |
| `zod` (opcional) | Validação complementar se necessário |

### 5.3 Dependências de desenvolvimento (a adicionar)

| Pacote | Finalidade |
|---|---|
| `vitest` | Testes unitários e integração |
| `supertest` ou `light-my-request` | Testes HTTP (Fastify injeta nativamente) |
| `@types/node` | Já instalado |
| `tsx` | Dev runtime (já instalado) |

### 5.4 Dependências opcionais (Docker Compose)

| Pacote | Finalidade |
|---|---|
| `ioredis` | Cache e fila com Redis |
| `bullmq` | Fila robusta com retry e métricas de fila |

> **Decisão recomendada para o desafio:** começar com **in-memory** (menor friction) e documentar migração para Redis no README. Se usar Redis, incluir `docker-compose.yml`.

### 5.5 Scripts npm (a configurar)

```json
{
  "scripts": {
    "dev": "tsx watch src/server.ts",
    "build": "tsc",
    "start": "node dist/server.js",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:coverage": "vitest run --coverage",
    "lint": "tsc --noEmit"
  }
}
```

---

## 6. Estrutura de pastas do repositório

```
case-cellshop-backend/
├── docker-compose.yml          # Opcional: Redis
├── ESPECIFICACAO-TECNICA.md    # Este documento
├── PROMPTS.md                  # Prompts de IA usados na implementação
├── README.md                   # Documentação principal
├── openapi.yaml                # Export estático do contrato (gerado ou manual)
├── package.json
├── tsconfig.json
├── vitest.config.ts
├── src/
│   ├── server.ts               # Bootstrap: plugins, rotas, graceful shutdown
│   ├── app.ts                  # Factory do Fastify (testável)
│   ├── config/
│   │   └── env.ts              # Variáveis de ambiente tipadas
│   ├── domain/
│   │   ├── product.ts          # Tipos e enums de domínio
│   │   ├── order.ts
│   │   └── errors.ts           # Erros de negócio tipados
│   ├── routes/
│   │   ├── products.route.ts
│   │   ├── checkout.route.ts
│   │   ├── orders.route.ts
│   │   ├── health.route.ts
│   │   └── metrics.route.ts
│   ├── services/
│   │   ├── product.service.ts
│   │   ├── checkout.service.ts
│   │   └── order.service.ts
│   ├── repositories/
│   │   ├── product.repository.ts
│   │   ├── order.repository.ts
│   │   └── idempotency.repository.ts
│   ├── infrastructure/
│   │   ├── cache/
│   │   │   ├── cache.interface.ts
│   │   │   ├── memory.cache.ts
│   │   │   └── redis.cache.ts      # Opcional
│   │   ├── queue/
│   │   │   ├── queue.interface.ts
│   │   │   ├── in-memory.queue.ts
│   │   │   └── bullmq.queue.ts     # Opcional
│   │   └── seed/
│   │       └── products.seed.ts
│   ├── workers/
│   │   └── erp.worker.ts
│   ├── observability/
│   │   ├── logger.ts
│   │   ├── metrics.ts
│   │   ├── tracing.ts
│   │   └── correlation.middleware.ts
│   └── plugins/
│       ├── swagger.plugin.ts
│       └── error-handler.plugin.ts
└── tests/
    ├── unit/
    │   ├── product.service.test.ts
    │   ├── checkout.service.test.ts
    │   └── stock.concurrency.test.ts
    ├── integration/
    │   ├── products.api.test.ts
    │   ├── checkout.api.test.ts
    │   └── orders.api.test.ts
    └── helpers/
        ├── test-app.ts
        └── fixtures.ts
```

---

## 7. Modelo de domínio e dados

### 7.1 Entidade Product

```typescript
interface Product {
  id: string;           // UUID ou slug estável, ex: "case-iphone-15"
  name: string;
  description: string;
  priceCents: number;   // Inteiro para evitar float
  stock: number;        // Quantidade disponível (já descontando reservas)
  category: string;
  createdAt: string;    // ISO 8601
  updatedAt: string;
}
```

### 7.2 Entidade Order

```typescript
type OrderStatus =
  | "PENDING"        // Criado, aguardando worker
  | "PROCESSING"     // Worker iniciou envio ao ERP
  | "SENT_TO_ERP"    // Sucesso simulado
  | "FAILED";        // Falha simulada ou erro de negócio

interface OrderItem {
  productId: string;
  quantity: number;
  unitPriceCents: number;  // Snapshot no momento do checkout
}

interface Order {
  id: string;               // orderId (UUID)
  status: OrderStatus;
  items: OrderItem[];
  totalCents: number;
  idempotencyKey: string;
  correlationId: string;
  failureReason?: string;
  createdAt: string;
  updatedAt: string;
  sentToErpAt?: string;
}
```

### 7.3 Registro de idempotência

```typescript
interface IdempotencyRecord {
  key: string;
  orderId: string;
  status: OrderStatus;
  httpStatus: number;       // Sempre 202 para sucesso
  createdAt: string;
  expiresAt: string;          // TTL configurável (ex: 24h)
}
```

### 7.4 Seed inicial de produtos

Implementar `products.seed.ts` com **mínimo 5 produtos**, exemplo:

| id | name | priceCents | stock |
|---|---|---|---|
| `case-iphone-15` | Capinha iPhone 15 | 4990 | 100 |
| `case-iphone-14` | Capinha iPhone 14 | 4590 | 80 |
| `case-samsung-s24` | Capinha Galaxy S24 | 4790 | 60 |
| `pelicula-iphone-15` | Película iPhone 15 | 2990 | 200 |
| `carregador-usb-c` | Carregador USB-C 20W | 7990 | 50 |

> Estoque baixo em pelo menos 1 produto (ex: 3 unidades) para facilitar teste de concorrência.

### 7.5 Máquina de estados do pedido

```mermaid
stateDiagram-v2
    [*] --> PENDING: POST /checkout (202)
    PENDING --> PROCESSING: Worker inicia
    PROCESSING --> SENT_TO_ERP: ERP simulado OK
    PROCESSING --> FAILED: ERP simulado falha / timeout
    PENDING --> FAILED: Erro interno raro
```

**Regra:** Não há transição de `SENT_TO_ERP` ou `FAILED` para outro estado (terminal).

---

## 8. Contrato da API (OpenAPI)

Base path: `/api/v1` (recomendado para versionamento explícito).

### 8.1 Endpoints

| Método | Path | Auth | Descrição |
|---|---|---|---|
| `GET` | `/health` | Não | Health check |
| `GET` | `/products` | Não | Lista catálogo (com cache) |
| `POST` | `/checkout` | Não | Inicia checkout assíncrono |
| `GET` | `/orders/{orderId}/status` | Não | Consulta status do pedido |
| `GET` | `/metrics` | Não | Métricas Prometheus |
| `GET` | `/docs` | Não | Swagger UI |
| `GET` | `/openapi.json` | Não | Spec OpenAPI JSON |

### 8.2 Headers comuns

| Header | Direção | Obrigatório | Descrição |
|---|---|---|---|
| `X-Correlation-Id` | Request/Response | Não (gerado se ausente) | Rastreamento ponta a ponta |
| `X-Request-Id` | Response | Sim | Alias ou igual ao correlationId |
| `Idempotency-Key` | Request (`POST /checkout`) | **Sim** | UUID v4; evita duplicidade |
| `X-Cache` | Response (`GET /products`) | Sim | `HIT` ou `MISS` |
| `Content-Type` | Request | Sim (checkout) | `application/json` |

### 8.3 GET /products

**Request:** sem body.

**Response 200:**

```json
{
  "data": [
    {
      "id": "case-iphone-15",
      "name": "Capinha iPhone 15",
      "description": "Capinha de silicone",
      "priceCents": 4990,
      "stock": 100,
      "category": "cases"
    }
  ],
  "meta": {
    "count": 5,
    "cache": "HIT"
  }
}
```

**Response headers:** `X-Cache: HIT|MISS`, `X-Correlation-Id`.

**Erros:**

| Status | code | Quando |
|---|---|---|
| 500 | `INTERNAL_ERROR` | Erro inesperado |

### 8.4 POST /checkout

**Request body:**

```json
{
  "items": [
    { "productId": "case-iphone-15", "quantity": 2 }
  ]
}
```

**Validações:**

| Campo | Regra |
|---|---|
| `items` | Array não vazio, máx 20 itens |
| `items[].productId` | String não vazia, produto deve existir |
| `items[].quantity` | Inteiro ≥ 1 |
| `Idempotency-Key` header | UUID v4 válido |

**Response 202:**

```json
{
  "orderId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "PENDING",
  "correlationId": "7c9e6679-7425-40de-944b-e07fc1f90ae7"
}
```

**Erros:**

| Status | code | Quando |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Body ou header inválido |
| 404 | `PRODUCT_NOT_FOUND` | productId inexistente |
| 409 | `INSUFFICIENT_STOCK` | Estoque insuficiente |
| 409 | `IDEMPOTENCY_CONFLICT` | Mesma key com payload diferente |
| 500 | `INTERNAL_ERROR` | Erro inesperado |

### 8.5 GET /orders/{orderId}/status

**Response 200:**

```json
{
  "orderId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "PROCESSING",
  "items": [
    { "productId": "case-iphone-15", "quantity": 2, "unitPriceCents": 4990 }
  ],
  "totalCents": 9980,
  "failureReason": null,
  "createdAt": "2026-06-14T10:00:00.000Z",
  "updatedAt": "2026-06-14T10:00:05.000Z",
  "sentToErpAt": null
}
```

**Erros:**

| Status | code | Quando |
|---|---|---|
| 404 | `ORDER_NOT_FOUND` | orderId inexistente |

### 8.6 Schemas de erro padrão

Todos os erros seguem envelope:

```json
{
  "error": {
    "code": "INSUFFICIENT_STOCK",
    "message": "Estoque insuficiente para o produto case-iphone-15",
    "correlationId": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "details": {
      "productId": "case-iphone-15",
      "requested": 10,
      "available": 3
    }
  }
}
```

### 8.7 OpenAPI — requisitos do documento

O arquivo OpenAPI (via `@fastify/swagger` ou `openapi.yaml`) deve conter:

- [ ] Tags: `Products`, `Checkout`, `Orders`, `Observability`
- [ ] Schemas reutilizáveis: `Product`, `Order`, `ErrorResponse`, `CheckoutRequest`
- [ ] Responses de erro 400, 404, 409, 500 documentados em cada rota
- [ ] Exemplos de request/response
- [ ] Header `Idempotency-Key` documentado como required em `/checkout`

---

## 9. Regras de negócio

| ID | Regra | Prioridade |
|---|---|---|
| RN01 | Catálogo retorna todos os produtos com `stock ≥ 0` | Alta |
| RN02 | Preço exibido é snapshot do repositório no momento da listagem | Média |
| RN03 | Checkout valida existência de todos os produtos antes de reservar | Alta |
| RN04 | Reserva de estoque é **síncrona e atômica** antes de retornar 202 | **Crítica** |
| RN05 | Total do pedido = soma de `unitPriceCents * quantity` no momento da criação | Alta |
| RN06 | Mesmo `Idempotency-Key` + mesmo payload → mesma resposta 202 (sem nova reserva) | **Crítica** |
| RN07 | Mesmo `Idempotency-Key` + payload diferente → 409 `IDEMPOTENCY_CONFLICT` | Alta |
| RN08 | Pedido inicia em `PENDING`; worker muda para `PROCESSING` → terminal | Alta |
| RN09 | Falha do ERP **não** devolve estoque automaticamente (documentar como simplificação) | Média |
| RN10 | `GET /orders/{id}/status` é read-only e idempotente | Alta |

---

## 10. Cache de catálogo

### 10.1 Estratégia

| Aspecto | Especificação |
|---|---|
| Padrão | **Cache-aside** |
| Chave | `products:all` |
| TTL padrão | `60` segundos (env: `CACHE_TTL_SECONDS`) |
| Backend | In-memory (`Map` + timestamp) ou Redis |
| Invalidação | TTL expira naturalmente; **não** invalidar em checkout (simplificação aceita — documentar que `stock` no catálogo pode estar levemente defasado até TTL) |
| Métricas | `cache_hits_total`, `cache_misses_total` com label `resource="products"` |

### 10.2 Interface do cache

```typescript
interface CachePort {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttlSeconds: number): Promise<void>;
}
```

### 10.3 Comportamento esperado

1. Primeira chamada → MISS → consulta repositório → popula cache → header `X-Cache: MISS`
2. Chamadas dentro do TTL → HIT → header `X-Cache: HIT`
3. Após TTL → MISS novamente

### 10.4 Observabilidade do cache

- Log em nível `debug`: `{ event: "cache.lookup", key, hit: boolean, correlationId }`
- Métrica Prometheus counter com labels

---

## 11. Checkout assíncrono e fila

### 11.1 Semântica do 202 Accepted

O `202` indica que:
- A requisição foi **aceita** para processamento.
- A reserva de estoque já foi efetivada (não é "aceite futuro").
- O envio ao ERP ocorre **de forma assíncrona** via worker.

### 11.2 Job de processamento

```typescript
interface CheckoutJob {
  orderId: string;
  correlationId: string;
  enqueuedAt: string;
}
```

### 11.3 Interface da fila

```typescript
interface QueuePort {
  enqueue(job: CheckoutJob): Promise<void>;
  startWorker(handler: (job: CheckoutJob) => Promise<void>): void;
  getDepth(): number;  // Para métrica de fila
}
```

### 11.4 Implementação in-process (padrão)

- Fila: array em memória + processamento sequencial ou concorrência limitada (ex: 2 workers)
- Retry: até 3 tentativas com backoff exponencial (100ms, 400ms, 1600ms)
- Métricas:
  - `checkout_enqueued_total`
  - `checkout_processed_total{status="success|failure"}`
  - `queue_depth` (gauge)
  - `queue_processing_duration_seconds` (histogram)

### 11.5 SLA simulado

| Parâmetro | Valor padrão |
|---|---|
| Latência ERP simulada | 1–3s (random) |
| Taxa de falha ERP | 10% (`ERP_FAILURE_RATE=0.1`) |

---

## 12. Concorrência e consistência de estoque

### 12.1 Problema

Múltiplos checkouts simultâneos para o mesmo produto não podem ultrapassar o estoque disponível (overselling).

### 12.2 Estratégia recomendada: reserva atômica in-process

Como o repositório é in-memory num processo Node.js single-threaded, usar **mutex lógico por operação** com verificação atômica:

```typescript
// Pseudocódigo — operação deve ser síncrona e indivisível
function reserveStock(items: OrderItemInput[]): void {
  // 1. Validar todos os produtos existem
  // 2. Verificar estoque suficiente para TODOS (all-or-nothing)
  // 3. Decrementar estoque de todos
  // 4. Se qualquer falhar, não decrementar nenhum (transação)
}
```

**Implementação concreta:**

| Abordagem | Descrição | Escolha |
|---|---|---|
| `async-mutex` por produto | Lock por `productId` | Boa para alta contenção |
| Fila serializada de reservas | Uma fila global de mutações de estoque | Simples e eficaz |
| `Atomics` + SharedArrayBuffer | Over-engineering para o desafio | Não usar |

**Decisão:** usar **`async-mutex`** (pacote `async-mutex`) com lock global `stock-mutation` OU lock por produto ordenado por `productId` (previne deadlock).

### 12.3 Algoritmo de reserva (all-or-nothing)

```
1. Adquirir locks ordenados por productId (ascendente)
2. Para cada item:
   a. Ler stock atual
   b. Se stock < quantity → liberar locks → throw INSUFFICIENT_STOCK
3. Decrementar stock de todos os itens
4. Liberar locks
5. Retornar snapshot de preços
```

### 12.4 Teste de concorrência obrigatório

Cenário: produto com `stock = 5`, enviar **10 requisições paralelas** de `quantity = 1`.

**Resultado esperado:**
- Exatamente 5 retornam `202`
- Exatamente 5 retornam `409 INSUFFICIENT_STOCK`
- Estoque final = 0

---

## 13. Idempotência

### 13.1 Header obrigatório

`Idempotency-Key: <uuid-v4>`

Sem header → `400 VALIDATION_ERROR`.

### 13.2 Fluxo

```mermaid
flowchart TD
    A[Recebe POST /checkout] --> B{Idempotency-Key existe?}
    B -->|Não| C[400]
    B -->|Sim| D{Key já armazenada?}
    D -->|Sim| E{Payload hash igual?}
    E -->|Sim| F[Retorna 202 cacheado]
    E -->|Não| G[409 IDEMPOTENCY_CONFLICT]
    D -->|Não| H[Processa checkout normal]
    H --> I[Armazena key + resposta]
    I --> J[Retorna 202]
```

### 13.3 Hash do payload

```
payloadHash = SHA256(JSON.stringify(items sorted by productId))
```

### 13.4 TTL do registro

- Padrão: 24 horas (`IDEMPOTENCY_TTL_HOURS=24`)
- Limpeza: job periódico a cada 1h ou lazy delete na consulta

### 13.5 Comportamento em retry de rede

Cliente envia mesma request com mesma key → recebe mesmo `orderId` sem duplicar pedido nem reserva adicional.

---

## 14. Worker simulado (integração ERP)

### 14.1 Responsabilidades

1. Consumir jobs da fila
2. Atualizar pedido para `PROCESSING`
3. Simular chamada HTTP ao ERP (delay + falha aleatória)
4. Atualizar para `SENT_TO_ERP` ou `FAILED`
5. Emitir logs e métricas com `orderId` e `correlationId`

### 14.2 Simulação do ERP

```typescript
interface ErpGateway {
  sendOrder(order: Order): Promise<{ externalId: string }>;
}

// Implementação FakeErpGateway
// - delay: random entre ERP_MIN_DELAY_MS e ERP_MAX_DELAY_MS
// - falha: Math.random() < ERP_FAILURE_RATE → throw ErpUnavailableError
```

### 14.3 Logs do worker

```json
{
  "level": "info",
  "event": "erp.order.sent",
  "orderId": "550e8400-e29b-41d4-a716-446655440000",
  "correlationId": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  "durationMs": 1523,
  "status": "SENT_TO_ERP"
}
```

---

## 15. Observabilidade

### 15.1 Logs estruturados

| Requisito | Especificação |
|---|---|
| Formato | JSON (Pino) |
| Campos obrigatórios | `level`, `time`, `msg`, `correlationId` |
| Campos contextuais | `orderId`, `route`, `method`, `statusCode`, `durationMs` |
| Níveis | `info` (requests), `warn` (4xx negócio), `error` (5xx) |

**Middleware de correlação:**

1. Ler `X-Correlation-Id` do request ou gerar `crypto.randomUUID()`
2. Armazenar em `AsyncLocalStorage` para acesso em services/workers
3. Retornar no response header
4. Injetar em `req.log` child logger do Pino

**Exemplo de log de request:**

```json
{
  "level": "info",
  "time": 1718364000000,
  "msg": "request completed",
  "correlationId": "abc-123",
  "method": "POST",
  "url": "/api/v1/checkout",
  "statusCode": 202,
  "durationMs": 12,
  "orderId": "order-uuid"
}
```

### 15.2 Métricas

Endpoint: `GET /metrics` (formato Prometheus texto).

| Métrica | Tipo | Labels | Descrição |
|---|---|---|---|
| `http_requests_total` | Counter | `method`, `route`, `status_code` | Total de requests |
| `http_request_duration_seconds` | Histogram | `method`, `route` | Latência HTTP |
| `cache_hits_total` | Counter | `resource` | Cache hits |
| `cache_misses_total` | Counter | `resource` | Cache misses |
| `checkout_requests_total` | Counter | `result` | `accepted`, `rejected_stock`, `rejected_validation` |
| `checkout_enqueued_total` | Counter | — | Jobs enfileirados |
| `checkout_processed_total` | Counter | `status` | `success`, `failure` |
| `queue_depth` | Gauge | — | Tamanho atual da fila |
| `stock_reservation_conflicts_total` | Counter | — | Conflitos de estoque |

### 15.3 Tracing distribuído

**Opção A (recomendada): OpenTelemetry com export para console/OTLP**

Spans obrigatórios:

| Span | Parent | Atributos |
|---|---|---|
| `HTTP POST /checkout` | — | `http.method`, `correlationId` |
| `checkout.reserveStock` | HTTP span | `orderId`, `itemCount` |
| `cache.get products` | HTTP span | `cache.hit` |
| `repository.findAll` | cache span | — |
| `queue.enqueue` | HTTP span | `orderId` |
| `worker.processOrder` | — (async) | `orderId`, `correlationId` |
| `erp.sendOrder` | worker span | `durationMs`, `success` |

**Opção B (stub justificado):** Se OTel for pesado, implementar tracer manual mínimo:

```typescript
interface Span {
  name: string;
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  startTime: number;
  endTime?: number;
  attributes: Record<string, string | number | boolean>;
}
```

Logar spans como `{ event: "span.end", ...span }` e documentar no README que em produção usaria Datadog Agent + OTLP.

### 15.4 README — exemplo Datadog (obrigatório)

O README deve incluir seção **"Observabilidade — Datadog (conceitual)"** com:

#### Dashboard (widgets sugeridos)

| Widget | Query / Fonte |
|---|---|
| Taxa de cache hit | `sum:cache_hits_total / (cache_hits + cache_misses)` |
| Latência P95 checkout | `p95:http_request_duration_seconds{route="/checkout"}` |
| Pedidos por status | `sum:checkout_processed_total by {status}` |
| Profundidade da fila | `avg:queue_depth` |
| Erros 409 estoque | `sum:checkout_requests_total{result="rejected_stock"}` |

#### Alerta sugerido

| Alerta | Condição | Severidade | Runbook resumido |
|---|---|---|---|
| Fila acumulando | `queue_depth > 50` por 5min | Warning | Verificar worker; escalar concorrência |
| Alta taxa falha ERP | `failure rate > 20%` em 10min | Critical | Verificar `ERP_FAILURE_RATE`; logs com `orderId` |
| Cache miss alto | `miss rate > 80%` por 15min | Info | Avaliar aumento de TTL |

#### Runbook — Fila acumulando

1. Verificar `GET /metrics` → `queue_depth`
2. Buscar logs: `service:case-cellshop @event:worker.processOrder`
3. Filtrar por `status: FAILED` e `orderId`
4. Se worker parado: reiniciar processo (`npm run dev`)
5. Se pico legítimo: documentar necessidade de escalar workers (BullMQ + Redis)

---

## 16. Configuração e variáveis de ambiente

| Variável | Padrão | Descrição |
|---|---|---|
| `PORT` | `3000` | Porta HTTP |
| `HOST` | `0.0.0.0` | Bind address |
| `NODE_ENV` | `development` | Ambiente |
| `LOG_LEVEL` | `info` | Nível Pino |
| `CACHE_TTL_SECONDS` | `60` | TTL do cache de produtos |
| `IDEMPOTENCY_TTL_HOURS` | `24` | Expiração de chaves |
| `ERP_MIN_DELAY_MS` | `1000` | Delay mínimo simulado |
| `ERP_MAX_DELAY_MS` | `3000` | Delay máximo simulado |
| `ERP_FAILURE_RATE` | `0.1` | Probabilidade de falha (0–1) |
| `QUEUE_CONCURRENCY` | `2` | Workers paralelos |
| `REDIS_URL` | — | Se definido, usa Redis para cache/fila |

Arquivo `.env.example` deve ser commitado (sem segredos).

---

## 17. Docker Compose (opcional, recomendado)

```yaml
# docker-compose.yml — especificação
services:
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 3s
      retries: 3
```

**Uso:** `docker compose up -d` antes de `npm run dev` quando `REDIS_URL=redis://localhost:6379`.

---

## 18. Estratégia de testes automatizados

### 18.1 Ferramenta

**Vitest** + `app.inject()` do Fastify (sem subir porta real).

### 18.2 Matriz de testes obrigatórios

| Suite | Cenário | Critério coberto |
|---|---|---|
| **Cache** | 1ª req = MISS, 2ª = HIT, após TTL = MISS | B1 |
| **Cache** | Métricas `cache_hits_total` incrementam | O2 |
| **Checkout** | POST válido → 202 + `PENDING` | B2 |
| **Checkout** | Produto inexistente → 404 | B4 |
| **Checkout** | Estoque insuficiente → 409 | C1 |
| **Concorrência** | 10 paralelos, stock 5 → 5 aceitos | C1 |
| **Idempotência** | Mesma key 2x → mesmo orderId | C2 |
| **Idempotência** | Mesma key, payload diferente → 409 | C2 |
| **Orders** | Status evolui PENDING → PROCESSING → SENT_TO_ERP | B3, C3 |
| **Orders** | orderId inválido → 404 | B4 |
| **Observabilidade** | Resposta contém `X-Correlation-Id` | O1 |

### 18.3 Teste de concorrência (detalhe)

```typescript
// Pseudocódigo
const product = await seedProduct({ stock: 5 });
const results = await Promise.all(
  Array.from({ length: 10 }, () =>
    app.inject({ method: "POST", url: "/api/v1/checkout", ... })
  )
);
const accepted = results.filter(r => r.statusCode === 202);
const rejected = results.filter(r => r.statusCode === 409);
expect(accepted).toHaveLength(5);
expect(rejected).toHaveLength(5);
```

### 18.4 Cobertura mínima alvo

| Área | Meta |
|---|---|
| Services (checkout, product) | ≥ 80% |
| Repositories / stock | 100% da lógica de reserva |
| Routes | Happy path + erros principais |

---

## 19. Documentação de entrega (README e PROMPTS.md)

### 19.1 README.md

Seções obrigatórias (nesta ordem):

1. **Título e resumo** — O que o serviço faz em 3 linhas
2. **Decisões arquiteturais** — Cache-aside, fila in-process, reserva atômica
3. **Trade-offs** — Por que in-memory vs Redis; por que não devolve estoque em falha ERP
4. **Simplificações do desafio técnico** — Lista explícita
5. **Limitações conhecidas** — Perda de dados em restart, etc.
6. **Pré-requisitos** — Node 20+, npm, Docker (opcional)
7. **Como rodar**
   ```bash
   npm install
   npm run dev
   # opcional: docker compose up -d
   ```
8. **Como testar**
   ```bash
   npm test
   ```
9. **Exemplos de API (curl)** — Os 3 endpoints principais
10. **Observabilidade — Datadog (conceitual)** — Dashboard, alertas, runbook (ver §15.4)
11. **Prompts de IA** — Link para `PROMPTS.md`

### 19.2 PROMPTS.md

Registrar **todos os prompts** usados com IA durante o desenvolvimento:

```markdown
## Prompt 1 — Arquitetura inicial
**Data:** 2026-06-14
**Ferramenta:** Cursor / Claude
**Prompt:**
> [texto exato do prompt]
**Resultado utilizado:** [o que foi aproveitado ou descartado]
```

Mínimo esperado: 3 prompts documentados (arquitetura, concorrência, observabilidade).

---

## 20. Plano de implementação passo a passo

Ordem recomendada para desenvolvimento incremental. Cada fase deve deixar o projeto executável.

### Fase 0 — Bootstrap (≈ 30 min)

- [ ] Configurar scripts npm (`dev`, `build`, `start`, `test`)
- [ ] Criar `src/app.ts` e `src/server.ts`
- [ ] Implementar `GET /health`
- [ ] Configurar `env.ts` e `.env.example`
- [ ] Verificar: `npm run dev` sobe na porta 3000

### Fase 1 — Domínio e catálogo (≈ 1h)

- [ ] Tipos de domínio (`product.ts`, `order.ts`, `errors.ts`)
- [ ] `ProductRepository` in-memory com seed
- [ ] `MemoryCache` com TTL
- [ ] `ProductService` com cache-aside
- [ ] `GET /products` com header `X-Cache`
- [ ] Testes de cache

### Fase 2 — Observabilidade base (≈ 1h)

- [ ] Middleware `correlationId` (AsyncLocalStorage)
- [ ] Pino child logger por request
- [ ] `prom-client` + `GET /metrics`
- [ ] Métricas HTTP automáticas
- [ ] Métricas cache hit/miss

### Fase 3 — Checkout síncrono + estoque (≈ 2h)

- [ ] `OrderRepository`
- [ ] Reserva atômica de estoque com mutex
- [ ] `CheckoutService` (sem fila ainda — status `PENDING` direto)
- [ ] `POST /checkout` com validação JSON Schema
- [ ] `IdempotencyStore` + header obrigatório
- [ ] Testes de estoque e idempotência

### Fase 4 — Fila e worker ERP (≈ 1.5h)

- [ ] `InMemoryQueue` + `ErpWorker`
- [ ] Transições de status assíncronas
- [ ] `GET /orders/{orderId}/status`
- [ ] Métricas de fila e checkout processado
- [ ] Testes de evolução de status

### Fase 5 — OpenAPI e error handler (≈ 1h)

- [ ] `@fastify/swagger` + `/docs`
- [ ] Error handler global com envelope padrão
- [ ] Export `openapi.yaml`
- [ ] Schemas de erro em todas as rotas

### Fase 6 — Tracing (≈ 1h)

- [ ] OpenTelemetry SDK **ou** stub documentado
- [ ] Spans nos pontos definidos em §15.3
- [ ] Propagação de `correlationId` para worker

### Fase 7 — Testes de concorrência e polish (≈ 1.5h)

- [ ] Teste paralelo de estoque
- [ ] Graceful shutdown (drenar fila ou logar jobs pendentes)
- [ ] README completo
- [ ] PROMPTS.md
- [ ] Revisão do checklist §22

**Estimativa total:** 8–10 horas de desenvolvimento focado.

---

## 21. Trade-offs, limitações e decisões arquiteturais

| Decisão | Alternativas consideradas | Escolha | Motivo |
|---|---|---|---|
| Cache | Cache-through, write-behind | **Cache-aside** | Simplicidade; catálogo read-heavy |
| Fila | BullMQ+Redis, SQS | **In-process** (+ Redis opcional) | Zero infra obrigatória; atende o desafio |
| Estoque | Reserva + confirmação, eventual consistency | **Reserva síncrona forte** | Evita overselling; requisito explícito |
| Falha ERP | Saga com compensação (devolver estoque) | **Status FAILED sem compensação** | Simplificação documentada |
| Idempotência | Banco dedicado, Redis SETNX | **Map in-memory com TTL** | Suficiente para demo; fácil de testar |
| Tracing | Datadog dd-trace, OTel | **OTel ou stub** | Portável; não exige conta Datadog |
| Framework | Express, Hono, Fastify | **Fastify** | Já iniciado no repo; schema validation nativa |

### Limitações a declarar no README

1. Dados voláteis — restart apaga pedidos e idempotência
2. Fila in-process — jobs perdidos em crash
3. Catálogo cached pode exibir estoque desatualizado até expirar TTL
4. Sem autenticação — qualquer cliente pode comprar
5. Sem rate limiting
6. Single instance — sem coordenação distribuída

---

## 22. Checklist final de entrega

Antes de publicar no GitHub:

### Funcional

- [ ] `GET /products` com cache TTL e `X-Cache`
- [ ] `POST /checkout` retorna `202` com `orderId` e `status: PENDING`
- [ ] `GET /orders/{orderId}/status` retorna evolução de status
- [ ] OpenAPI acessível em `/docs` ou `openapi.yaml`

### Observabilidade

- [ ] Logs JSON com `correlationId`
- [ ] `orderId` presente em logs de checkout e worker
- [ ] `/metrics` com cache hit/miss e métricas de fila
- [ ] Tracing implementado (OTel ou stub justificado)
- [ ] README com dashboard, alerta e runbook Datadog

### Qualidade

- [ ] Testes de cache passando
- [ ] Testes de concorrência passando
- [ ] Testes de idempotência passando
- [ ] `npm run build` sem erros
- [ ] `npm test` verde

### Documentação

- [ ] README com decisões, trade-offs, limitações, instruções
- [ ] PROMPTS.md preenchido
- [ ] `.env.example` presente
- [ ] Repositório público no GitHub

---

## Apêndice A — Exemplos curl para o README

```bash
# Listar produtos
curl -s -D - http://localhost:3000/api/v1/products

# Iniciar checkout
curl -s -X POST http://localhost:3000/api/v1/checkout \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: $(uuidgen)" \
  -d '{"items":[{"productId":"case-iphone-15","quantity":1}]}'

# Consultar status
curl -s http://localhost:3000/api/v1/orders/{orderId}/status

# Métricas
curl -s http://localhost:3000/metrics
```

## Apêndice B — Referência rápida de status HTTP

| Endpoint | Sucesso | Erros de negócio |
|---|---|---|
| `GET /products` | 200 | 500 |
| `POST /checkout` | 202 | 400, 404, 409, 500 |
| `GET /orders/:id/status` | 200 | 404, 500 |

---

*Fim da especificação técnica v1.0.0*
