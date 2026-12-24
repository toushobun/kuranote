import PaletteOutlinedIcon from "@mui/icons-material/PaletteOutlined";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  SettingsComingSoonToast,
  SettingsEntryButton,
  SettingsEntryGroupCard,
  SettingsExpandableEntry,
  SettingsSwitchEntry,
  SettingsValueEntry,
} from "./SettingsEntryList";

afterEach(() => {
  cleanup();
});

describe("SettingsEntryGroupCard", () => {
  it("以分组名称作为区域名称显示条目", () => {
    render(
      <SettingsEntryGroupCard label="管理">
        <span>条目</span>
      </SettingsEntryGroupCard>,
    );

    expect(
      within(screen.getByRole("region", { name: "管理" })).getByText("条目"),
    ).toBeInTheDocument();
  });
});

describe("SettingsEntryGroupCard 小标题", () => {
  it("showLabel 时在卡片上方显示分组名称", () => {
    render(
      <SettingsEntryGroupCard label="成员" showLabel>
        <span>条目</span>
      </SettingsEntryGroupCard>,
    );

    expect(screen.getByText("成员")).toBeVisible();
    expect(screen.getByRole("region", { name: "成员" })).toBeInTheDocument();
  });
});

describe("SettingsEntryButton 前置内容与语气", () => {
  it("传入 leading 时替代默认图标，action 语气不显示箭头", () => {
    const onClick = vi.fn();
    render(
      <SettingsEntryButton
        isLast
        label="邀请成员"
        leading={<span data-testid="leading" />}
        onClick={onClick}
        tone="action"
      />,
    );

    const button = screen.getByRole("button", { name: "邀请成员" });
    expect(within(button).getByTestId("leading")).toBeInTheDocument();
    expect(
      button.querySelector("[data-testid='ChevronRightRoundedIcon']"),
    ).toBeNull();
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("SettingsValueEntry", () => {
  it("只读显示标签与值，不可点击", () => {
    render(
      <SettingsValueEntry
        icon={PaletteOutlinedIcon}
        isLast
        label="默认货币"
        value="JPY 日元"
      />,
    );

    expect(screen.getByText("默认货币")).toBeVisible();
    expect(screen.getByText("JPY 日元")).toBeVisible();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("SettingsSwitchEntry", () => {
  it("以标签作为开关名称并回传状态", () => {
    const onChange = vi.fn();
    render(
      <SettingsSwitchEntry
        checked={false}
        description="可标记待报销的支出"
        icon={PaletteOutlinedIcon}
        isLast
        label="明细特殊状态"
        onChange={onChange}
      />,
    );

    expect(screen.getByText("可标记待报销的支出")).toBeVisible();
    fireEvent.click(screen.getByRole("switch", { name: "明细特殊状态" }));
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("处理中忽略再次拨动，开关保持可见状态", () => {
    const onChange = vi.fn();
    render(
      <SettingsSwitchEntry
        checked
        icon={PaletteOutlinedIcon}
        isLast
        label="多账户付款"
        onChange={onChange}
        pending
      />,
    );

    const toggle = screen.getByRole("switch", { name: "多账户付款" });
    expect(toggle).not.toBeDisabled();
    expect(toggle).toHaveAttribute("aria-busy", "true");
    fireEvent.click(toggle);
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("SettingsEntryButton", () => {
  it("传入 href 时渲染为链接并显示 trailing", () => {
    render(
      <SettingsEntryButton
        href="/ledgers"
        icon={PaletteOutlinedIcon}
        isLast
        label="账本管理"
        trailing="家庭账本"
      />,
    );

    const link = screen.getByRole("link", { name: /账本管理/ });

    expect(link).toHaveAttribute("href", "/ledgers");
    expect(within(link).getByText("家庭账本")).toBeInTheDocument();
  });

  it("未传入 href 时渲染为按钮并响应点击", () => {
    const onClick = vi.fn();

    render(
      <SettingsEntryButton
        icon={PaletteOutlinedIcon}
        isLast
        label="帮助与反馈"
        onClick={onClick}
      />,
    );

    const button = screen.getByRole("button", { name: /帮助与反馈/ });
    fireEvent.click(button);

    expect(onClick).toHaveBeenCalledOnce();
    expect(button).toHaveAttribute("type", "button");
    expect(button).not.toHaveAttribute("aria-expanded");
  });

  it("danger 样式不显示右侧箭头", () => {
    render(
      <SettingsEntryButton
        icon={PaletteOutlinedIcon}
        isLast
        label="退出登录"
        tone="danger"
        type="submit"
      />,
    );

    const button = screen.getByRole("button", { name: /退出登录/ });

    expect(button).toHaveAttribute("type", "submit");
    expect(button.querySelectorAll("svg")).toHaveLength(1);
  });
});

describe("SettingsExpandableEntry", () => {
  it("根据 expanded 显示或隐藏面板内容", () => {
    const onToggle = vi.fn();
    const { rerender } = render(
      <SettingsExpandableEntry
        expanded={false}
        icon={PaletteOutlinedIcon}
        isLast={false}
        label="主题换装"
        onToggle={onToggle}
      >
        <div>主题选择器</div>
      </SettingsExpandableEntry>,
    );

    const button = screen.getByRole("button", { name: /主题换装/ });

    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("主题选择器")).not.toBeInTheDocument();

    fireEvent.click(button);
    expect(onToggle).toHaveBeenCalledOnce();

    rerender(
      <SettingsExpandableEntry
        expanded
        icon={PaletteOutlinedIcon}
        isLast={false}
        label="主题换装"
        onToggle={onToggle}
      >
        <div>主题选择器</div>
      </SettingsExpandableEntry>,
    );

    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("主题选择器")).toBeInTheDocument();
  });
});

describe("SettingsComingSoonToast", () => {
  it("打开时显示准备中提示", () => {
    render(<SettingsComingSoonToast onClose={vi.fn()} open />);

    expect(screen.getByText("正在准备中")).toBeInTheDocument();
  });
});
