import { apiToken } from "./apiToken";
import { entityAvatar } from "./entityAvatar";

/**
 * 简体中文字典（基准）。按模块拆文件，key 以模块名为第一段，
 * 例如 `translate("apiToken.title")`。
 */
export const zhCNMessages = {
  apiToken,
  entityAvatar,
} as const;

export type AppMessages = typeof zhCNMessages;
