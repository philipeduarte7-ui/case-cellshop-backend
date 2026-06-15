import { DomainError } from "../domain/errors.js";
export class OrderService {
    orderRepository;
    constructor(orderRepository) {
        this.orderRepository = orderRepository;
    }
    async getStatus(orderId) {
        const order = await this.orderRepository.findById(orderId);
        if (!order) {
            throw new DomainError("ORDER_NOT_FOUND", `Pedido não encontrado: ${orderId}`, {
                orderId,
            });
        }
        return order;
    }
}
//# sourceMappingURL=order.service.js.map