import type { ProductListResult } from "../domain/product.js";
import type { CachePort } from "../infrastructure/cache/cache.interface.js";
import type { MetricsRegistry } from "../observability/metrics.js";
import type { ProductRepository } from "../repositories/product.repository.interface.js";
export declare class ProductService {
    private readonly productRepository;
    private readonly cache;
    private readonly cacheTtlSeconds;
    private readonly metrics?;
    constructor(productRepository: ProductRepository, cache: CachePort, cacheTtlSeconds: number, metrics?: MetricsRegistry | undefined);
    listProducts(): Promise<ProductListResult>;
}
//# sourceMappingURL=product.service.d.ts.map