import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NavigationTransitionProvider } from "providers/NavigationTransitionProvider/NavigationTransitionProvider";

import { designTokens } from "theme/theme";

import { EditIconButton, editIconButtonSx } from "./EditIconButton";

const push = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  usePathname: () => "/merchants",
  useRouter: () => ({ push }),
}));

function pointer(element: HTMLElement, type: "down" | "up") {
  fireEvent(
    element,
    new PointerEvent(`pointer${type}`, {
      bubbles: true,
      button: 0,
      isPrimary: true,
      pointerId: 1,
      pointerType: "touch",
    }),
  );
}

beforeEach(() => {
  window.history.replaceState(null, "", "/merchants");
  document.startViewTransition = vi.fn(() => ({
    finished: new Promise(() => {}),
    skipTransition: vi.fn(),
  })) as unknown as typeof document.startViewTransition;
});

afterEach(() => {
  // @ts-expect-error 测试结束后移除桩函数，恢复 jsdom 未实现的状态。
  delete document.startViewTransition;
  document.documentElement.removeAttribute("data-navigation-direction");
});

describe("EditIconButton", () => {
  it("进编辑页：按下出现圆底并保持到换页，编辑页从右推入", () => {
    render(
      <NavigationTransitionProvider>
        <EditIconButton aria-label="编辑来福" href="/merchants/1/edit" />
      </NavigationTransitionProvider>,
    );
    const link = screen.getByRole("link", { name: "编辑来福" });

    pointer(link, "down");
    expect(link).toHaveAttribute("data-edit-pressed", "true");
    pointer(link, "up");
    expect(link).not.toHaveAttribute("data-edit-pressed");
    fireEvent.click(link);

    expect(link).toHaveAttribute("data-edit-pressed", "true");
    expect(document.documentElement).toHaveAttribute(
      "data-navigation-direction",
      "forward",
    );
  });

  it("当前页里编辑：按下出现圆底，抬手恢复并调用 onClick", () => {
    const onClick = vi.fn();
    render(<EditIconButton aria-label="编辑超市" onClick={onClick} />);
    const button = screen.getByRole("button", { name: "编辑超市" });

    pointer(button, "down");
    expect(button).toHaveAttribute("data-edit-pressed", "true");
    pointer(button, "up");
    fireEvent.click(button);

    expect(button).not.toHaveAttribute("data-edit-pressed");
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("可点范围至少 44×44，圆底只画在图标周围", () => {
    const size = designTokens.spacing.touchTarget;
    expect(size).toBe(44);
    expect(editIconButtonSx).toMatchObject({ height: size, width: size });
    expect(editIconButtonSx["&::before"].inset).toBe(4);
  });
});
