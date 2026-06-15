import type { Order } from "../../domain/order.js";
export declare class ErpUnavailableError extends Error {
    constructor(message?: string);
}
export interface ErpGateway {
    sendOrder(order: Order): Promise<{
        externalId: string;
    }>;
}
export interface FakeErpGatewayOptions {
    readonly minDelayMs: number;
    readonly maxDelayMs: number;
    readonly failureRate: number;
    readonly random?: () => number;
}
export declare class FakeErpGateway implements ErpGateway {
    private readonly options;
    constructor(options: FakeErpGatewayOptions);
    sendOrder(order: Order): Promise<{
        externalId: string;
    }>;
}
//# sourceMappingURL=fake-erp.gateway.d.ts.map