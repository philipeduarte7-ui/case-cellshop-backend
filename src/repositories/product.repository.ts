import type { Product } from "../domain/product.js";
import { DomainError } from "../domain/errors.js";
import type { AsyncLock } from "../infrastructure/concurrency/async-lock.js";
import type { ProductRepository } from "./product.repository.interface.js";

export class InMemoryProductRepository implements ProductRepository {
  private readonly products: Map<string, Product>;
  private readonly stockLock: AsyncLock;

  constructor(seed: readonly Product[], stockLock: AsyncLock) {
    this.products = new Map(seed.map((product) => [product.id, { ...product }]));
    this.stockLock = stockLock;
  }

  async findAll(): Promise<readonly Product[]> {
    return [...this.products.values()].filter((product) => product.stock >= 0);
  }

  async findById(id: string): Promise<Product | null> {
    return this.products.get(id) ?? null;
  }

  async reserveStock(
    items: ReadonlyArray<{ productId: string; quantity: number }>,
  ): Promise<readonly Product[]> {
    return this.stockLock.runExclusive(async () => {
      const sortedItems = [...items].sort((a, b) =>
        a.productId.localeCompare(b.productId),
      );

      for (const item of sortedItems) {
        const product = this.products.get(item.productId);

        if (!product) {
          throw new DomainError(
            "PRODUCT_NOT_FOUND",
            `Produto não encontrado: ${item.productId}`,
            { productId: item.productId },
          );
        }

        if (product.stock < item.quantity) {
          throw new DomainError(
            "INSUFFICIENT_STOCK",
            `Estoque insuficiente para o produto ${item.productId}`,
            {
              productId: item.productId,
              requested: item.quantity,
              available: product.stock,
            },
          );
        }
      }

      const snapshots: Product[] = [];

      for (const item of sortedItems) {
        const product = this.products.get(item.productId)!;
        const updated: Product = {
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
