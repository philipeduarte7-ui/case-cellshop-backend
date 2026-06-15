export const openApiSpec = {
    openapi: "3.0.3",
    info: {
        title: "CaseCellShop API",
        version: "1.0.0",
        description: "Mini-serviço de catálogo com cache e checkout assíncrono para avaliação técnica.",
    },
    tags: [
        { name: "Products", description: "Catálogo de produtos" },
        { name: "Checkout", description: "Início de compra assíncrona" },
        { name: "Orders", description: "Consulta de pedidos" },
        { name: "Observability", description: "Health e métricas" },
    ],
    paths: {
        "/health": {
            get: {
                tags: ["Observability"],
                summary: "Health check",
                responses: {
                    "200": {
                        description: "Serviço saudável",
                        content: {
                            "application/json": {
                                schema: { $ref: "#/components/schemas/HealthResponse" },
                            },
                        },
                    },
                },
            },
        },
        "/metrics": {
            get: {
                tags: ["Observability"],
                summary: "Métricas Prometheus",
                responses: {
                    "200": {
                        description: "Métricas em formato texto Prometheus",
                    },
                },
            },
        },
        "/api/v1/products": {
            get: {
                tags: ["Products"],
                summary: "Lista catálogo de produtos",
                responses: {
                    "200": {
                        description: "Catálogo retornado",
                        headers: {
                            "X-Cache": {
                                schema: { type: "string", enum: ["HIT", "MISS"] },
                            },
                        },
                        content: {
                            "application/json": {
                                schema: { $ref: "#/components/schemas/ProductListResponse" },
                            },
                        },
                    },
                    "500": {
                        description: "Erro interno",
                        content: {
                            "application/json": {
                                schema: { $ref: "#/components/schemas/ErrorResponse" },
                            },
                        },
                    },
                },
            },
        },
        "/api/v1/checkout": {
            post: {
                tags: ["Checkout"],
                summary: "Inicia checkout assíncrono",
                parameters: [
                    {
                        name: "Idempotency-Key",
                        in: "header",
                        required: true,
                        schema: { type: "string", format: "uuid" },
                    },
                ],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: { $ref: "#/components/schemas/CheckoutRequest" },
                        },
                    },
                },
                responses: {
                    "202": {
                        description: "Checkout aceito",
                        content: {
                            "application/json": {
                                schema: { $ref: "#/components/schemas/CheckoutResponse" },
                            },
                        },
                    },
                    "400": {
                        description: "Validação",
                        content: {
                            "application/json": {
                                schema: { $ref: "#/components/schemas/ErrorResponse" },
                            },
                        },
                    },
                    "404": {
                        description: "Produto não encontrado",
                        content: {
                            "application/json": {
                                schema: { $ref: "#/components/schemas/ErrorResponse" },
                            },
                        },
                    },
                    "409": {
                        description: "Conflito de estoque ou idempotência",
                        content: {
                            "application/json": {
                                schema: { $ref: "#/components/schemas/ErrorResponse" },
                            },
                        },
                    },
                },
            },
        },
        "/api/v1/orders/{orderId}/status": {
            get: {
                tags: ["Orders"],
                summary: "Consulta status do pedido",
                parameters: [
                    {
                        name: "orderId",
                        in: "path",
                        required: true,
                        schema: { type: "string", format: "uuid" },
                    },
                ],
                responses: {
                    "200": {
                        description: "Status do pedido",
                        content: {
                            "application/json": {
                                schema: { $ref: "#/components/schemas/OrderStatusResponse" },
                            },
                        },
                    },
                    "404": {
                        description: "Pedido não encontrado",
                        content: {
                            "application/json": {
                                schema: { $ref: "#/components/schemas/ErrorResponse" },
                            },
                        },
                    },
                },
            },
        },
    },
    components: {
        schemas: {
            HealthResponse: {
                type: "object",
                properties: {
                    status: { type: "string", example: "ok" },
                    service: { type: "string" },
                },
            },
            Product: {
                type: "object",
                properties: {
                    id: { type: "string" },
                    name: { type: "string" },
                    description: { type: "string" },
                    priceCents: { type: "integer" },
                    stock: { type: "integer" },
                    category: { type: "string" },
                },
            },
            ProductListResponse: {
                type: "object",
                properties: {
                    data: {
                        type: "array",
                        items: { $ref: "#/components/schemas/Product" },
                    },
                    meta: {
                        type: "object",
                        properties: {
                            count: { type: "integer" },
                            cache: { type: "string", enum: ["HIT", "MISS"] },
                        },
                    },
                },
            },
            CheckoutRequest: {
                type: "object",
                required: ["items"],
                properties: {
                    items: {
                        type: "array",
                        minItems: 1,
                        items: {
                            type: "object",
                            required: ["productId", "quantity"],
                            properties: {
                                productId: { type: "string" },
                                quantity: { type: "integer", minimum: 1 },
                            },
                        },
                    },
                },
            },
            CheckoutResponse: {
                type: "object",
                properties: {
                    orderId: { type: "string", format: "uuid" },
                    status: { type: "string", example: "PENDING" },
                    correlationId: { type: "string", format: "uuid" },
                },
            },
            OrderStatusResponse: {
                type: "object",
                properties: {
                    orderId: { type: "string" },
                    status: {
                        type: "string",
                        enum: ["PENDING", "PROCESSING", "SENT_TO_ERP", "FAILED"],
                    },
                    items: { type: "array", items: { type: "object" } },
                    totalCents: { type: "integer" },
                    failureReason: { type: "string", nullable: true },
                    createdAt: { type: "string", format: "date-time" },
                    updatedAt: { type: "string", format: "date-time" },
                    sentToErpAt: { type: "string", format: "date-time", nullable: true },
                },
            },
            ErrorResponse: {
                type: "object",
                properties: {
                    error: {
                        type: "object",
                        properties: {
                            code: { type: "string" },
                            message: { type: "string" },
                            correlationId: { type: "string" },
                            details: { type: "object" },
                        },
                    },
                },
            },
        },
    },
};
//# sourceMappingURL=spec.js.map