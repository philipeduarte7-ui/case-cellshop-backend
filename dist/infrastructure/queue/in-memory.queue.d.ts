import type { CheckoutJob, QueuePort } from "./queue.interface.js";
export interface InMemoryQueueOptions {
    readonly concurrency: number;
    readonly maxRetries: number;
    readonly backoffMs: number[];
}
export declare class InMemoryQueue implements QueuePort {
    private readonly options;
    private readonly pending;
    private handler;
    private activeWorkers;
    private stopped;
    constructor(options: InMemoryQueueOptions);
    enqueue(job: CheckoutJob): Promise<void>;
    start(handler: (job: CheckoutJob) => Promise<void>): void;
    getDepth(): number;
    stop(): Promise<void>;
    private pump;
    private processItem;
}
//# sourceMappingURL=in-memory.queue.d.ts.map