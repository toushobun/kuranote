import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ConfirmDialogProvider } from "providers/ConfirmDialogProvider/ConfirmDialogProvider";
import { UserThemeProvider } from "theme/UserThemeProvider";

import { ApiTokenList } from "./ApiTokenList";

const ledgerId = "00000000-0000-4000-8000-000000000032";
const base = {
  canWrite: true,
  createdAt: "2026-12-24T00:00:00.000Z",
  expiresAt: null,
  lastUsedAt: null,
  ledgerId,
  revokedAt: null,
  tokenPrefix: "kn_abcde",
};
const tokens = [
  { ...base, id: "00000000-0000-4000-8000-000000000701", name: "GPT 记账" },
  {
    ...base,
    id: "00000000-0000-4000-8000-000000000702",
    name: "旧令牌",
    revokedAt: "2026-12-24T01:00:00.000Z",
  },
];

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function renderList(revokeAction = vi.fn(async () => ({ success: "ok" }))) {
  render(
    <UserThemeProvider>
      <ConfirmDialogProvider>
        <ApiTokenList
          ledgers={[{ id: ledgerId, name: "家庭账本" }]}
          revokeAction={revokeAction}
          tokens={tokens}
        />
      </ConfirmDialogProvider>
    </UserThemeProvider>,
  );
  return { revokeAction };
}

describe("ApiTokenList", () => {
  it("显示账本、权限与使用情况；已作废的不能再作废", () => {
    renderList();

    const active = screen.getByLabelText("GPT 记账");
    expect(within(active).getByText("家庭账本 · 可记账")).toBeInTheDocument();
    expect(within(active).getByText("kn_abcde… · 未使用")).toBeInTheDocument();
    const revoked = screen.getByLabelText("旧令牌");
    expect(within(revoked).getByText("已作废")).toBeInTheDocument();
    expect(
      within(revoked).queryByRole("button", { name: "作废" }),
    ).not.toBeInTheDocument();
  });

  it("确认后作废令牌", async () => {
    const { revokeAction } = renderList();

    fireEvent.click(
      within(screen.getByLabelText("GPT 记账")).getByRole("button", {
        name: "作废",
      }),
    );
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("作废「GPT 记账」？")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "作废" }));

    await waitFor(() =>
      expect(revokeAction).toHaveBeenCalledWith(tokens[0]!.id),
    );
  });
});
