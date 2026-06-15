import { buildApp } from "./app.js";
import { loadConfig } from "./config/env.js";
async function start() {
    const config = loadConfig();
    const app = await buildApp();
    try {
        await app.listen({ port: config.port, host: config.host });
        app.log.info({ port: config.port, host: config.host }, "Servidor iniciado");
    }
    catch (error) {
        app.log.error(error, "Falha ao iniciar servidor");
        process.exit(1);
    }
}
start();
//# sourceMappingURL=server.js.map