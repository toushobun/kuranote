import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { UserThemeProvider } from "theme/UserThemeProvider";

import { ApiTokenCreateDialog } from "./ApiTokenCreateDialog";
import type { CreateApiTokenAction } from "./useApiTokenCreateDialog";

const ledgerId = "00000000-0000-4000-8000-000000000032";
const tripLedgerId = "00000000-0000-4000-8000-000000000033";
const created = {
  canWrite: false,
  createdAt: "2026-12-24T00:00:00.000Z",
  expiresAt: null,
  id: "00000000-0000-4000-8000-000000000701",
  lastUsedAt: null,
  ledgerId: tripLedgerId,
  name: "GPT 记账",
  revokedAt: null,
  token: `kn_${"a".repeat(43)}`,
  tokenPrefix: "kn_aaaaa",
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function renderDialog(
  action = vi.fn<CreateApiTokenAction>(async () => ({ token: created })),
) {
  const onClose = vi.fn();
  render(
    <UserThemeProvider>
      <ApiTokenCreateDialog
        action={action}
        defaultLedgerId={ledgerId}
        ledgers={[
          { id: ledgerId, name: "家庭账本" },
          { id: tripLedgerId, name: "旅行" },
        ]}
        onClose={onClose}
        open
      />
    </UserThemeProvider>,
  );
  return { action, onClose };
}

describe("ApiTokenCreateDialog", () => {
  it("默认可记账、永久有效；生成后显示一次令牌原文", async () => {
    const { action } = renderDialog();

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "账本" }));
    fireEvent.click(within(screen.getByRole("listbox")).getByText("旅行"));
    fireEvent.click(screen.getByRole("button", { name: "只读" }));
    fireEvent.click(screen.getByRole("button", { name: "生成" }));

    await waitFor(() =>
      expect(action).toHaveBeenCalledWith({
        canWrite: false,
        ledgerId: tripLedgerId,
        lifetime: "never",
        name: "GPT 记账",
      }),
    );
    expect(await screen.findByText(created.token)).toBeInTheDocument();
    expect(screen.getByText("令牌已生成")).toBeInTheDocument();
  });

  it("可以选有效期", async () => {
    const { action } = renderDialog();

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "有效期" }));
    fireEvent.click(within(screen.getByRole("listbox")).getByText("1 年"));
    fireEvent.click(screen.getByRole("button", { name: "生成" }));

    await waitFor(() =>
      expect(action).toHaveBeenCalledWith(
        expect.objectContaining({ canWrite: true, lifetime: "1y" }),
      ),
    );
  });

  it("名称为空时不能生成", () => {
    const { action } = renderDialog();

    fireEvent.change(screen.getByRole("textbox", { name: "名称" }), {
      target: { value: "  " },
    });

    expect(screen.getByRole("button", { name: "生成" })).toBeDisabled();
    expect(action).not.toHaveBeenCalled();
  });

  it("复制令牌后按钮显示已复制", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    renderDialog();

    fireEvent.click(screen.getByRole("button", { name: "生成" }));
    fireEvent.click(await screen.findByRole("button", { name: "复制" }));

    await waitFor(() => expect(writeText).toHaveBeenCalledWith(created.token));
    expect(
      await screen.findByRole("button", { name: "已复制" }),
    ).toBeInTheDocument();
  });

  it("生成失败时显示错误", async () => {
    renderDialog(
      vi.fn<CreateApiTokenAction>(async () => ({
        error: "最多同时保留 20 个令牌",
        errorKey: "e1",
      })),
    );

    fireEvent.click(screen.getByRole("button", { name: "生成" }));

    expect(
      await screen.findByText("最多同时保留 20 个令牌"),
    ).toBeInTheDocument();
  });
});
