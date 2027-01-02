import { act, fireEvent, render, screen } from "@testing-library/react";
import Link from "next/link";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { designTokens } from "theme/theme";

import {
  NavigationTransitionProvider,
  navigationTransitionStyles,
  useNavigationEntry,
  useNavigationReturnClick,
  useNavigationTransition,
  useNavigationTransitionClick,
  useRevealInPage,
} from "./NavigationTransitionProvider";
import type { NavigationDirection } from "./NavigationTransitionProvider";

const navigation = vi.hoisted(() => ({
  pathname: "/settings",
  push: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
  useRouter: () => ({ push: navigation.push, replace: navigation.replace }),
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

describe("圆形展开 / 收回", () => {
  function RevealButton() {
    const start = useNavigationTransition();
    return (
      <button
        onClick={() =>
          start?.("/transactions/new", "expand", { x: 100, y: 700 })
        }
        type="button"
      >
        展开
      </button>
    );
  }

  it("把圆心和盖满视口的半径写到 html，动画结束后清除", async () => {
    vi.stubGlobal("innerWidth", 400);
    vi.stubGlobal("innerHeight", 800);
    let finish = () => {};
    document.startViewTransition = vi.fn((update) => {
      const transition = {
        update: update as () => Promise<void>,
        skipTransition: vi.fn(),
        finished: new Promise<void>((resolve) => {
          finish = resolve;
        }),
      };
      transitions.push(transition);
      return transition as unknown as ViewTransition;
    }) as typeof document.startViewTransition;
    render(
      <NavigationTransitionProvider>
        <RevealButton />
      </NavigationTransitionProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "展开" }));

    const root = document.documentElement;
    expect(root).toHaveAttribute("data-navigation-direction", "expand");
    expect(root.style.getPropertyValue("--navigation-origin-x")).toBe("100px");
    expect(root.style.getPropertyValue("--navigation-origin-y")).toBe("700px");
    // 离圆心最远的是右上角：hypot(300, 700)。
    expect(root.style.getPropertyValue("--navigation-origin-radius")).toBe(
      `${Math.hypot(300, 700)}px`,
    );

    await act(async () => finish());
    expect(root).not.toHaveAttribute("data-navigation-direction");
    expect(root.style.getPropertyValue("--navigation-origin-x")).toBe("");
    expect(root.style.getPropertyValue("--navigation-origin-radius")).toBe("");
  });
});

describe("useNavigationEntry", () => {
  function Probe() {
    const start = useNavigationTransition();
    const navigationEntry = useNavigationEntry();
    return (
      <>
        <button
          onClick={() =>
            start?.("/transactions/new", "expand", { x: 300, y: 400 })
          }
          type="button"
        >
          展开
        </button>
        <output>{JSON.stringify(navigationEntry())}</output>
      </>
    );
  }
  const view = () => (
    <NavigationTransitionProvider>
      <Probe />
    </NavigationTransitionProvider>
  );

  it("记住带转场进来的方向与圆心，离开后作废", () => {
    const { rerender } = render(view());
    fireEvent.click(screen.getByRole("button", { name: "展开" }));

    navigation.pathname = "/transactions/new";
    rerender(view());
    expect(screen.getByRole("status")).toHaveTextContent(
      '"direction":"expand","origin":{"x":300,"y":400}',
    );

    navigation.pathname = "/dashboard";
    rerender(view());
    // 圆心在离开时（提交后）作废，下次读取时为 null。
    rerender(view());
    expect(screen.getByRole("status")).toHaveTextContent("null");
  });
});

describe("圆形展开 / 收回的成层时机", () => {
  function Buttons() {
    const start = useNavigationTransition();
    return (
      <>
        <button
          onClick={() => start?.("/accounts/new", "expand", { x: 1, y: 2 })}
          type="button"
        >
          展开
        </button>
        <button
          onClick={() => start?.("/accounts", "collapse", { x: 1, y: 2 })}
          type="button"
        >
          收回
        </button>
      </>
    );
  }

  it("展开：新页面提交后才给那一层命名；收回：旧画面里命名，新页面提交后取消", async () => {
    const root = document.documentElement;
    const { rerender } = render(
      <NavigationTransitionProvider>
        <Buttons />
      </NavigationTransitionProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "展开" }));
    expect(root).not.toHaveAttribute("data-navigation-reveal-phase");
    void transitions[0].update();
    navigation.pathname = "/accounts/new";
    rerender(
      <NavigationTransitionProvider>
        <Buttons />
      </NavigationTransitionProvider>,
    );
    expect(root).toHaveAttribute("data-navigation-reveal-phase", "new");
    root.removeAttribute("data-navigation-reveal-phase");

    window.history.replaceState(null, "", "/accounts/new");
    fireEvent.click(screen.getByRole("button", { name: "收回" }));
    expect(root).toHaveAttribute("data-navigation-reveal-phase", "old");
    void transitions[1].update();
    navigation.pathname = "/accounts";
    rerender(
      <NavigationTransitionProvider>
        <Buttons />
      </NavigationTransitionProvider>,
    );
    expect(root).not.toHaveAttribute("data-navigation-reveal-phase");
    await act(async () => {});
  });
});

