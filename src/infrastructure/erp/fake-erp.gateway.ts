import type { Order } from "../../domain/order.js";

export class ErpUnavailableError extends Error {
  constructor(message = "ERP indisponível") {
    super(message);
    this.name = "ErpUnavailableError";
  }
}

export interface ErpGateway {
  sendOrder(order: Order): Promise<{ externalId: string }>;
}

export interface FakeErpGatewayOptions {
  readonly minDelayMs: number;
  readonly maxDelayMs: number;
  readonly failureRate: number;
  readonly random?: () => number;
}

export class FakeErpGateway implements ErpGateway {
  constructor(private readonly options: FakeErpGatewayOptions) {}

  async sendOrder(order: Order): Promise<{ externalId: string }> {
    const delay =
      this.options.minDelayMs +
      Math.floor(
        (this.options.maxDelayMs - this.options.minDelayMs + 1) *
          (this.options.random?.() ?? Math.random()),
      );

    await new Promise((resolve) => setTimeout(resolve, delay));

    const roll = this.options.random?.() ?? Math.random();
    if (roll < this.options.failureRate) {
      throw new ErpUnavailableError(
        `Falha simulada ao enviar pedido ${order.id} ao ERP`,
      );
    }

    return { externalId: `erp-${order.id}` };
  }
}
