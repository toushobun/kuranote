import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ReceiptAmountButton, ReceiptLine } from "./ReceiptLine";

describe("ReceiptLine", () => {
  it.each(["待报销", "新币种不支持这么多位小数，请重新输入"])(
    "将分类名、金额和操作放在第一排，%s 放在第二排",
    (subline) => {
      render(
        <ReceiptLine
          label="🍽️ 饮食 · 🍙 早餐"
          subline={<span>{subline}</span>}
          amount={
            <ReceiptAmountButton
              label="修改金额"
              amount="¥1200"
              onClick={vi.fn()}
            />
          }
          editLabel="编辑明细"
          onEdit={vi.fn()}
          removeLabel="删除明细"
          onRemove={vi.fn()}
        />,
      );
      const label = screen.getByText("🍽️ 饮食 · 🍙 早餐");
      const edit = screen.getByRole("button", { name: "编辑明细" });
      expect(edit).toContainElement(label);
      expect(edit.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
      const remove = screen.getByRole("button", { name: "删除明细" });
      const amount = screen.getByRole("button", { name: "修改金额" });
      const row = remove.parentElement!;
      expect(row).toContainElement(edit);
      expect(remove.previousElementSibling).toBe(amount);
      expect(amount.querySelector("svg")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
      expect(getComputedStyle(row).display).toBe("flex");
      expect(getComputedStyle(row).alignItems).toBe("center");
      const secondRow = screen.getByText(subline).parentElement!;
      expect(row.nextElementSibling).toBe(secondRow);
      expect(secondRow.parentElement).toBe(row.parentElement);
      expect(label).not.toHaveClass("MuiTypography-noWrap");
    },
  );
  it("点击图标、名称和标签可编辑，金额与删除各自独立", () => {
    const onEdit = vi.fn();
    const onAmount = vi.fn();
    const onRemove = vi.fn();
    render(
      <ReceiptLine
        icon={<span data-testid="line-icon">图标</span>}
        label="早餐"
        tags={<span>餐饮</span>}
        amount={
          <ReceiptAmountButton
            label="修改金额"
            amount="¥1200"
            onClick={onAmount}
          />
        }
        editLabel="编辑明细"
        onEdit={onEdit}
        removeLabel="删除明细"
        onRemove={onRemove}
      />,
    );

    const edit = screen.getByRole("button", { name: "编辑明细" });
    expect(edit).toContainElement(screen.getByTestId("line-icon"));
    expect(edit).toContainElement(screen.getByText("餐饮"));
    fireEvent.click(screen.getByTestId("line-icon"));
    fireEvent.click(screen.getByText("早餐"));
    fireEvent.click(screen.getByText("餐饮"));
    expect(onEdit).toHaveBeenCalledTimes(3);

    fireEvent.click(screen.getByRole("button", { name: "修改金额" }));
    fireEvent.click(screen.getByRole("button", { name: "删除明细" }));
    expect(onEdit).toHaveBeenCalledTimes(3);
    expect(onAmount).toHaveBeenCalledOnce();
    expect(onRemove).toHaveBeenCalledOnce();
  });

  it("整行点击使用调用方指定的无障碍名称", () => {
    const onEdit = vi.fn();
    render(
      <ReceiptLine
        label="退款"
        editLabel="第1条退款明细：选择原支出"
        onEdit={onEdit}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: "第1条退款明细：选择原支出",
      }),
    );
    expect(onEdit).toHaveBeenCalledOnce();
  });

  it("只读时不显示可点击区域", () => {
    render(<ReceiptLine label="早餐" />);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
  it("没有标签时只显示第一排", () => {
    const { container } = render(
      <ReceiptLine label="早餐" editLabel="编辑明细" onEdit={vi.fn()} />,
    );
    expect(container.firstElementChild?.children).toHaveLength(1);
  });
});
