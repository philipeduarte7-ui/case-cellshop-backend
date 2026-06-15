import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app.js";

describe("GET /api/v1/orders/:orderId/status", () => {
  let app: FastifyInstance;

  after(async () => {
    if (app) {
      await app.close();
    }
  });

  it("deve retornar status do pedido após checkout", async () => {
    app = await buildApp({ logger: false });

    const checkout = await app.inject({
      method: "POST",
      url: "/api/v1/checkout",
      headers: {
        "content-type": "application/json",
        "idempotency-key": randomUUID(),
      },
      payload: {
        items: [{ productId: "case-iphone-15", quantity: 1 }],
      },
    });

    const { orderId } = checkout.json() as { orderId: string };

    const response = await app.inject({
      method: "GET",
      url: `/api/v1/orders/${orderId}/status`,
    });

    assert.equal(response.statusCode, 200);

    const body = response.json() as {
      orderId: string;
      status: string;
      items: unknown[];
    };

    assert.equal(body.orderId, orderId);
    assert.ok(["PENDING", "PROCESSING", "SENT_TO_ERP", "FAILED"].includes(body.status));
    assert.equal(body.items.length, 1);
  });

  it("deve retornar 404 para pedido inexistente", async () => {
    app = await buildApp({ logger: false });

    const response = await app.inject({
      method: "GET",
      url: "/api/v1/orders/inexistente/status",
    });

    assert.equal(response.statusCode, 404);
  });
});

describe("Processamento assíncrono de checkout", () => {
  let app: FastifyInstance;

  after(async () => {
    if (app) {
      await app.close();
    }
  });

  it("deve evoluir status para terminal após processamento", async () => {
    app = await buildApp({
      logger: false,
      erp: { minDelayMs: 0, maxDelayMs: 0, failureRate: 0 },
    });

    const checkout = await app.inject({
      method: "POST",
      url: "/api/v1/checkout",
      headers: {
        "content-type": "application/json",
        "idempotency-key": randomUUID(),
      },
      payload: {
        items: [{ productId: "case-iphone-14", quantity: 1 }],
      },
    });

    const { orderId } = checkout.json() as { orderId: string };

    await new Promise((resolve) => setTimeout(resolve, 100));

    const response = await app.inject({
      method: "GET",
      url: `/api/v1/orders/${orderId}/status`,
    });

    const body = response.json() as { status: string };
    assert.equal(body.status, "SENT_TO_ERP");
  });
});
