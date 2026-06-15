import { tracing } from "../observability/tracing.js";
export class ErpWorker {
    orderRepository;
    erpGateway;
    metrics;
    constructor(orderRepository, erpGateway, metrics) {
        this.orderRepository = orderRepository;
        this.erpGateway = erpGateway;
        this.metrics = metrics;
    }
    async process(job) {
        return tracing.trace("worker.processOrder", { orderId: job.orderId, correlationId: job.correlationId }, async () => {
            const current = await this.orderRepository.findById(job.orderId);
            if (!current) {
                return;
            }
            if (current.status === "SENT_TO_ERP" || current.status === "FAILED") {
                return;
            }
            await this.orderRepository.updateStatus(job.orderId, "PROCESSING");
            const order = await this.orderRepository.findById(job.orderId);
            if (!order) {
                return;
            }
            try {
                await tracing.trace("erp.sendOrder", { orderId: job.orderId }, async () => this.erpGateway.sendOrder(order));
                await this.orderRepository.updateStatus(job.orderId, "SENT_TO_ERP", {
                    sentToErpAt: new Date().toISOString(),
                });
                this.metrics.recordCheckoutProcessed("success");
            }
            catch (error) {
                const message = error instanceof Error ? error.message : "Falha desconhecida no ERP";
                await this.orderRepository.updateStatus(job.orderId, "FAILED", {
                    failureReason: message,
                });
                this.metrics.recordCheckoutProcessed("failure");
            }
        });
    }
}
//# sourceMappingURL=erp.worker.js.map