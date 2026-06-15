export const ordersRoute = (deps) => {
    return async (app) => {
        app.get("/orders/:orderId/status", async (request) => {
            const { orderId } = request.params;
            const order = await deps.orderService.getStatus(orderId);
            return {
                orderId: order.id,
                status: order.status,
                items: order.items,
                totalCents: order.totalCents,
                failureReason: order.failureReason ?? null,
                createdAt: order.createdAt,
                updatedAt: order.updatedAt,
                sentToErpAt: order.sentToErpAt ?? null,
            };
        });
    };
};
//# sourceMappingURL=orders.route.js.map