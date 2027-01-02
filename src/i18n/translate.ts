import { createTranslator } from "use-intl/core";

import { defaultLocale, intlLocaleTags, type AppLocale } from "./locales";
import type { LocaleMessages } from "./localeMessagesType";
import { zhCNMessages } from "./messages/zh-CN";

const defaultTranslator = createTranslator({
  locale: defaultLocale,
  messages: zhCNMessages,
});

type Translator = typeof defaultTranslator;

/**
 * 决定当前语言和取字典的方式（#1148）。
 * 服务端按请求的 cookie 决定（instrumentation 里注册），浏览器由 LocaleProvider 注册；
 * 没注册时（测试等）用简体中文。
 */
export type I18nRuntime = {
  getLocale: () => AppLocale;
  getMessages: (locale: AppLocale) => LocaleMessages | undefined;
};

// 放在 globalThis 上：服务端组件、客户端组件的服务端渲染是不同的模块实例，要共用同一个。
const runtimeKey = Symbol.for("kuranote.i18n.runtime");
type RuntimeHolder = { [runtimeKey]?: I18nRuntime };

export function setI18nRuntime(runtime: I18nRuntime): void {
  (globalThis as RuntimeHolder)[runtimeKey] = runtime;
}

const translators = new Map<AppLocale, Translator>([
  [defaultLocale, defaultTranslator],
]);

function currentTranslator(): Translator {
  const runtime = (globalThis as RuntimeHolder)[runtimeKey];
  if (!runtime) return defaultTranslator;

  const locale = runtime.getLocale();
  const cached = translators.get(locale);
  if (cached) return cached;

  const messages = runtime.getMessages(locale);
  if (!messages) return defaultTranslator;

  const translator = createTranslator({ locale, messages }) as Translator;
  translators.set(locale, translator);
  return translator;
}

/** 当前请求 / 页面的语言。 */
export function getCurrentLocale(): AppLocale {
  return (
    (globalThis as RuntimeHolder)[runtimeKey]?.getLocale() ?? defaultLocale
  );
}

/** 当前语言对应的 Intl locale（日期、数字格式用）。 */
export function getIntlLocale(): string {
  return intlLocaleTags[getCurrentLocale()];
}

type LooseTranslate = (...args: unknown[]) => unknown;
type TranslatorMethod = "has" | "markup" | "raw" | "rich";

const forward =
  (method?: TranslatorMethod) =>
  (...args: unknown[]): unknown => {
    const translator = currentTranslator() as unknown as LooseTranslate &
      Record<TranslatorMethod, LooseTranslate>;
    return method ? translator[method](...args) : translator(...args);
  };

/**
 * 取当前语言的界面文案（#1148）。服务端、客户端、普通函数里都用它：
 * `translate("apiToken.revokeTitle", { name })`，
 * 需要加粗、换行等富文本时用 `translate.rich(...)`。
 * key 与占位符按简体中文字典做类型检查。
 */
export const translate = Object.assign(forward(), {
  has: forward("has"),
  markup: forward("markup"),
  raw: forward("raw"),
  rich: forward("rich"),
}) as unknown as Translator;
