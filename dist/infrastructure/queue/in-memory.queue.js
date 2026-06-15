export class InMemoryQueue {
    options;
    pending = [];
    handler = null;
    activeWorkers = 0;
    stopped = false;
    constructor(options) {
        this.options = options;
    }
    async enqueue(job) {
        if (this.stopped) {
            throw new Error("Fila encerrada");
        }
        this.pending.push({ job, attempts: 0 });
        this.pump();
    }
    start(handler) {
        this.handler = handler;
        this.pump();
    }
    getDepth() {
        return this.pending.length + this.activeWorkers;
    }
    async stop() {
        this.stopped = true;
        while (this.activeWorkers > 0 || this.pending.length > 0) {
            await new Promise((resolve) => setTimeout(resolve, 10));
        }
    }
    pump() {
        if (!this.handler || this.stopped) {
            return;
        }
        while (this.activeWorkers < this.options.concurrency &&
            this.pending.length > 0) {
            const item = this.pending.shift();
            if (!item) {
                return;
            }
            this.activeWorkers += 1;
            void this.processItem(item).finally(() => {
                this.activeWorkers -= 1;
                this.pump();
            });
        }
    }
    async processItem(item) {
        if (!this.handler) {
            return;
        }
        try {
            await this.handler(item.job);
        }
        catch {
            const nextAttempts = item.attempts + 1;
            if (nextAttempts <= this.options.maxRetries) {
                const backoff = this.options.backoffMs[nextAttempts - 1] ??
                    this.options.backoffMs.at(-1) ??
                    100;
                await new Promise((resolve) => setTimeout(resolve, backoff));
                this.pending.push({ job: item.job, attempts: nextAttempts });
            }
        }
    }
}
//# sourceMappingURL=in-memory.queue.js.map