import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { openPickerMenuItem } from "test/receiptCreation";
import { ThemeProvider } from "@mui/material/styles";
import { afterEach, describe, expect, it, vi } from "vitest";

import { selectedCandidate } from "../TransactionLinkCandidatePanel/transactionLinkCandidateFixtures";
import {
  closeAmountDrawer,
  pressItemAmountKey as press,
} from "test/transactionAmountDrawer";
import { designTokens, theme } from "theme/theme";
import type { CategoryParentOption } from "types/categories";
import type { TransactionCategoryOption } from "types/transactions";

import type { CategoryPickerGroup } from "../TransactionForm/TransactionForm.types";
import {
  expectEmbeddedPageFrame,
  postEmbeddedPageClose,
} from "test/embeddedPageOverlay";
import { routerMock } from "test/mocks/navigation";
import { TransactionItemPickerDrawer } from "./TransactionItemPickerDrawer";

vi.mock("next/navigation", () => import("test/mocks/navigation"));

const categoryOptions: TransactionCategoryOption[] = [
  {
    id: "food-lunch",
    name: "午餐",
    parentId: "food",
    parentName: "餐饮",
    type: "expense",
  },
  {
    id: "food-dinner",
    name: "晚餐",
    parentId: "food",
    parentName: "餐饮",
    type: "expense",
  },
  {
    id: "traffic-train",
    name: "电车",
    parentId: "traffic",
    parentName: "交通",
    type: "expense",
  },
];

const categoryGroups: CategoryPickerGroup[] = [
  { categories: categoryOptions.slice(0, 2), id: "food", name: "餐饮" },
  { categories: categoryOptions.slice(2), id: "traffic", name: "交通" },
];

const incomeCategory: TransactionCategoryOption = {
  id: "income-salary",
  name: "工资",
  parentId: "income",
  parentName: "收入",
  type: "income",
};
const incomeGroup: CategoryPickerGroup = {
  categories: [incomeCategory],
  id: "income",
  name: "收入",
};

