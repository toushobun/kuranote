import { describe, expect, it } from "vitest";

import { isRetryableImportError } from "internal/dataImport/util/importRetry";
import {
  AuthenticationError,
  ConflictError,
  NotFoundError,
  RateLimitError,
  RepositoryError,
  ValidationError,
} from "internal/shared/errors/appError";

describe("isRetryableImportError", () => {
  it.each([
    new Error("fetch failed"),
    new RepositoryError("write_failed", "写入失败。"),
    new AuthenticationError("expired", "请重新登录。"),
    new RateLimitError("too_many", "请稍后再试。"),
  ])("临时问题可以重试：%s", (error) => {
    expect(isRetryableImportError(error)).toBe(true);
  });

  it.each([
    new ValidationError("invalid", "金额不正确。"),
    new NotFoundError("missing", "找不到分类。"),
    new ConflictError("archived", "账户已归档。"),
  ])("数据本身的问题需要先修改：%s", (error) => {
    expect(isRetryableImportError(error)).toBe(false);
  });
});
