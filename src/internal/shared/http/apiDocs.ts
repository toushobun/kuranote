import type { OpenAPIHono } from "@hono/zod-openapi";

import { routePaths, routeWithQuery } from "config/paths";
import type { AppEnv } from "internal/appEnv";
import { requireAuthenticatedUserId } from "internal/shared/auth/authContext";
import { openApiTags } from "internal/shared/http/openApiTags";

/** 相对 Master Router basePath（/api）的文档路径。 */
export const apiDocsPaths = {
  page: "/docs",
  spec: "/openapi.json",
} as const;

const apiDocsTexts = {
  description:
    "使用暮记网页的登录状态（Cookie）认证：先在本站登录，再在此页面试用。",
  title: "暮记 KuraNote API",
} as const;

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

/**
 * 在 Master Router 上挂载 OpenAPI 文档与 Swagger 网页。两者都要求登录：
 * 未登录打开网页跳转登录页，登录后回到文档；读取文档 JSON 返回 401。
 */
export function mountApiDocs(router: OpenAPIHono<AppEnv>, basePath: string) {
  const pagePath = `${basePath}${apiDocsPaths.page}`;
  const specPath = `${basePath}${apiDocsPaths.spec}`;

  router.get(apiDocsPaths.spec, (c) => {
    requireAuthenticatedUserId(c.get("requestDependencies").auth);
    return c.json(
      router.getOpenAPIDocument({
        info: {
          description: apiDocsTexts.description,
          title: apiDocsTexts.title,
          version: "1.0.0",
        },
        openapi: "3.0.3",
        tags: Object.values(openApiTags).map((name) => ({ name })),
      }),
    );
  });

  router.get(apiDocsPaths.page, (c) => {
    if (!c.get("requestDependencies").auth.isAuthenticated) {
      return c.redirect(routeWithQuery(routePaths.login, { next: pagePath }));
    }
    return c.html(renderSwaggerUiHtml(specPath));
  });
}
