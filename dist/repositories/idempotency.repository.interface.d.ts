import type { IdempotencyRecord } from "../domain/order.js";
export interface IdempotencyRepository {
    findByKey(key: string): Promise<IdempotencyRecord | null>;
    save(record: IdempotencyRecord): Promise<void>;
}
//# sourceMappingURL=idempotency.repository.interface.d.ts.map