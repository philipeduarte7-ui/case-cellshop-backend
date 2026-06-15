import type { CheckoutJob } from "../infrastructure/queue/queue.interface.js";
import type { ErpGateway } from "../infrastructure/erp/fake-erp.gateway.js";
import type { MetricsRegistry } from "../observability/metrics.js";
import type { OrderRepository } from "../repositories/order.repository.interface.js";
export declare class ErpWorker {
    private readonly orderRepository;
    private readonly erpGateway;
    private readonly metrics;
    constructor(orderRepository: OrderRepository, erpGateway: ErpGateway, metrics: MetricsRegistry);
    process(job: CheckoutJob): Promise<void>;
}
//# sourceMappingURL=erp.worker.d.ts.map