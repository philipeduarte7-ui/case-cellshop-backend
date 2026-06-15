import type { FastifyPluginAsync } from "fastify";
import type { MetricsRegistry } from "../observability/metrics.js";
export interface MetricsRouteDeps {
    readonly metrics: MetricsRegistry;
}
export declare const metricsRoute: (deps: MetricsRouteDeps) => FastifyPluginAsync;
//# sourceMappingURL=metrics.route.d.ts.map