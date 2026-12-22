import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TransactionActiveFilterBar } from "./TransactionActiveFilterBar";

describe("TransactionActiveFilterBar", () => {
  it("点标签去掉对应条件，点清除去掉全部", () => {
    const onRemove = vi.fn();
    const onClear = vi.fn();
    render(
      <TransactionActiveFilterBar
        chips={[
          { key: "recordType", label: "支出" },
          { iconName: "coffee", key: "category", label: "饮食 / 咖啡" },
        ]}
        onClear={onClear}
        onRemove={onRemove}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "去掉筛选条件：饮食 / 咖啡" }),
    );
    expect(onRemove).toHaveBeenCalledWith("category");

    fireEvent.click(screen.getByRole("button", { name: "清除" }));
    expect(onClear).toHaveBeenCalled();
  });

  it("读取中标签不可点", () => {
    render(
      <TransactionActiveFilterBar
        chips={[{ key: "recordType", label: "支出" }]}
        disabled
        onClear={vi.fn()}
        onRemove={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "清除" })).toBeDisabled();
  });
});
