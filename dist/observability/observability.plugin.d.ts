import type { FastifyInstance } from "fastify";
import type { MetricsRegistry } from "./metrics.js";
export interface ObservabilityDeps {
    readonly metrics: MetricsRegistry;
}
export declare function registerObservability(app: FastifyInstance, deps: ObservabilityDeps): void;
declare module "fastify" {
    interface FastifyRequest {
        correlationId: string;
        orderId?: string;
    }
}
//# sourceMappingURL=observability.plugin.d.ts.map