import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Product } from "../../src/domain/product.js";
import { InMemoryProductRepository } from "../../src/repositories/product.repository.js";
import { AsyncLock } from "../../src/infrastructure/concurrency/async-lock.js";

const lowStockProduct: Product = {
  id: "carregador-usb-c",
  name: "Carregador USB-C 20W",
  description: "Carregador rápido",
  priceCents: 7990,
  stock: 5,
  category: "chargers",
  createdAt: "2026-06-14T10:00:00.000Z",
  updatedAt: "2026-06-14T10:00:00.000Z",
};

describe("InMemoryProductRepository.reserveStock", () => {
  it("deve rejeitar reserva quando estoque é insuficiente", async () => {
    const repository = new InMemoryProductRepository(
      [lowStockProduct],
      new AsyncLock(),
    );

    await assert.rejects(
      () =>
        repository.reserveStock([
          { productId: "carregador-usb-c", quantity: 10 },
        ]),
      (error: Error) => {
        assert.equal((error as { code: string }).code, "INSUFFICIENT_STOCK");
        return true;
      },
    );
  });

  it("deve aceitar exatamente 5 reservas concorrentes com estoque 5", async () => {
    const repository = new InMemoryProductRepository(
      [lowStockProduct],
      new AsyncLock(),
    );

    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        repository
          .reserveStock([{ productId: "carregador-usb-c", quantity: 1 }])
          .then(() => "accepted" as const)
          .catch((error: Error) => {
            if ((error as { code: string }).code === "INSUFFICIENT_STOCK") {
              return "rejected" as const;
            }
            throw error;
          }),
      ),
    );

    const accepted = results.filter((result) => result === "accepted");
    const rejected = results.filter((result) => result === "rejected");

    assert.equal(accepted.length, 5);
    assert.equal(rejected.length, 5);

    const product = await repository.findById("carregador-usb-c");
    assert.equal(product?.stock, 0);
  });
});
