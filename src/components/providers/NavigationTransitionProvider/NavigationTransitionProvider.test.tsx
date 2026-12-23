import { act, fireEvent, render, screen } from "@testing-library/react";
import Link from "next/link";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { designTokens } from "theme/theme";

import {
  NavigationTransitionProvider,
  navigationTransitionStyles,
  useNavigationTransitionClick,
} from "./NavigationTransitionProvider";
import type { NavigationDirection } from "./NavigationTransitionProvider";

const navigation = vi.hoisted(() => ({
  pathname: "/settings",
  push: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
  useRouter: () => ({ push: navigation.push }),
}));

const { maxWait } = designTokens.motion.navigationPush;

type FakeTransition = {
  update: () => Promise<void>;
  skipTransition: ReturnType<typeof vi.fn>;
  finished: Promise<void>;
};

let transitions: FakeTransition[] = [];

function TestLink({
  href,
  direction = "forward",
}: {
  href: string;
  direction?: NavigationDirection;
}) {
  const onClick = useNavigationTransitionClick(href, direction);
  return (
    <Link href={href} onClick={onClick}>
      目标
    </Link>
  );
}

function renderWithProvider(href: string, direction?: NavigationDirection) {
  return render(
    <NavigationTransitionProvider>
      <TestLink direction={direction} href={href} />
    </NavigationTransitionProvider>,
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  navigation.pathname = "/settings";
  navigation.push.mockReset();
  window.history.replaceState(null, "", "/settings");
  transitions = [];
  document.startViewTransition = vi.fn((update) => {
    const transition = {
      update: update as () => Promise<void>,
      skipTransition: vi.fn(),
      finished: Promise.resolve(),
    };
    transitions.push(transition);
    return transition as unknown as ViewTransition;
  }) as typeof document.startViewTransition;
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  // @ts-expect-error 测试结束后移除桩函数，恢复 jsdom 未实现的状态。
  delete document.startViewTransition;
});

describe("NavigationTransitionProvider", () => {
  it("进入下一页时接管跳转，并按方向标记 html", () => {
    renderWithProvider("/accounts");
    const link = screen.getByRole("link", { name: "目标" });
    const event = fireEvent.click(link);

    expect(event).toBe(false);
    expect(transitions).toHaveLength(1);
    expect(document.documentElement).toHaveAttribute(
      "data-navigation-direction",
      "forward",
    );
  });

  it("新页面提交（pathname 变化）后才结束截图等待", async () => {
    const { rerender } = renderWithProvider("/accounts");
    fireEvent.click(screen.getByRole("link", { name: "目标" }));
    let resolved = false;
    void transitions[0].update().then(() => {
      resolved = true;
    });
    expect(navigation.push).toHaveBeenCalledWith("/accounts");

    navigation.pathname = "/accounts";
    rerender(
      <NavigationTransitionProvider>
        <TestLink href="/accounts" />
      </NavigationTransitionProvider>,
    );
    await act(async () => {});
    expect(resolved).toBe(true);
    expect(transitions[0].skipTransition).not.toHaveBeenCalled();
  });

  it("新页面迟迟不提交时放弃动画，直接显示", async () => {
    renderWithProvider("/accounts");
    fireEvent.click(screen.getByRole("link", { name: "目标" }));
    const pending = transitions[0].update();
    act(() => vi.advanceTimersByTime(maxWait));
    await pending;
    expect(transitions[0].skipTransition).toHaveBeenCalledOnce();
  });

  it("返回按钮标记为 back", () => {
    renderWithProvider("/settings/data", "back");
    fireEvent.click(screen.getByRole("link", { name: "目标" }));
    expect(document.documentElement).toHaveAttribute(
      "data-navigation-direction",
      "back",
    );
  });

  it("同一页面只改 query 时不做动画", () => {
    renderWithProvider("/settings?tab=a");
    fireEvent.click(screen.getByRole("link", { name: "目标" }));
    expect(transitions).toHaveLength(0);
  });

  it("减弱动态效果时不做动画", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true }) as MediaQueryList),
    );
    renderWithProvider("/accounts");
    fireEvent.click(screen.getByRole("link", { name: "目标" }));
    expect(transitions).toHaveLength(0);
  });

  it("浏览器不支持 View Transitions 时交给 Link 原样跳转", () => {
    // @ts-expect-error 模拟不支持的浏览器。
    delete document.startViewTransition;
    renderWithProvider("/accounts");
    const event = fireEvent.click(screen.getByRole("link", { name: "目标" }));
    expect(event).toBe(true);
  });

  it("未保存守卫已取消点击时不接管", () => {
    renderWithProvider("/accounts");
    document.addEventListener("click", (event) => event.preventDefault(), {
      capture: true,
      once: true,
    });
    fireEvent.click(screen.getByRole("link", { name: "目标" }));
    expect(transitions).toHaveLength(0);
  });
});

describe("useNavigationTransitionClick", () => {
  it("不在 Provider 内时保持 Link 原有行为", () => {
    render(<TestLink href="/accounts" />);
    const event = fireEvent.click(screen.getByRole("link", { name: "目标" }));
    expect(event).toBe(true);
  });
});

describe("navigationTransitionStyles", () => {
  it("返回动画与进入同一条缓动曲线，不用 reverse 倒放", () => {
    const backRules = Object.entries(navigationTransitionStyles).filter(
      ([selector]) => selector.includes('="back"]::view-transition'),
    );
    expect(backRules).toHaveLength(2);
    for (const [, rule] of backRules) {
      const { animation } = rule as { animation: string };
      expect(animation).not.toContain("reverse");
      expect(animation).toContain(designTokens.motion.navigationPush.easing);
    }
  });
});
