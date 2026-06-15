import type { ProductListItem, ProductListResult } from "../domain/product.js";
import type { CachePort } from "../infrastructure/cache/cache.interface.js";
import type { MetricsRegistry } from "../observability/metrics.js";
import { tracing } from "../observability/tracing.js";
import type { ProductRepository } from "../repositories/product.repository.interface.js";

const CACHE_KEY = "products:all";
const CACHE_RESOURCE = "products";

export class ProductService {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly cache: CachePort,
    private readonly cacheTtlSeconds: number,
    private readonly metrics?: MetricsRegistry,
  ) {}

  async listProducts(): Promise<ProductListResult> {
    return tracing.trace("product.list", { resource: CACHE_RESOURCE }, async () => {
      const cached = await tracing.trace(
        "cache.get",
        { key: CACHE_KEY },
        async () => this.cache.get<readonly ProductListItem[]>(CACHE_KEY),
      );

      if (cached) {
        this.metrics?.recordCacheHit(CACHE_RESOURCE);
        return { items: cached, cacheHit: true };
      }

      this.metrics?.recordCacheMiss(CACHE_RESOURCE);

      const products = await tracing.trace(
        "repository.findAll",
        { entity: "product" },
        async () => this.productRepository.findAll(),
      );
    const items: ProductListItem[] = products.map((product) => ({
      id: product.id,
      name: product.name,
      description: product.description,
      priceCents: product.priceCents,
      stock: product.stock,
      category: product.category,
    }));

    await this.cache.set(CACHE_KEY, items, this.cacheTtlSeconds);

    return { items, cacheHit: false };
    });
  }
}
