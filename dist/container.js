import { AsyncLock } from "./infrastructure/concurrency/async-lock.js";
import { MemoryCache } from "./infrastructure/cache/memory.cache.js";
import { InMemoryProductRepository } from "./repositories/product.repository.js";
import { InMemoryOrderRepository } from "./repositories/order.repository.js";
import { InMemoryIdempotencyRepository } from "./repositories/idempotency.repository.js";
import { InMemoryQueue } from "./infrastructure/queue/in-memory.queue.js";
import { FakeErpGateway, } from "./infrastructure/erp/fake-erp.gateway.js";
import { PRODUCTS_SEED } from "./infrastructure/seed/products.seed.js";
import { MetricsRegistry } from "./observability/metrics.js";
import { ProductService } from "./services/product.service.js";
import { CheckoutService } from "./services/checkout.service.js";
import { OrderService } from "./services/order.service.js";
import { ErpWorker } from "./workers/erp.worker.js";
export function createDependencies(config, options = {}) {
    const cache = new MemoryCache();
    const metrics = new MetricsRegistry();
    const stockLock = new AsyncLock();
    const productRepository = new InMemoryProductRepository(PRODUCTS_SEED, stockLock);
    const orderRepository = new InMemoryOrderRepository();
    const idempotencyRepository = new InMemoryIdempotencyRepository(config.idempotencyTtlHours);
    const queue = new InMemoryQueue({
        concurrency: config.queueConcurrency,
        maxRetries: 3,
        backoffMs: [100, 400, 1600],
    });
    const erpGateway = new FakeErpGateway({
        minDelayMs: options.erp?.minDelayMs ?? config.erpMinDelayMs,
        maxDelayMs: options.erp?.maxDelayMs ?? config.erpMaxDelayMs,
        failureRate: options.erp?.failureRate ?? config.erpFailureRate,
        ...(options.erp?.random ? { random: options.erp.random } : {}),
    });
    const erpWorker = new ErpWorker(orderRepository, erpGateway, metrics);
    const orderService = new OrderService(orderRepository);
    const productService = new ProductService(productRepository, cache, config.cacheTtlSeconds, metrics);
    const checkoutService = new CheckoutService(productRepository, orderRepository, idempotencyRepository, metrics, async (orderId, correlationId) => {
        await queue.enqueue({
            orderId,
            correlationId,
            enqueuedAt: new Date().toISOString(),
        });
        metrics.setQueueDepth(queue.getDepth());
    }, config.idempotencyTtlHours);
    queue.start(async (job) => {
        await erpWorker.process(job);
        metrics.setQueueDepth(queue.getDepth());
    });
    return {
        config,
        cache,
        metrics,
        productRepository,
        orderRepository,
        idempotencyRepository,
        queue,
        productService,
        checkoutService,
        orderService,
        erpWorker,
        stockLock,
    };
}
//# sourceMappingURL=container.js.map