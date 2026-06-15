type Labels = Record<string, string>;

function labelsKey(labels: Labels): string {
  return Object.entries(labels)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}="${value}"`)
    .join(",");
}

export class MetricsRegistry {
  private readonly counters = new Map<string, number>();
  private readonly gauges = new Map<string, number>();

  incrementCounter(name: string, labels: Labels = {}, value = 1): void {
    const key = `${name}{${labelsKey(labels)}}`;
    this.counters.set(key, (this.counters.get(key) ?? 0) + value);
  }

  setGauge(name: string, labels: Labels, value: number): void {
    const key = `${name}{${labelsKey(labels)}}`;
    this.gauges.set(key, value);
  }

  recordHttpRequest(
    method: string,
    route: string,
    statusCode: number,
    _durationSeconds: number,
  ): void {
    this.incrementCounter("http_requests_total", {
      method,
      route,
      status_code: String(statusCode),
    });
  }

  recordCacheHit(resource: string): void {
    this.incrementCounter("cache_hits_total", { resource });
  }

  recordCacheMiss(resource: string): void {
    this.incrementCounter("cache_misses_total", { resource });
  }

  recordCheckoutRequest(result: string): void {
    this.incrementCounter("checkout_requests_total", { result });
  }

  recordCheckoutEnqueued(): void {
    this.incrementCounter("checkout_enqueued_total");
  }

  recordCheckoutProcessed(status: "success" | "failure"): void {
    this.incrementCounter("checkout_processed_total", { status });
  }

  recordStockConflict(): void {
    this.incrementCounter("stock_reservation_conflicts_total");
  }

  setQueueDepth(depth: number): void {
    this.setGauge("queue_depth", {}, depth);
  }

  serialize(): string {
    const lines: string[] = [];

    for (const [key, value] of this.counters.entries()) {
      lines.push(`${key} ${value}`);
    }

    for (const [key, value] of this.gauges.entries()) {
      lines.push(`${key} ${value}`);
    }

    return `${lines.join("\n")}\n`;
  }
}
