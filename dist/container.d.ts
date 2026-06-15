import type { AppConfig } from "./config/env.js";
import type { CachePort } from "./infrastructure/cache/cache.interface.js";
import type { ProductRepository } from "./repositories/product.repository.interface.js";
import type { OrderRepository } from "./repositories/order.repository.interface.js";
import type { IdempotencyRepository } from "./repositories/idempotency.repository.interface.js";
import type { QueuePort } from "./infrastructure/queue/queue.interface.js";
import { AsyncLock } from "./infrastructure/concurrency/async-lock.js";
import { type FakeErpGatewayOptions } from "./infrastructure/erp/fake-erp.gateway.js";
import { MetricsRegistry } from "./observability/metrics.js";
import { ProductService } from "./services/product.service.js";
import { CheckoutService } from "./services/checkout.service.js";
import { OrderService } from "./services/order.service.js";
import { ErpWorker } from "./workers/erp.worker.js";
export interface AppDependencies {
    readonly config: AppConfig;
    readonly cache: CachePort;
    readonly metrics: MetricsRegistry;
    readonly productRepository: ProductRepository;
    readonly orderRepository: OrderRepository;
    readonly idempotencyRepository: IdempotencyRepository;
    readonly queue: QueuePort;
    readonly productService: ProductService;
    readonly checkoutService: CheckoutService;
    readonly orderService: OrderService;
    readonly erpWorker: ErpWorker;
    readonly stockLock: AsyncLock;
}
export interface CreateDependenciesOptions {
    readonly erp?: Partial<FakeErpGatewayOptions>;
}
export declare function createDependencies(config: AppConfig, options?: CreateDependenciesOptions): AppDependencies;
//# sourceMappingURL=container.d.ts.map