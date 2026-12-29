import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { swipeRow } from "@/test/swipeRow";

import {
  ListSelectionContext,
  useListSelectionState,
} from "organisms/listSelection/useListSelection";
import { ListRowDeleteContext } from "organisms/listSelection/useListRowDelete";
import { createMerchantRow } from "test/mocks/merchants";

import { MerchantRow } from "./MerchantRow";

const merchant = createMerchantRow({ display_name: "麦当劳", id: "m-1" });

describe("MerchantRow", () => {
  it("整行链接到商家详情，铅笔链接到编辑页，显示小字与拖动把手", () => {
    render(
      <MerchantRow
        canManageMerchants
        caption="公司楼下"
        handleProps={{}}
        merchant={merchant}
      />,
    );

    expect(
      screen.getByRole("link", { name: "麦当劳的消费详情" }),
    ).toHaveAttribute("href", "/merchants/m-1");
    expect(screen.getByRole("link", { name: "编辑麦当劳" })).toHaveAttribute(
      "href",
      "/merchants/m-1/edit",
    );
    expect(screen.getByText("公司楼下")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "调整麦当劳排序" }),
    ).toBeInTheDocument();
  });

  it("只读成员没有铅笔和拖动把手时显示「›」", () => {
    const { container } = render(
      <MerchantRow canManageMerchants={false} merchant={merchant} />,
    );

    expect(
      container.querySelector('[data-testid="KeyboardArrowRightRoundedIcon"]'),
    ).toBeInTheDocument();
  });

  it("只读成员也能进商家详情，但不能编辑、没有拖动把手", () => {
    render(
      <MerchantRow
        canManageMerchants={false}
        handleProps={{}}
        merchant={merchant}
      />,
    );

    expect(
      screen.getByRole("link", { name: "麦当劳的消费详情" }),
    ).toHaveAttribute("href", "/merchants/m-1");
    expect(
      screen.queryByRole("link", { name: "编辑麦当劳" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("MerchantRow 多选（#1327）", () => {
  function SelectableRows({ canManage }: { canManage: boolean }) {
    const selection = useListSelectionState();
    return (
      <ListSelectionContext.Provider value={selection}>
        <button onClick={() => selection.enter()} type="button">
          选择
        </button>
        <span>{`已选 ${selection.selectedIds.join(",")}`}</span>
        <MerchantRow
          canManageMerchants={canManage}
          handleProps={{}}
          merchant={merchant}
        />
      </ListSelectionContext.Provider>
    );
  }

  it("选择模式下整行变成勾选框，拖动把手藏起来", () => {
    render(<SelectableRows canManage />);

    fireEvent.click(screen.getByRole("button", { name: "选择" }));
    const row = screen.getByRole("checkbox", { name: /麦当劳/ });
    expect(
      screen.queryByRole("button", { name: "调整麦当劳排序" }),
    ).not.toBeInTheDocument();

    fireEvent.click(row);
    expect(row).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText("已选 m-1")).toBeInTheDocument();
  });

  it("不能管理商家时不能选", () => {
    render(<SelectableRows canManage={false} />);

    fireEvent.click(screen.getByRole("button", { name: "选择" }));
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });
});

describe("MerchantRow 左滑删除（#1387）", () => {
  it("左滑露出删除，点了删除这个商家；从拖动把手开始不左滑", () => {
    const deleteOne = vi.fn();
    render(
      <ListRowDeleteContext.Provider value={deleteOne}>
        <MerchantRow canManageMerchants handleProps={{}} merchant={merchant} />
      </ListRowDeleteContext.Provider>,
    );

    swipeRow(screen.getByRole("button", { name: "调整麦当劳排序" }), 300, 200);
    expect(screen.queryByRole("button", { name: "删除" })).toBeNull();

    swipeRow(screen.getByRole("link", { name: "麦当劳的消费详情" }), 300, 200);
    fireEvent.click(screen.getByRole("button", { name: "删除" }));

    expect(deleteOne).toHaveBeenCalledWith("m-1");
  });

  it("不能管理商家时不能左滑", () => {
    render(
      <ListRowDeleteContext.Provider value={vi.fn()}>
        <MerchantRow canManageMerchants={false} merchant={merchant} />
      </ListRowDeleteContext.Provider>,
    );

    expect(screen.queryByText("删除")).not.toBeInTheDocument();
  });
});
