import type { FastifyPluginAsync } from "fastify";
import type { ProductService } from "../services/product.service.js";

export interface ProductsRouteDeps {
  readonly productService: ProductService;
}

export const productsRoute = (
  deps: ProductsRouteDeps,
): FastifyPluginAsync => {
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
