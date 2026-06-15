export type OrderStatus = "PENDING" | "PROCESSING" | "SENT_TO_ERP" | "FAILED";
export interface OrderItem {
    readonly productId: string;
    readonly quantity: number;
    readonly unitPriceCents: number;
}
export interface Order {
    readonly id: string;
    readonly status: OrderStatus;
    readonly items: readonly OrderItem[];
    readonly totalCents: number;
    readonly idempotencyKey: string;
    readonly correlationId: string;
    readonly failureReason?: string;
    readonly createdAt: string;
    readonly updatedAt: string;
    readonly sentToErpAt?: string;
}
export interface CheckoutItemInput {
    readonly productId: string;
    readonly quantity: number;
}
export interface CheckoutInput {
    readonly items: readonly CheckoutItemInput[];
    readonly idempotencyKey: string;
    readonly correlationId: string;
}
export interface CheckoutResult {
    readonly orderId: string;
    readonly status: OrderStatus;
    readonly correlationId: string;
}
export interface IdempotencyRecord {
    readonly key: string;
    readonly payloadHash: string;
    readonly orderId: string;
    readonly status: OrderStatus;
    readonly httpStatus: number;
    readonly createdAt: string;
    readonly expiresAt: string;
}
//# sourceMappingURL=order.d.ts.map