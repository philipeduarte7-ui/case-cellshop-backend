import type { FastifyPluginAsync } from "fastify";
import type { MetricsRegistry } from "../observability/metrics.js";

export interface MetricsRouteDeps {
  readonly metrics: MetricsRegistry;
}

export const metricsRoute = (
  deps: MetricsRouteDeps,
): FastifyPluginAsync => {
  return async (app) => {
    app.get("/metrics", async (_request, reply) => {
      reply.header("Content-Type", "text/plain; version=0.0.4; charset=utf-8");
      return deps.metrics.serialize();
    });
  };
};
