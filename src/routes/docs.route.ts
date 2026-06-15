import type { FastifyPluginAsync } from "fastify";
import { openApiSpec } from "../openapi/spec.js";

export const docsRoute: FastifyPluginAsync = async (app) => {
  app.get("/openapi.json", async () => openApiSpec);

  app.get("/docs", async (_request, reply) => {
    reply.type("text/html");
    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>CaseCellShop API Docs</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script>
    SwaggerUIBundle({
      url: '/openapi.json',
      dom_id: '#swagger-ui'
    });
  </script>
</body>
</html>`;
  });
};
