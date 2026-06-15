import type { Order, OrderStatus } from "../domain/order.js";
import { DomainError } from "../domain/errors.js";
import type { OrderRepository } from "./order.repository.interface.js";

export class InMemoryOrderRepository implements OrderRepository {
  private readonly orders = new Map<string, Order>();

  async create(order: Order): Promise<Order> {
    this.orders.set(order.id, order);
    return order;
  }

  async findById(id: string): Promise<Order | null> {
    return this.orders.get(id) ?? null;
  }

  async updateStatus(
    id: string,
    status: OrderStatus,
    options: { failureReason?: string; sentToErpAt?: string } = {},
  ): Promise<Order> {
    const order = this.orders.get(id);

    if (!order) {
      throw new DomainError("ORDER_NOT_FOUND", `Pedido não encontrado: ${id}`, {
        orderId: id,
      });
    }

    const updated: Order = {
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
