import { AsyncLocalStorage } from "node:async_hooks";
export const requestContext = new AsyncLocalStorage();
export function getRequestContext() {
    return requestContext.getStore();
}
export function getCorrelationId() {
    return requestContext.getStore()?.correlationId;
}
export function setOrderIdInContext(orderId) {
    const context = requestContext.getStore();
    if (context) {
        context.orderId = orderId;
    }
}
//# sourceMappingURL=correlation.context.js.map