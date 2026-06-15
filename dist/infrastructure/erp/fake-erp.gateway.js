export class ErpUnavailableError extends Error {
    constructor(message = "ERP indisponível") {
        super(message);
        this.name = "ErpUnavailableError";
    }
}
export class FakeErpGateway {
    options;
    constructor(options) {
        this.options = options;
    }
    async sendOrder(order) {
        const delay = this.options.minDelayMs +
            Math.floor((this.options.maxDelayMs - this.options.minDelayMs + 1) *
                (this.options.random?.() ?? Math.random()));
        await new Promise((resolve) => setTimeout(resolve, delay));
        const roll = this.options.random?.() ?? Math.random();
        if (roll < this.options.failureRate) {
            throw new ErpUnavailableError(`Falha simulada ao enviar pedido ${order.id} ao ERP`);
        }
        return { externalId: `erp-${order.id}` };
    }
}
//# sourceMappingURL=fake-erp.gateway.js.map