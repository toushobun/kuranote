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
  mountApiDocs(app, "/api");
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

  it("未登录读取 OpenAPI 文档返回 401", async () => {
    const response = await createApp(anonymous).request(
      "https://kuranote.example/api/openapi.json",
    );

    expect(response.status).toBe(401);
    const body = await response.json();
    expect(body.error).toMatchObject({
      code: "auth_required",
      requestId: "request-1",
      status: 401,
    });
  });

  it("登录后打开 Swagger 网页并指向文档地址", async () => {
    const response = await createApp(authenticated).request(
      "https://kuranote.example/api/docs",
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");
    const html = await response.text();
    expect(html).toContain('url: "/api/openapi.json"');
    expect(html).toContain('integrity="sha384-');
  });

  it("未登录打开 Swagger 网页跳转登录页，登录后回到文档", async () => {
    const response = await createApp(anonymous).request(
      "https://kuranote.example/api/docs",
    );

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("/login?next=%2Fapi%2Fdocs");
  });
});
