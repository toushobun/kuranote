import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  clickCloseWizard,
  completeSetupAndFinish,
  createLoadInviteMembersMock,
  renderLedgerSetupWizard,
} from "organisms/ledgers/LedgerSetupWizard/ledgerSetupWizardTestUtils";
import { mockMatchMedia } from "test/matchMedia";
import { canvasConfettiMock } from "test/mocks/canvasConfetti";
import { createLedgerSetupConfirmProgressFixture } from "test/mocks/ledgerSetup";
import { setupGuardHistoryMock } from "test/mockGuardHistory";
import { routerMock } from "test/mocks/navigation";
import type { LedgerSetupInviteMembers } from "types/ledgers";

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...props
  }: {
    children: ReactNode;
    href: string;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

setupGuardHistoryMock();

afterEach(() => {
  routerMock.push.mockClear();
  canvasConfettiMock.create.mockClear();
  canvasConfettiMock.fire.mockClear();
});

const twoPlaceholderMembers: LedgerSetupInviteMembers = {
  pendingInvites: [],
  placeholderMembers: [
    { displayName: "奶奶", id: "placeholder-1" },
    { displayName: "爷爷", id: "placeholder-2" },
  ],
};

/** 从确认一览完成创建，经过第 6 步进入完成页。 */
async function renderCompleteScreen(
  options: Parameters<typeof renderLedgerSetupWizard>[0] = {},
) {
  const result = renderLedgerSetupWizard({
    progress: createLedgerSetupConfirmProgressFixture(),
    ...options,
  });
  await completeSetupAndFinish();
  return result;
}

function getSummary() {
  return screen.getByRole("region", { name: "已添加的内容" });
}

/** 摘要卡片中各项的「标签：数字」。 */
function getStats() {
  return within(getSummary())
    .getAllByRole("definition")
    .map(
      (count) => `${count.previousSibling?.textContent}:${count.textContent}`,
    );
}

describe("LedgerSetupCompleteScreen", () => {
  it("显示插画、标题与账本名", async () => {
    await renderCompleteScreen();

    expect(
      screen.getByRole("img", { name: "账本已准备好的插画" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "一切就绪！" }),
    ).toBeInTheDocument();
    expect(screen.getByText("「家庭账本」已经准备好了")).toBeInTheDocument();
  });

  it("显示账户数、去重后的商家数与第 6 步最新读取的待邀请成员数", async () => {
    await renderCompleteScreen({
      loadInviteMembers: createLoadInviteMembersMock(twoPlaceholderMembers),
    });

    // 商家 fixture 中 Apple、Amazon 各属于两个标签，去重后为 5 家。数字从 0 跳到最终值。
    await waitFor(() =>
      expect(getStats()).toEqual(["账户:2", "商家:5", "待邀请成员:2"]),
    );
  });

  it("数字为 0 的项目隐藏", async () => {
    await renderCompleteScreen({
      progress: createLedgerSetupConfirmProgressFixture({
        accounts: { items: [], skipped: true },
      }),
    });

    await waitFor(() => expect(getStats()).toEqual(["商家:5"]));
  });

  it("全部为 0 时不显示摘要卡片", async () => {
    await renderCompleteScreen({
      progress: createLedgerSetupConfirmProgressFixture({
        accounts: { items: [], skipped: true },
        merchants: { selectedKeys: ["aeon"], skipped: true },
      }),
    });

    expect(
      screen.queryByRole("region", { name: "已添加的内容" }),
    ).not.toBeInTheDocument();
  });

  it.each([
    { completeHref: "/dashboard", role: "link" },
    { completeHref: undefined, role: "button" },
  ] as const)("完成按钮（$role）", async ({ completeHref, role }) => {
    const { onClose } = await renderCompleteScreen({ completeHref });

    const action = screen.getByRole(role, { name: "开始我的记账之旅" });
    expect(screen.queryByText("开始记账")).not.toBeInTheDocument();
    expect(screen.queryByText("去首页看看")).not.toBeInTheDocument();

    if (completeHref) {
      expect(action).toHaveAttribute("href", completeHref);
    } else {
      expect(action).not.toHaveAttribute("href");
    }

    fireEvent.click(action);

    if (completeHref) {
      await waitFor(() =>
        expect(routerMock.push).toHaveBeenCalledWith(completeHref),
      );
    } else {
      await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
      expect(routerMock.push).not.toHaveBeenCalled();
    }
  });

  it("打开时从两侧放礼花", async () => {
    await renderCompleteScreen();

    await waitFor(() =>
      expect(canvasConfettiMock.fire).toHaveBeenCalledWith(
        expect.objectContaining({ angle: 60 }),
      ),
    );
    expect(canvasConfettiMock.fire).toHaveBeenCalledWith(
      expect.objectContaining({ angle: 120 }),
    );
  });

  it("系统开启减弱动态效果时不放礼花，数字直接显示最终值", async () => {
    const restoreMatchMedia = mockMatchMedia(true);
    try {
      await renderCompleteScreen();

      expect(getStats()).toEqual(["账户:2", "商家:5"]);
      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(canvasConfettiMock.create).not.toHaveBeenCalled();
    } finally {
      restoreMatchMedia();
    }
  });

  it("只保留「×」，点击后直接关闭向导", async () => {
    const { onClose } = await renderCompleteScreen();

    clickCloseWizard();

    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(
      screen.queryByRole("dialog", { name: "尚未保存" }),
    ).not.toBeInTheDocument();
  });
});
