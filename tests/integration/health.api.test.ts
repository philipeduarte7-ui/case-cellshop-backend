import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app.js";

describe("GET /health", () => {
  let app: FastifyInstance;

  after(async () => {
    if (app) {
      await app.close();
    }
  });

  it("deve retornar 200 com status ok", async () => {
    app = await buildApp({ logger: false });

    const response = await app.inject({
      method: "GET",
      url: "/health",
    });

    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.json(), {
      status: "ok",
      service: "case-cellshop-backend",
    });
  });
});
