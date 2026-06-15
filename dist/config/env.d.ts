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
export declare function loadConfig(env?: NodeJS.ProcessEnv): AppConfig;
//# sourceMappingURL=env.d.ts.map