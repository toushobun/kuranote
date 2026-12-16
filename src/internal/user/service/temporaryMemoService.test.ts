import { describe, expect, it, vi } from "vitest";

import {
  AuthenticationError,
  NotFoundError,
  ValidationError,
} from "internal/shared/errors/appError";
import type {
  TemporaryMemoFileRow,
  TemporaryMemoRepository,
} from "internal/user/repository/temporaryMemoRepository";
import { createTemporaryMemoService } from "internal/user/service/temporaryMemoService";

const userId = "00000000-0000-4000-8000-000000000031";
const fileId = "11111111-1111-4111-8111-111111111111";

function fileRow(overrides: Partial<TemporaryMemoFileRow> = {}) {
  return {
    byte_size: 2048,
    content_type: "application/zip",
    created_at: "2026-12-16T00:00:00Z",
    file_name: "资料.zip",
    id: fileId,
    status: "uploaded",
    storage_path: `${userId}/${fileId}`,
    user_id: userId,
    ...overrides,
  } satisfies TemporaryMemoFileRow;
}

function createRepository(
  overrides: Partial<TemporaryMemoRepository> = {},
): TemporaryMemoRepository {
  return {
    confirmUpload: vi.fn().mockResolvedValue(undefined),
    createSignedDownloadUrl: vi
      .fn()
      .mockResolvedValue("https://storage.example/download"),
    createSignedUploadUrl: vi
      .fn()
      .mockImplementation(async (path: string) => ({ path, token: "token" })),
    deleteFiles: vi.fn().mockResolvedValue(undefined),
    findContent: vi.fn().mockResolvedValue(null),
    findFile: vi.fn().mockResolvedValue(fileRow()),
    insertPendingFile: vi.fn().mockResolvedValue(undefined),
    listPendingFilesCreatedBefore: vi.fn().mockResolvedValue([]),
    listUploadedFiles: vi.fn().mockResolvedValue([]),
    removeObjects: vi.fn().mockResolvedValue(undefined),
    saveContent: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

describe("temporaryMemoService", () => {
  it("未登录时拒绝所有操作", async () => {
    const service = createTemporaryMemoService({
      currentUserId: null,
      repository: createRepository(),
    });

    await expect(service.getView()).rejects.toBeInstanceOf(AuthenticationError);
    await expect(service.saveContent("x")).rejects.toBeInstanceOf(
      AuthenticationError,
    );
  });

  it("读取时没有文字记为空字符串，并把文件行转成列表项", async () => {
    const repository = createRepository({
      findContent: vi.fn().mockResolvedValue(null),
      listUploadedFiles: vi.fn().mockResolvedValue([fileRow()]),
    });
    const service = createTemporaryMemoService({
      currentUserId: userId,
      repository,
    });

    await expect(service.getView()).resolves.toEqual({
      content: "",
      files: [
        {
          byteSize: 2048,
          contentType: "application/zip",
          createdAt: "2026-12-16T00:00:00Z",
          fileName: "资料.zip",
          id: fileId,
        },
      ],
    });
  });

  it("文字上限与商家备注相同（1000 字）", async () => {
    const repository = createRepository();
    const service = createTemporaryMemoService({
      currentUserId: userId,
      repository,
    });

    await expect(service.saveContent("x".repeat(1000))).resolves.toEqual({
      content: "x".repeat(1000),
    });
    await expect(service.saveContent("x".repeat(1001))).rejects.toBeInstanceOf(
      ValidationError,
    );
    expect(repository.saveContent).toHaveBeenCalledOnce();
  });

  it("申请上传前清理超过 1 小时未确认的文件，再登记新文件并签发上传 URL", async () => {
    const stale = fileRow({
      id: "22222222-2222-4222-8222-222222222222",
      status: "pending",
      storage_path: `${userId}/22222222-2222-4222-8222-222222222222`,
    });
    const repository = createRepository({
      listPendingFilesCreatedBefore: vi.fn().mockResolvedValue([stale]),
    });
    const service = createTemporaryMemoService({
      currentUserId: userId,
      now: () => new Date("2026-12-16T10:00:00Z"),
      repository,
    });

    const upload = await service.requestFileUpload({
      byteSize: 10,
      contentType: "image/png",
      fileName: "a.png",
    });

    expect(repository.listPendingFilesCreatedBefore).toHaveBeenCalledWith(
      userId,
      new Date("2026-12-16T09:00:00Z"),
    );
    expect(repository.removeObjects).toHaveBeenCalledWith([stale.storage_path]);
    expect(repository.deleteFiles).toHaveBeenCalledWith(userId, [stale.id]);
    expect(upload.path).toBe(`${userId}/${upload.fileId}`);
    expect(repository.insertPendingFile).toHaveBeenCalledWith({
      byteSize: 10,
      contentType: "image/png",
      fileName: "a.png",
      id: upload.fileId,
      storagePath: upload.path,
      userId,
    });
  });

  it("签发上传 URL 失败时删除刚登记的文件行", async () => {
    const repository = createRepository({
      createSignedUploadUrl: vi.fn().mockRejectedValue(new Error("boom")),
    });
    const service = createTemporaryMemoService({
      currentUserId: userId,
      repository,
    });

    await expect(
      service.requestFileUpload({
        byteSize: 10,
        contentType: "application/zip",
        fileName: "a.zip",
      }),
    ).rejects.toThrow("boom");
    const inserted = vi.mocked(repository.insertPendingFile).mock.calls[0]![0];
    expect(repository.deleteFiles).toHaveBeenLastCalledWith(userId, [
      inserted.id,
    ]);
  });

  it("删除文件时先删存储对象再删文件行", async () => {
    const calls: string[] = [];
    const repository = createRepository({
      deleteFiles: vi.fn().mockImplementation(async () => {
        calls.push("row");
      }),
      removeObjects: vi.fn().mockImplementation(async () => {
        calls.push("object");
      }),
    });
    const service = createTemporaryMemoService({
      currentUserId: userId,
      repository,
    });

    await service.deleteFile(fileId);

    expect(calls).toEqual(["object", "row"]);
    expect(repository.removeObjects).toHaveBeenCalledWith([
      `${userId}/${fileId}`,
    ]);
  });

  it("文件不存在或尚未上传完成时不能删除或下载", async () => {
    const missing = createTemporaryMemoService({
      currentUserId: userId,
      repository: createRepository({
        findFile: vi.fn().mockResolvedValue(null),
      }),
    });
    const pending = createTemporaryMemoService({
      currentUserId: userId,
      repository: createRepository({
        findFile: vi.fn().mockResolvedValue(fileRow({ status: "pending" })),
      }),
    });

    await expect(missing.deleteFile(fileId)).rejects.toBeInstanceOf(
      NotFoundError,
    );
    await expect(pending.getFileDownloadUrl(fileId)).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it("下载时用原文件名签发短期 URL", async () => {
    const repository = createRepository();
    const service = createTemporaryMemoService({
      currentUserId: userId,
      repository,
    });

    await expect(service.getFileDownloadUrl(fileId)).resolves.toBe(
      "https://storage.example/download",
    );
    expect(repository.createSignedDownloadUrl).toHaveBeenCalledWith(
      `${userId}/${fileId}`,
      "资料.zip",
      300,
    );
  });

  it("确认上传后返回文件列表项", async () => {
    const repository = createRepository();
    const service = createTemporaryMemoService({
      currentUserId: userId,
      repository,
    });

    await expect(service.confirmFileUpload(fileId)).resolves.toMatchObject({
      fileName: "资料.zip",
      id: fileId,
    });
    expect(repository.confirmUpload).toHaveBeenCalledWith(fileId);
  });
});
