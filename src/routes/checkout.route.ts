import type { FastifyPluginAsync } from "fastify";
import { isValidUuidV4 } from "../domain/checkout.utils.js";
import { DomainError } from "../domain/errors.js";
import { getCorrelationId, setOrderIdInContext } from "../observability/correlation.context.js";
import type { CheckoutService } from "../services/checkout.service.js";

export interface CheckoutRouteDeps {
  readonly checkoutService: CheckoutService;
}

const checkoutBodySchema = {
  type: "object",
  required: ["items"],
  additionalProperties: false,
  properties: {
    items: {
      type: "array",
      minItems: 1,
      maxItems: 20,
      items: {
        type: "object",
        required: ["productId", "quantity"],
        additionalProperties: false,
        properties: {
          productId: { type: "string", minLength: 1 },
          quantity: { type: "integer", minimum: 1 },
        },
      },
    },
  },
} as const;

export const checkoutRoute = (
  deps: CheckoutRouteDeps,
): FastifyPluginAsync => {
  return async (app) => {
    app.post(
      "/checkout",
      { schema: { body: checkoutBodySchema } },
      async (request, reply) => {
        const idempotencyKey = request.headers["idempotency-key"];

        if (typeof idempotencyKey !== "string" || !isValidUuidV4(idempotencyKey)) {
          throw new DomainError(
            "VALIDATION_ERROR",
            "Header Idempotency-Key é obrigatório e deve ser UUID v4",
          );
        }

        const body = request.body as {
          items: Array<{ productId: string; quantity: number }>;
        };

        const result = await deps.checkoutService.startCheckout({
          items: body.items,
          idempotencyKey,
          correlationId: getCorrelationId() ?? request.correlationId,
        });

        request.orderId = result.orderId;
        setOrderIdInContext(result.orderId);

        return reply.status(202).send(result);
      },
    );
  };
};
