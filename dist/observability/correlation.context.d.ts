import { AsyncLocalStorage } from "node:async_hooks";
export interface RequestContext {
    readonly correlationId: string;
    orderId?: string;
}
export declare const requestContext: AsyncLocalStorage<RequestContext>;
export declare function getRequestContext(): RequestContext | undefined;
export declare function getCorrelationId(): string | undefined;
export declare function setOrderIdInContext(orderId: string): void;
//# sourceMappingURL=correlation.context.d.ts.map