describe("useNavigationReturnClick", () => {
  function Flow() {
    const start = useNavigationTransition();
    const onBack = useNavigationReturnClick("/accounts");
    return (
      <>
        <button
          onClick={() => start?.("/accounts/new", "expand", { x: 10, y: 20 })}
          type="button"
        >
          新增
        </button>
        <Link href="/accounts" onClick={onBack}>
          返回
        </Link>
      </>
    );
  }
  const view = () => (
    <NavigationTransitionProvider>
      <Flow />
    </NavigationTransitionProvider>
  );

  it("圆形展开进来的页面返回时缩回原按钮", () => {
    const { rerender } = render(view());
    fireEvent.click(screen.getByRole("button", { name: "新增" }));
    navigation.pathname = "/accounts/new";
    window.history.replaceState(null, "", "/accounts/new");
    rerender(view());

    fireEvent.click(screen.getByRole("link", { name: "返回" }));
    expect(document.startViewTransition).toHaveBeenCalledTimes(2);
    expect(document.documentElement).toHaveAttribute(
      "data-navigation-direction",
      "collapse",
    );
  });

  it("其余页面返回时向右退出", () => {
    navigation.pathname = "/accounts/new";
    window.history.replaceState(null, "", "/accounts/new");
    render(view());
    fireEvent.click(screen.getByRole("link", { name: "返回" }));
    expect(document.documentElement).toHaveAttribute(
      "data-navigation-direction",
      "back",
    );
  });
});

describe("替换历史", () => {
  it("replace 时用 router.replace 跳转", () => {
    function Replace() {
      const start = useNavigationTransition();
      return (
        <button
          onClick={() =>
            start?.("/categories/1/edit", "forward", undefined, {
              replace: true,
            })
          }
          type="button"
        >
          编辑
        </button>
      );
    }
    render(
      <NavigationTransitionProvider>
        <Replace />
      </NavigationTransitionProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "编辑" }));
    void transitions[0].update();
    expect(navigation.replace).toHaveBeenCalledWith("/categories/1/edit");
    expect(navigation.push).not.toHaveBeenCalled();
  });
});

