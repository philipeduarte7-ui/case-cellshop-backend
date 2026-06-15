import type { Product } from "../domain/product.js";
export interface ProductRepository {
    findAll(): Promise<readonly Product[]>;
    findById(id: string): Promise<Product | null>;
    reserveStock(items: ReadonlyArray<{
        productId: string;
        quantity: number;
    }>): Promise<readonly Product[]>;
}
//# sourceMappingURL=product.repository.interface.d.ts.map