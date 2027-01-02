/** 支持的语言（#1148）。 */
export const appLocales = ["zh-CN", "ja", "en"] as const;

export type AppLocale = (typeof appLocales)[number];

/** 基准语言：其他语言的字典必须和它的 key、占位符完全一致。 */
export const defaultLocale = "zh-CN" satisfies AppLocale;

/** 现在可以切换到的语言。 */
export const enabledLocales: readonly AppLocale[] = appLocales;

/** 当前语言的 cookie；语言设置以数据库为准，cookie 是渲染时用的缓存。 */
export const localeCookieName = "kuranote-locale";

/** 格式化日期、数字时传给 Intl 的 locale。 */
export const intlLocaleTags: Record<AppLocale, string> = {
  "zh-CN": "zh-CN",
  ja: "ja-JP",
  en: "en-US",
};

/** 各语言用自己的文字写的名称，任何界面语言下都这样显示，方便看不懂当前语言的人找到自己的语言。 */
export const localeNativeNames: Record<AppLocale, string> = {
  "zh-CN": "简体中文",
  ja: "日本語",
  en: "English",
};

export function isEnabledLocale(
  value: unknown,
  enabled: readonly AppLocale[] = enabledLocales,
): value is AppLocale {
  return enabled.some((locale) => locale === value);
}

/**
 * 按 cookie → 浏览器语言（Accept-Language）的顺序决定语言；
 * 都不在支持范围内时用英语（英语未开放时用简体中文）。
 */
export function resolveLocale({
  acceptLanguage,
  cookieLocale,
  enabled = enabledLocales,
}: {
  acceptLanguage?: string | null;
  cookieLocale?: string | null;
  enabled?: readonly AppLocale[];
}): AppLocale {
  if (isEnabledLocale(cookieLocale, enabled)) return cookieLocale;
  return (
    matchAcceptLanguage(acceptLanguage, enabled) ??
    (enabled.includes("en") ? "en" : defaultLocale)
  );
}

function matchAcceptLanguage(
  header: string | null | undefined,
  enabled: readonly AppLocale[],
): AppLocale | null {
  if (!header) return null;

  const ranges = header
    .split(",")
    .map((part) => {
      const [tag = "", ...params] = part.trim().split(";");
      const quality = params
        .map((param) => param.trim())
        .find((param) => param.startsWith("q="));
      return {
        quality: quality ? Number(quality.slice(2)) : 1,
        tag: tag.toLowerCase(),
      };
    })
    .filter((range) => range.tag && range.quality > 0)
    .sort((left, right) => right.quality - left.quality);

  for (const { tag } of ranges) {
    const locale = localeForLanguageTag(tag);
    if (locale && isEnabledLocale(locale, enabled)) return locale;
  }
  return null;
}

function localeForLanguageTag(tag: string): AppLocale | null {
  const [language] = tag.split("-");
  if (language === "ja") return "ja";
  if (language === "en") return "en";
  // 繁体中文（zh-TW / zh-HK / zh-Hant）不当作简体中文。
  if (language === "zh" && !/-(tw|hk|mo|hant)\b/.test(tag)) return "zh-CN";
  return null;
}
