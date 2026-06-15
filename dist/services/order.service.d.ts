import type { Order } from "../domain/order.js";
import type { OrderRepository } from "../repositories/order.repository.interface.js";
export declare class OrderService {
    private readonly orderRepository;
    constructor(orderRepository: OrderRepository);
    getStatus(orderId: string): Promise<Order>;
}
//# sourceMappingURL=order.service.d.ts.map