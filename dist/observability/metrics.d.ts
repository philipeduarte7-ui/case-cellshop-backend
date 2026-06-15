type Labels = Record<string, string>;
export declare class MetricsRegistry {
    private readonly counters;
    private readonly gauges;
    incrementCounter(name: string, labels?: Labels, value?: number): void;
    setGauge(name: string, labels: Labels, value: number): void;
    recordHttpRequest(method: string, route: string, statusCode: number, _durationSeconds: number): void;
    recordCacheHit(resource: string): void;
    recordCacheMiss(resource: string): void;
    recordCheckoutRequest(result: string): void;
    recordCheckoutEnqueued(): void;
    recordCheckoutProcessed(status: "success" | "failure"): void;
    recordStockConflict(): void;
    setQueueDepth(depth: number): void;
    serialize(): string;
}
export {};
//# sourceMappingURL=metrics.d.ts.map