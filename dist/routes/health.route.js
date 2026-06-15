export const healthRoute = async (app) => {
    app.get("/health", async () => ({
        status: "ok",
        service: "case-cellshop-backend",
    }));
};
//# sourceMappingURL=health.route.js.map