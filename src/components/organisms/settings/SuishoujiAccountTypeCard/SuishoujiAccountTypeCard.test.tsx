import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SuishoujiAccountTypeCard } from "./SuishoujiAccountTypeCard";

describe("SuishoujiAccountTypeCard", () => {
  it("逐个显示账户与类型，可以修改", () => {
    const onChange = vi.fn();
    render(
      <SuishoujiAccountTypeCard
        accounts={[
          { currency: "JPY", key: "jcb", name: "📒 JCB" },
          { currency: "CNY", key: "wechat", name: "🔵 微信" },
        ]}
        onChange={onChange}
        types={new Map([["jcb", "credit_card"]])}
      />,
    );

    expect(screen.getByText("CNY")).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "「🔵 微信」的账户类型" }),
    ).toHaveTextContent("其他");
    fireEvent.mouseDown(
      screen.getByRole("combobox", { name: "「📒 JCB」的账户类型" }),
    );
    fireEvent.click(
      within(screen.getByRole("listbox")).getByRole("option", {
        name: "现金",
      }),
    );
    expect(onChange).toHaveBeenCalledWith("jcb", "cash");
  });
});
