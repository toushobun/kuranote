import { createTranslator } from "use-intl/core";

import { defaultLocale } from "./locales";
import { zhCNMessages } from "./messages/zh-CN";

/**
 * 取当前语言的界面文案（#1148）。服务端、客户端、普通函数里都用它：
 * `translate("apiToken.revokeTitle", { name })`，
 * 需要加粗、换行等富文本时用 `translate.rich(...)`。
 * 第一阶段只有简体中文。
 */
export const translate = createTranslator({
  locale: defaultLocale,
  messages: zhCNMessages,
});
