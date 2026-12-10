import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { PickerColumnsActionState } from "types/user";
import {
  PickerColumnsProvider,
  usePickerColumns,
} from "./PickerColumnsProvider";

function Harness() {
  const merchant = usePickerColumns("merchant");
  const category = usePickerColumns("category");
  return (
    <>
      <button onClick={() => void merchant.changeColumns(3)}>
        商家 {merchant.columns}
      </button>
      <span>分类 {category.columns}</span>
    </>
  );
}

describe("PickerColumnsProvider", () => {
  it("乐观切换，失败时只还原对应偏好", async () => {
    let resolve: (value: PickerColumnsActionState) => void = () => {};
    const action = vi.fn(
      (_previous: PickerColumnsActionState, _data: FormData) =>
        new Promise<PickerColumnsActionState>((done) => {
          resolve = done;
        }),
    );
    render(
      <PickerColumnsProvider updateAction={action}>
        <Harness />
      </PickerColumnsProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "商家 4" }));
    expect(screen.getByRole("button", { name: "商家 3" })).toBeVisible();
    const data = action.mock.calls[0];
    expect(data?.[1].get("picker")).toBe("merchant");
    expect(data?.[1].get("columns")).toBe("3");
    resolve({ error: "保存失败" });
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "商家 4" })).toBeVisible(),
    );
    expect(screen.getByText("分类 4")).toBeVisible();
  });
});
