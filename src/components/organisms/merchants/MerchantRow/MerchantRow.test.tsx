import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { createMerchantRow } from "test/mocks/merchants";

import { MerchantRow } from "./MerchantRow";

const merchant = createMerchantRow({ display_name: "麦当劳", id: "m-1" });

describe("MerchantRow", () => {
  it("能管理时整行链接到编辑页，显示小字与拖动把手", () => {
    render(
      <MerchantRow
        canManageMerchants
        caption="公司楼下"
        handleProps={{}}
        merchant={merchant}
      />,
    );

    expect(screen.getByRole("link", { name: "编辑麦当劳" })).toHaveAttribute(
      "href",
      "/merchants/m-1/edit",
    );
    expect(screen.getByText("公司楼下")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "调整麦当劳排序" }),
    ).toBeInTheDocument();
  });

  it("没有拖动把手时显示「›」", () => {
    const { container } = render(
      <MerchantRow canManageMerchants merchant={merchant} />,
    );

    expect(
      screen.queryByRole("button", { name: "调整麦当劳排序" }),
    ).not.toBeInTheDocument();
    expect(
      container.querySelector('[data-testid="KeyboardArrowRightRoundedIcon"]'),
    ).toBeInTheDocument();
  });

  it("只读成员不能点进编辑页，也没有拖动把手", () => {
    render(
      <MerchantRow
        canManageMerchants={false}
        handleProps={{}}
        merchant={merchant}
      />,
    );

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText("麦当劳")).toBeInTheDocument();
  });
});
