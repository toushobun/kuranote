import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { createTheme, ThemeProvider, type Theme } from "@mui/material/styles";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mockSheetHeight, simulateSheetTouch } from "test/bottomSheetDrag";
import { mockVisualViewport } from "test/visualViewport";
import { createDynamicMuiTheme } from "providers/DynamicMuiThemeProvider";
import { theme as baseTheme } from "theme/theme";
import { appZIndex } from "theme/zIndex";
import { BottomSheetDrawer } from "./BottomSheetDrawer";

function renderSheet(
  onClose = vi.fn(),
  onClick = vi.fn(),
  closeOnRequest = false,
  theme?: Theme,
) {
  function TestDrawer() {
    const [open, setOpen] = useState(true);
    return (
      <>
        <button onClick={() => setOpen(true)}>重新打开</button>
        <BottomSheetDrawer
          open={open}
          onClose={() => {
            onClose();
            if (closeOnRequest) setOpen(false);
          }}
        >
          <div data-bottom-sheet-drag-header data-testid="header">
            标题
          </div>
          <div style={{ overflowY: "auto" }} data-testid="outer-scroll">
            <div style={{ overflowY: "auto" }} data-testid="inner-scroll">
              <button onClick={onClick}>操作</button>
              <input aria-label="备注" />
            </div>
          </div>
        </BottomSheetDrawer>
      </>
    );
  }

  render(
    theme ? (
      <ThemeProvider theme={theme}>
        <TestDrawer />
      </ThemeProvider>
    ) : (
      <TestDrawer />
    ),
  );
  const header = screen.getByTestId("header");
  const paper = mockSheetHeight(header);
  const backdrop = paper.parentElement!.querySelector(".MuiBackdrop-root");
  if (!(backdrop instanceof HTMLElement)) throw new Error("未找到遮罩");
  const button = screen.getByRole("button", { name: "操作" });
  const inner = screen.getByTestId("inner-scroll");
  Object.defineProperties(inner, {
    scrollHeight: { value: 800 },
    clientHeight: { value: 400 },
  });
  return { header, paper, backdrop, button, onClose, onClick };
}

function normalizeBorderImageGradient(color: string) {
  const element = document.createElement("div");
  element.style.borderImageSource = `linear-gradient(${color}, ${color})`;
  return element.style.borderImageSource.toLowerCase();
}

function drag(target: Element, distance: number, duration = 300) {
  simulateSheetTouch(target, "touchStart", 100, 0);
  simulateSheetTouch(target, "touchMove", 100 + distance, duration);
}

function release(target: Element, distance: number, time = 500) {
  simulateSheetTouch(target, "touchEnd", 100 + distance, time);
}

