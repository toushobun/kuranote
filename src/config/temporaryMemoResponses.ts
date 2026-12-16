import { z } from "zod";

import { temporaryMemoFileMimeTypes } from "config/temporaryMemo";

export const temporaryMemoContentResponseSchema = z.object({
  content: z.string(),
});

export const temporaryMemoFileResponseSchema = z.object({
  byteSize: z.number().int(),
  contentType: z.enum(temporaryMemoFileMimeTypes),
  createdAt: z.string(),
  fileName: z.string(),
  id: z.string().uuid(),
});

export const temporaryMemoFileUploadResponseSchema = z.object({
  fileId: z.string().uuid(),
  path: z.string(),
  token: z.string(),
});

export const temporaryMemoFileDownloadResponseSchema = z.object({
  url: z.string().url(),
});
