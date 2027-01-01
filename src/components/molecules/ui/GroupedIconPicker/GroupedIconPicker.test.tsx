import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GroupedIconPicker } from "./GroupedIconPicker";
import { findKuraItemIcon } from "test/kuraItemIcon";
import { searchNoResultsMessages } from "config/searchMessages";
import { UserThemeProvider } from "theme/UserThemeProvider";

const groups = [
  { id: "food", label: "餐饮", groupIcon: "dining" },
  { id: "travel", label: "出行" },
];
const options = [
  { icon: "coffee", groupId: "food", label: "咖啡", keywords: ["饮品"] },
  { icon: "noodles", groupId: "food", label: "面条", keywords: [] },
  { icon: "train", groupId: "travel", label: "电车", keywords: [] },
];
const props = {
  groups,
  options,
  fieldLabel: "记录图标",
  inputName: "recordIcon",
  searchPlaceholder: "例如：咖啡",
  value: "coffee",
  onChange: () => {},
};
afterEach(cleanup);

describe("GroupedIconPicker", () => {
  it("小弹窗同时展示所有分组、数量和对应网格，不提供全部筛选", () => {
    render(<GroupedIconPicker {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "选择图标" }));
    const dialog = screen.getByRole("dialog", { name: "选择图标" });
    expect(dialog).not.toHaveClass("MuiDialog-paperFullScreen");
    expect(dialog).toHaveClass(
      "MuiDialog-paperFullWidth",
      "MuiDialog-paperWidthSm",
    );
    const sections = within(dialog).getAllByRole("region");
    expect(sections).toHaveLength(2);
    expect(findKuraItemIcon(sections[0], "dining")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(sections[0]).toHaveAccessibleName("餐饮 2个图标");
    expect(sections[1]).toHaveAccessibleName("出行 1个图标");
    expect(within(sections[0]).getAllByRole("button")).toHaveLength(2);
    expect(
      within(sections[1]).getByRole("button", { name: "选择电车图标" }),
    ).toBeVisible();
    expect(within(dialog).queryByText("全部")).not.toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "选择咖啡图标" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("草稿高亮只在确认后更新原生表单值，选择和确认不会提交外层表单", async () => {
    const onChange = vi.fn();
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    function Field() {
      const [value, setValue] = useState("coffee");
      return (
        <form aria-label="记录" onSubmit={onSubmit}>
          <GroupedIconPicker
            {...props}
            value={value}
            onChange={(next) => {
              onChange(next);
              setValue(next);
            }}
          />
        </form>
      );
    }
    render(<Field />);
    const form = screen.getByRole("form", { name: "记录" }) as HTMLFormElement;
    fireEvent.click(screen.getByRole("button", { name: "选择图标" }));
    fireEvent.click(screen.getByRole("button", { name: "选择电车图标" }));
    expect(
      screen.getByRole("button", { name: "选择电车图标" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: "选择咖啡图标" }),
    ).toHaveAttribute("aria-pressed", "false");
    expect(new FormData(form).get("recordIcon")).toBe("coffee");
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "确定" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(onChange).toHaveBeenCalledExactlyOnceWith("train");
    expect(new FormData(form).get("recordIcon")).toBe("train");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each(["取消", "Escape"])(
    "通过 %s 关闭会丢弃草稿，重新打开使用最新值",
    async (method) => {
      const onChange = vi.fn();
      const { rerender } = render(
        <GroupedIconPicker {...props} onChange={onChange} />,
      );
      fireEvent.click(screen.getByRole("button", { name: "选择图标" }));
      fireEvent.click(screen.getByRole("button", { name: "选择电车图标" }));
      if (method === "取消")
        fireEvent.click(screen.getByRole("button", { name: method }));
      else fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      expect(onChange).not.toHaveBeenCalled();
      rerender(
        <GroupedIconPicker {...props} value="noodles" onChange={onChange} />,
      );
      fireEvent.click(screen.getByRole("button", { name: "选择图标" }));
      expect(
        screen.getByRole("button", { name: "选择面条图标" }),
      ).toHaveAttribute("aria-pressed", "true");
      expect(
        screen.getByRole("button", { name: "选择电车图标" }),
      ).toHaveAttribute("aria-pressed", "false");
    },
  );

  it("按名称或关键词搜索，只显示有结果的分组，无结果时提示", () => {
    render(
      <UserThemeProvider>
        <GroupedIconPicker {...props} />
      </UserThemeProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "选择图标" }));
    const dialog = screen.getByRole("dialog", { name: "选择图标" });
    const search = within(dialog).getByRole("textbox", { name: "搜索图标" });

    fireEvent.change(search, { target: { value: "饮品" } });
    expect(within(dialog).getAllByRole("region")).toHaveLength(1);
    expect(within(dialog).getByRole("region")).toHaveAccessibleName(
      "餐饮 1个图标",
    );
    expect(
      within(dialog).getByRole("button", { name: "选择咖啡图标" }),
    ).toBeVisible();

    fireEvent.change(search, { target: { value: "电车" } });
    expect(within(dialog).getByRole("region")).toHaveAccessibleName(
      "出行 1个图标",
    );

    fireEvent.change(search, { target: { value: "不存在" } });
    expect(within(dialog).queryByRole("region")).not.toBeInTheDocument();
    expect(
      within(dialog).getByText(searchNoResultsMessages.title),
    ).toBeVisible();
    expect(within(dialog).getByRole("button", { name: "确定" })).toBeEnabled();
  });

  it("重新打开时清空搜索词", async () => {
    render(<GroupedIconPicker {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "选择图标" }));
    fireEvent.change(screen.getByRole("textbox", { name: "搜索图标" }), {
      target: { value: "电车" },
    });
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole("button", { name: "选择图标" }));
    expect(screen.getByRole("textbox", { name: "搜索图标" })).toHaveValue("");
  });

  it("空分组显示零数量且不能确认无效选项", () => {
    render(<GroupedIconPicker {...props} options={[]} />);
    fireEvent.click(screen.getByRole("button", { name: "选择图标" }));
    expect(screen.getByRole("heading", { name: "餐饮 0个图标" })).toBeVisible();
    expect(screen.getByRole("button", { name: "确定" })).toBeDisabled();
  });
});
