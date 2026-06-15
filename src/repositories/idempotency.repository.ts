import type { IdempotencyRecord } from "../domain/order.js";
import type { IdempotencyRepository } from "./idempotency.repository.interface.js";

export class InMemoryIdempotencyRepository implements IdempotencyRepository {
  private readonly records = new Map<string, IdempotencyRecord>();

  constructor(private readonly ttlHours: number) {}

  async findByKey(key: string): Promise<IdempotencyRecord | null> {
    const record = this.records.get(key);

    if (!record) {
      return null;
    }

    if (Date.now() >= Date.parse(record.expiresAt)) {
      this.records.delete(key);
      return null;
    }

    return record;
  }

  async save(record: IdempotencyRecord): Promise<void> {
    this.records.set(record.key, record);
  }

  createExpiresAt(from = new Date()): string {
    return new Date(
      from.getTime() + this.ttlHours * 60 * 60 * 1000,
    ).toISOString();
  }
}
