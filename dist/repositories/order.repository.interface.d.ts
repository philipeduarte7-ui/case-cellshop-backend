import type { Order, OrderStatus } from "../domain/order.js";
export interface OrderRepository {
    create(order: Order): Promise<Order>;
    findById(id: string): Promise<Order | null>;
    updateStatus(id: string, status: OrderStatus, options?: {
        failureReason?: string;
        sentToErpAt?: string;
    }): Promise<Order>;
}
//# sourceMappingURL=order.repository.interface.d.ts.map