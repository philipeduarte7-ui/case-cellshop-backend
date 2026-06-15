import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { MemoryCache } from "../../src/infrastructure/cache/memory.cache.js";

describe("MemoryCache", () => {
  it("deve retornar null quando a chave não existe", async () => {
    const cache = new MemoryCache();

    const result = await cache.get<string>("missing");

    assert.equal(result, null);
  });

  it("deve armazenar e recuperar valor dentro do TTL", async () => {
    const cache = new MemoryCache();
    await cache.set("products:all", ["item"], 60);

    const result = await cache.get<string[]>("products:all");

    assert.deepEqual(result, ["item"]);
  });

  it("deve expirar valor após TTL", async () => {
    const cache = new MemoryCache();
    await cache.set("products:all", ["item"], 0);

    const result = await cache.get<string[]>("products:all");

    assert.equal(result, null);
  });
});
