import type { FastifyPluginAsync } from "fastify";
import type { ProductService } from "../services/product.service.js";
export interface ProductsRouteDeps {
    readonly productService: ProductService;
}
export declare const productsRoute: (deps: ProductsRouteDeps) => FastifyPluginAsync;
//# sourceMappingURL=products.route.d.ts.map