import type { AppLocale } from "./locales";
import type { AppMessages } from "./messages/zh-CN";

// 让 translate() 的 key 与占位符参数都按 zh-CN 字典做类型检查。
declare module "use-intl" {
  interface AppConfig {
    Locale: AppLocale;
    Messages: AppMessages;
  }
}
