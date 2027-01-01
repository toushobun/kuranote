import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { repeatPatterns } from "test/mocks/merchantRepeat";
import { routerMock } from "test/mocks/navigation";
import { flowFixture } from "test/mocks/transactionStepFlow";

import { RepeatEntryTemplate } from "./RepeatEntry";

vi.mock("next/navigation", () => import("test/mocks/navigation"));

const [life, seven] = flowFixture.merchants;

function renderPage(
  props: Partial<ComponentProps<typeof RepeatEntryTemplate>> = {},
) {
  return render(
    <RepeatEntryTemplate
      frequentMerchants={flowFixture.frequentMerchants}
      merchant={life}
      merchantTags={flowFixture.merchantTags}
      merchants={flowFixture.merchants}
      patterns={repeatPatterns}
      period="3m"
      {...props}
    />,
  );
}

describe("RepeatEntryTemplate", () => {
  beforeEach(() => vi.clearAllMocks());

  it("按订单种类列出次数与上次金额，点一行复制最近一笔打开记一笔", () => {
    renderPage();
    const list = screen.getByRole("region", { name: "订单" });
    const rows = within(list).getAllByRole("link");
    expect(rows).toHaveLength(4);
    expect(rows[0]).toHaveTextContent("纸尿裤");
    expect(rows[0]).toHaveTextContent("婴儿用品 · 上次 ¥3,280");
    expect(rows[0]).toHaveTextContent("10 次");
    expect(rows[0]).toHaveTextContent("12/28");
    expect(rows[0]).toHaveAttribute(
      "href",
      `/transactions/new?copyFrom=${repeatPatterns[0].latestRecordId}&returnTo=${encodeURIComponent(
        `/repeat?merchantId=${life.id}&period=3m`,
      )}`,
    );
    // 没有备注时名称用分类，旁边写大分类；多个明细写项数。
    expect(rows[1]).toHaveTextContent("奶粉");
    expect(rows[1]).toHaveTextContent("母婴 · 上次 ¥2,680");
    expect(rows[2]).toHaveTextContent("纸尿裤、湿巾");
    expect(rows[2]).toHaveTextContent("2 项 · 上次 ¥4,560");
  });

  it("切换范围改网址重新读取", async () => {
    renderPage();
    await userEvent.click(screen.getByRole("button", { name: "近 1 年" }));
    expect(routerMock.replace).toHaveBeenCalledWith(
      `/repeat?merchantId=${life.id}&period=1y`,
      { scroll: false },
    );
  });

  it("没有记录时显示范围内没有记录，可以改看近 1 年", async () => {
    renderPage({ patterns: [] });
    expect(screen.getByText("近 3 个月没有记录")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "看近 1 年" }));
    expect(routerMock.replace).toHaveBeenCalledWith(
      `/repeat?merchantId=${life.id}&period=1y`,
      { scroll: false },
    );
  });

  it("近 1 年也没有记录时不再显示切换按钮", () => {
    renderPage({ patterns: [], period: "1y" });
    expect(screen.getByText("近 1 年没有记录")).toBeVisible();
    expect(screen.queryByRole("button", { name: "看近 1 年" })).toBeNull();
  });

  it("还没选商家时先打开选商家抽屉，选好后按当前范围读取", async () => {
    renderPage({ merchant: null, patterns: [] });
    expect(screen.queryByRole("radiogroup")).toBeNull();
    const drawer = await screen.findByRole("dialog");
    await userEvent.click(
      within(drawer).getAllByRole("button", { name: /7-Eleven/ })[0],
    );
    expect(routerMock.replace).toHaveBeenCalledWith(
      `/repeat?merchantId=${seven.id}&period=3m`,
      { scroll: false },
    );
  });

  it("点商家卡可以换商家", async () => {
    renderPage();
    expect(screen.queryByRole("dialog")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: /换商家/ }));
    expect(await screen.findByRole("dialog")).toBeVisible();
  });
});
