export interface CheckoutJob {
    readonly orderId: string;
    readonly correlationId: string;
    readonly enqueuedAt: string;
}
export interface QueuePort {
    enqueue(job: CheckoutJob): Promise<void>;
    start(handler: (job: CheckoutJob) => Promise<void>): void;
    getDepth(): number;
    stop(): Promise<void>;
}
//# sourceMappingURL=queue.interface.d.ts.map