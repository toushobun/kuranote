import {
  temporaryMemoLimits,
  temporaryMemoMessages,
  type TemporaryMemoFileMimeType,
} from "config/temporaryMemo";
import {
  AuthenticationError,
  NotFoundError,
  ValidationError,
} from "internal/shared/errors/appError";
import { sharedErrorMessages } from "internal/shared/errors/sharedErrorMessages";
import type {
  TemporaryMemoFile,
  TemporaryMemoView,
} from "internal/user/entity/temporaryMemo";
import type {
  TemporaryMemoFileRow,
  TemporaryMemoRepository,
} from "internal/user/repository/temporaryMemoRepository";

/** 申请上传后超过这个时间仍未确认的文件视为放弃，下次申请上传时清理。 */
const abandonedUploadMs = 60 * 60 * 1000;
const downloadUrlLifetimeSeconds = 300;

export type RequestTemporaryMemoFileUploadInput = {
  byteSize: number;
  contentType: TemporaryMemoFileMimeType;
  fileName: string;
};

export type TemporaryMemoFileUpload = {
  fileId: string;
  path: string;
  token: string;
};

export interface TemporaryMemoService {
  getView(): Promise<TemporaryMemoView>;
  saveContent(content: string): Promise<{ content: string }>;
  requestFileUpload(
    input: RequestTemporaryMemoFileUploadInput,
  ): Promise<TemporaryMemoFileUpload>;
  confirmFileUpload(fileId: string): Promise<TemporaryMemoFile>;
  deleteFile(fileId: string): Promise<void>;
  getFileDownloadUrl(fileId: string): Promise<string>;
}

type TemporaryMemoServiceDependencies = {
  currentUserId: string | null;
  now?: () => Date;
  repository: TemporaryMemoRepository;
};

function toFile(row: TemporaryMemoFileRow): TemporaryMemoFile {
  return {
    byteSize: row.byte_size,
    contentType: row.content_type,
    createdAt: row.created_at,
    fileName: row.file_name,
    id: row.id,
  };
}

export function createTemporaryMemoService({
  currentUserId,
  now = () => new Date(),
  repository,
}: TemporaryMemoServiceDependencies): TemporaryMemoService {
  function requireUserId() {
    if (!currentUserId) {
      throw new AuthenticationError(
        "not_authenticated",
        sharedErrorMessages.authRequired,
      );
    }
    return currentUserId;
  }

  async function requireFile(userId: string, fileId: string) {
    const file = await repository.findFile(userId, fileId);
    if (!file) {
      throw new NotFoundError(
        "temporary_memo_file_not_found",
        temporaryMemoMessages.fileNotFound,
      );
    }
    return file;
  }

  async function removeAbandonedUploads(userId: string) {
    const abandoned = await repository.listPendingFilesCreatedBefore(
      userId,
      new Date(now().getTime() - abandonedUploadMs),
    );
    await repository.removeObjects(abandoned.map((file) => file.storage_path));
    await repository.deleteFiles(
      userId,
      abandoned.map((file) => file.id),
    );
  }

  return {
    async getView() {
      const userId = requireUserId();
      const [content, files] = await Promise.all([
        repository.findContent(userId),
        repository.listUploadedFiles(userId),
      ]);
      return { content: content ?? "", files: files.map(toFile) };
    },

    async saveContent(content) {
      const userId = requireUserId();
      if (content.length > temporaryMemoLimits.contentMaxLength) {
        throw new ValidationError(
          "temporary_memo_content_too_long",
          temporaryMemoMessages.contentTooLong,
        );
      }
      await repository.saveContent(userId, content);
      return { content };
    },

    async requestFileUpload({ byteSize, contentType, fileName }) {
      const userId = requireUserId();
      await removeAbandonedUploads(userId);

      const fileId = crypto.randomUUID();
      const storagePath = `${userId}/${fileId}`;
      await repository.insertPendingFile({
        byteSize,
        contentType,
        fileName,
        id: fileId,
        storagePath,
        userId,
      });
      try {
        const signed = await repository.createSignedUploadUrl(storagePath);
        return { fileId, ...signed };
      } catch (error) {
        await repository.deleteFiles(userId, [fileId]);
        throw error;
      }
    },

    async confirmFileUpload(fileId) {
      const userId = requireUserId();
      await repository.confirmUpload(fileId);
      return toFile(await requireFile(userId, fileId));
    },

    async deleteFile(fileId) {
      const userId = requireUserId();
      const file = await requireFile(userId, fileId);
      // 先删对象再删行：对象删除失败时行还在，可以重试。
      await repository.removeObjects([file.storage_path]);
      await repository.deleteFiles(userId, [file.id]);
    },

    async getFileDownloadUrl(fileId) {
      const userId = requireUserId();
      const file = await requireFile(userId, fileId);
      if (file.status !== "uploaded") {
        throw new NotFoundError(
          "temporary_memo_file_not_found",
          temporaryMemoMessages.fileNotFound,
        );
      }
      return repository.createSignedDownloadUrl(
        file.storage_path,
        file.file_name,
        downloadUrlLifetimeSeconds,
      );
    },
  };
}
