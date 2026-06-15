export interface AppConfig {
  readonly port: number;
  readonly host: string;
  readonly nodeEnv: string;
  readonly logLevel: string;
  readonly cacheTtlSeconds: number;
  readonly idempotencyTtlHours: number;
  readonly erpMinDelayMs: number;
  readonly erpMaxDelayMs: number;
  readonly erpFailureRate: number;
  readonly queueConcurrency: number;
}

function parseNumber(value: string | undefined, fallback: number): number {
  if (value === undefined) {
    return fallback;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  return {
    port: parseNumber(env.PORT, 3000),
    host: env.HOST ?? "0.0.0.0",
    nodeEnv: env.NODE_ENV ?? "development",
    logLevel: env.LOG_LEVEL ?? "info",
    cacheTtlSeconds: parseNumber(env.CACHE_TTL_SECONDS, 60),
    idempotencyTtlHours: parseNumber(env.IDEMPOTENCY_TTL_HOURS, 24),
    erpMinDelayMs: parseNumber(env.ERP_MIN_DELAY_MS, 1000),
    erpMaxDelayMs: parseNumber(env.ERP_MAX_DELAY_MS, 3000),
    erpFailureRate: parseNumber(env.ERP_FAILURE_RATE, 0.1),
    queueConcurrency: parseNumber(env.QUEUE_CONCURRENCY, 2),
  };
}
