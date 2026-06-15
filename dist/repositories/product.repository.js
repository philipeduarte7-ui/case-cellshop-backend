import { DomainError } from "../domain/errors.js";
export class InMemoryProductRepository {
    products;
    stockLock;
    constructor(seed, stockLock) {
        this.products = new Map(seed.map((product) => [product.id, { ...product }]));
        this.stockLock = stockLock;
    }
    async findAll() {
        return [...this.products.values()].filter((product) => product.stock >= 0);
    }
    async findById(id) {
        return this.products.get(id) ?? null;
    }
    async reserveStock(items) {
        return this.stockLock.runExclusive(async () => {
            const sortedItems = [...items].sort((a, b) => a.productId.localeCompare(b.productId));
            for (const item of sortedItems) {
                const product = this.products.get(item.productId);
                if (!product) {
                    throw new DomainError("PRODUCT_NOT_FOUND", `Produto não encontrado: ${item.productId}`, { productId: item.productId });
                }
                if (product.stock < item.quantity) {
                    throw new DomainError("INSUFFICIENT_STOCK", `Estoque insuficiente para o produto ${item.productId}`, {
                        productId: item.productId,
                        requested: item.quantity,
                        available: product.stock,
                    });
                }
            }
            const snapshots = [];
            for (const item of sortedItems) {
                const product = this.products.get(item.productId);
                const updated = {
                    ...product,
                    stock: product.stock - item.quantity,
                    updatedAt: new Date().toISOString(),
                };
                this.products.set(item.productId, updated);
                snapshots.push(updated);
            }
            return snapshots;
        });
    }
}
//# sourceMappingURL=product.repository.js.map