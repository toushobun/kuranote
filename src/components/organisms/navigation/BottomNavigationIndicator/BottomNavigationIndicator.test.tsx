import { cleanup, render, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { BottomNavigationIndicator } from "./BottomNavigationIndicator";

afterEach(() => {
  cleanup();
});

const tabs = ["/dashboard", "/transactions", "/statistics"];

function Row({ selectedHref }: { selectedHref: string | null }) {
  return (
    <nav>
      <BottomNavigationIndicator selectedHref={selectedHref} />
      {tabs.map((href) => (
        <a
          aria-current={href === selectedHref ? "page" : undefined}
          href={href}
          key={href}
        >
          {href}
        </a>
      ))}
    </nav>
  );
}

describe("BottomNavigationIndicator", () => {
  it("有选中项时画出底块与猫爪印", () => {
    const { container } = render(<Row selectedHref="/dashboard" />);

    expect(
      within(container).getByTestId("bottom-navigation-indicator-pill"),
    ).toBeInTheDocument();
    expect(
      within(container).getByTestId("bottom-navigation-indicator-paw"),
    ).toBeInTheDocument();
  });

  it("没有选中项时什么都不画", () => {
    const { container } = render(<Row selectedHref={null} />);

    expect(
      within(container).queryByTestId("bottom-navigation-indicator-pill"),
    ).toBeNull();
  });

  it("标签之间切换时猫爪重新跳一次", () => {
    const { container, rerender } = render(<Row selectedHref="/dashboard" />);
    const before = within(container).getByTestId(
      "bottom-navigation-indicator-paw",
    );

    rerender(<Row selectedHref="/statistics" />);

    expect(
      within(container).getByTestId("bottom-navigation-indicator-paw"),
    ).not.toBe(before);
  });

  it("从没有选中项的页面回来时直接出现，不跳", () => {
    const { container, rerender } = render(<Row selectedHref={null} />);

    rerender(<Row selectedHref="/statistics" />);
    const paw = within(container).getByTestId(
      "bottom-navigation-indicator-paw",
    );
    rerender(<Row selectedHref="/statistics" />);

    expect(
      within(container).getByTestId("bottom-navigation-indicator-paw"),
    ).toBe(paw);
    expect(getComputedStyle(paw).animationName).not.toContain("animation");
  });
});
