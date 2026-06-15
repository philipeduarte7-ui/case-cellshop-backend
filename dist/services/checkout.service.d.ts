import type { CheckoutInput, CheckoutResult } from "../domain/order.js";
import type { MetricsRegistry } from "../observability/metrics.js";
import type { IdempotencyRepository } from "../repositories/idempotency.repository.interface.js";
import type { OrderRepository } from "../repositories/order.repository.interface.js";
import type { ProductRepository } from "../repositories/product.repository.interface.js";
export type EnqueueCheckoutHandler = (orderId: string, correlationId: string) => Promise<void>;
export declare class CheckoutService {
    private readonly productRepository;
    private readonly orderRepository;
    private readonly idempotencyRepository;
    private readonly metrics;
    private readonly enqueueCheckout;
    private readonly idempotencyTtlHours;
    constructor(productRepository: ProductRepository, orderRepository: OrderRepository, idempotencyRepository: IdempotencyRepository, metrics: MetricsRegistry, enqueueCheckout: EnqueueCheckoutHandler, idempotencyTtlHours: number);
    startCheckout(input: CheckoutInput): Promise<CheckoutResult>;
}
//# sourceMappingURL=checkout.service.d.ts.map