import {
  temporaryMemoFileExtensionMimeTypes,
  temporaryMemoFileMimeTypes,
  temporaryMemoLimits,
  temporaryMemoMessages as m,
  type TemporaryMemoFileMimeType,
} from "config/temporaryMemo";
import {
  temporaryMemoContentResponseSchema,
  temporaryMemoFileDownloadResponseSchema,
  temporaryMemoFileResponseSchema,
  temporaryMemoFileUploadResponseSchema,
} from "config/temporaryMemoResponses";
import { executeClientMutation } from "lib/api/clientMutation";
import { executeClientJsonRequest } from "lib/api/clientQuery";
import { createClient } from "lib/supabase/client";

const memoUrl = "/api/users/me/temporary-memo";
const filesUrl = `${memoUrl}/files`;
const fileBucket = "temporary-memo-files";

export function saveTemporaryMemoContent(content: string) {
  return executeClientJsonRequest({
    errorMessage: m.saveFailed,
    init: jsonRequest("PUT", { content }),
    parse: (body) => temporaryMemoContentResponseSchema.safeParse(body).data,
    url: memoUrl,
  });
}

/** 浏览器没给 MIME 类型（部分 ZIP / HEIC）时按扩展名判断；不支持的返回 null。 */
export function resolveTemporaryMemoFileType(
  file: Pick<File, "name" | "type">,
): TemporaryMemoFileMimeType | null {
  const declared = temporaryMemoFileMimeTypes.find(
    (type) => type === file.type,
  );
  if (declared) return declared;
  if (file.type && file.type !== "application/octet-stream") return null;
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  return temporaryMemoFileExtensionMimeTypes[extension] ?? null;
}

/** 上传前在浏览器先挡掉明显不符合的文件；服务端与 bucket 仍会再校验。 */
export function validateTemporaryMemoFile(
  file: Pick<File, "name" | "size" | "type">,
): string | null {
  if (!resolveTemporaryMemoFileType(file)) return m.fileTypeUnsupported;
  if (file.size < 1) return m.fileEmpty;
  if (file.size > temporaryMemoLimits.fileMaxBytes) return m.fileTooLarge;
  if (file.name.trim().length > temporaryMemoLimits.fileNameMaxLength) {
    return m.fileNameTooLong;
  }
  return null;
}

/** 申请签名 → 浏览器直传 Storage（不经过 Vercel 的请求体上限）→ 确认。 */
export async function uploadTemporaryMemoFile(file: File) {
  const contentType = resolveTemporaryMemoFileType(file);
  const invalid = validateTemporaryMemoFile(file);
  if (invalid || !contentType) throw new Error(invalid ?? m.uploadFailed);

  const signed = await executeClientJsonRequest({
    errorMessage: m.uploadFailed,
    init: jsonRequest("POST", {
      byteSize: file.size,
      contentType,
      fileName: file.name.trim(),
    }),
    parse: (body) => temporaryMemoFileUploadResponseSchema.safeParse(body).data,
    url: `${filesUrl}/upload-requests`,
  });

  const { error } = await createClient()
    .storage.from(fileBucket)
    .uploadToSignedUrl(signed.path, signed.token, file, { contentType });
  if (error) throw new Error(m.uploadFailed);

  return executeClientJsonRequest({
    errorMessage: m.confirmFailed,
    init: jsonRequest("POST"),
    parse: (body) => temporaryMemoFileResponseSchema.safeParse(body).data,
    url: `${fileUrl(signed.fileId)}/confirm`,
  });
}

export async function deleteTemporaryMemoFile(fileId: string) {
  const result = await executeClientMutation({
    fallbackErrorMessage: m.deleteFailed,
    init: { headers: { accept: "application/json" }, method: "DELETE" },
    networkErrorMessage: m.deleteFailed,
    url: fileUrl(fileId),
  });
  if (!result.ok) throw new Error(result.errorMessage);
}

export async function getTemporaryMemoFileDownloadUrl(fileId: string) {
  const { url } = await executeClientJsonRequest({
    errorMessage: m.downloadFailed,
    init: { headers: { accept: "application/json" }, method: "GET" },
    parse: (body) =>
      temporaryMemoFileDownloadResponseSchema.safeParse(body).data,
    url: `${fileUrl(fileId)}/download`,
  });
  return url;
}

function fileUrl(fileId: string) {
  return `${filesUrl}/${encodeURIComponent(fileId)}`;
}

function jsonRequest(method: "POST" | "PUT", body?: object): RequestInit {
  return {
    ...(body ? { body: JSON.stringify(body) } : {}),
    headers: { "Content-Type": "application/json", accept: "application/json" },
    method,
  };
}
