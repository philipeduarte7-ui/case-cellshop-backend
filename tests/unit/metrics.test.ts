import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { MetricsRegistry } from "../../src/observability/metrics.js";

describe("MetricsRegistry", () => {
  it("deve incrementar cache hits e misses", () => {
    const metrics = new MetricsRegistry();

    metrics.recordCacheHit("products");
    metrics.recordCacheMiss("products");

    const output = metrics.serialize();
    assert.match(output, /cache_hits_total\{resource="products"\} 1/);
    assert.match(output, /cache_misses_total\{resource="products"\} 1/);
  });

  it("deve expor métricas HTTP", () => {
    const metrics = new MetricsRegistry();

    metrics.recordHttpRequest("GET", "/api/v1/products", 200, 0.05);

    const output = metrics.serialize();
    assert.match(
      output,
      /http_requests_total\{method="GET",route="\/api\/v1\/products",status_code="200"\} 1/,
    );
  });
});
