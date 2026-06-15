import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Product } from "../../src/domain/product.js";
import { AsyncLock } from "../../src/infrastructure/concurrency/async-lock.js";
import { InMemoryProductRepository } from "../../src/repositories/product.repository.js";
import { InMemoryOrderRepository } from "../../src/repositories/order.repository.js";
import { InMemoryIdempotencyRepository } from "../../src/repositories/idempotency.repository.js";
import { CheckoutService } from "../../src/services/checkout.service.js";
import { MetricsRegistry } from "../../src/observability/metrics.js";

const products: Product[] = [
  {
    id: "case-iphone-15",
    name: "Capinha iPhone 15",
    description: "Capinha",
    priceCents: 4990,
    stock: 10,
    category: "cases",
    createdAt: "2026-06-14T10:00:00.000Z",
    updatedAt: "2026-06-14T10:00:00.000Z",
  },
];

describe("CheckoutService", () => {
  it("deve criar pedido com status PENDING", async () => {
    const service = new CheckoutService(
      new InMemoryProductRepository(products, new AsyncLock()),
      new InMemoryOrderRepository(),
      new InMemoryIdempotencyRepository(24),
      new MetricsRegistry(),
      async () => {},
      24,
    );

    const result = await service.startCheckout({
      items: [{ productId: "case-iphone-15", quantity: 2 }],
      idempotencyKey: "550e8400-e29b-41d4-a716-446655440001",
      correlationId: "corr-1",
    });

    assert.equal(result.status, "PENDING");
    assert.ok(result.orderId.length > 0);
  });

  it("deve retornar mesmo pedido para mesma idempotency key", async () => {
    const service = new CheckoutService(
      new InMemoryProductRepository(products, new AsyncLock()),
      new InMemoryOrderRepository(),
      new InMemoryIdempotencyRepository(24),
      new MetricsRegistry(),
      async () => {},
      24,
    );

    const input = {
      items: [{ productId: "case-iphone-15", quantity: 1 }],
      idempotencyKey: "550e8400-e29b-41d4-a716-446655440002",
      correlationId: "corr-2",
    };

    const first = await service.startCheckout(input);
    const second = await service.startCheckout(input);

    assert.equal(second.orderId, first.orderId);
    assert.equal(second.status, first.status);
  });

  it("deve rejeitar mesma key com payload diferente", async () => {
    const service = new CheckoutService(
      new InMemoryProductRepository(products, new AsyncLock()),
      new InMemoryOrderRepository(),
      new InMemoryIdempotencyRepository(24),
      new MetricsRegistry(),
      async () => {},
      24,
    );

    await service.startCheckout({
      items: [{ productId: "case-iphone-15", quantity: 1 }],
      idempotencyKey: "550e8400-e29b-41d4-a716-446655440003",
      correlationId: "corr-3",
    });

    await assert.rejects(
      () =>
        service.startCheckout({
          items: [{ productId: "case-iphone-15", quantity: 2 }],
          idempotencyKey: "550e8400-e29b-41d4-a716-446655440003",
          correlationId: "corr-3b",
        }),
      (error: Error) => {
        assert.equal((error as { code: string }).code, "IDEMPOTENCY_CONFLICT");
        return true;
      },
    );
  });
});
