// @vitest-environment node

import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { describe, expect, it, vi } from "vitest";

import type { AppEnv } from "internal/appEnv";
import type { RequestContainer } from "internal/container";
import type { RequestDependencies } from "internal/shared/context/requestDependencies";
import { mountApiDocs } from "internal/shared/http/apiDocs";
import { errorHandlingMiddleware } from "internal/shared/http/errorResponse";
import { openApiTags } from "internal/shared/http/openApiTags";

const authenticated: RequestDependencies["auth"] = {
  email: "user@example.com",
  isAuthenticated: true,
  userId: "00000000-0000-4000-8000-000000000031",
};
const anonymous: RequestDependencies["auth"] = {
  email: null,
  isAuthenticated: false,
  userId: null,
};

const sampleRoute = createRoute({
  tags: [openApiTags.transaction],
  summary: "记一笔",
  method: "post",
  path: "/transactions",
  responses: {
    201: {
      content: {
        "application/json": { schema: z.object({ ok: z.literal(true) }) },
      },
      description: "创建成功",
    },
    400: {
      content: {
        "application/json": { schema: z.object({ error: z.string() }) },
      },
      description: "请求无效",
    },
  },
});

function createApp(auth: RequestDependencies["auth"]) {
  const app = new OpenAPIHono<AppEnv>().basePath("/api");
  app.use("*", async (c, next) => {
    c.set("container", {} as RequestContainer);
    c.set("requestId", "request-1");
    c.set("requestDependencies", {
      auth,
      logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn() },
      requestId: "request-1",
      supabase: {} as never,
    });
    await next();
  });
  app.onError(errorHandlingMiddleware);
  app.openapi(sampleRoute, (c) => c.json({ ok: true as const }, 201));
  mountApiDocs(app, "/api", {
    tokenRoutes: [
      {
        method: "post",
        operationId: "createTransaction",
        path: "/api/transactions",
      },
      { method: "get", operationId: "missingRoute", path: "/api/missing" },
      {
        method: "get",
        operationId: "listTransactions",
        path: "/api/transactions",
      },
    ],
  });
  return app;
}

describe("mountApiDocs", () => {
  it("登录后读取 OpenAPI 文档，含接口与中文分组", async () => {
    const response = await createApp(authenticated).request(
      "https://kuranote.example/api/openapi.json",
    );

    expect(response.status).toBe(200);
    const document = await response.json();
    expect(document.openapi).toBe("3.0.3");
    expect(document.paths["/api/transactions"].post.summary).toBe("记一笔");
    expect(document.tags).toEqual(
      Object.values(openApiTags).map((name) => ({ name })),
    );
    expect(document.paths["/api/openapi.json"]).toBeUndefined();
  });

  it("未登录也能读取 OpenAPI 文档，并声明 API 令牌认证", async () => {
    const response = await createApp(anonymous).request(
      "https://kuranote.example/api/openapi.json",
    );

    expect(response.status).toBe(200);
    const document = await response.json();
    expect(document.components.securitySchemes.apiToken).toEqual({
      scheme: "bearer",
      type: "http",
    });
    expect(document.security).toEqual([{ apiToken: [] }, {}]);
  });

  it("GPT 用文档只含令牌可用接口，带 operationId 与服务器地址", async () => {
    const response = await createApp(anonymous).request(
      "https://kuranote.example/api/openapi-gpt.json",
    );

    expect(response.status).toBe(200);
    const document = await response.json();
    expect(Object.keys(document.paths)).toEqual(["/api/transactions"]);
    expect(document.paths["/api/transactions"].post.operationId).toBe(
      "createTransaction",
    );
    expect(document.paths["/api/transactions"].get).toBeUndefined();
    expect(
      Object.keys(document.paths["/api/transactions"].post.responses),
    ).toEqual(["201"]);
    expect(document.servers).toEqual([{ url: "https://kuranote.example" }]);
  });

  it("未登录也能打开 Swagger 网页并指向文档地址", async () => {
    const response = await createApp(anonymous).request(
      "https://kuranote.example/api/docs",
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");
    const html = await response.text();
    expect(html).toContain('url: "/api/openapi.json"');
    expect(html).toContain('integrity="sha384-');
  });
});
