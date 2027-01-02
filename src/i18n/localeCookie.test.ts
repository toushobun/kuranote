import { afterEach, describe, expect, it, vi } from "vitest";

import { switchPageLocale, writeLocaleCookie } from "./localeCookie";
import { localeCookieName } from "./locales";

afterEach(() => {
  document.cookie = `${localeCookieName}=; path=/; max-age=0`;
});

describe("writeLocaleCookie", () => {
  it("写入服务端渲染时读取的语言 cookie", () => {
    writeLocaleCookie("en");

    expect(document.cookie).toContain(`${localeCookieName}=en`);
  });
});

describe("switchPageLocale", () => {
  it("写 cookie 后声明跨页面过渡，并用普通跳转重新打开当前页", () => {
    const replace = vi.fn();
    vi.stubGlobal("location", {
      href: "https://kuranote.test/settings",
      protocol: "https:",
      replace,
    });

    switchPageLocale("ja");

    expect(document.cookie).toContain(`${localeCookieName}=ja`);
    expect(document.head.innerHTML).toContain(
      "@view-transition{navigation:auto}",
    );
    expect(replace).toHaveBeenCalledWith("https://kuranote.test/settings");
    vi.unstubAllGlobals();
  });
});
