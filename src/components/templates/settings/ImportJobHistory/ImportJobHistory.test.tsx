import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import storyMeta from "./ImportJobHistory.stories";
import { ImportJobHistoryTemplate } from "./ImportJobHistory";

const { args } = storyMeta;

describe("ImportJobHistoryTemplate", () => {
  it("每次导入显示文件、来源与开始时间、状态，并链接到导入详情", () => {
    render(<ImportJobHistoryTemplate jobs={args.jobs} now={args.now} />);

    expect(screen.getByRole("heading", { name: "导入记录" })).toBeVisible();
    expect(screen.getByText("最近 30 天的导入")).toBeVisible();
    expect(screen.getByText("从随手记导入 · 今天 01:45")).toBeVisible();
    expect(screen.getByText("Excel 导入 · 昨天 21:50")).toBeVisible();
    expect(screen.getByText("导入中 63/122")).toBeVisible();
    expect(screen.getByText("全部成功 · 342 笔")).toBeVisible();
    expect(screen.getByText("部分失败 · 3 笔")).toBeVisible();
    expect(screen.getByText("已停止 · 40/80")).toBeVisible();
    expect(screen.getByText("已撤回")).toBeVisible();
    expect(
      screen.getByRole("link", { name: /kuranote_20261220/ }),
    ).toHaveAttribute(
      "href",
      "/settings/data/import/jobs/00000000-0000-4000-8000-000000000072",
    );
  });

  it("没有导入时显示空状态", () => {
    render(<ImportJobHistoryTemplate jobs={[]} />);

    expect(screen.getByText("最近 30 天没有导入")).toBeVisible();
    expect(
      screen.queryByRole("link", { name: /xlsx/ }),
    ).not.toBeInTheDocument();
  });
});
