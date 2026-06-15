import Fastify, { type FastifyServerOptions } from "fastify";
import { loadConfig } from "./config/env.js";
import { createDependencies } from "./container.js";
import type { FakeErpGatewayOptions } from "./infrastructure/erp/fake-erp.gateway.js";
import { registerObservability } from "./observability/observability.plugin.js";
import { registerErrorHandler } from "./plugins/error-handler.plugin.js";
import { healthRoute } from "./routes/health.route.js";
import { metricsRoute } from "./routes/metrics.route.js";
import { productsRoute } from "./routes/products.route.js";
import { checkoutRoute } from "./routes/checkout.route.js";
import { ordersRoute } from "./routes/orders.route.js";
import { docsRoute } from "./routes/docs.route.js";

export interface BuildAppOptions {
  readonly logger?: FastifyServerOptions["logger"];
  readonly erp?: Partial<FakeErpGatewayOptions>;
}

export async function buildApp(options: BuildAppOptions = {}) {
  const config = loadConfig();
  const deps = createDependencies(
    config,
    options.erp !== undefined ? { erp: options.erp } : {},
  );

  const app = Fastify({
    logger:
      options.logger ??
      (config.nodeEnv === "test"
        ? false
        : { level: config.logLevel }),
  });

  app.addHook("onClose", async () => {
    await deps.queue.stop();
  });

  registerObservability(app, { metrics: deps.metrics });
  registerErrorHandler(app);
  await app.register(healthRoute);
  await app.register(metricsRoute({ metrics: deps.metrics }));
  await app.register(docsRoute);

  await app.register(
    async (api) => {
      await api.register(
        productsRoute({ productService: deps.productService }),
      );
      await api.register(
        checkoutRoute({ checkoutService: deps.checkoutService }),
      );
      await api.register(ordersRoute({ orderService: deps.orderService }));
    },
    { prefix: "/api/v1" },
  );

  return app;
}
