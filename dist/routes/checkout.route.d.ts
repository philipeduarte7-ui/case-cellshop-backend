import type { FastifyPluginAsync } from "fastify";
import type { CheckoutService } from "../services/checkout.service.js";
export interface CheckoutRouteDeps {
    readonly checkoutService: CheckoutService;
}
export declare const checkoutRoute: (deps: CheckoutRouteDeps) => FastifyPluginAsync;
//# sourceMappingURL=checkout.route.d.ts.map