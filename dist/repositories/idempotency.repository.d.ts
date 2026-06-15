import type { IdempotencyRecord } from "../domain/order.js";
import type { IdempotencyRepository } from "./idempotency.repository.interface.js";
export declare class InMemoryIdempotencyRepository implements IdempotencyRepository {
    private readonly ttlHours;
    private readonly records;
    constructor(ttlHours: number);
    findByKey(key: string): Promise<IdempotencyRecord | null>;
    save(record: IdempotencyRecord): Promise<void>;
    createExpiresAt(from?: Date): string;
}
//# sourceMappingURL=idempotency.repository.d.ts.map