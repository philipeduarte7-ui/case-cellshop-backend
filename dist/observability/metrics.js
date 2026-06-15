function labelsKey(labels) {
    return Object.entries(labels)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, value]) => `${key}="${value}"`)
        .join(",");
}
export class MetricsRegistry {
    counters = new Map();
    gauges = new Map();
    incrementCounter(name, labels = {}, value = 1) {
        const key = `${name}{${labelsKey(labels)}}`;
        this.counters.set(key, (this.counters.get(key) ?? 0) + value);
    }
    setGauge(name, labels, value) {
        const key = `${name}{${labelsKey(labels)}}`;
        this.gauges.set(key, value);
    }
    recordHttpRequest(method, route, statusCode, _durationSeconds) {
        this.incrementCounter("http_requests_total", {
            method,
            route,
            status_code: String(statusCode),
        });
    }
    recordCacheHit(resource) {
        this.incrementCounter("cache_hits_total", { resource });
    }
    recordCacheMiss(resource) {
        this.incrementCounter("cache_misses_total", { resource });
    }
    recordCheckoutRequest(result) {
        this.incrementCounter("checkout_requests_total", { result });
    }
    recordCheckoutEnqueued() {
        this.incrementCounter("checkout_enqueued_total");
    }
    recordCheckoutProcessed(status) {
        this.incrementCounter("checkout_processed_total", { status });
    }
    recordStockConflict() {
        this.incrementCounter("stock_reservation_conflicts_total");
    }
    setQueueDepth(depth) {
        this.setGauge("queue_depth", {}, depth);
    }
    serialize() {
        const lines = [];
        for (const [key, value] of this.counters.entries()) {
            lines.push(`${key} ${value}`);
        }
        for (const [key, value] of this.gauges.entries()) {
            lines.push(`${key} ${value}`);
        }
        return `${lines.join("\n")}\n`;
    }
}
//# sourceMappingURL=metrics.js.map