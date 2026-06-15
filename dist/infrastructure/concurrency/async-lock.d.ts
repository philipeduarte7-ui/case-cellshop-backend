export declare class AsyncLock {
    private tail;
    runExclusive<T>(operation: () => Promise<T> | T): Promise<T>;
}
//# sourceMappingURL=async-lock.d.ts.map