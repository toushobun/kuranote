import {
  act,
  cleanup,
  fireEvent,
  render,
  within,
} from "@testing-library/react";
import type { MouseEvent, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { designTokens } from "theme/theme";
import { embeddedPageAttribute } from "utils/embeddedPage";

import { BottomNavigationBar } from "./BottomNavigationBar";

const quickRecordPress = designTokens.motion.quickRecordPress;

let mockedPathname = "/dashboard";

// 默认不在转场 Provider 内（null）；转场相关用例里换成桩函数。
const transition = vi.hoisted(() => ({
  canAnimate: true,
  start: null as null | ReturnType<typeof vi.fn>,
}));
const router = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock(
  "providers/NavigationTransitionProvider/NavigationTransitionProvider",
  async (importOriginal) => ({
    ...(await importOriginal<object>()),
    canAnimateNavigation: () => transition.canAnimate,
    useNavigationTransition: () => transition.start,
  }),
);

vi.mock("next/navigation", () => ({
  usePathname: () => mockedPathname,
  useRouter: () => router,
}));

vi.mock("next/link", () => ({
  // 与 next/link 一样：先调用 onClick，点击没有被拦下时才算开始站内跳转。
  default: ({
    children,
    href,
    onClick,
    onNavigate,
    ...props
  }: {
    children: ReactNode;
    href: string;
    onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
    onNavigate?: () => void;
  }) => (
    <a
      href={href}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        event.preventDefault();
        onNavigate?.();
      }}
    >
      {children}
    </a>
  ),
}));

afterEach(() => {
  cleanup();
  transition.start = null;
  transition.canAnimate = true;
  router.push.mockReset();
  vi.useRealTimers();
  document.documentElement.removeAttribute(embeddedPageAttribute);
});

function renderBottomNavigationBar() {
  return render(<BottomNavigationBar />);
}

function getBottomNavigationIcons(container: HTMLElement) {
  const nav = within(container).getByRole("navigation");
  return Array.from(nav.querySelectorAll("img"));
}

