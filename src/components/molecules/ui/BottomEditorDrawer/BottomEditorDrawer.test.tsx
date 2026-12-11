import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BottomEditorDrawer } from "./BottomEditorDrawer";

describe("BottomEditorDrawer", () => {
  it("没有底部按钮时内容区可滚动并保留底部安全区", () => {
    render(
      <BottomEditorDrawer
        open
        title="备注"
        closeLabel="关闭"
        onClose={vi.fn()}
      >
        内容
      </BottomEditorDrawer>,
    );

    const body = screen.getByTestId("bottom-editor-scroll-content");
    expect(body).toHaveStyle({ overflowY: "auto" });

    // jsdom 无法计算设备安全区的实际像素值，检查内容区生成的 CSS。
    const rules = Array.from(document.styleSheets).flatMap((sheet) =>
      Array.from(sheet.cssRules),
    );
    expect(
      rules.some(
        (rule) =>
          rule instanceof CSSStyleRule &&
          Array.from(body.classList).some(
            (className) => rule.selectorText === `.${className}`,
          ) &&
          rule.cssText.includes("env(safe-area-inset-bottom)"),
      ),
    ).toBe(true);
  });
});
