import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import {
  getCorrelationId,
  requestContext,
} from "./correlation.context.js";
import type { MetricsRegistry } from "./metrics.js";

export interface ObservabilityDeps {
  readonly metrics: MetricsRegistry;
}

export function registerObservability(
  app: FastifyInstance,
  deps: ObservabilityDeps,
): void {
  app.addHook("onRequest", async (request, reply) => {
    const correlationId =
      (request.headers["x-correlation-id"] as string | undefined) ??
      randomUUID();

    requestContext.enterWith({ correlationId });
    request.correlationId = correlationId;

    reply.header("X-Correlation-Id", correlationId);
    reply.header("X-Request-Id", correlationId);

    if (typeof request.log.child === "function") {
      request.log = request.log.child({ correlationId });
    }
  });

  app.addHook("onResponse", async (request, reply) => {
    const route =
      request.routeOptions.url ?? request.url.split("?")[0] ?? "unknown";

    deps.metrics.recordHttpRequest(
      request.method,
      route,
      reply.statusCode,
      reply.elapsedTime / 1000,
    );

    if (typeof request.log.info === "function") {
      request.log.info(
        {
          correlationId: getCorrelationId(),
          method: request.method,
          url: request.url,
          route,
          statusCode: reply.statusCode,
          durationMs: reply.elapsedTime,
          orderId: request.orderId,
        },
        "request completed",
      );
    }
  });
}

declare module "fastify" {
  interface FastifyRequest {
    correlationId: string;
    orderId?: string;
  }
}
