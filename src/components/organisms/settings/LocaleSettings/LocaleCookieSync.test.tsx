import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LocaleCookieSync } from "./LocaleCookieSync";

const mocks = vi.hoisted(() => ({ switchPageLocale: vi.fn() }));

vi.mock("i18n/localeCookie", () => ({
  switchPageLocale: mocks.switchPageLocale,
}));

beforeEach(() => {
  mocks.switchPageLocale.mockClear();
  window.sessionStorage.clear();
});
afterEach(cleanup);

describe("LocaleCookieSync", () => {
  it("按账号里的语言写 cookie 并重新加载", () => {
    render(<LocaleCookieSync locale="ja" />);

    expect(mocks.switchPageLocale).toHaveBeenCalledExactlyOnceWith("ja");
  });

  it("同一次会话里同一种语言只试一次，避免写不进 cookie 时反复重新加载", () => {
    render(<LocaleCookieSync locale="ja" />);
    cleanup();
    render(<LocaleCookieSync locale="ja" />);

    expect(mocks.switchPageLocale).toHaveBeenCalledTimes(1);
  });
});
