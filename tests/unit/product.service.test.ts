import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Product } from "../../src/domain/product.js";
import { MemoryCache } from "../../src/infrastructure/cache/memory.cache.js";
import { AsyncLock } from "../../src/infrastructure/concurrency/async-lock.js";
import { InMemoryProductRepository } from "../../src/repositories/product.repository.js";
import { ProductService } from "../../src/services/product.service.js";

const sampleProducts: Product[] = [
  {
    id: "case-iphone-15",
    name: "Capinha iPhone 15",
    description: "Capinha de silicone",
    priceCents: 4990,
    stock: 100,
    category: "cases",
    createdAt: "2026-06-14T10:00:00.000Z",
    updatedAt: "2026-06-14T10:00:00.000Z",
  },
];

describe("ProductService", () => {
  it("deve retornar cache miss na primeira consulta", async () => {
    const repository = new InMemoryProductRepository(sampleProducts, new AsyncLock());
    const cache = new MemoryCache();
    const service = new ProductService(repository, cache, 60);

    const result = await service.listProducts();

    assert.equal(result.cacheHit, false);
    assert.equal(result.items.length, 1);
    assert.equal(result.items[0]?.id, "case-iphone-15");
  });

  it("deve retornar cache hit na segunda consulta", async () => {
    const repository = new InMemoryProductRepository(sampleProducts, new AsyncLock());
    const cache = new MemoryCache();
    const service = new ProductService(repository, cache, 60);

    await service.listProducts();
    const result = await service.listProducts();

    assert.equal(result.cacheHit, true);
    assert.equal(result.items.length, 1);
  });
});
