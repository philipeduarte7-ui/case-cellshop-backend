import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app.js";

describe("GET /api/v1/products", () => {
  let app: FastifyInstance;

  after(async () => {
    if (app) {
      await app.close();
    }
  });

  it("deve retornar catálogo com cache MISS na primeira chamada", async () => {
    app = await buildApp({ logger: false });

    const response = await app.inject({
      method: "GET",
      url: "/api/v1/products",
    });

    assert.equal(response.statusCode, 200);
    assert.equal(response.headers["x-cache"], "MISS");

    const body = response.json() as {
      data: Array<{ id: string }>;
      meta: { count: number; cache: string };
    };

    assert.ok(body.data.length >= 5);
    assert.equal(body.meta.cache, "MISS");
    assert.equal(body.meta.count, body.data.length);
  });

  it("deve retornar cache HIT na segunda chamada", async () => {
    app = await buildApp({ logger: false });

    await app.inject({ method: "GET", url: "/api/v1/products" });
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/products",
    });

    assert.equal(response.statusCode, 200);
    assert.equal(response.headers["x-cache"], "HIT");

    const body = response.json() as { meta: { cache: string } };
    assert.equal(body.meta.cache, "HIT");
  });
});
