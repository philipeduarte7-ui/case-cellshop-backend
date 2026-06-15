export const productsRoute = (deps) => {
    return async (app) => {
        app.get("/products", async (_request, reply) => {
            const result = await deps.productService.listProducts();
            reply.header("X-Cache", result.cacheHit ? "HIT" : "MISS");
            return {
                data: result.items,
                meta: {
                    count: result.items.length,
                    cache: result.cacheHit ? "HIT" : "MISS",
                },
            };
        });
    };
};
//# sourceMappingURL=products.route.js.map