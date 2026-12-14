import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { designTokens } from "theme/theme";

import { LoadingFade, loadingFadeSx } from "./LoadingFade";

describe("LoadingFade", () => {
  it("保留骨架原有无障碍状态和内容", () => {
    render(
      <LoadingFade>
        <div role="status" aria-busy="true">
          加载中
        </div>
      </LoadingFade>,
    );
    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("加载中")).toBeInTheDocument();
  });

  it("统一淡入时间并在减少动态效果时关闭动画", () => {
    expect(loadingFadeSx.animation).toContain(
      `${designTokens.motion.skeletonFade}ms`,
    );
    expect(
      loadingFadeSx["@media (prefers-reduced-motion: reduce)"].animation,
    ).toBe("none");
  });
});
