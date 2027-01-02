import { describe, expect, it } from "vitest";

import { appLocales, resolveLocale } from "./locales";

const allLocales = appLocales;

describe("resolveLocale", () => {
  it("cookie 里的语言优先", () => {
    expect(
      resolveLocale({
        acceptLanguage: "en-US,en;q=0.9",
        cookieLocale: "ja",
        enabled: allLocales,
      }),
    ).toBe("ja");
  });

  it("没有 cookie 时按浏览器语言的优先顺序取第一个支持的语言", () => {
    expect(
      resolveLocale({
        acceptLanguage: "fr-FR,fr;q=0.9,ja;q=0.8,en;q=0.7",
        enabled: allLocales,
      }),
    ).toBe("ja");
    expect(
      resolveLocale({ acceptLanguage: "zh-CN,zh;q=0.9", enabled: allLocales }),
    ).toBe("zh-CN");
    expect(
      resolveLocale({
        acceptLanguage: "en;q=0.5,ja;q=0.9",
        enabled: allLocales,
      }),
    ).toBe("ja");
  });

  it("繁体中文不当作简体中文", () => {
    expect(
      resolveLocale({ acceptLanguage: "zh-TW,zh;q=0.9", enabled: allLocales }),
    ).toBe("zh-CN");
    expect(
      resolveLocale({ acceptLanguage: "zh-TW", enabled: allLocales }),
    ).toBe("en");
  });

  it("都不支持时用英语，英语未开放时用简体中文", () => {
    expect(resolveLocale({ acceptLanguage: "fr", enabled: allLocales })).toBe(
      "en",
    );
    expect(resolveLocale({ acceptLanguage: "fr", enabled: ["zh-CN"] })).toBe(
      "zh-CN",
    );
  });

  it("不认未开放的语言和不认识的 cookie", () => {
    expect(
      resolveLocale({
        acceptLanguage: "ja",
        cookieLocale: "ja",
        enabled: ["zh-CN"],
      }),
    ).toBe("zh-CN");
    expect(resolveLocale({ cookieLocale: "ko", enabled: allLocales })).toBe(
      "en",
    );
  });
});
