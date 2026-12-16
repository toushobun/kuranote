import type { z } from "@hono/zod-openapi";

import { requireAuthenticatedUserId } from "internal/shared/auth/authContext";
import type { ControllerContext } from "internal/shared/http/controllerContext";
import type {
  saveTemporaryMemoRequestSchema,
  temporaryMemoFileParamsSchema,
  temporaryMemoFileUploadRequestSchema,
} from "internal/user/schema";

type SaveRequest = z.infer<typeof saveTemporaryMemoRequestSchema>;
type UploadRequest = z.infer<typeof temporaryMemoFileUploadRequestSchema>;
type FileParams = z.infer<typeof temporaryMemoFileParamsSchema>;

export const saveTemporaryMemoHandler = async (
  c: ControllerContext<{ json: SaveRequest }>,
) => {
  requireAuthenticatedUserId(c.get("requestDependencies").auth);
  const result = await c
    .get("container")
    .user.temporaryMemoService.saveContent(c.req.valid("json").content);
  return c.json(result, 200);
};

export const requestTemporaryMemoFileUploadHandler = async (
  c: ControllerContext<{ json: UploadRequest }>,
) => {
  requireAuthenticatedUserId(c.get("requestDependencies").auth);
  const result = await c
    .get("container")
    .user.temporaryMemoService.requestFileUpload(c.req.valid("json"));
  return c.json(result, 201);
};

export const confirmTemporaryMemoFileUploadHandler = async (
  c: ControllerContext<{ param: FileParams }>,
) => {
  requireAuthenticatedUserId(c.get("requestDependencies").auth);
  const file = await c
    .get("container")
    .user.temporaryMemoService.confirmFileUpload(c.req.valid("param").fileId);
  return c.json(file, 200);
};

export const deleteTemporaryMemoFileHandler = async (
  c: ControllerContext<{ param: FileParams }>,
) => {
  requireAuthenticatedUserId(c.get("requestDependencies").auth);
  await c
    .get("container")
    .user.temporaryMemoService.deleteFile(c.req.valid("param").fileId);
  return c.json({ ok: true as const }, 200);
};

export const getTemporaryMemoFileDownloadHandler = async (
  c: ControllerContext<{ param: FileParams }>,
) => {
  requireAuthenticatedUserId(c.get("requestDependencies").auth);
  const url = await c
    .get("container")
    .user.temporaryMemoService.getFileDownloadUrl(c.req.valid("param").fileId);
  return c.json({ url }, 200);
};
