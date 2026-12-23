import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";

import {
  temporaryMemoContentResponseSchema,
  temporaryMemoFileDownloadResponseSchema,
  temporaryMemoFileResponseSchema,
  temporaryMemoFileUploadResponseSchema,
} from "config/temporaryMemoResponses";

import type { AppEnv } from "internal/appEnv";
import {
  createOpenApiErrorResponses,
  protectedMutationErrorStatuses,
} from "internal/shared/http/openApiErrorResponses";
import { sameOriginMiddleware } from "internal/shared/middleware/sameOriginMiddleware";
import {
  confirmTemporaryMemoFileUploadHandler,
  deleteTemporaryMemoFileHandler,
  getTemporaryMemoFileDownloadHandler,
  requestTemporaryMemoFileUploadHandler,
  saveTemporaryMemoHandler,
} from "internal/user/controller/temporaryMemoController";
import {
  getCurrentUserProfileHandler,
  updateCurrentUserProfileHandler,
} from "internal/user/controller/userController";
import {
  errorResponseSchema,
  saveTemporaryMemoRequestSchema,
  temporaryMemoFileParamsSchema,
  temporaryMemoFileUploadRequestSchema,
  updateUserProfileRequestSchema,
  userProfileResponseSchema,
} from "internal/user/schema";
import { openApiTags } from "internal/shared/http/openApiTags";

const errorResponses = createOpenApiErrorResponses(
  errorResponseSchema,
  protectedMutationErrorStatuses,
);

export const getCurrentUserProfileRoute = createRoute({
  tags: [openApiTags.user],
  summary: "我的资料",
  method: "get",
  path: "/me",
  responses: {
    200: {
      content: { "application/json": { schema: userProfileResponseSchema } },
      description: "读取成功",
    },
    ...errorResponses,
  },
});

export const updateCurrentUserProfileRoute = createRoute({
  tags: [openApiTags.user],
  summary: "修改我的资料",
  method: "patch",
  path: "/me",
  request: {
    body: {
      content: {
        "application/json": { schema: updateUserProfileRequestSchema },
      },
    },
  },
  responses: {
    200: {
      content: { "application/json": { schema: userProfileResponseSchema } },
      description: "更新成功",
    },
    ...errorResponses,
  },
});

export const saveTemporaryMemoRoute = createRoute({
  tags: [openApiTags.user],
  summary: "保存临时备忘录",
  method: "put",
  path: "/me/temporary-memo",
  request: {
    body: {
      content: {
        "application/json": { schema: saveTemporaryMemoRequestSchema },
      },
    },
  },
  responses: {
    200: {
      content: {
        "application/json": { schema: temporaryMemoContentResponseSchema },
      },
      description: "临时备忘录文字已保存",
    },
    ...errorResponses,
  },
});

export const requestTemporaryMemoFileUploadRoute = createRoute({
  tags: [openApiTags.user],
  summary: "申请上传备忘录文件",
  method: "post",
  path: "/me/temporary-memo/files/upload-requests",
  request: {
    body: {
      content: {
        "application/json": { schema: temporaryMemoFileUploadRequestSchema },
      },
    },
  },
  responses: {
    201: {
      content: {
        "application/json": { schema: temporaryMemoFileUploadResponseSchema },
      },
      description: "签发文件上传 URL",
    },
    ...errorResponses,
  },
});

export const confirmTemporaryMemoFileUploadRoute = createRoute({
  tags: [openApiTags.user],
  summary: "确认备忘录文件上传完成",
  method: "post",
  path: "/me/temporary-memo/files/{fileId}/confirm",
  request: { params: temporaryMemoFileParamsSchema },
  responses: {
    200: {
      content: {
        "application/json": { schema: temporaryMemoFileResponseSchema },
      },
      description: "确认文件上传完成",
    },
    ...errorResponses,
  },
});

export const deleteTemporaryMemoFileRoute = createRoute({
  tags: [openApiTags.user],
  summary: "删除备忘录文件",
  method: "delete",
  path: "/me/temporary-memo/files/{fileId}",
  request: { params: temporaryMemoFileParamsSchema },
  responses: {
    200: {
      content: {
        "application/json": { schema: z.object({ ok: z.literal(true) }) },
      },
      description: "文件已删除",
    },
    ...errorResponses,
  },
});

export const getTemporaryMemoFileDownloadRoute = createRoute({
  tags: [openApiTags.user],
  summary: "下载备忘录文件",
  method: "get",
  path: "/me/temporary-memo/files/{fileId}/download",
  request: { params: temporaryMemoFileParamsSchema },
  responses: {
    200: {
      content: {
        "application/json": {
          schema: temporaryMemoFileDownloadResponseSchema,
        },
      },
      description: "签发短期下载 URL",
    },
    ...errorResponses,
  },
});

export const userRouter = new OpenAPIHono<AppEnv>();

userRouter.use("*", sameOriginMiddleware);
userRouter.openapi(getCurrentUserProfileRoute, getCurrentUserProfileHandler);
userRouter.openapi(
  updateCurrentUserProfileRoute,
  updateCurrentUserProfileHandler,
);
userRouter.openapi(saveTemporaryMemoRoute, saveTemporaryMemoHandler);
userRouter.openapi(
  requestTemporaryMemoFileUploadRoute,
  requestTemporaryMemoFileUploadHandler,
);
userRouter.openapi(
  confirmTemporaryMemoFileUploadRoute,
  confirmTemporaryMemoFileUploadHandler,
);
userRouter.openapi(
  deleteTemporaryMemoFileRoute,
  deleteTemporaryMemoFileHandler,
);
userRouter.openapi(
  getTemporaryMemoFileDownloadRoute,
  getTemporaryMemoFileDownloadHandler,
);
