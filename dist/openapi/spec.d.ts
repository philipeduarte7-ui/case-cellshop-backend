export declare const openApiSpec: {
    readonly openapi: "3.0.3";
    readonly info: {
        readonly title: "CaseCellShop API";
        readonly version: "1.0.0";
        readonly description: "Mini-serviço de catálogo com cache e checkout assíncrono para avaliação técnica.";
    };
    readonly tags: readonly [{
        readonly name: "Products";
        readonly description: "Catálogo de produtos";
    }, {
        readonly name: "Checkout";
        readonly description: "Início de compra assíncrona";
    }, {
        readonly name: "Orders";
        readonly description: "Consulta de pedidos";
    }, {
        readonly name: "Observability";
        readonly description: "Health e métricas";
    }];
    readonly paths: {
        readonly "/health": {
            readonly get: {
                readonly tags: readonly ["Observability"];
                readonly summary: "Health check";
                readonly responses: {
                    readonly "200": {
                        readonly description: "Serviço saudável";
                        readonly content: {
                            readonly "application/json": {
                                readonly schema: {
                                    readonly $ref: "#/components/schemas/HealthResponse";
                                };
                            };
                        };
                    };
                };
            };
        };
        readonly "/metrics": {
            readonly get: {
                readonly tags: readonly ["Observability"];
                readonly summary: "Métricas Prometheus";
                readonly responses: {
                    readonly "200": {
                        readonly description: "Métricas em formato texto Prometheus";
                    };
                };
            };
        };
        readonly "/api/v1/products": {
            readonly get: {
                readonly tags: readonly ["Products"];
                readonly summary: "Lista catálogo de produtos";
                readonly responses: {
                    readonly "200": {
                        readonly description: "Catálogo retornado";
                        readonly headers: {
                            readonly "X-Cache": {
                                readonly schema: {
                                    readonly type: "string";
                                    readonly enum: readonly ["HIT", "MISS"];
                                };
                            };
                        };
                        readonly content: {
                            readonly "application/json": {
                                readonly schema: {
                                    readonly $ref: "#/components/schemas/ProductListResponse";
                                };
                            };
                        };
                    };
                    readonly "500": {
                        readonly description: "Erro interno";
                        readonly content: {
                            readonly "application/json": {
                                readonly schema: {
                                    readonly $ref: "#/components/schemas/ErrorResponse";
                                };
                            };
                        };
                    };
                };
            };
        };
        readonly "/api/v1/checkout": {
            readonly post: {
                readonly tags: readonly ["Checkout"];
                readonly summary: "Inicia checkout assíncrono";
                readonly parameters: readonly [{
                    readonly name: "Idempotency-Key";
                    readonly in: "header";
                    readonly required: true;
                    readonly schema: {
                        readonly type: "string";
                        readonly format: "uuid";
                    };
                }];
                readonly requestBody: {
                    readonly required: true;
                    readonly content: {
                        readonly "application/json": {
                            readonly schema: {
                                readonly $ref: "#/components/schemas/CheckoutRequest";
                            };
                        };
                    };
                };
                readonly responses: {
                    readonly "202": {
                        readonly description: "Checkout aceito";
                        readonly content: {
                            readonly "application/json": {
                                readonly schema: {
                                    readonly $ref: "#/components/schemas/CheckoutResponse";
                                };
                            };
                        };
                    };
                    readonly "400": {
                        readonly description: "Validação";
                        readonly content: {
                            readonly "application/json": {
                                readonly schema: {
                                    readonly $ref: "#/components/schemas/ErrorResponse";
                                };
                            };
                        };
                    };
                    readonly "404": {
                        readonly description: "Produto não encontrado";
                        readonly content: {
                            readonly "application/json": {
                                readonly schema: {
                                    readonly $ref: "#/components/schemas/ErrorResponse";
                                };
                            };
                        };
                    };
                    readonly "409": {
                        readonly description: "Conflito de estoque ou idempotência";
                        readonly content: {
                            readonly "application/json": {
                                readonly schema: {
                                    readonly $ref: "#/components/schemas/ErrorResponse";
                                };
                            };
                        };
                    };
                };
            };
        };
        readonly "/api/v1/orders/{orderId}/status": {
            readonly get: {
                readonly tags: readonly ["Orders"];
                readonly summary: "Consulta status do pedido";
                readonly parameters: readonly [{
                    readonly name: "orderId";
                    readonly in: "path";
                    readonly required: true;
                    readonly schema: {
                        readonly type: "string";
                        readonly format: "uuid";
                    };
                }];
                readonly responses: {
                    readonly "200": {
                        readonly description: "Status do pedido";
                        readonly content: {
                            readonly "application/json": {
                                readonly schema: {
                                    readonly $ref: "#/components/schemas/OrderStatusResponse";
                                };
                            };
                        };
                    };
                    readonly "404": {
                        readonly description: "Pedido não encontrado";
                        readonly content: {
                            readonly "application/json": {
                                readonly schema: {
                                    readonly $ref: "#/components/schemas/ErrorResponse";
                                };
                            };
                        };
                    };
                };
            };
        };
    };
    readonly components: {
        readonly schemas: {
            readonly HealthResponse: {
                readonly type: "object";
                readonly properties: {
                    readonly status: {
                        readonly type: "string";
                        readonly example: "ok";
                    };
                    readonly service: {
                        readonly type: "string";
                    };
                };
            };
            readonly Product: {
                readonly type: "object";
                readonly properties: {
                    readonly id: {
                        readonly type: "string";
                    };
                    readonly name: {
                        readonly type: "string";
                    };
                    readonly description: {
                        readonly type: "string";
                    };
                    readonly priceCents: {
                        readonly type: "integer";
                    };
                    readonly stock: {
                        readonly type: "integer";
                    };
                    readonly category: {
                        readonly type: "string";
                    };
                };
            };
            readonly ProductListResponse: {
                readonly type: "object";
                readonly properties: {
                    readonly data: {
                        readonly type: "array";
                        readonly items: {
                            readonly $ref: "#/components/schemas/Product";
                        };
                    };
                    readonly meta: {
                        readonly type: "object";
                        readonly properties: {
                            readonly count: {
                                readonly type: "integer";
                            };
                            readonly cache: {
                                readonly type: "string";
                                readonly enum: readonly ["HIT", "MISS"];
                            };
                        };
                    };
                };
            };
            readonly CheckoutRequest: {
                readonly type: "object";
                readonly required: readonly ["items"];
                readonly properties: {
                    readonly items: {
                        readonly type: "array";
                        readonly minItems: 1;
                        readonly items: {
                            readonly type: "object";
                            readonly required: readonly ["productId", "quantity"];
                            readonly properties: {
                                readonly productId: {
                                    readonly type: "string";
                                };
                                readonly quantity: {
                                    readonly type: "integer";
                                    readonly minimum: 1;
                                };
                            };
                        };
                    };
                };
            };
            readonly CheckoutResponse: {
                readonly type: "object";
                readonly properties: {
                    readonly orderId: {
                        readonly type: "string";
                        readonly format: "uuid";
                    };
                    readonly status: {
                        readonly type: "string";
                        readonly example: "PENDING";
                    };
                    readonly correlationId: {
                        readonly type: "string";
                        readonly format: "uuid";
                    };
                };
            };
            readonly OrderStatusResponse: {
                readonly type: "object";
                readonly properties: {
                    readonly orderId: {
                        readonly type: "string";
                    };
                    readonly status: {
                        readonly type: "string";
                        readonly enum: readonly ["PENDING", "PROCESSING", "SENT_TO_ERP", "FAILED"];
                    };
                    readonly items: {
                        readonly type: "array";
                        readonly items: {
                            readonly type: "object";
                        };
                    };
                    readonly totalCents: {
                        readonly type: "integer";
                    };
                    readonly failureReason: {
                        readonly type: "string";
                        readonly nullable: true;
                    };
                    readonly createdAt: {
                        readonly type: "string";
                        readonly format: "date-time";
                    };
                    readonly updatedAt: {
                        readonly type: "string";
                        readonly format: "date-time";
                    };
                    readonly sentToErpAt: {
                        readonly type: "string";
                        readonly format: "date-time";
                        readonly nullable: true;
                    };
                };
            };
            readonly ErrorResponse: {
                readonly type: "object";
                readonly properties: {
                    readonly error: {
                        readonly type: "object";
                        readonly properties: {
                            readonly code: {
                                readonly type: "string";
                            };
                            readonly message: {
                                readonly type: "string";
                            };
                            readonly correlationId: {
                                readonly type: "string";
                            };
                            readonly details: {
                                readonly type: "object";
                            };
                        };
                    };
                };
            };
        };
    };
};
//# sourceMappingURL=spec.d.ts.map