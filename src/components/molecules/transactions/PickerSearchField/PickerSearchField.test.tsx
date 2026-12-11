import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { PickerSearchField } from "./PickerSearchField";

describe("PickerSearchField", () => {
  it.each(["搜索商家", "搜索小分类"])(
    "%s 使用占位提示而非浮动标签，并支持输入和清空",
    (placeholder) => {
      function ControlledSearch() {
        const [value, setValue] = useState("");
        return (
          <PickerSearchField
            placeholder={placeholder}
            value={value}
            onChange={setValue}
          />
        );
      }

      const { container } = render(<ControlledSearch />);
      const input = screen.getByRole("textbox", { name: placeholder });
      expect(input).toHaveAttribute("placeholder", placeholder);
      expect(input).toHaveAttribute("enterkeyhint", "search");
      expect(container.querySelector("label")).toBeNull();
      expect(screen.queryByRole("button", { name: "清空搜索" })).toBeNull();
      fireEvent.change(input, { target: { value: "早餐" } });
      expect(input).toHaveValue("早餐");
      input.focus();
      expect(input).toHaveFocus();
      fireEvent.keyDown(input, { key: "Enter", isComposing: true });
      expect(input).toHaveFocus();
      expect(fireEvent.keyDown(input, { key: "Enter" })).toBe(false);
      expect(input).not.toHaveFocus();
      fireEvent.click(screen.getByRole("button", { name: "清空搜索" }));
      expect(input).toHaveValue("");
      expect(screen.queryByRole("button", { name: "清空搜索" })).toBeNull();
    },
  );
});
