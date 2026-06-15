import { createHash } from "node:crypto";
import type { CheckoutItemInput } from "../domain/order.js";

export function hashCheckoutPayload(
  items: readonly CheckoutItemInput[],
): string {
  const normalized = [...items]
    .map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
    }))
    .sort((a, b) => a.productId.localeCompare(b.productId));

  return createHash("sha256")
    .update(JSON.stringify(normalized))
    .digest("hex");
}

export function isValidUuidV4(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}
