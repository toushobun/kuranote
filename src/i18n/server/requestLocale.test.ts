import { beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => ({ current: undefined as unknown }));

vi.mock("next/dist/server/app-render/work-unit-async-storage.external", () => ({
  workUnitAsyncStorage: { getStore: () => store.current },
}));

vi.mock("../locales", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../locales")>();
  return {
    ...actual,
    resolveLocale: (input: Parameters<typeof actual.resolveLocale>[0]) =>
      actual.resolveLocale({ ...input, enabled: actual.appLocales }),
  };
});

import { getRequestLocale } from "./requestLocale";

function requestStore(cookie: string | undefined, acceptLanguage: string) {
  return {
    cookies: {
      get: (name: string) =>
        name === "kuranote-locale" && cookie ? { value: cookie } : undefined,
    },
    headers: new Headers({ "accept-language": acceptLanguage }),
    type: "request",
  };
}

describe("getRequestLocale", () => {
  beforeEach(() => {
    store.current = undefined;
  });

  it("按请求的 cookie 决定语言", () => {
    store.current = requestStore("ja", "en");
    expect(getRequestLocale()).toBe("ja");
  });

  it("没有 cookie 时按浏览器语言", () => {
    store.current = requestStore(undefined, "zh-CN,zh;q=0.9");
    expect(getRequestLocale()).toBe("zh-CN");
  });

  it("不在请求里（预渲染等）时用默认语言", () => {
    store.current = { type: "prerender" };
    expect(getRequestLocale()).toBe("en");
  });
});
