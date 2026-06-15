export const metricsRoute = (deps) => {
    return async (app) => {
        app.get("/metrics", async (_request, reply) => {
            reply.header("Content-Type", "text/plain; version=0.0.4; charset=utf-8");
            return deps.metrics.serialize();
        });
    };
};
//# sourceMappingURL=metrics.route.js.map