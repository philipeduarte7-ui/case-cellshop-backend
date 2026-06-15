import { AsyncLocalStorage } from "node:async_hooks";

export interface RequestContext {
  readonly correlationId: string;
  orderId?: string;
}

export const requestContext = new AsyncLocalStorage<RequestContext>();

export function getRequestContext(): RequestContext | undefined {
  return requestContext.getStore();
}

export function getCorrelationId(): string | undefined {
  return requestContext.getStore()?.correlationId;
}

export function setOrderIdInContext(orderId: string): void {
  const context = requestContext.getStore();
  if (context) {
    context.orderId = orderId;
  }
}
