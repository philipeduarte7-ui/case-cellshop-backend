export interface Span {
    readonly name: string;
    readonly traceId: string;
    readonly spanId: string;
    readonly parentSpanId?: string;
    readonly startTime: number;
    endTime?: number;
    readonly attributes: Record<string, string | number | boolean>;
}
export declare class TracingStub {
    startSpan(name: string, attributes?: Record<string, string | number | boolean>, parentSpanId?: string): Span;
    endSpan(span: Span): void;
    trace<T>(name: string, attributes: Record<string, string | number | boolean>, fn: () => Promise<T>): Promise<T>;
}
export declare const tracing: TracingStub;
//# sourceMappingURL=tracing.d.ts.map