describe("BottomNavigationBar", () => {
  beforeEach(() => {
    mockedPathname = "/dashboard";
  });

  it("按配置的左右分组在新增按钮两侧渲染导航", () => {
    const { container } = renderBottomNavigationBar();
    const nav = within(container).getByRole("navigation");
    const links = within(nav).getAllByRole("link");

    expect(
      links.map((link) => link.getAttribute("aria-label") ?? link.textContent),
    ).toEqual(["首页", "明细", "新增记录", "统计", "我的"]);
  });

  it("叠在记账页上的管理页里隐藏底部导航", () => {
    const { container } = renderBottomNavigationBar();
    const bar = within(container)
      .getByRole("navigation")
      .closest(".MuiPaper-root")!;
    expect(getComputedStyle(bar).display).not.toBe("none");

    document.documentElement.setAttribute(embeddedPageAttribute, "");
    expect(getComputedStyle(bar).display).toBe("none");
  });

  it("底部导航渲染对应的自定义图标", () => {
    const { container } = renderBottomNavigationBar();

    expect(
      getBottomNavigationIcons(container).map((icon) =>
        icon.getAttribute("src"),
      ),
    ).toEqual([
      "/assets/kura-icons/home.png",
      "/assets/kura-icons/transactions.png",
      "/assets/kura-icons/quick-record.png",
      "/assets/kura-icons/statistics.png",
      "/assets/kura-icons/profile.png",
    ]);
  });

  it("底部导航图标作为装饰图标隐藏无障碍信息", () => {
    const { container } = renderBottomNavigationBar();

    for (const icon of getBottomNavigationIcons(container)) {
      expect(icon).toHaveAttribute("alt", "");
      expect(icon).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("当前路径匹配时选中对应导航", () => {
    mockedPathname = "/transactions/monthly";
    const { container } = renderBottomNavigationBar();

    expect(
      within(container)
        .getByRole("link", { name: "明细" })
        .getAttribute("aria-current"),
    ).toBe("page");
  });

  it("账户管理页选中我的导航", () => {
    mockedPathname = "/accounts";
    const { container } = renderBottomNavigationBar();

    expect(
      within(container)
        .getByRole("link", { name: "我的" })
        .getAttribute("aria-current"),
    ).toBe("page");
  });

  it("选中项下面画出底块与猫爪印", () => {
    const { container } = renderBottomNavigationBar();

    expect(
      within(container).getByTestId("bottom-navigation-indicator-pill"),
    ).toBeInTheDocument();
    expect(
      within(container).getByTestId("bottom-navigation-indicator-paw"),
    ).toBeInTheDocument();
  });

  it("新增记录页不选中明细导航", () => {
    mockedPathname = "/transactions/new";
    const { container } = renderBottomNavigationBar();

    expect(
      within(container)
        .getByRole("link", { name: "明细" })
        .getAttribute("aria-current"),
    ).toBeNull();
  });

  it("编辑记录页不选中明细导航", () => {
    mockedPathname = "/transactions/00000000-0000-4000-8000-000000009999/edit";
    const { container } = renderBottomNavigationBar();

    expect(
      within(container)
        .getByRole("link", { name: "明细" })
        .getAttribute("aria-current"),
    ).toBeNull();
  });

  it("新增记录按钮链接到新增记账页面，并带上当前页面作为关闭后的去向", () => {
    mockedPathname = "/dashboard";
    const { container } = renderBottomNavigationBar();

    expect(
      within(container).getByLabelText("新增记录").getAttribute("href"),
    ).toBe("/transactions/new?returnTo=%2Fdashboard");
  });

  it("在记账页上时新增记录按钮不带去向", () => {
    mockedPathname = "/transactions/new";
    const { container } = renderBottomNavigationBar();

    expect(
      within(container).getByLabelText("新增记录").getAttribute("href"),
    ).toBe("/transactions/new");
  });

  it("点导航后不等跳转完成，立刻切到目标导航的选中状态", () => {
    mockedPathname = "/transactions";
    const { container } = renderBottomNavigationBar();
    const statistics = within(container).getByRole("link", { name: "统计" });

    fireEvent.click(statistics);

    expect(statistics.getAttribute("aria-current")).toBe("page");
    expect(
      within(container)
        .getByRole("link", { name: "明细" })
        .getAttribute("aria-current"),
    ).toBeNull();
  });

  it("点新增记录后立刻取消其他导航的选中状态", () => {
    mockedPathname = "/transactions";
    const { container } = renderBottomNavigationBar();

    fireEvent.click(within(container).getByLabelText("新增记录"));

    expect(
      within(container)
        .getByRole("link", { name: "明细" })
        .getAttribute("aria-current"),
    ).toBeNull();
  });

  it("点击被拦下（例如未保存确认）时保持原来的选中状态", () => {
    mockedPathname = "/transactions";
    const { container } = renderBottomNavigationBar();
    const statistics = within(container).getByRole("link", { name: "统计" });
    statistics.addEventListener("click", (event) => event.preventDefault(), {
      capture: true,
    });

    fireEvent.click(statistics);

    expect(statistics.getAttribute("aria-current")).toBeNull();
    expect(
      within(container)
        .getByRole("link", { name: "明细" })
        .getAttribute("aria-current"),
    ).toBe("page");
  });

  it("地址变了之后按实际地址判断选中状态", () => {
    mockedPathname = "/transactions";
    const { container, rerender } = renderBottomNavigationBar();
    fireEvent.click(within(container).getByRole("link", { name: "统计" }));

    mockedPathname = "/dashboard";
    rerender(<BottomNavigationBar />);

    expect(
      within(container)
        .getByRole("link", { name: "首页" })
        .getAttribute("aria-current"),
    ).toBe("page");
    expect(
      within(container)
        .getByRole("link", { name: "统计" })
        .getAttribute("aria-current"),
    ).toBeNull();
  });

  describe("转场动画", () => {
    beforeEach(() => {
      transition.start = vi.fn(() => true);
    });

    it.each([
      ["/dashboard", "统计", "/statistics", "tabRight"],
      ["/settings", "明细", "/transactions", "tabLeft"],
      // 子页面按所属标签算位置。
      ["/accounts", "首页", "/dashboard", "tabLeft"],
    ])("在 %s 点「%s」按导航顺序滑动", (from, label, href, direction) => {
      mockedPathname = from;
      const { container } = renderBottomNavigationBar();
      const link = within(container).getByRole("link", { name: label });

      fireEvent.click(link);

      expect(transition.start).toHaveBeenCalledWith(href, direction);
      expect(link.getAttribute("aria-current")).toBe("page");
    });

    it("记账页上或同一标签内点导航不滑动，交给 Link 原样跳转", () => {
      mockedPathname = "/transactions/new";
      const { container } = renderBottomNavigationBar();
      fireEvent.click(within(container).getByRole("link", { name: "首页" }));

      mockedPathname = "/accounts";
      cleanup();
      const view = renderBottomNavigationBar();
      fireEvent.click(
        within(view.container).getByRole("link", { name: "我的" }),
      );

      expect(transition.start).not.toHaveBeenCalled();
    });

    it("点记账按钮先回弹、迸出爪印，稍等再从按钮中心展开", () => {
      vi.useFakeTimers();
      mockedPathname = "/dashboard";
      const { container } = renderBottomNavigationBar();
      const button = within(container).getByLabelText("新增记录");
      button.getBoundingClientRect = () =>
        ({ height: 56, left: 160, top: 740, width: 56 }) as DOMRect;

      expect(fireEvent.click(button)).toBe(false);
      expect(
        within(container).getByTestId("quick-record-paw-burst"),
      ).toBeInTheDocument();
      expect(transition.start).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(quickRecordPress.launchDelay);
      });
      expect(transition.start).toHaveBeenCalledWith(
        "/transactions/new?returnTo=%2Fdashboard",
        "expand",
        { x: 188, y: 768 },
        { coverNavigation: true },
      );
    });

    it("等待展开期间再点不重复跳转", () => {
      vi.useFakeTimers();
      const { container } = renderBottomNavigationBar();
      const button = within(container).getByLabelText("新增记录");

      fireEvent.click(button);
      fireEvent.click(button);
      act(() => {
        vi.advanceTimersByTime(quickRecordPress.launchDelay);
      });

      expect(transition.start).toHaveBeenCalledTimes(1);
    });

    it("展开没能开始时直接跳转", () => {
      vi.useFakeTimers();
      transition.start = vi.fn(() => false);
      const { container } = renderBottomNavigationBar();

      fireEvent.click(within(container).getByLabelText("新增记录"));
      act(() => {
        vi.advanceTimersByTime(quickRecordPress.launchDelay);
      });

      expect(router.push).toHaveBeenCalledWith(
        "/transactions/new?returnTo=%2Fdashboard",
      );
    });

    it("不能做动画（减弱动态效果）时不拦截，交给 Link 原样跳转", () => {
      transition.canAnimate = false;
      const { container } = renderBottomNavigationBar();

      fireEvent.click(within(container).getByLabelText("新增记录"));

      expect(
        within(container).queryByTestId("quick-record-paw-burst"),
      ).toBeNull();
      expect(transition.start).not.toHaveBeenCalled();
    });

    it("爪印飞完后移除", () => {
      vi.useFakeTimers();
      const { container } = renderBottomNavigationBar();

      fireEvent.click(within(container).getByLabelText("新增记录"));
      act(() => {
        vi.advanceTimersByTime(
          designTokens.motion.quickRecordPawBurst.duration,
        );
      });

      expect(
        within(container).queryByTestId("quick-record-paw-burst"),
      ).toBeNull();
    });

    it("点标签切换时不迸爪印", () => {
      mockedPathname = "/dashboard";
      const { container } = renderBottomNavigationBar();

      fireEvent.click(within(container).getByRole("link", { name: "统计" }));

      expect(
        within(container).queryByTestId("quick-record-paw-burst"),
      ).toBeNull();
    });

    it("不能做动画时仍由 Link 跳转", () => {
      transition.start = vi.fn(() => false);
      mockedPathname = "/dashboard";
      const { container } = renderBottomNavigationBar();
      const link = within(container).getByRole("link", { name: "统计" });

      // 测试里的 Link 桩在点击未被拦下时会 preventDefault 并当作跳转。
      expect(fireEvent.click(link)).toBe(false);
      expect(link.getAttribute("aria-current")).toBe("page");
    });
  });
});
