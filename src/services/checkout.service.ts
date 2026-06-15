import { randomUUID } from "node:crypto";
import type {
  CheckoutInput,
  CheckoutResult,
  Order,
  OrderItem,
} from "../domain/order.js";
import { hashCheckoutPayload } from "../domain/checkout.utils.js";
import { DomainError } from "../domain/errors.js";
import type { MetricsRegistry } from "../observability/metrics.js";
import { tracing } from "../observability/tracing.js";
import type { IdempotencyRepository } from "../repositories/idempotency.repository.interface.js";
import type { OrderRepository } from "../repositories/order.repository.interface.js";
import type { ProductRepository } from "../repositories/product.repository.interface.js";

export type EnqueueCheckoutHandler = (orderId: string, correlationId: string) => Promise<void>;

export class CheckoutService {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly orderRepository: OrderRepository,
    private readonly idempotencyRepository: IdempotencyRepository,
    private readonly metrics: MetricsRegistry,
    private readonly enqueueCheckout: EnqueueCheckoutHandler,
    private readonly idempotencyTtlHours: number,
  ) {}

  async startCheckout(input: CheckoutInput): Promise<CheckoutResult> {
    return tracing.trace(
      "checkout.start",
      {
        correlationId: input.correlationId,
        itemCount: input.items.length,
      },
      async () => {
        const payloadHash = hashCheckoutPayload(input.items);
        const existing = await this.idempotencyRepository.findByKey(
          input.idempotencyKey,
        );

        if (existing) {
          if (existing.payloadHash !== payloadHash) {
            throw new DomainError(
              "IDEMPOTENCY_CONFLICT",
              "Idempotency-Key já utilizada com payload diferente",
              { idempotencyKey: input.idempotencyKey },
            );
          }

          this.metrics.recordCheckoutRequest("accepted");
          return {
            orderId: existing.orderId,
            status: existing.status,
            correlationId: input.correlationId,
          };
        }

        try {
          const reservedProducts = await tracing.trace(
            "checkout.reserveStock",
            { itemCount: input.items.length },
            async () => this.productRepository.reserveStock(input.items),
          );

          const priceByProduct = new Map(
            reservedProducts.map((product) => [product.id, product.priceCents]),
          );

          const orderItems: OrderItem[] = input.items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            unitPriceCents: priceByProduct.get(item.productId)!,
          }));

          const totalCents = orderItems.reduce(
            (sum, item) => sum + item.unitPriceCents * item.quantity,
            0,
          );

          const now = new Date().toISOString();
          const order: Order = {
            id: randomUUID(),
            status: "PENDING",
            items: orderItems,
            totalCents,
            idempotencyKey: input.idempotencyKey,
            correlationId: input.correlationId,
            createdAt: now,
            updatedAt: now,
          };

          await this.orderRepository.create(order);

          await this.idempotencyRepository.save({
            key: input.idempotencyKey,
            payloadHash,
            orderId: order.id,
            status: order.status,
            httpStatus: 202,
            createdAt: now,
            expiresAt: new Date(
              Date.now() + this.idempotencyTtlHours * 60 * 60 * 1000,
            ).toISOString(),
          });

          await tracing.trace(
            "queue.enqueue",
            { orderId: order.id },
            async () => this.enqueueCheckout(order.id, input.correlationId),
          );

          this.metrics.recordCheckoutRequest("accepted");
          this.metrics.recordCheckoutEnqueued();

          return {
            orderId: order.id,
            status: order.status,
            correlationId: input.correlationId,
          };
        } catch (error) {
          if (error instanceof DomainError) {
            if (error.code === "INSUFFICIENT_STOCK") {
              this.metrics.recordCheckoutRequest("rejected_stock");
              this.metrics.recordStockConflict();
            }
          }

          throw error;
        }
      },
    );
  }
}
