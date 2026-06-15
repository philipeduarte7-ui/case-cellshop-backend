import { randomUUID } from "node:crypto";
import { getCorrelationId, requestContext, } from "./correlation.context.js";
export function registerObservability(app, deps) {
    app.addHook("onRequest", async (request, reply) => {
        const correlationId = request.headers["x-correlation-id"] ??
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
        const route = request.routeOptions.url ?? request.url.split("?")[0] ?? "unknown";
        deps.metrics.recordHttpRequest(request.method, route, reply.statusCode, reply.elapsedTime / 1000);
        if (typeof request.log.info === "function") {
            request.log.info({
                correlationId: getCorrelationId(),
                method: request.method,
                url: request.url,
                route,
                statusCode: reply.statusCode,
                durationMs: reply.elapsedTime,
                orderId: request.orderId,
            }, "request completed");
        }
    });
}
//# sourceMappingURL=observability.plugin.js.map