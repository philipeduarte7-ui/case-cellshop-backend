import { DomainError } from "../domain/errors.js";
import { getCorrelationId } from "../observability/correlation.context.js";
const DOMAIN_STATUS_MAP = {
    VALIDATION_ERROR: 400,
    PRODUCT_NOT_FOUND: 404,
    ORDER_NOT_FOUND: 404,
    INSUFFICIENT_STOCK: 409,
    IDEMPOTENCY_CONFLICT: 409,
};
export function registerErrorHandler(app) {
    app.setErrorHandler((error, request, reply) => {
        const correlationId = getCorrelationId() ?? request.correlationId;
        if (error instanceof DomainError) {
            const statusCode = DOMAIN_STATUS_MAP[error.code] ?? 500;
            return reply.status(statusCode).send({
                error: {
                    code: error.code,
                    message: error.message,
                    correlationId,
                    ...(error.details ? { details: error.details } : {}),
                },
            });
        }
        if (error.validation) {
            return reply.status(400).send({
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Payload inválido",
                    correlationId,
                    details: error.validation,
                },
            });
        }
        request.log.error({ err: error, correlationId }, "unexpected error");
        return reply.status(500).send({
            error: {
                code: "INTERNAL_ERROR",
                message: "Erro interno do servidor",
                correlationId,
            },
        });
    });
}
//# sourceMappingURL=error-handler.plugin.js.map