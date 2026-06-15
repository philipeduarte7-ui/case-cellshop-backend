import type { CheckoutJob } from "../infrastructure/queue/queue.interface.js";
import type { ErpGateway } from "../infrastructure/erp/fake-erp.gateway.js";
import type { MetricsRegistry } from "../observability/metrics.js";
import { tracing } from "../observability/tracing.js";
import type { OrderRepository } from "../repositories/order.repository.interface.js";

export class ErpWorker {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly erpGateway: ErpGateway,
    private readonly metrics: MetricsRegistry,
  ) {}

  async process(job: CheckoutJob): Promise<void> {
    return tracing.trace(
      "worker.processOrder",
      { orderId: job.orderId, correlationId: job.correlationId },
      async () => {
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
          await tracing.trace(
            "erp.sendOrder",
            { orderId: job.orderId },
            async () => this.erpGateway.sendOrder(order),
          );
          await this.orderRepository.updateStatus(job.orderId, "SENT_TO_ERP", {
            sentToErpAt: new Date().toISOString(),
          });
          this.metrics.recordCheckoutProcessed("success");
        } catch (error) {
          const message =
            error instanceof Error ? error.message : "Falha desconhecida no ERP";

          await this.orderRepository.updateStatus(job.orderId, "FAILED", {
            failureReason: message,
          });
          this.metrics.recordCheckoutProcessed("failure");
        }
      },
    );
  }
}
