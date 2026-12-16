import { z } from "zod";

import {
  temporaryMemoFileMimeTypes,
  temporaryMemoMessages,
} from "config/temporaryMemo";
import { ValidationError } from "internal/shared/errors/appError";
import type { Logger } from "internal/shared/logging/logger";
import type { AuthenticatedSupabaseClient } from "internal/shared/supabase/authenticatedClient";
import { toRepositoryError } from "internal/shared/supabase/repositoryError";

const fileBucket = "temporary-memo-files";
const fileColumns =
  "id,user_id,file_name,content_type,byte_size,status,storage_path,created_at";

const fileRowSchema = z.object({
  byte_size: z.coerce.number(),
  content_type: z.enum(temporaryMemoFileMimeTypes),
  created_at: z.string(),
  file_name: z.string(),
  id: z.string().uuid(),
  status: z.enum(["pending", "uploaded"]),
  storage_path: z.string(),
  user_id: z.string().uuid(),
});

export type TemporaryMemoFileRow = z.infer<typeof fileRowSchema>;

export type NewTemporaryMemoFile = {
  byteSize: number;
  contentType: TemporaryMemoFileRow["content_type"];
  fileName: string;
  id: string;
  storagePath: string;
  userId: string;
};

export interface TemporaryMemoRepository {
  findContent(userId: string): Promise<string | null>;
  saveContent(userId: string, content: string): Promise<void>;
  listUploadedFiles(userId: string): Promise<TemporaryMemoFileRow[]>;
  listPendingFilesCreatedBefore(
    userId: string,
    before: Date,
  ): Promise<TemporaryMemoFileRow[]>;
  findFile(
    userId: string,
    fileId: string,
  ): Promise<TemporaryMemoFileRow | null>;
  insertPendingFile(file: NewTemporaryMemoFile): Promise<void>;
  /** 数据库确认对象已在 Storage 后标记上传完成。 */
  confirmUpload(fileId: string): Promise<void>;
  deleteFiles(userId: string, fileIds: readonly string[]): Promise<void>;
  createSignedUploadUrl(path: string): Promise<{ path: string; token: string }>;
  createSignedDownloadUrl(
    path: string,
    fileName: string,
    lifetimeSeconds: number,
  ): Promise<string>;
  removeObjects(paths: readonly string[]): Promise<void>;
}

export function createSupabaseTemporaryMemoRepository(
  supabase: AuthenticatedSupabaseClient,
  logger: Logger,
): TemporaryMemoRepository {
  // 只用当前用户的 Client：Storage RLS 限定只能碰自己的目录。
  const bucket = () => supabase.storage.from(fileBucket);

  function fail(operation: string, message: string) {
    logger.error("[user] temporary memo operation failed", { operation });
    return toRepositoryError("temporary_memo_operation_failed", message);
  }

  function parseFiles(operation: string, data: unknown, message: string) {
    const parsed = fileRowSchema.array().safeParse(data);
    if (!parsed.success) throw fail(operation, message);
    return parsed.data;
  }

  return {
    async findContent(userId) {
      const { data, error } = await supabase
        .from("temporary_memo")
        .select("content")
        .eq("user_id", userId)
        .maybeSingle();
      if (error) throw fail("findContent", temporaryMemoMessages.loadFailed);
      const content: unknown = data?.content;
      return typeof content === "string" ? content : null;
    },

    async saveContent(userId, content) {
      const { error } = await supabase
        .from("temporary_memo")
        .upsert(
          { content, updated_at: new Date().toISOString(), user_id: userId },
          { onConflict: "user_id" },
        );
      if (error) throw fail("saveContent", temporaryMemoMessages.saveFailed);
    },

    async listUploadedFiles(userId) {
      const { data, error } = await supabase
        .from("temporary_memo_file")
        .select(fileColumns)
        .eq("user_id", userId)
        .eq("status", "uploaded")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false });
      if (error)
        throw fail("listUploadedFiles", temporaryMemoMessages.loadFailed);
      return parseFiles(
        "listUploadedFiles",
        data,
        temporaryMemoMessages.loadFailed,
      );
    },

    async listPendingFilesCreatedBefore(userId, before) {
      const { data, error } = await supabase
        .from("temporary_memo_file")
        .select(fileColumns)
        .eq("user_id", userId)
        .eq("status", "pending")
        .lt("created_at", before.toISOString());
      if (error) {
        throw fail("listPendingFiles", temporaryMemoMessages.uploadFailed);
      }
      return parseFiles(
        "listPendingFiles",
        data,
        temporaryMemoMessages.uploadFailed,
      );
    },

    async findFile(userId, fileId) {
      const { data, error } = await supabase
        .from("temporary_memo_file")
        .select(fileColumns)
        .eq("user_id", userId)
        .eq("id", fileId)
        .maybeSingle();
      if (error) throw fail("findFile", temporaryMemoMessages.loadFailed);
      if (!data) return null;
      return parseFiles(
        "findFile",
        [data],
        temporaryMemoMessages.loadFailed,
      )[0]!;
    },

    async insertPendingFile(file) {
      const { error } = await supabase.from("temporary_memo_file").insert({
        byte_size: file.byteSize,
        content_type: file.contentType,
        file_name: file.fileName,
        id: file.id,
        storage_path: file.storagePath,
        user_id: file.userId,
      });
      if (error) {
        throw fail("insertPendingFile", temporaryMemoMessages.uploadFailed);
      }
    },

    async confirmUpload(fileId) {
      const { error } = await supabase.rpc(
        "confirm_temporary_memo_file_upload",
        { p_file_id: fileId },
      );
      if (error?.details === "temporary_memo_file_invalid") {
        throw new ValidationError(
          "temporary_memo_file_invalid",
          temporaryMemoMessages.confirmFailed,
        );
      }
      if (error)
        throw fail("confirmUpload", temporaryMemoMessages.uploadFailed);
    },

    async deleteFiles(userId, fileIds) {
      if (fileIds.length === 0) return;
      const { error } = await supabase
        .from("temporary_memo_file")
        .delete()
        .eq("user_id", userId)
        .in("id", [...fileIds]);
      if (error) throw fail("deleteFiles", temporaryMemoMessages.deleteFailed);
    },

    async createSignedUploadUrl(path) {
      const { data, error } = await bucket().createSignedUploadUrl(path);
      if (error || !data?.token) {
        throw fail("createSignedUploadUrl", temporaryMemoMessages.uploadFailed);
      }
      return { path, token: data.token };
    },

    async createSignedDownloadUrl(path, fileName, lifetimeSeconds) {
      const { data, error } = await bucket().createSignedUrl(
        path,
        lifetimeSeconds,
        { download: fileName },
      );
      if (error || !data?.signedUrl) {
        throw fail(
          "createSignedDownloadUrl",
          temporaryMemoMessages.downloadFailed,
        );
      }
      return data.signedUrl;
    },

    async removeObjects(paths) {
      if (paths.length === 0) return;
      const { error } = await bucket().remove([...paths]);
      if (error)
        throw fail("removeObjects", temporaryMemoMessages.deleteFailed);
    },
  };
}
