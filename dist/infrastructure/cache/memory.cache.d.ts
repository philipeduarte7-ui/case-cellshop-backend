import type { CachePort } from "./cache.interface.js";
export declare class MemoryCache implements CachePort {
    private readonly store;
    get<T>(key: string): Promise<T | null>;
    set<T>(key: string, value: T, ttlSeconds: number): Promise<void>;
}
//# sourceMappingURL=memory.cache.d.ts.map