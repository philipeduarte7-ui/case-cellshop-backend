import type { CheckoutJob, QueuePort } from "./queue.interface.js";

interface QueueItem {
  readonly job: CheckoutJob;
  readonly attempts: number;
}

export interface InMemoryQueueOptions {
  readonly concurrency: number;
  readonly maxRetries: number;
  readonly backoffMs: number[];
}

export class InMemoryQueue implements QueuePort {
  private readonly pending: QueueItem[] = [];
  private handler: ((job: CheckoutJob) => Promise<void>) | null = null;
  private activeWorkers = 0;
  private stopped = false;

  constructor(private readonly options: InMemoryQueueOptions) {}

  async enqueue(job: CheckoutJob): Promise<void> {
    if (this.stopped) {
      throw new Error("Fila encerrada");
    }

    this.pending.push({ job, attempts: 0 });
    this.pump();
  }

  start(handler: (job: CheckoutJob) => Promise<void>): void {
    this.handler = handler;
    this.pump();
  }

  getDepth(): number {
    return this.pending.length + this.activeWorkers;
  }

  async stop(): Promise<void> {
    this.stopped = true;

    while (this.activeWorkers > 0 || this.pending.length > 0) {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }

  private pump(): void {
    if (!this.handler || this.stopped) {
      return;
    }

    while (
      this.activeWorkers < this.options.concurrency &&
      this.pending.length > 0
    ) {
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

  private async processItem(item: QueueItem): Promise<void> {
    if (!this.handler) {
      return;
    }

    try {
      await this.handler(item.job);
    } catch {
      const nextAttempts = item.attempts + 1;

      if (nextAttempts <= this.options.maxRetries) {
        const backoff =
          this.options.backoffMs[nextAttempts - 1] ??
          this.options.backoffMs.at(-1) ??
          100;

        await new Promise((resolve) => setTimeout(resolve, backoff));
        this.pending.push({ job: item.job, attempts: nextAttempts });
      }
    }
  }
}
