import Fastify, { type FastifyServerOptions } from "fastify";
import type { FakeErpGatewayOptions } from "./infrastructure/erp/fake-erp.gateway.js";
export interface BuildAppOptions {
    readonly logger?: FastifyServerOptions["logger"];
    readonly erp?: Partial<FakeErpGatewayOptions>;
}
export declare function buildApp(options?: BuildAppOptions): Promise<Fastify.FastifyInstance<Fastify.RawServerDefault, import("node:http").IncomingMessage, import("node:http").ServerResponse<import("node:http").IncomingMessage>, Fastify.FastifyBaseLogger, Fastify.FastifyTypeProviderDefault>>;
//# sourceMappingURL=app.d.ts.map