describe("BottomSheetDrawer", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("键盘弹出时调整底边、高度和安全区，收起后恢复且不影响拖动", () => {
    const viewport = mockVisualViewport();
    const { header, paper, onClose } = renderSheet();
    const initialBottom = paper.style.bottom;
    const initialMaxHeight = paper.style.maxHeight;
    const safeAreaProperty = "--bottom-sheet-safe-area-bottom";
    const initialShadow = paper.style.boxShadow;
    expect(paper.style.borderImageOutset).toBe("");
    act(() => {
      viewport.height = 400;
      viewport.dispatchEvent(new Event("resize"));
    });
    expect(paper.style.bottom).toBe("400px");
    expect(paper.style.borderImageSlice).toBe("0 0 100% 0");
    expect(paper.style.borderImageWidth).toBe("0 0 400px 0");
    expect(paper.style.borderImageOutset).toBe("0 0 400px 0");
    expect(paper.style.borderImageSource).not.toBe("");
    expect(paper.style.boxShadow).toBe(initialShadow);
    expect(paper.style.maxHeight).toBe("360px");
    expect(paper.style.getPropertyValue(safeAreaProperty)).toBe("0px");
    drag(header, 40);
    expect(paper.style.transform).toBe("translate(0px, 40px)");
    release(header, 40);
    expect(paper.style.transform).toBe("none");
    expect(onClose).not.toHaveBeenCalled();
    act(() => {
      viewport.height = 800;
      viewport.dispatchEvent(new Event("resize"));
    });
    expect(paper.style.bottom).toBe(initialBottom);
    expect(paper.style.maxHeight).toBe(initialMaxHeight);
    expect(paper.style.getPropertyValue(safeAreaProperty)).toBe("");
    expect(paper.style.borderImageOutset).toBe("");
    expect(paper.style.borderImageSource).toBe("");
    expect(paper.style.boxShadow).toBe(initialShadow);
  });

  it.each([
    {
      name: "薰衣草梦境使用浮层底色",
      theme: createDynamicMuiTheme("lavenderDream"),
      color: baseTheme.palette.background.paper,
    },
    {
      name: "粉樱物语使用浮层底色",
      theme: createDynamicMuiTheme("sakuraStory"),
      color: baseTheme.palette.background.paper,
    },
    {
      name: "无 Drawer 底色覆盖时使用主题 Paper 色",
      theme: createTheme({ palette: { background: { paper: "#123456" } } }),
      color: "#123456",
    },
  ])("键盘补色：$name", ({ theme, color }) => {
    const viewport = mockVisualViewport();
    const { paper } = renderSheet(vi.fn(), vi.fn(), false, theme);
    act(() => {
      viewport.height = 400;
      viewport.dispatchEvent(new Event("resize"));
    });
    expect(paper.style.borderImageSource.toLowerCase()).toBe(
      normalizeBorderImageGradient(color),
    );
  });

  it("键盘展开时拖动关闭保持抬高布局，重新打开读取最新视口", async () => {
    const viewport = mockVisualViewport();
    const { header, paper, onClose } = renderSheet(vi.fn(), vi.fn(), true);
    const initialBottom = paper.style.bottom;
    const initialMaxHeight = paper.style.maxHeight;
    act(() => {
      viewport.height = 400;
      viewport.dispatchEvent(new Event("resize"));
    });
    drag(header, 120);
    release(header, 120);
    expect(onClose).toHaveBeenCalledOnce();
    expect(paper.style.bottom).toBe("400px");
    expect(paper.style.maxHeight).toBe("360px");
    act(() => {
      viewport.height = 800;
      viewport.dispatchEvent(new Event("resize"));
    });
    expect(paper.style.bottom).toBe("400px");
    await waitFor(() => expect(header).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "重新打开" }));
    const reopenedPaper = mockSheetHeight(screen.getByTestId("header"));
    expect(reopenedPaper.style.bottom).toBe(initialBottom);
    expect(reopenedPaper.style.maxHeight).toBe(initialMaxHeight);
  });

  it("拖动时抽屉和遮罩跟随，距离不足时回弹", () => {
    const { header, paper, backdrop, onClose } = renderSheet();
    drag(header, 40);
    expect(paper.style.transform).toBe("translate(0px, 40px)");
    expect(paper.style.transition).toBe("none");
    expect(Number(backdrop.style.opacity)).toBeCloseTo(0.9);
    release(header, 40);
    expect(paper.style.transform).toBe("none");
    expect(backdrop.style.opacity).toBe("1");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("拖动超过阈值时从当前位置请求关闭，守卫拦下后回弹", async () => {
    const onClose = vi.fn();
    const { header, paper, backdrop } = renderSheet(onClose);
    onClose.mockImplementation(() => {
      expect(paper.style.transform).toBe("translate(0px, 120px)");
    });
    drag(header, 120);
    release(header, 120);
    expect(onClose).toHaveBeenCalledOnce();
    await waitFor(() => expect(paper.style.transform).toBe("none"));
    expect(backdrop.style.opacity).toBe("1");
  });

  it("实际关闭后不回弹，重新打开时恢复遮罩和位置", async () => {
    const { header, paper, backdrop } = renderSheet(vi.fn(), vi.fn(), true);
    drag(header, 120);
    const getBounds = paper.getBoundingClientRect;
    const measuredTransforms: string[] = [];
    vi.spyOn(paper, "getBoundingClientRect").mockImplementation(() => {
      measuredTransforms.push(paper.style.transform);
      return getBounds();
    });
    release(header, 120);
    expect(measuredTransforms).toContain("translate(0px, 120px)");
    expect(paper.style.transform).not.toBe("none");
    expect(backdrop.style.opacity).toBe("0");
    await waitFor(() => expect(header).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "重新打开" }));
    const reopened = screen.getByTestId("header");
    const reopenedPaper = mockSheetHeight(reopened);
    expect(reopenedPaper.style.transform).not.toBe("translate(0px, 120px)");
    drag(reopened, 40);
    expect(reopenedPaper.style.transform).toBe("translate(0px, 40px)");
    release(reopened, 40);
    expect(reopenedPaper.style.transform).toBe("none");
  });

  it("距离不足但向下快速甩动时请求关闭", () => {
    const { header, onClose } = renderSheet();
    drag(header, 40, 40);
    release(header, 40, 50);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("向上拖动头部有阻力，松手不关闭", () => {
    const { header, paper, onClose } = renderSheet();
    drag(header, -100);
    expect(paper.style.transform).toMatch(/^translate\(0px, -2[0-3]\./);
    release(header, -100);
    expect(paper.style.transform).toBe("none");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("实际内层滚动容器未到顶时不接管，下拉顶部时才接管", () => {
    const { button, paper, onClose } = renderSheet();
    const initialTransform = paper.style.transform;
    const inner = screen.getByTestId("inner-scroll");
    inner.scrollTop = 50;
    drag(button, 120);
    release(button, 120);
    expect(paper.style.transform).toBe(initialTransform);
    expect(onClose).not.toHaveBeenCalled();

    inner.scrollTop = 0;
    screen.getByTestId("outer-scroll").scrollTop = 50;
    drag(button, 120);
    expect(paper.style.transform).toBe("translate(0px, 120px)");
    release(button, 120);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("内容区首次向下移动即阻止原生滚动，达到阈值前不移动抽屉", () => {
    const { button, paper, onClose } = renderSheet();
    const initialTransform = paper.style.transform;
    simulateSheetTouch(button, "touchStart", 100, 0);
    expect(simulateSheetTouch(button, "touchMove", 103, 10)).toBe(false);
    expect(paper.style.transform).toBe(initialTransform);
    expect(simulateSheetTouch(button, "touchMove", 140, 300)).toBe(false);
    expect(paper.style.transform).toBe("translate(0px, 40px)");
    release(button, 40);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("内容区向上、横向移动或未滚到顶时不阻止原生滚动", () => {
    const { button, paper, onClose } = renderSheet();
    const initialTransform = paper.style.transform;
    simulateSheetTouch(button, "touchStart", 100, 0);
    expect(simulateSheetTouch(button, "touchMove", 97, 10)).toBe(true);
    release(button, -3);
    simulateSheetTouch(button, "touchStart", 100, 0);
    expect(simulateSheetTouch(button, "touchMove", 101, 10, 24)).toBe(true);
    expect(simulateSheetTouch(button, "touchMove", 104, 30, 60)).toBe(true);
    release(button, 4);
    screen.getByTestId("inner-scroll").scrollTop = 50;
    simulateSheetTouch(button, "touchStart", 100, 0);
    expect(simulateSheetTouch(button, "touchMove", 103, 10)).toBe(true);
    release(button, 3);
    expect(paper.style.transform).toBe(initialTransform);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("触摸取消时回弹，不关闭且不触发拖动起点的按钮", () => {
    const { button, paper, onClose, onClick } = renderSheet();
    drag(button, 120);
    fireEvent.touchCancel(button);
    expect(paper.style.transform).toBe("none");
    fireEvent.click(button, { detail: 1 });
    expect(onClick).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("子元素失去指针捕获不会取消抽屉拖动，自身失去捕获时回弹", () => {
    const { button, paper, onClose } = renderSheet();
    const pointer = { pointerId: 1, pointerType: "pen", button: 0 };
    fireEvent.pointerDown(button, { ...pointer, clientX: 20, clientY: 100 });
    fireEvent.pointerMove(button, { ...pointer, clientX: 20, clientY: 140 });
    expect(paper.style.transform).toBe("translate(0px, 40px)");
    fireEvent.lostPointerCapture(button, pointer);
    expect(paper.style.transform).toBe("translate(0px, 40px)");
    fireEvent.lostPointerCapture(paper.parentElement!, pointer);
    expect(paper.style.transform).toBe("none");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("内容区上滑、按钮点击与输入框聚焦不触发关闭", () => {
    const { button, paper, onClick, onClose } = renderSheet();
    const initialTransform = paper.style.transform;
    drag(button, -80);
    release(button, -80);
    expect(paper.style.transform).toBe(initialTransform);

    drag(button, 3);
    release(button, 3);
    fireEvent.click(button, { detail: 1 });
    expect(onClick).toHaveBeenCalledOnce();

    const input = screen.getByRole("textbox");
    drag(input, 120);
    release(input, 120);
    input.focus();
    expect(input).toHaveFocus();
    expect(paper.style.transform).toBe(initialTransform);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("默认显示在底部导航栏之上，调用方可以改层级", () => {
    const { unmount } = render(
      <BottomSheetDrawer onClose={vi.fn()} open>
        <p>默认层级</p>
      </BottomSheetDrawer>,
    );
    const root = screen.getByText("默认层级").closest(".MuiDrawer-root");
    expect(Number(getComputedStyle(root as Element).zIndex)).toBeGreaterThan(
      appZIndex.bottomNavigation,
    );
    unmount();

    render(
      <BottomSheetDrawer onClose={vi.fn()} open sx={{ zIndex: 1234 }}>
        <p>自定层级</p>
      </BottomSheetDrawer>,
    );
    expect(
      getComputedStyle(
        screen.getByText("自定层级").closest(".MuiDrawer-root") as Element,
      ).zIndex,
    ).toBe("1234");
  });
});
