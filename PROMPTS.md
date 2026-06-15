# PROMPTS.md — CaseCellShop Backend

Registro dos prompts de IA utilizados durante o desenvolvimento deste projeto.

---

## Prompt 1 — Especificação técnica inicial

**Data:** 2026-06-14  
**Ferramenta:** Cursor / Claude  
**Prompt:**

> Desafio Técnico CaseCellShop — Nível Sênior Backend. Analise o case e crie um documento de especificação técnica com tudo que será necessário para criar o serviço ponto a ponto do início ao fim. Não desenvolva nada. Só crie o spec.

**Resultado utilizado:**  
Gerou `ESPECIFICACAO-TECNICA.md` com arquitetura, contratos API, regras de negócio, plano de fases, matriz de testes e checklist de entrega. Serviu como blueprint para toda a implementação.

---

## Prompt 2 — Implementação fase a fase com TDD

**Data:** 2026-06-14  
**Ferramenta:** Cursor / Claude  
**Prompt:**

> Siga o desenvolvimento fase a fase seguindo boas práticas de desenvolvimento como clean arquitetura, clean code, princípio SOLID e padrões de projeto. Siga o TDD. Explique cada fase antes de pular para a próxima.

**Resultado utilizado:**  
Implementação incremental em 8 fases: bootstrap → catálogo/cache → observabilidade → checkout/idempotência → fila/worker → OpenAPI → tracing → documentação. Cada fase começou com testes falhando (Red) e código mínimo para passar (Green).

---

## Prompt 3 — Concorrência e consistência de estoque

**Data:** 2026-06-14  
**Ferramenta:** Cursor / Claude (derivado do spec)  
**Prompt implícito (via spec §12):**

> Checkout deve evitar venda além do estoque usando atomic update, lock, reserva ou simulação coerente. Implemente teste de concorrência com 10 requests paralelos e stock=5.

**Resultado utilizado:**  
Criado `AsyncLock` (padrão mutex em cadeia de Promises) no `InMemoryProductRepository.reserveStock` com validação all-or-nothing. Teste `stock.concurrency.test.ts` valida exatamente 5 aceites e 5 rejeições.

---

## Prompt 4 — Observabilidade e Datadog conceitual

**Data:** 2026-06-14  
**Ferramenta:** Cursor / Claude (derivado do spec §15)  
**Prompt implícito (via spec):**

> Logs estruturados com correlationId, métricas cache hit/miss e checkout/fila, tracing real ou stub justificado, README com dashboard/alerta/runbook Datadog.

**Resultado utilizado:**  
- `AsyncLocalStorage` para `correlationId`  
- `MetricsRegistry` com formato Prometheus  
- `TracingStub` emitindo spans JSON (`span.end`)  
- Seção de observabilidade no README com widgets, alertas e runbook

---

## Prompt 5 — Idempotência de checkout

**Data:** 2026-06-14  
**Ferramenta:** Cursor / Claude (derivado do spec §13)  
**Prompt implícito (via spec):**

> Idempotência simples para retries ou duplo clique com header Idempotency-Key obrigatório.

**Resultado utilizado:**  
`InMemoryIdempotencyRepository` com hash SHA-256 do payload ordenado por `productId`. Mesma key + mesmo payload retorna mesmo `orderId`; payload diferente retorna `409 IDEMPOTENCY_CONFLICT`.

---

## Notas

- Prompts derivados do spec foram tratados como requisitos técnicos formalizados, não como interações literais com o chat.
- Dependências externas (Vitest, prom-client) foram substituídas por alternativas nativas (`node:test`, `MetricsRegistry` próprio) devido a restrições de rede no ambiente de desenvolvimento.