describe("TransactionItemPickerDrawer", () => {
  afterEach(() => cleanup());

  function renderLinkedAmount(amount = "3280", candidate = selectedCandidate) {
    const onAmountChange = vi.fn();
    render(
      <TransactionItemPickerDrawer
        categoryGroups={categoryGroups}
        filteredCategoryOptions={categoryOptions}
        onCategoryToggle={vi.fn()}
        onClose={vi.fn()}
        onGroupSelect={vi.fn()}
        onPickerAdd={() => true}
        onRemoveItem={vi.fn()}
        open
        pickerMode="reimbursement"
        pickerAmount={amount}
        pickerCategoryId="system-reimbursement"
        pickerErrors={{}}
        specialStatusEnabled
        selectedAccountCurrency="JPY"
        pickerReimbursementCandidate={candidate}
        onPickerAmountChange={onAmountChange}
      />,
    );
    return onAmountChange;
  }
  function openLinkedAmount() {
    const onAmountChange = renderLinkedAmount();
    fireEvent.click(screen.getByRole("button", { name: /报销金额 剩余未报/ }));
    return onAmountChange;
  }

  it("快速重新打开相同类型的抽屉时，不复用上次置顶的原支出", () => {
    const other = {
      ...selectedCandidate,
      id: "another-original",
      categoryName: "另一笔原支出",
    };
    const renderDrawer = (
      session: number,
      candidate: typeof selectedCandidate,
    ) => (
      <TransactionItemPickerDrawer
        categoryGroups={categoryGroups}
        filteredCategoryOptions={categoryOptions}
        editingItemId={1}
        onCategoryToggle={vi.fn()}
        onClose={vi.fn()}
        onGroupSelect={vi.fn()}
        onPickerAdd={() => true}
        onRemoveItem={vi.fn()}
        open
        pickerMode="refund"
        pickerAmount="500"
        pickerCategoryId="system-refund"
        pickerErrors={{}}
        pickerSessionKey={session}
        specialStatusEnabled
        selectedAccountCurrency="JPY"
        pickerRefundCandidate={candidate}
      />
    );
    const { rerender } = render(renderDrawer(1, selectedCandidate));
    expect(
      screen.getByRole("button", {
        name: "选择退款明细 USB-C 充电器",
      }),
    ).toBeInTheDocument();
    // 同一会话内点选新候选不能使它取代打开时的置顶候选。
    rerender(renderDrawer(1, other));
    expect(
      screen.getByRole("button", {
        name: "选择退款明细 USB-C 充电器",
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: "选择退款明细 另一笔原支出",
      }),
    ).not.toBeInTheDocument();
    // 新会话即使 Drawer 尚未完成退出动画，也重新冻结新的原关联。
    rerender(renderDrawer(2, other));
    expect(
      screen.getByRole("button", {
        name: "选择退款明细 另一笔原支出",
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: "选择退款明细 USB-C 充电器",
      }),
    ).not.toBeInTheDocument();
  });

  it("已选部分报销的支出时，清空后的金额行显示零", () => {
    renderLinkedAmount("");
    expect(
      screen.getByRole("button", { name: /报销金额 剩余未报/ }),
    ).toHaveTextContent("¥0");
  });

  it("报销金额超过实时剩余额度时显示超出额", () => {
    renderLinkedAmount("1200", {
      ...selectedCandidate,
      remainingRefundableAmount: "500",
    });
    expect(
      screen.getByText("剩余未报 ¥500，超出的 ¥700 算作收入"),
    ).toBeVisible();
  });

  it("已选结清支出时金额留空，金额行仍可打开计算器输入", () => {
    const onAmountChange = renderLinkedAmount("", {
      ...selectedCandidate,
      remainingRefundableAmount: "0",
      isSettled: true,
    });
    expect(screen.getByText("¥0")).toBeVisible();
    expect(
      screen.getByText(
        "这笔已结清，后续报销仍先抵原支出剩余部分，超出的部分再算作收入",
      ),
    ).toBeVisible();
    const row = screen.getByRole("button", { name: /报销金额 这笔已结清/ });
    expect(row).toBeEnabled();
    fireEvent.click(row);
    press("7");
    press("确定");
    expect(onAmountChange).toHaveBeenCalledWith("7");
  });

  it("已结清时金额零可直接确定，金额行仍有铅笔", () => {
    const onPickerAdd = vi.fn(() => true);
    render(
      <TransactionItemPickerDrawer
        categoryGroups={categoryGroups}
        filteredCategoryOptions={categoryOptions}
        onCategoryToggle={vi.fn()}
        onClose={vi.fn()}
        onGroupSelect={vi.fn()}
        onPickerAdd={onPickerAdd}
        onRemoveItem={vi.fn()}
        open
        pickerMode="refund"
        pickerAmount=""
        pickerCategoryId="system-refund"
        pickerErrors={{}}
        specialStatusEnabled
        selectedAccountCurrency="JPY"
        pickerRefundCandidate={{
          ...selectedCandidate,
          refundedAmount: selectedCandidate.amount,
          remainingRefundableAmount: "0",
          isSettled: true,
        }}
      />,
    );
    expect(screen.getByText("¥0")).toBeVisible();
    expect(
      screen.getByText(
        "这笔已结清，后续退款仍先抵原支出剩余部分，超出的部分再算作收入",
      ),
    ).toBeVisible();
    expect(
      document.querySelector("svg[data-testid='EditRoundedIcon']"),
    ).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "确定" }));
    expect(onPickerAdd).toHaveBeenCalledOnce();
  });

  it("部分退款时金额行显示剩余未退且铅笔常显", () => {
    render(
      <TransactionItemPickerDrawer
        categoryGroups={categoryGroups}
        filteredCategoryOptions={categoryOptions}
        onCategoryToggle={vi.fn()}
        onClose={vi.fn()}
        onGroupSelect={vi.fn()}
        onPickerAdd={() => true}
        onRemoveItem={vi.fn()}
        open
        pickerMode="refund"
        pickerAmount="800"
        pickerCategoryId="system-refund"
        pickerErrors={{}}
        specialStatusEnabled
        selectedAccountCurrency="JPY"
        pickerRefundCandidate={{
          ...selectedCandidate,
          refundedAmount: "2480",
          remainingRefundableAmount: "800",
        }}
      />,
    );
    expect(screen.getByText("剩余未退 ¥800")).toBeVisible();
    expect(
      document.querySelector("svg[data-testid='EditRoundedIcon']"),
    ).not.toBeNull();
  });

  it("金额行打开计算器，只有确认才写入金额", () => {
    const onAmountChange = openLinkedAmount();
    press("清空");
    press("7");
    expect(onAmountChange).not.toHaveBeenCalled();
    press("确定");
    expect(onAmountChange).toHaveBeenCalledOnce();
    expect(onAmountChange).toHaveBeenCalledWith("7");
  });

  it("关闭计算器丢弃草稿，重新打开恢复原金额", async () => {
    const onAmountChange = openLinkedAmount();
    press("清空");
    press("7");
    closeAmountDrawer();
    expect(onAmountChange).not.toHaveBeenCalled();
    fireEvent.click(
      await screen.findByRole("button", { name: /报销金额 剩余未报/ }),
    );
    expect(screen.getByLabelText("计算器显示金额")).toHaveTextContent("3280");
  });

  it("左列只定位大分类、右列点选小分类", () => {
    const onCategoryToggle = vi.fn();
    const onGroupSelect = vi.fn();

    render(
      <ThemeProvider theme={theme}>
        <TransactionItemPickerDrawer
          categoryGroups={categoryGroups}
          filteredCategoryOptions={categoryOptions}
          onCategoryToggle={onCategoryToggle}
          onClose={vi.fn()}
          onGroupSelect={onGroupSelect}
          onPickerAdd={() => true}
          onRemoveItem={vi.fn()}
          open
          pickerAmount=""
          pickerCategoryId=""
          pickerErrors={{}}
          selectedCategoryGroup={categoryGroups[0]}
        />
      </ThemeProvider>,
    );

    const expectedItemRadius = `${designTokens.radius.item}px`;
    expect(
      getComputedStyle(screen.getByRole("button", { name: "午餐" }))
        .borderRadius,
    ).toBe(expectedItemRadius);

    fireEvent.click(screen.getByRole("button", { name: "午餐" }));
    expect(onCategoryToggle).toHaveBeenCalledWith("food-lunch");

    fireEvent.click(screen.getByRole("button", { name: "交通" }));
    expect(onGroupSelect).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "交通" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "电车" }));
    expect(onGroupSelect).toHaveBeenLastCalledWith("traffic", "traffic-train");
    fireEvent.change(screen.getByRole("textbox", { name: "搜索小分类" }), {
      target: { value: "电车" },
    });
    expect(screen.queryByRole("button", { name: "餐饮" })).toBeNull();
    expect(screen.getByRole("button", { name: "电车" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "新增分类" })).toBeNull();
  });

  it("设置菜单预填大分类，新增后选中且不关闭", () => {
    const parent = { id: "food", name: "餐饮", type: "expense" as const };
    const onGroupSelect = vi.fn();
    const onClose = vi.fn();
    const onAddCategory = vi.fn(
      (
        _parent: CategoryParentOption,
        created: (category: TransactionCategoryOption) => void,
      ) => {
        created({
          id: "new",
          name: "早餐",
          parentId: "food",
          parentName: "餐饮",
          type: "expense",
        });
      },
    );
    render(
      <TransactionItemPickerDrawer
        categoryGroups={categoryGroups}
        categoryParentOptions={[parent]}
        filteredCategoryOptions={categoryOptions}
        onCategoryToggle={vi.fn()}
        onClose={onClose}
        onGroupSelect={onGroupSelect}
        onAddCategory={onAddCategory}
        onPickerAdd={() => true}
        onRemoveItem={vi.fn()}
        open
        pickerAmount=""
        pickerCategoryId="food-lunch"
        pickerErrors={{}}
      />,
    );
    openPickerMenuItem("新增分类", "餐饮");
    expect(onAddCategory).toHaveBeenCalledWith(parent, expect.any(Function));
    expect(onGroupSelect).toHaveBeenCalledWith("food", "new");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("没有新增权限也能从设置菜单叠开分类管理页，关闭后刷新且不关抽屉", () => {
    const onClose = vi.fn();
    render(
      <TransactionItemPickerDrawer
        categoryGroups={categoryGroups}
        filteredCategoryOptions={categoryOptions}
        onCategoryToggle={vi.fn()}
        onClose={onClose}
        onGroupSelect={vi.fn()}
        onPickerAdd={() => true}
        onRemoveItem={vi.fn()}
        open
        pickerAmount=""
        pickerCategoryId="food-lunch"
        pickerErrors={{}}
      />,
    );
    openPickerMenuItem("管理分类");
    const frame = expectEmbeddedPageFrame("管理分类", "/categories");
    postEmbeddedPageClose(frame);
    expect(screen.queryByTitle("管理分类")).toBeNull();
    expect(routerMock.refresh).toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it.each([true, false])(
    "仅有大分类时按权限显示新增入口，且搜索和校验提示独立（%s）",
    (canManage) => {
      const parent = { id: "food", name: "餐饮", type: "expense" as const };
      const onAddCategory = vi.fn();
      render(
        <TransactionItemPickerDrawer
          categoryGroups={[]}
          categoryParentOptions={[parent]}
          filteredCategoryOptions={[]}
          onCategoryToggle={vi.fn()}
          onClose={vi.fn()}
          onGroupSelect={vi.fn()}
          onAddCategory={canManage ? onAddCategory : undefined}
          onPickerAdd={() => false}
          onRemoveItem={vi.fn()}
          open
          pickerAmount=""
          pickerCategoryId=""
          pickerErrors={{ category: "请选择分类" }}
        />,
      );
      if (canManage) {
        openPickerMenuItem("新增分类");
        expect(onAddCategory).toHaveBeenCalledWith(
          parent,
          expect.any(Function),
        );
      } else {
        expect(screen.queryByRole("button", { name: "新增分类" })).toBeNull();
        expect(screen.queryByRole("group", { name: "餐饮" })).toBeNull();
        expect(screen.getByText("请先新增分类。")).toBeVisible();
      }
      expect(screen.getByText("请选择分类")).toBeVisible();
      fireEvent.change(screen.getByRole("textbox", { name: "搜索小分类" }), {
        target: { value: "早餐" },
      });
      expect(screen.getByText("没有匹配的小分类")).toBeVisible();
      expect(screen.getByText("请选择分类")).toBeVisible();
      expect(screen.queryByRole("group", { name: "餐饮" })).toBeNull();
    },
  );

  it("禁用类型的小分类和新增菜单项不可点", () => {
    const parent = { id: "food", name: "餐饮", type: "expense" as const };
    render(
      <TransactionItemPickerDrawer
        categoryGroups={categoryGroups}
        categoryParentOptions={[parent]}
        filteredCategoryOptions={categoryOptions}
        onCategoryToggle={vi.fn()}
        onClose={vi.fn()}
        onGroupSelect={vi.fn()}
        onAddCategory={vi.fn()}
        onPickerAdd={() => true}
        onRemoveItem={vi.fn()}
        open
        pickerAmount=""
        pickerCategoryId=""
        pickerErrors={{}}
        disabledCategoryType="expense"
      />,
    );
    expect(screen.getByRole("button", { name: "午餐" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "设置" }));
    const add = screen.getByRole("menuitem", { name: "新增分类" });
    expect(add).toHaveAttribute("aria-disabled", "true");
  });

  it("收入类型只展示收入分类，不再出现关联入口", () => {
    render(
      <TransactionItemPickerDrawer
        categoryGroups={[...categoryGroups, incomeGroup]}
        filteredCategoryOptions={[...categoryOptions, incomeCategory]}
        onCategoryToggle={vi.fn()}
        onClose={vi.fn()}
        onGroupSelect={vi.fn()}
        onPickerAdd={() => true}
        onRemoveItem={vi.fn()}
        open
        pickerAmount=""
        pickerCategoryId={incomeCategory.id}
        pickerMode="income"
        pickerErrors={{}}
        selectedCategoryGroup={incomeGroup}
        specialStatusEnabled
      />,
    );

    expect(screen.getByRole("button", { name: "工资" })).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "午餐" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("退款关联")).not.toBeInTheDocument();
    expect(screen.queryByText("报销关联")).not.toBeInTheDocument();
  });

  it("切换明细类型时回调一次；禁用特殊状态时只显示支出和收入", () => {
    const onPickerModeChange = vi.fn();
    render(
      <TransactionItemPickerDrawer
        categoryGroups={[...categoryGroups, incomeGroup]}
        filteredCategoryOptions={[...categoryOptions, incomeCategory]}
        onCategoryToggle={vi.fn()}
        onClose={vi.fn()}
        onGroupSelect={vi.fn()}
        onPickerModeChange={onPickerModeChange}
        onPickerAdd={() => true}
        onRemoveItem={vi.fn()}
        open
        pickerAmount=""
        pickerCategoryId="food-lunch"
        pickerErrors={{}}
        selectedCategoryGroup={categoryGroups[0]}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "明细类型收入" }));
    expect(onPickerModeChange).toHaveBeenCalledWith("income");
    expect(
      screen.queryByRole("button", { name: "明细类型退款" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "明细类型报销" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("请选择本笔明细的分类。"),
    ).not.toBeInTheDocument();
  });

  it("多账户时仅允许选择支出类型", () => {
    render(
      <TransactionItemPickerDrawer
        categoryGroups={[...categoryGroups, incomeGroup]}
        filteredCategoryOptions={[...categoryOptions, incomeCategory]}
        onCategoryToggle={vi.fn()}
        onClose={vi.fn()}
        onGroupSelect={vi.fn()}
        onPickerAdd={() => true}
        onRemoveItem={vi.fn()}
        open
        multiAccount
        pickerAmount=""
        pickerCategoryId="food-lunch"
        pickerErrors={{}}
        selectedCategoryGroup={categoryGroups[0]}
        specialStatusEnabled
      />,
    );
    expect(screen.getByRole("button", { name: "明细类型支出" })).toBeEnabled();
    for (const name of ["收入", "退款", "报销"]) {
      expect(
        screen.getByRole("button", { name: `明细类型${name}` }),
      ).toBeDisabled();
    }
  });

  it("退款未选择原支出时禁用确认，并提示先选", () => {
    render(
      <TransactionItemPickerDrawer
        categoryGroups={categoryGroups}
        filteredCategoryOptions={categoryOptions}
        onCategoryToggle={vi.fn()}
        onClose={vi.fn()}
        onGroupSelect={vi.fn()}
        onPickerAdd={() => true}
        onRemoveItem={vi.fn()}
        open
        pickerMode="refund"
        pickerAmount="1280"
        pickerCategoryId="system-refund"
        pickerErrors={{}}
        specialStatusEnabled
        selectedAccountCurrency="JPY"
      />,
    );
    expect(screen.getByText("先选择要退款的支出")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "确定" })).toBeDisabled();
    expect(screen.getByText("—")).toBeVisible();
    expect(screen.queryByDisplayValue("1280")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("textbox", { name: "搜索小分类" }),
    ).not.toBeInTheDocument();
  });

  it("既有待报销母项保持勾选且不可修改", () => {
    const onSpecialStatusChange = vi.fn();
    render(
      <TransactionItemPickerDrawer
        categoryGroups={categoryGroups}
        editingItemId={1}
        filteredCategoryOptions={categoryOptions}
        onCategoryToggle={vi.fn()}
        onClose={vi.fn()}
        onGroupSelect={vi.fn()}
        onPickerAdd={() => true}
        onRemoveItem={vi.fn()}
        onSpecialStatusChange={onSpecialStatusChange}
        open
        pickerAmount="1200"
        pickerCategoryId="food-lunch"
        pickerErrors={{}}
        pickerSpecialStatus="pendingReimbursement"
        selectedCategoryGroup={categoryGroups[0]}
        specialStatusEnabled
        specialStatusLocked
      />,
    );

    const checkbox = screen.getByRole("checkbox", { name: "待报销" });
    expect(checkbox).toBeChecked();
    expect(checkbox).toBeDisabled();
    fireEvent.click(checkbox);
    expect(onSpecialStatusChange).not.toHaveBeenCalled();
  });

  it.each([
    { label: "已结清", specialStatus: "reimbursed" },
    { label: "核销结余", specialStatus: "reimbursementSurplus" },
  ] as const)("既有$label母项不显示待报销复选框", ({ specialStatus }) => {
    render(
      <TransactionItemPickerDrawer
        categoryGroups={categoryGroups}
        editingItemId={1}
        filteredCategoryOptions={categoryOptions}
        onCategoryToggle={vi.fn()}
        onClose={vi.fn()}
        onGroupSelect={vi.fn()}
        onPickerAdd={() => true}
        onRemoveItem={vi.fn()}
        onSpecialStatusChange={vi.fn()}
        open
        pickerAmount="1200"
        pickerCategoryId="food-lunch"
        pickerErrors={{}}
        pickerSpecialStatus={specialStatus}
        selectedCategoryGroup={categoryGroups[0]}
        specialStatusEnabled
        specialStatusLocked
      />,
    );

    expect(
      screen.queryByRole("checkbox", { name: "待报销" }),
    ).not.toBeInTheDocument();
  });
  it("点确定后调用添加回调并关闭抽屉", () => {
    const onPickerAdd = vi.fn(() => true);
    const onClose = vi.fn();
    render(
      <ThemeProvider theme={theme}>
        <TransactionItemPickerDrawer
          categoryGroups={categoryGroups}
          filteredCategoryOptions={categoryOptions}
          onCategoryToggle={vi.fn()}
          onGroupSelect={vi.fn()}
          onPickerAdd={onPickerAdd}
          onRemoveItem={vi.fn()}
          onClose={onClose}
          open
          pickerAmount=""
          pickerCategoryId="food-lunch"
          pickerErrors={{}}
          selectedCategoryGroup={categoryGroups[0]}
        />
      </ThemeProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "确定" }));
    expect(onPickerAdd).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
  });
});
