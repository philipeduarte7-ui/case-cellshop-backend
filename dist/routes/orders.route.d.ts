import type { FastifyPluginAsync } from "fastify";
import type { OrderService } from "../services/order.service.js";
export interface OrdersRouteDeps {
    readonly orderService: OrderService;
}
export declare const ordersRoute: (deps: OrdersRouteDeps) => FastifyPluginAsync;
//# sourceMappingURL=orders.route.d.ts.map