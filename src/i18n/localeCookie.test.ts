import { afterEach, describe, expect, it } from "vitest";

import { writeLocaleCookie } from "./localeCookie";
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
