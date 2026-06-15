import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Order } from "../../src/domain/order.js";
import { FakeErpGateway } from "../../src/infrastructure/erp/fake-erp.gateway.js";
import { ErpWorker } from "../../src/workers/erp.worker.js";
import { InMemoryOrderRepository } from "../../src/repositories/order.repository.js";
import { MetricsRegistry } from "../../src/observability/metrics.js";

const sampleOrder: Order = {
  id: "order-1",
  status: "PENDING",
  items: [{ productId: "case-iphone-15", quantity: 1, unitPriceCents: 4990 }],
  totalCents: 4990,
  idempotencyKey: "550e8400-e29b-41d4-a716-446655440010",
  correlationId: "corr-erp",
  createdAt: "2026-06-14T10:00:00.000Z",
  updatedAt: "2026-06-14T10:00:00.000Z",
};

describe("ErpWorker", () => {
  it("deve processar pedido até SENT_TO_ERP quando ERP responde OK", async () => {
    const orderRepository = new InMemoryOrderRepository();
    await orderRepository.create(sampleOrder);

    const erp = new FakeErpGateway({
      minDelayMs: 0,
      maxDelayMs: 0,
      failureRate: 0,
      random: () => 0,
    });

    const worker = new ErpWorker(
      orderRepository,
      erp,
      new MetricsRegistry(),
    );

    await worker.process({
      orderId: sampleOrder.id,
      correlationId: sampleOrder.correlationId,
      enqueuedAt: new Date().toISOString(),
    });

    const order = await orderRepository.findById(sampleOrder.id);
    assert.equal(order?.status, "SENT_TO_ERP");
    assert.ok(order?.sentToErpAt);
  });

  it("deve marcar pedido como FAILED quando ERP falha", async () => {
    const orderRepository = new InMemoryOrderRepository();
    await orderRepository.create(sampleOrder);

    const erp = new FakeErpGateway({
      minDelayMs: 0,
      maxDelayMs: 0,
      failureRate: 1,
      random: () => 0,
    });

    const worker = new ErpWorker(
      orderRepository,
      erp,
      new MetricsRegistry(),
    );

    await worker.process({
      orderId: sampleOrder.id,
      correlationId: sampleOrder.correlationId,
      enqueuedAt: new Date().toISOString(),
    });

    const order = await orderRepository.findById(sampleOrder.id);
    assert.equal(order?.status, "FAILED");
    assert.ok(order?.failureReason);
  });
});
