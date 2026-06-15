import { randomUUID } from "node:crypto";
import { getCorrelationId } from "./correlation.context.js";
export class TracingStub {
    startSpan(name, attributes = {}, parentSpanId) {
        return {
            name,
            traceId: getCorrelationId() ?? randomUUID(),
            spanId: randomUUID(),
            ...(parentSpanId !== undefined ? { parentSpanId } : {}),
            startTime: Date.now(),
            attributes,
        };
    }
    endSpan(span) {
        span.endTime = Date.now();
        console.info(JSON.stringify({
            event: "span.end",
            name: span.name,
            traceId: span.traceId,
            spanId: span.spanId,
            parentSpanId: span.parentSpanId,
            durationMs: span.endTime - span.startTime,
            attributes: span.attributes,
        }));
    }
    async trace(name, attributes, fn) {
        const span = this.startSpan(name, attributes);
        try {
            return await fn();
        }
        finally {
            this.endSpan(span);
        }
    }
}
export const tracing = new TracingStub();
//# sourceMappingURL=tracing.js.map