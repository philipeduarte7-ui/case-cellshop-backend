export class InMemoryIdempotencyRepository {
    ttlHours;
    records = new Map();
    constructor(ttlHours) {
        this.ttlHours = ttlHours;
    }
    async findByKey(key) {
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
    async save(record) {
        this.records.set(record.key, record);
    }
    createExpiresAt(from = new Date()) {
        return new Date(from.getTime() + this.ttlHours * 60 * 60 * 1000).toISOString();
    }
}
//# sourceMappingURL=idempotency.repository.js.map