import type { Product } from "../domain/product.js";
import type { AsyncLock } from "../infrastructure/concurrency/async-lock.js";
import type { ProductRepository } from "./product.repository.interface.js";
export declare class InMemoryProductRepository implements ProductRepository {
    private readonly products;
    private readonly stockLock;
    constructor(seed: readonly Product[], stockLock: AsyncLock);
    findAll(): Promise<readonly Product[]>;
    findById(id: string): Promise<Product | null>;
    reserveStock(items: ReadonlyArray<{
        productId: string;
        quantity: number;
    }>): Promise<readonly Product[]>;
}
//# sourceMappingURL=product.repository.d.ts.map