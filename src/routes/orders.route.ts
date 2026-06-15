import type { FastifyPluginAsync } from "fastify";
import type { OrderService } from "../services/order.service.js";

export interface OrdersRouteDeps {
  readonly orderService: OrderService;
}

export const ordersRoute = (deps: OrdersRouteDeps): FastifyPluginAsync => {
  return async (app) => {
    app.get("/orders/:orderId/status", async (request) => {
      const { orderId } = request.params as { orderId: string };
      const order = await deps.orderService.getStatus(orderId);

      return {
        orderId: order.id,
        status: order.status,
        items: order.items,
        totalCents: order.totalCents,
        failureReason: order.failureReason ?? null,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
        sentToErpAt: order.sentToErpAt ?? null,
      };
    });
  };
};
