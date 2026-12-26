// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
  apiTokenRouteScopes,
  findApiTokenRouteScope,
  readLedgerIdFromPath,
  toOpenApiPath,
} from "internal/apiToken/util/apiTokenRouteScope";
import { apiRouter } from "internal/router";

describe("apiTokenRouteScope", () => {
  it("白名单里的接口都真实存在，账本参数位置与文档一致", () => {
    const document = apiRouter.getOpenAPIDocument({
      info: { title: "test", version: "1" },
      openapi: "3.0.3",
    });

    for (const scope of apiTokenRouteScopes) {
      const operation = document.paths?.[scope.path]?.[scope.method];
      expect(operation, `${scope.method} ${scope.path}`).toBeDefined();
      const parameters = (operation?.parameters ?? []) as {
        in: string;
        name: string;
      }[];
      const ledgerParameter = parameters.find(
        (parameter) => parameter.name === "ledgerId",
      );
      if (scope.ledgerFrom === "param" || scope.ledgerFrom === "query") {
        expect(ledgerParameter?.in, scope.path).toBe(
          scope.ledgerFrom === "param" ? "path" : "query",
        );
      }
    }
  });

  it("GPT Actions 最多 30 个接口，operationId 不重复", () => {
    const operationIds = apiTokenRouteScopes.map((scope) => scope.operationId);

    expect(apiTokenRouteScopes.length).toBeLessThanOrEqual(30);
    expect(new Set(operationIds).size).toBe(operationIds.length);
  });

  it("修改和删除只开放单条记录与分类，不开放批量删除", () => {
    for (const method of ["patch", "delete"] as const) {
      expect(
        apiTokenRouteScopes
          .filter((scope) => scope.method === method)
          .map((scope) => scope.path),
      ).toEqual([
        "/api/ledgers/{ledgerId}/categories/{categoryId}",
        "/api/transactions/{transactionRecordId}",
      ]);
    }
    expect(
      apiTokenRouteScopes.some((scope) => scope.path.includes("batch-delete")),
    ).toBe(false);
    expect(
      apiTokenRouteScopes.filter((scope) => scope.method !== "get"),
    ).toSatisfy((scopes: typeof apiTokenRouteScopes) =>
      scopes.every((scope) => scope.write),
    );
  });

  it("Hono 路由写法换成 OpenAPI 写法", () => {
    expect(toOpenApiPath("/api/ledgers/:ledgerId/accounts")).toBe(
      "/api/ledgers/{ledgerId}/accounts",
    );
    expect(toOpenApiPath("/api/transactions/")).toBe("/api/transactions");
  });

  it("按方法与路径找白名单", () => {
    expect(findApiTokenRouteScope("POST", "/api/transactions")?.write).toBe(
      true,
    );
    expect(
      findApiTokenRouteScope("PATCH", "/api/transactions/{transactionRecordId}")
        ?.write,
    ).toBe(true);
    expect(
      findApiTokenRouteScope("POST", "/api/ledgers/{ledgerId}/categories")
        ?.write,
    ).toBe(true);
    expect(findApiTokenRouteScope("PATCH", "/api/transactions")).toBeNull();
    expect(
      findApiTokenRouteScope(
        "POST",
        "/api/transactions/attachments/upload-requests",
      )?.write,
    ).toBe(true);
    expect(
      findApiTokenRouteScope(
        "POST",
        "/api/transactions/attachments/{attachmentId}/confirm",
      )?.write,
    ).toBe(true);
    expect(
      findApiTokenRouteScope(
        "DELETE",
        "/api/transactions/attachments/{attachmentId}",
      ),
    ).toBeNull();
    expect(
      findApiTokenRouteScope(
        "DELETE",
        "/api/transactions/{transactionRecordId}",
      )?.write,
    ).toBe(true);
  });

  it("从实际路径取出账本 ID", () => {
    expect(
      readLedgerIdFromPath(
        "/api/ledgers/{ledgerId}/accounts",
        "/api/ledgers/abc/accounts",
      ),
    ).toBe("abc");
    expect(
      readLedgerIdFromPath(
        "/api/ledgers/{ledgerId}/accounts",
        "/api/ledgers/abc/accounts/extra",
      ),
    ).toBeNull();
  });
});
