import { tracing } from "../observability/tracing.js";
const CACHE_KEY = "products:all";
const CACHE_RESOURCE = "products";
export class ProductService {
    productRepository;
    cache;
    cacheTtlSeconds;
    metrics;
    constructor(productRepository, cache, cacheTtlSeconds, metrics) {
        this.productRepository = productRepository;
        this.cache = cache;
        this.cacheTtlSeconds = cacheTtlSeconds;
        this.metrics = metrics;
    }
    async listProducts() {
        return tracing.trace("product.list", { resource: CACHE_RESOURCE }, async () => {
            const cached = await tracing.trace("cache.get", { key: CACHE_KEY }, async () => this.cache.get(CACHE_KEY));
            if (cached) {
                this.metrics?.recordCacheHit(CACHE_RESOURCE);
                return { items: cached, cacheHit: true };
            }
            this.metrics?.recordCacheMiss(CACHE_RESOURCE);
            const products = await tracing.trace("repository.findAll", { entity: "product" }, async () => this.productRepository.findAll());
            const items = products.map((product) => ({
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
//# sourceMappingURL=product.service.js.map