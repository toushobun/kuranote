import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  ledgerInviteErrorCodes,
  ledgerInviteErrorMessages,
} from "internal/ledger";
import { hasUseClientDirective } from "test/clientBoundary";
import { canvasConfettiMock } from "test/mocks/canvasConfetti";

import { LedgerInviteTemplate } from "./LedgerInvite";

const mocks = vi.hoisted(() => ({
  prefetch: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    prefetch: mocks.prefetch,
    push: mocks.push,
    refresh: mocks.refresh,
  }),
}));

const validPreview = {
  inviteRole: "member" as const,
  inviterName: "淞文",
  isPlaceholderBound: false,
  ledgerName: "家庭账本",
  placeholderDisplayName: null,
  status: "valid" as const,
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({ ok: true }),
    }),
  );
});

describe("LedgerInviteTemplate", () => {
  it("声明客户端边界以支持 MUI Link 组件", () => {
    expect(
      hasUseClientDirective(
        "src/components/templates/ledgers/LedgerInvite.tsx",
      ),
    ).toBe(true);
  });

  it("有效邀请显示加入按钮和邀请插图", () => {
    render(
      <LedgerInviteTemplate preview={validPreview} token="invite-token" />,
    );

    expect(screen.getByText("邀请你加入账本")).toBeInTheDocument();
    expect(screen.getByText("家庭账本")).toBeInTheDocument();
    expect(screen.getByText("用户（Member）")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "加入账本" })).toBeEnabled();
    expect(screen.queryByDisplayValue("invite-token")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "取消" })).toHaveAttribute(
      "href",
      "/dashboard",
    );
    expect(
      screen.getByRole("img", { name: "邀请加入账本插图" }),
    ).toHaveAttribute(
      "src",
      expect.stringContaining("invite_illustration.png"),
    );
  });

  it("接受邀请成功后进入 Dashboard 并刷新", async () => {
    render(
      <LedgerInviteTemplate preview={validPreview} token="invite-token" />,
    );

    fireEvent.click(screen.getByRole("button", { name: "加入账本" }));

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith("/api/ledger-invites/accept", {
        body: JSON.stringify({ token: "invite-token" }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
    });
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/dashboard"));
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
  });

  it("接受邀请成功后先换上已加入插图、放礼花，按钮保持处理中，再进入 Dashboard", async () => {
    render(
      <LedgerInviteTemplate preview={validPreview} token="invite-token" />,
    );

    fireEvent.click(screen.getByRole("button", { name: "加入账本" }));

    expect(
      await screen.findByRole("img", { name: "已经加入账本插图" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("img", { name: "邀请加入账本插图" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "加入中…" })).toBeDisabled();
    expect(mocks.prefetch).toHaveBeenCalledWith("/dashboard");
    expect(mocks.push).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(canvasConfettiMock.fire).toHaveBeenCalledWith(
        expect.objectContaining({ spread: 100 }),
      ),
    );
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/dashboard"));
  });

  it("接受邀请失败时在当前页面显示错误弹框", async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: false,
      json: vi.fn().mockResolvedValue({
        error: {
          code: "invite_already_revoked",
          message:
            ledgerInviteErrorMessages[
              ledgerInviteErrorCodes.inviteAlreadyRevoked
            ],
          status: 409,
        },
      }),
    } as unknown as Response);

    render(
      <LedgerInviteTemplate preview={validPreview} token="invite-token" />,
    );

    fireEvent.click(screen.getByRole("button", { name: "加入账本" }));

    expect(await screen.findByText("加入账本失败")).toBeInTheDocument();
    expect(
      screen.getByText(
        ledgerInviteErrorMessages[ledgerInviteErrorCodes.inviteAlreadyRevoked],
      ),
    ).toBeInTheDocument();
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it.each([
    [
      "admin",
      "管理员（Admin）",
      "加入后可管理账本、成员与基础设置，并共同记录数据。",
    ],
    ["member", "用户（Member）", "加入后可共同查看和记录该账本的数据。"],
    [
      "viewer",
      "只读（Viewer）",
      "加入后可查看该账本的数据，但不能新增或修改记录。",
    ],
  ] as const)("%s 邀请展示对应权限说明", (role, label, description) => {
    render(
      <LedgerInviteTemplate
        preview={{ ...validPreview, inviteRole: role }}
        token="invite-token"
      />,
    );

    expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.getByText(description)).toBeInTheDocument();
  });

  it("已加入时显示进入账本入口和已加入插图", () => {
    render(
      <LedgerInviteTemplate
        preview={{ ...validPreview, status: "already_member" }}
        token="invite-token"
      />,
    );

    expect(screen.getByText("你已经加入该账本")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "进入账本" })).toHaveAttribute(
      "href",
      "/dashboard",
    );
    expect(
      screen.getByRole("img", { name: "已经加入账本插图" }),
    ).toHaveAttribute("src", expect.stringContaining("invite-joined.png"));
  });

  it.each(["invalid", "revoked", "accepted"] as const)(
    "%s 状态显示邀请失效和失效插图",
    (status) => {
      render(
        <LedgerInviteTemplate
          preview={{
            inviteRole: null,
            inviterName: null,
            isPlaceholderBound: false,
            ledgerName: null,
            placeholderDisplayName: null,
            status,
          }}
          token="invite-token"
        />,
      );

      expect(screen.getByText("邀请已失效")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "返回首页" })).toHaveAttribute(
        "href",
        "/dashboard",
      );
      expect(
        screen.getByRole("img", { name: "邀请已失效插图" }),
      ).toHaveAttribute("src", expect.stringContaining("invite-invalid.png"));
    },
  );

  it("公开失效邀请使用自定义退出地址", () => {
    render(
      <LedgerInviteTemplate
        exitHref="/"
        preview={{
          inviteRole: null,
          inviterName: null,
          isPlaceholderBound: false,
          ledgerName: null,
          placeholderDisplayName: null,
          status: "invalid",
        }}
        token=""
      />,
    );

    expect(screen.getByRole("link", { name: "返回" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.getByRole("link", { name: "返回首页" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  describe("绑定占位邀请", () => {
    const boundPreview = {
      ...validPreview,
      isPlaceholderBound: true,
      placeholderDisplayName: "奶奶",
    };

    it("有效的绑定邀请显示以某人身份加入的说明与实时名字", () => {
      render(
        <LedgerInviteTemplate preview={boundPreview} token="invite-token" />,
      );

      expect(
        screen.getByText(
          "邀请你以「奶奶」的身份加入账本。加入后，记在「奶奶」名下的账户与记录会归到你名下。",
        ),
      ).toBeInTheDocument();
      // 措辞不暗示一定存在历史账户。
      expect(screen.queryByText(/历史账户/)).not.toBeInTheDocument();
    });

    it("改名后按新的实时名字显示", () => {
      render(
        <LedgerInviteTemplate
          preview={{ ...boundPreview, placeholderDisplayName: "外婆" }}
          token="invite-token"
        />,
      );

      expect(screen.getByText(/以「外婆」的身份加入/)).toBeInTheDocument();
      expect(screen.queryByText(/奶奶/)).not.toBeInTheDocument();
    });

    it("预览未返回绑定名字时不显示身份说明", () => {
      render(
        <LedgerInviteTemplate preview={validPreview} token="invite-token" />,
      );

      expect(screen.queryByText(/的身份加入/)).not.toBeInTheDocument();
    });

    it.each(["invalid", "revoked", "accepted", "already_member"] as const)(
      "%s 状态的绑定邀请不显示占位名字",
      (status) => {
        render(
          <LedgerInviteTemplate
            preview={{ ...boundPreview, status }}
            token="invite-token"
          />,
        );

        expect(screen.queryByText(/奶奶/)).not.toBeInTheDocument();
        expect(screen.queryByText(/的身份加入/)).not.toBeInTheDocument();
      },
    );
  });
});
