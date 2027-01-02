import { afterEach, describe, expect, it } from "vitest";

import { zhCNMessages } from "./messages/zh-CN";
import {
  getCurrentLocale,
  getIntlLocale,
  setI18nRuntime,
  translate,
} from "./translate";

describe("translate", () => {
  it("按 key 取简体中文文案", () => {
    expect(translate("apiToken.title")).toBe("API 令牌");
  });

  it("把占位符换成传入的值", () => {
    expect(translate("apiToken.revokeTitle", { name: "GPT 记账" })).toBe(
      "作废「GPT 记账」？",
    );
  });
});

describe("按当前语言取字典", () => {
  const runtimeKey = Symbol.for("kuranote.i18n.runtime");
  const jaMessages = {
    ...zhCNMessages,
    apiToken: { ...zhCNMessages.apiToken, title: "API トークン" },
  };

  afterEach(() => {
    delete (globalThis as Record<symbol, unknown>)[runtimeKey];
  });

  it("用注册的语言和字典翻译", () => {
    setI18nRuntime({ getLocale: () => "ja", getMessages: () => jaMessages });

    expect(getCurrentLocale()).toBe("ja");
    expect(translate("apiToken.title")).toBe("API トークン");
    expect(translate.has("apiToken.title")).toBe(true);
  });

  it("取不到字典时用简体中文", () => {
    setI18nRuntime({ getLocale: () => "en", getMessages: () => undefined });

    expect(translate("apiToken.title")).toBe("API 令牌");
  });

  it("日期、数字格式用当前语言对应的 Intl locale", () => {
    expect(getIntlLocale()).toBe("zh-CN");

    setI18nRuntime({ getLocale: () => "en", getMessages: () => undefined });

    expect(getIntlLocale()).toBe("en-US");
  });
});
