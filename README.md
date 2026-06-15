# CaseCellShop Backend

Mini-serviço backend para catálogo de produtos com cache, checkout assíncrono e consulta de status de pedidos. Projeto desenvolvido como resposta ao desafio técnico sênior da CaseCellShop.

## O que o serviço faz

- Expõe catálogo em `GET /api/v1/products` com cache TTL e header `X-Cache`
- Inicia checkout assíncrono em `POST /api/v1/checkout` retornando `202 Accepted`
- Permite acompanhar pedidos em `GET /api/v1/orders/{orderId}/status`
- Oferece observabilidade via logs estruturados, métricas Prometheus e tracing stub

## Decisões arquiteturais

| Decisão | Escolha | Motivo |
|---|---|---|
| Arquitetura | Clean Architecture em camadas | Separação domínio / aplicação / infra / apresentação |
| Framework HTTP | Fastify 5 | Performance, schema validation nativo, já iniciado no repo |
| Cache | Cache-aside in-memory com TTL | Simplicidade e aderência ao escopo do desafio |
| Fila | In-process com concorrência configurável | Zero infra obrigatória; suficiente para demo |
| Estoque | Reserva síncrona atômica com `AsyncLock` | Evita overselling antes do `202` |
| Idempotência | Header `Idempotency-Key` + hash SHA-256 do payload | Protege contra retry e duplo clique |
| ERP | `FakeErpGateway` com delay e falha simulada | Demonstra fluxo assíncrono sem integração real |
| Tracing | Stub que emite spans JSON no stdout | Evita dependência de conta Datadog/OTel Collector |

### Padrões aplicados

- **Repository Pattern** — `ProductRepository`, `OrderRepository`, `IdempotencyRepository`
- **Ports & Adapters** — `CachePort`, `QueuePort`, `ErpGateway`
- **Factory** — `buildApp()` para composição testável
- **Composition Root** — `container.ts` centraliza injeção de dependências
- **Strategy** — gateway ERP substituível

### Princípios SOLID

- **S** — cada service tem uma responsabilidade (catálogo, checkout, pedido)
- **O** — novos adapters (Redis, BullMQ) podem ser adicionados sem alterar services
- **L** — implementações in-memory respeitam contratos das interfaces
- **I** — interfaces pequenas e focadas (`CachePort`, `QueuePort`)
- **D** — services dependem de abstrações, não de implementações concretas

## Trade-offs

| Escolha | Benefício | Custo |
|---|---|---|
| In-memory | Setup instantâneo, testes rápidos | Dados perdidos ao reiniciar |
| Fila in-process | Sem Docker/Redis obrigatório | Jobs perdidos em crash |
| Cache sem invalidação em checkout | Implementação simples | Estoque no catálogo pode ficar defasado até TTL |
| Falha ERP sem compensação | Fluxo de estados claro | Estoque não é devolvido automaticamente |
| Tracing stub | Funciona localmente sem collector | Não é tracing distribuído real |

## Simplificações do desafio técnico

- Sem autenticação ou autorização
- Sem pagamento real
- Sem deploy em produção
- Sem front-end
- Sem integração real com ERP
- Sem conta Datadog real (referência conceitual no README)
- Persistência totalmente em memória
- Catálogo com seed fixo (sem CRUD administrativo)

## Limitações conhecidas

1. Dados voláteis — restart apaga pedidos, idempotência e cache
2. Single instance — sem coordenação distribuída de estoque
3. Fila não durável — crash pode perder jobs pendentes
4. Sem rate limiting
5. Tracing é stub local (em produção usaria OpenTelemetry + Datadog Agent)

## Pré-requisitos

- Node.js 20+
- npm 10+

## Como rodar

```bash
npm install
cp .env.example .env
npm run dev
```

Servidor disponível em `http://localhost:3000`.

### Scripts

| Comando | Descrição |
|---|---|
| `npm run dev` | Desenvolvimento com hot reload |
| `npm run build` | Compila TypeScript |
| `npm start` | Executa build de produção |
| `npm test` | Testes automatizados (TDD) |
| `npm run lint` | Verificação de tipos |

## Como testar

```bash
npm test
```

Cobertura inclui cache hit/miss, concorrência de estoque, idempotência, fluxo assíncrono e contrato OpenAPI.

## Exemplos de API

```bash
# Listar produtos
curl -s -D - http://localhost:3000/api/v1/products

# Iniciar checkout (gere um UUID para Idempotency-Key)
curl -s -X POST http://localhost:3000/api/v1/checkout \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: 550e8400-e29b-41d4-a716-446655440000" \
  -d '{"items":[{"productId":"case-iphone-15","quantity":1}]}'

# Consultar status
curl -s http://localhost:3000/api/v1/orders/{orderId}/status

# Métricas Prometheus
curl -s http://localhost:3000/metrics

# OpenAPI
curl -s http://localhost:3000/openapi.json

# Swagger UI
open http://localhost:3000/docs
```

## Observabilidade — Datadog (conceitual)

### Logs estruturados

Cada request gera log JSON com `correlationId`, `method`, `route`, `statusCode`, `durationMs` e `orderId` (quando aplicável).

### Métricas expostas

| Métrica | Tipo | Uso |
|---|---|---|
| `cache_hits_total` / `cache_misses_total` | Counter | Eficiência do cache |
| `checkout_requests_total` | Counter | Aceites vs rejeições |
| `checkout_processed_total` | Counter | Sucesso/falha do worker |
| `queue_depth` | Gauge | Acúmulo na fila |
| `http_requests_total` | Counter | Tráfego HTTP |

### Dashboard sugerido

| Widget | Query |
|---|---|
| Taxa de cache hit | `sum:cache_hits_total / (cache_hits_total + cache_misses_total)` |
| Latência checkout (P95) | `p95:http_request_duration_seconds{route:/api/v1/checkout}` |
| Pedidos por status | `sum:checkout_processed_total by {status}` |
| Profundidade da fila | `avg:queue_depth` |
| Conflitos de estoque | `sum:checkout_requests_total{result:rejected_stock}` |

### Alertas sugeridos

| Alerta | Condição | Severidade |
|---|---|---|
| Fila acumulando | `queue_depth > 50` por 5 min | Warning |
| Alta taxa de falha ERP | `failure rate > 20%` em 10 min | Critical |
| Cache miss alto | `miss rate > 80%` por 15 min | Info |

### Runbook — Fila acumulando

1. Verificar `GET /metrics` → `queue_depth`
2. Buscar logs: `@event:worker.processOrder` filtrando `status:FAILED`
3. Validar se worker está ativo (processo Node rodando)
4. Reiniciar com `npm run dev` se necessário
5. Em produção: escalar workers (ex.: BullMQ + Redis)

## Estrutura do projeto

```
src/
├── domain/           # Entidades e erros de negócio
├── services/         # Casos de uso (Product, Checkout, Order)
├── repositories/     # Persistência in-memory
├── infrastructure/   # Cache, fila, ERP, concorrência
├── routes/           # Camada HTTP (Fastify)
├── observability/    # Logs, métricas, tracing, correlationId
├── openapi/          # Contrato OpenAPI
├── container.ts      # Composition root
└── app.ts            # Factory da aplicação
```

## Prompts de IA

Consulte [PROMPTS.md](./PROMPTS.md) para os prompts utilizados durante o desenvolvimento.

## Documentação técnica

Especificação completa em [ESPECIFICACAO-TECNICA.md](./ESPECIFICACAO-TECNICA.md).
