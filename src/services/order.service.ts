import type { Order } from "../domain/order.js";
import { DomainError } from "../domain/errors.js";
import type { OrderRepository } from "../repositories/order.repository.interface.js";

export class OrderService {
  constructor(private readonly orderRepository: OrderRepository) {}

  async getStatus(orderId: string): Promise<Order> {
    const order = await this.orderRepository.findById(orderId);

    if (!order) {
      throw new DomainError("ORDER_NOT_FOUND", `Pedido não encontrado: ${orderId}`, {
        orderId,
      });
    }

    return order;
  }
}
