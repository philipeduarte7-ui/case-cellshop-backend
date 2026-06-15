import { randomUUID } from "node:crypto";
import { getCorrelationId } from "./correlation.context.js";

export interface Span {
  readonly name: string;
  readonly traceId: string;
  readonly spanId: string;
  readonly parentSpanId?: string;
  readonly startTime: number;
  endTime?: number;
  readonly attributes: Record<string, string | number | boolean>;
}

export class TracingStub {
  startSpan(
    name: string,
    attributes: Record<string, string | number | boolean> = {},
    parentSpanId?: string,
  ): Span {
    return {
      name,
      traceId: getCorrelationId() ?? randomUUID(),
      spanId: randomUUID(),
      ...(parentSpanId !== undefined ? { parentSpanId } : {}),
      startTime: Date.now(),
      attributes,
    };
  }

  endSpan(span: Span): void {
    span.endTime = Date.now();

    console.info(
      JSON.stringify({
        event: "span.end",
        name: span.name,
        traceId: span.traceId,
        spanId: span.spanId,
        parentSpanId: span.parentSpanId,
        durationMs: span.endTime - span.startTime,
        attributes: span.attributes,
      }),
    );
  }

  async trace<T>(
    name: string,
    attributes: Record<string, string | number | boolean>,
    fn: () => Promise<T>,
  ): Promise<T> {
    const span = this.startSpan(name, attributes);

    try {
      return await fn();
    } finally {
      this.endSpan(span);
    }
  }
}

export const tracing = new TracingStub();
