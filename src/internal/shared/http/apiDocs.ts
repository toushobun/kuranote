import type { OpenAPIHono } from "@hono/zod-openapi";

import type { AppEnv } from "internal/appEnv";
import { openApiTags } from "internal/shared/http/openApiTags";

/** 相对 Master Router basePath（/api）的文档路径。 */
export const apiDocsPaths = {
  gptSpec: "/openapi-gpt.json",
  page: "/docs",
  spec: "/openapi.json",
} as const;

const apiDocsTexts = {
  description:
    "在「我的 → 个人主页 → API 令牌」生成令牌，用 Authorization: Bearer <令牌> 调用；登录网页后也可直接在此页面试用。",
  gptDescription:
    "暮记记账接口。先调用 getCurrentApiToken 取得 ledgerId，再查账户、分类、商家后记账。记账时带 Idempotency-Key（UUID），重发不会重复记账。",
  title: "暮记 KuraNote API",
} as const;

const apiTokenSecuritySchemeName = "apiToken";

/** 令牌可用接口；operationId 给 GPT Actions 当函数名。 */
export type ApiDocsTokenRoute = {
  method: string;
  operationId: string;
  path: string;
};

// Swagger UI 从 CDN 加载固定版本，用 SRI 校验文件内容，不新增 npm 依赖。
const swaggerUiVersion = "5.36.0";
const swaggerUiAssets = {
  css: {
    integrity:
      "sha384-z/AtSaOHGn5MJ5auAHXUypohywlIWLBZo1jeGmhdpVIbCnFhxAH92cwdV41oyINc",
    url: `https://cdn.jsdelivr.net/npm/swagger-ui-dist@${swaggerUiVersion}/swagger-ui.css`,
  },
  js: {
    integrity:
      "sha384-fUpRgC19yPykTqzdrUbdAg8NTiu16NEKf9U12J+IJWCg8/1mEI8f2+PEIz60Wyd+",
    url: `https://cdn.jsdelivr.net/npm/swagger-ui-dist@${swaggerUiVersion}/swagger-ui-bundle.js`,
  },
} as const;

export function renderSwaggerUiHtml(specUrl: string): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <title>${apiDocsTexts.title}</title>
    <link rel="stylesheet" href="${swaggerUiAssets.css.url}" integrity="${swaggerUiAssets.css.integrity}" crossorigin="anonymous" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="${swaggerUiAssets.js.url}" integrity="${swaggerUiAssets.js.integrity}" crossorigin="anonymous"></script>
    <script>
      window.ui = SwaggerUIBundle({
        url: ${JSON.stringify(specUrl)},
        dom_id: "#swagger-ui",
        deepLinking: true,
        displayRequestDuration: true,
      });
    </script>
  </body>
</html>`;
}

type OpenApiDocument = ReturnType<OpenAPIHono<AppEnv>["getOpenAPIDocument"]>;
type OpenApiPaths = NonNullable<OpenApiDocument["paths"]>;

/**
 * 只留令牌能用的接口，给 GPT Actions 导入（最多 30 个接口，每个接口都要 operationId）。
 * 错误响应格式统一，省掉各接口的错误响应说明，文档体积减半。
 */
export function toTokenRoutesDocument(
  document: OpenApiDocument,
  tokenRoutes: readonly ApiDocsTokenRoute[],
  serverUrl: string,
): OpenApiDocument {
  const paths: OpenApiPaths = {};
  for (const route of tokenRoutes) {
    const operation = document.paths?.[route.path]?.[route.method as "get"];
    if (!operation) continue;
    const responses = Object.fromEntries(
      Object.entries(operation.responses).filter(([status]) =>
        status.startsWith("2"),
      ),
    );
    paths[route.path] = {
      ...paths[route.path],
      [route.method]: {
        ...operation,
        operationId: route.operationId,
        responses,
      },
    };
  }
  return {
    ...document,
    info: { ...document.info, description: apiDocsTexts.gptDescription },
    paths,
    servers: [{ url: serverUrl }],
  };
}

/**
 * 在 Master Router 上挂载 OpenAPI 文档与 Swagger 网页（#1402 起公开）。
 * 文档只说明接口，读写数据仍要网页登录或 API 令牌。
 */
export function mountApiDocs(
  router: OpenAPIHono<AppEnv>,
  basePath: string,
  { tokenRoutes = [] }: { tokenRoutes?: readonly ApiDocsTokenRoute[] } = {},
) {
  const specPath = `${basePath}${apiDocsPaths.spec}`;

  router.openAPIRegistry.registerComponent(
    "securitySchemes",
    apiTokenSecuritySchemeName,
    { scheme: "bearer", type: "http" },
  );

  const buildDocument = () =>
    router.getOpenAPIDocument({
      info: {
        description: apiDocsTexts.description,
        title: apiDocsTexts.title,
        version: "1.0.0",
      },
      openapi: "3.0.3",
      // 网页登录（Cookie）或 API 令牌二选一，所以令牌是可选的。
      security: [{ [apiTokenSecuritySchemeName]: [] }, {}],
      tags: Object.values(openApiTags).map((name) => ({ name })),
    });

  router.get(apiDocsPaths.spec, (c) => c.json(buildDocument()));

  router.get(apiDocsPaths.gptSpec, (c) =>
    c.json(
      toTokenRoutesDocument(
        buildDocument(),
        tokenRoutes,
        new URL(c.req.url).origin,
      ),
    ),
  );

  router.get(apiDocsPaths.page, (c) => c.html(renderSwaggerUiHtml(specPath)));
}
