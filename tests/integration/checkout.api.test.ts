import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app.js";

describe("POST /api/v1/checkout", () => {
  let app: FastifyInstance;

  after(async () => {
    if (app) {
      await app.close();
    }
  });

  it("deve retornar 202 Accepted com orderId", async () => {
    app = await buildApp({ logger: false });

    const response = await app.inject({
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

    assert.equal(response.statusCode, 202);

    const body = response.json() as {
      orderId: string;
      status: string;
      correlationId: string;
    };

    assert.equal(body.status, "PENDING");
    assert.ok(body.orderId.length > 0);
    assert.ok(body.correlationId.length > 0);
  });

  it("deve retornar 400 sem Idempotency-Key", async () => {
    app = await buildApp({ logger: false });

    const response = await app.inject({
      method: "POST",
      url: "/api/v1/checkout",
      headers: { "content-type": "application/json" },
      payload: {
        items: [{ productId: "case-iphone-15", quantity: 1 }],
      },
    });

    assert.equal(response.statusCode, 400);
  });

  it("deve retornar 409 quando estoque insuficiente", async () => {
    app = await buildApp({ logger: false });

    const response = await app.inject({
      method: "POST",
      url: "/api/v1/checkout",
      headers: {
        "content-type": "application/json",
        "idempotency-key": randomUUID(),
      },
      payload: {
        items: [{ productId: "carregador-usb-c", quantity: 999 }],
      },
    });

    assert.equal(response.statusCode, 409);

    const body = response.json() as { error: { code: string } };
    assert.equal(body.error.code, "INSUFFICIENT_STOCK");
  });

  it("deve retornar 404 para produto inexistente", async () => {
    app = await buildApp({ logger: false });

    const response = await app.inject({
      method: "POST",
      url: "/api/v1/checkout",
      headers: {
        "content-type": "application/json",
        "idempotency-key": randomUUID(),
      },
      payload: {
        items: [{ productId: "produto-inexistente", quantity: 1 }],
      },
    });

    assert.equal(response.statusCode, 404);
  });
});
