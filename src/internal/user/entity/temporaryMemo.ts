import type { z } from "zod";

import type { temporaryMemoFileResponseSchema } from "config/temporaryMemoResponses";

/** 临时备忘录里已上传完成的文件；前端列表与 API 响应共用。 */
export type TemporaryMemoFile = z.infer<typeof temporaryMemoFileResponseSchema>;

export type TemporaryMemoView = {
  content: string;
  files: TemporaryMemoFile[];
};
