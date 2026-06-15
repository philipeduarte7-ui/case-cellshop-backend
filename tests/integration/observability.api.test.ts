import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app.js";

describe("Observabilidade", () => {
  let app: FastifyInstance;

  after(async () => {
    if (app) {
      await app.close();
    }
  });

  it("deve propagar X-Correlation-Id no response", async () => {
    app = await buildApp({ logger: false });

    const correlationId = "test-correlation-id-123";
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/products",
      headers: { "x-correlation-id": correlationId },
    });

    assert.equal(response.headers["x-correlation-id"], correlationId);
    assert.equal(response.headers["x-request-id"], correlationId);
  });

  it("deve gerar X-Correlation-Id quando ausente", async () => {
    app = await buildApp({ logger: false });

    const response = await app.inject({
      method: "GET",
      url: "/health",
    });

    const correlationId = response.headers["x-correlation-id"];
    assert.ok(typeof correlationId === "string" && correlationId.length > 0);
    assert.equal(response.headers["x-request-id"], correlationId);
  });

  it("deve expor métricas Prometheus em /metrics", async () => {
    app = await buildApp({ logger: false });

    await app.inject({ method: "GET", url: "/api/v1/products" });
    await app.inject({ method: "GET", url: "/api/v1/products" });

    const response = await app.inject({
      method: "GET",
      url: "/metrics",
    });

    assert.equal(response.statusCode, 200);
    assert.match(response.headers["content-type"] ?? "", /text\/plain/);
    assert.match(response.body, /cache_hits_total/);
    assert.match(response.body, /cache_misses_total/);
    assert.match(response.body, /http_requests_total/);
  });
});
