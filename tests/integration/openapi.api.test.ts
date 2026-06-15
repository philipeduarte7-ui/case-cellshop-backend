import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app.js";

describe("OpenAPI", () => {
  let app: FastifyInstance;

  after(async () => {
    if (app) {
      await app.close();
    }
  });

  it("deve expor contrato em /openapi.json", async () => {
    app = await buildApp({ logger: false });

    const response = await app.inject({
      method: "GET",
      url: "/openapi.json",
    });

    assert.equal(response.statusCode, 200);

    const spec = response.json() as {
      openapi: string;
      paths: Record<string, unknown>;
    };

    assert.equal(spec.openapi, "3.0.3");
    assert.ok(spec.paths["/api/v1/products"]);
    assert.ok(spec.paths["/api/v1/checkout"]);
    assert.ok(spec.paths["/api/v1/orders/{orderId}/status"]);
  });

  it("deve servir Swagger UI em /docs", async () => {
    app = await buildApp({ logger: false });

    const response = await app.inject({
      method: "GET",
      url: "/docs",
    });

    assert.equal(response.statusCode, 200);
    assert.match(response.headers["content-type"] ?? "", /text\/html/);
    assert.match(response.body, /swagger-ui/);
  });
});