describe("useRevealInPage", () => {
  function Overlay() {
    const reveal = useRevealInPage();
    const [open, setOpen] = useState(false);
    const toggle = (next: boolean) => {
      const update = () => setOpen(next);
      if (!reveal?.(next ? "expand" : "collapse", { x: 5, y: 6 }, update))
        update();
    };
    return (
      <>
        <button onClick={() => toggle(true)} type="button">
          打开
        </button>
        <button onClick={() => toggle(false)} type="button">
          关闭
        </button>
        {open ? <div data-testid="layer" /> : null}
      </>
    );
  }

  it("打开：转场里同步更新后才命名那一层，连底部导航一起盖住；关闭：旧画面里命名", () => {
    const root = document.documentElement;
    render(
      <NavigationTransitionProvider>
        <Overlay />
      </NavigationTransitionProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "打开" }));
    expect(screen.queryByTestId("layer")).not.toBeInTheDocument();
    expect(root).toHaveAttribute("data-navigation-direction", "expand");
    expect(root).toHaveAttribute("data-navigation-cover-nav");
    expect(root.style.getPropertyValue("--navigation-origin-x")).toBe("5px");
    expect(root).not.toHaveAttribute("data-navigation-reveal-phase");
    act(() => void transitions[0].update());
    expect(screen.getByTestId("layer")).toBeInTheDocument();
    expect(root).toHaveAttribute("data-navigation-reveal-phase", "new");
    expect(navigation.push).not.toHaveBeenCalled();
    root.removeAttribute("data-navigation-reveal-phase");

    fireEvent.click(screen.getByRole("button", { name: "关闭" }));
    expect(root).toHaveAttribute("data-navigation-reveal-phase", "old");
    act(() => void transitions[1].update());
    expect(screen.queryByTestId("layer")).not.toBeInTheDocument();
    expect(root).not.toHaveAttribute("data-navigation-reveal-phase");
  });

  it("不支持 View Transitions 时返回 false，由调用方直接更新", () => {
    // @ts-expect-error 模拟不支持 View Transitions 的浏览器。
    delete document.startViewTransition;
    render(
      <NavigationTransitionProvider>
        <Overlay />
      </NavigationTransitionProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "打开" }));
    expect(screen.getByTestId("layer")).toBeInTheDocument();
  });
});

describe("useNavigationTransitionClick", () => {
  it("不在 Provider 内时保持 Link 原有行为", () => {
    render(<TestLink href="/accounts" />);
    const event = fireEvent.click(screen.getByRole("link", { name: "目标" }));
    expect(event).toBe(true);
  });

  it("圆形展开从点下的位置开始；没有点击位置（键盘）时用元素中心", () => {
    renderWithProvider("/recurring", "expand");
    const link = screen.getByRole("link", { name: "目标" });
    const root = document.documentElement;

    fireEvent.click(link, { clientX: 120, clientY: 340, detail: 1 });
    expect(root.style.getPropertyValue("--navigation-origin-x")).toBe("120px");
    expect(root.style.getPropertyValue("--navigation-origin-y")).toBe("340px");

    link.getBoundingClientRect = () =>
      ({ height: 20, left: 10, top: 30, width: 40 }) as DOMRect;
    fireEvent.click(link, { detail: 0 });
    expect(root.style.getPropertyValue("--navigation-origin-x")).toBe("30px");
    expect(root.style.getPropertyValue("--navigation-origin-y")).toBe("40px");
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

  it("底部导航左右切换：新旧页面朝同一方向整页滑动", () => {
    const styles = navigationTransitionStyles as Record<
      string,
      { animation?: string }
    >;
    const animation = (direction: string, layer: "old" | "new") =>
      styles[
        `html[data-navigation-direction="${direction}"]::view-transition-${layer}(root)`
      ]?.animation;
    expect(animation("tabRight", "old")).toContain("navigationTabOutLeft");
    expect(animation("tabRight", "new")).toContain("navigationTabInRight");
    expect(animation("tabLeft", "old")).toContain("navigationTabOutRight");
    expect(animation("tabLeft", "new")).toContain("navigationTabInLeft");
  });

  it("记一笔展开 / 收回：全屏层单独成层，圆里先是主题色浅色", () => {
    const styles = navigationTransitionStyles as Record<string, object>;
    const layer = "navigation-reveal-layer";
    expect(
      styles[
        `html[data-navigation-reveal-phase] [data-navigation-reveal-layer], html[data-navigation-reveal-phase]:not(:has([data-navigation-reveal-layer])) [data-navigation-reveal-page]`
      ],
    ).toEqual({ viewTransitionName: layer });
    expect(
      styles[
        `html[data-navigation-direction]::view-transition-group(${layer})`
      ],
    ).toEqual({ backgroundColor: "var(--user-theme-accent-pale)" });
    expect(
      styles[
        `html[data-navigation-direction="expand"]::view-transition-new(${layer})`
      ],
    ).toEqual({
      animation: expect.stringContaining("navigationRevealLayerFadeIn"),
      background: "var(--user-theme-page-bg)",
    });
    expect(
      styles[
        `html[data-navigation-direction="collapse"]::view-transition-old(${layer})`
      ],
    ).toEqual({
      animation: expect.stringContaining("navigationRevealLayerFadeOut"),
      background: "var(--user-theme-page-bg)",
    });
  });
});
