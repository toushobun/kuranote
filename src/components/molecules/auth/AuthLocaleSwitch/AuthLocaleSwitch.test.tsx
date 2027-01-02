import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ switchPageLocale: vi.fn() }));

vi.mock("i18n/localeCookie", () => ({
  switchPageLocale: mocks.switchPageLocale,
}));

import { AuthLocaleSwitch } from "./AuthLocaleSwitch";

describe("AuthLocaleSwitch", () => {
  beforeEach(() => vi.clearAllMocks());

  it("三种语言用各自的文字显示，当前语言不能再点", () => {
    render(<AuthLocaleSwitch />);

    const current = screen.getByRole("button", { name: "简体中文" });
    expect(current).toBeDisabled();
    expect(current).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("button", { name: "日本語" })).toHaveAttribute(
      "lang",
      "ja",
    );
    expect(screen.getByRole("button", { name: "English" })).toBeEnabled();
  });

  it("点其他语言先展开猫咪幕布，盖满后切换页面语言", async () => {
    render(<AuthLocaleSwitch />);

    await userEvent.click(screen.getByRole("button", { name: "English" }));

    const curtain = document.querySelector("[data-locale-switch-curtain]");
    expect(curtain).not.toBeNull();
    expect(mocks.switchPageLocale).not.toHaveBeenCalled();

    await waitFor(() =>
      expect(mocks.switchPageLocale).toHaveBeenCalledWith("en"),
    );
  });
});
