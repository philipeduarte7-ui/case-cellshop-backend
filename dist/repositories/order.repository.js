import { DomainError } from "../domain/errors.js";
export class InMemoryOrderRepository {
    orders = new Map();
    async create(order) {
        this.orders.set(order.id, order);
        return order;
    }
    async findById(id) {
        return this.orders.get(id) ?? null;
    }
    async updateStatus(id, status, options = {}) {
        const order = this.orders.get(id);
        if (!order) {
            throw new DomainError("ORDER_NOT_FOUND", `Pedido não encontrado: ${id}`, {
                orderId: id,
            });
        }
        const updated = {
            ...order,
            status,
            updatedAt: new Date().toISOString(),
            ...(options.failureReason !== undefined
                ? { failureReason: options.failureReason }
                : {}),
            ...(options.sentToErpAt !== undefined
                ? { sentToErpAt: options.sentToErpAt }
                : {}),
        };
        this.orders.set(id, updated);
        return updated;
    }
}
//# sourceMappingURL=order.repository.js.map