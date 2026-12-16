import { describe, expect, it } from "vitest";

import { temporaryMemoMessages as m } from "config/temporaryMemo";

import {
  resolveTemporaryMemoFileType,
  validateTemporaryMemoFile,
} from "./temporaryMemoClient";

const megabyte = 1024 * 1024;

describe("temporaryMemoClient", () => {
  it("浏览器没给 MIME 类型时按扩展名判断", () => {
    expect(resolveTemporaryMemoFileType({ name: "a.ZIP", type: "" })).toBe(
      "application/zip",
    );
    expect(
      resolveTemporaryMemoFileType({
        name: "IMG_0001.heic",
        type: "application/octet-stream",
      }),
    ).toBe("image/heic");
    expect(
      resolveTemporaryMemoFileType({
        name: "a.zip",
        type: "application/x-zip-compressed",
      }),
    ).toBe("application/x-zip-compressed");
    expect(
      resolveTemporaryMemoFileType({ name: "a.pdf", type: "application/pdf" }),
    ).toBeNull();
    expect(
      resolveTemporaryMemoFileType({ name: "a.txt", type: "" }),
    ).toBeNull();
  });

  it("只接受 50MB 以下的 ZIP 与图片", () => {
    expect(
      validateTemporaryMemoFile({
        name: "a.zip",
        size: 50 * megabyte,
        type: "application/zip",
      }),
    ).toBeNull();
    expect(
      validateTemporaryMemoFile({
        name: "a.zip",
        size: 50 * megabyte + 1,
        type: "application/zip",
      }),
    ).toBe(m.fileTooLarge);
    expect(
      validateTemporaryMemoFile({ name: "a.png", size: 0, type: "image/png" }),
    ).toBe(m.fileEmpty);
    expect(
      validateTemporaryMemoFile({
        name: "a.pdf",
        size: 10,
        type: "application/pdf",
      }),
    ).toBe(m.fileTypeUnsupported);
  });
});
