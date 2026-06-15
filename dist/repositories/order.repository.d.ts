import type { Order, OrderStatus } from "../domain/order.js";
import type { OrderRepository } from "./order.repository.interface.js";
export declare class InMemoryOrderRepository implements OrderRepository {
    private readonly orders;
    create(order: Order): Promise<Order>;
    findById(id: string): Promise<Order | null>;
    updateStatus(id: string, status: OrderStatus, options?: {
        failureReason?: string;
        sentToErpAt?: string;
    }): Promise<Order>;
}
//# sourceMappingURL=order.repository.d.ts.map