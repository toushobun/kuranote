import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { userErrorMessages } from "internal/user";
import type { LocaleAction } from "types/user";

import { LocaleSettings } from "./LocaleSettings";

const mocks = vi.hoisted(() => ({ switchPageLocale: vi.fn() }));

vi.mock("i18n/localeCookie", () => ({
  switchPageLocale: mocks.switchPageLocale,
}));

beforeEach(() => mocks.switchPageLocale.mockClear());
afterEach(cleanup);

describe("LocaleSettings", () => {
  it("三种语言都用各自的文字显示，当前语言被选中", () => {
    render(<LocaleSettings action={vi.fn()} />);

    expect(screen.getByRole("button", { name: "简体中文" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "日本語" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByText("English")).toHaveAttribute("lang", "en");
  });

  it("选了别的语言后存进账号，幕布盖满再换成新语言重新加载", async () => {
    const action = vi.fn<LocaleAction>(async () => ({ locale: "ja" }));
    render(<LocaleSettings action={action} />);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "日本語" }));
    });

    expect(action.mock.calls[0][1].get("locale")).toBe("ja");
    const curtain = document.querySelector("[data-locale-switch-curtain]");
    expect(curtain).not.toBeNull();
    expect(mocks.switchPageLocale).not.toHaveBeenCalled();

    await waitFor(() =>
      expect(mocks.switchPageLocale).toHaveBeenCalledExactlyOnceWith("ja"),
    );
  });

  it("点当前语言不保存", () => {
    const action = vi.fn<LocaleAction>();
    render(<LocaleSettings action={action} />);

    fireEvent.click(screen.getByRole("button", { name: "简体中文" }));

    expect(action).not.toHaveBeenCalled();
  });

  it("保存失败时收起幕布、回到原语言并提示，不重新加载", async () => {
    const action = vi.fn<LocaleAction>(async () => ({
      error: userErrorMessages.localeUpdateFailed,
    }));
    render(<LocaleSettings action={action} />);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "English" }));
    });

    expect(screen.getByRole("button", { name: "简体中文" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(
      await screen.findByText(userErrorMessages.localeUpdateFailed),
    ).toBeInTheDocument();
    expect(mocks.switchPageLocale).not.toHaveBeenCalled();
    expect(document.querySelector("[data-locale-switch-curtain]")).toBeNull();
  });
});
