import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createCachedPage } from "./createCachedPage";
import { PageCacheScopeProvider } from "./PageCacheScope";
import { pageCacheStore } from "./pageCacheStore";

const navigation = vi.hoisted(() => ({ search: "" }));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(navigation.search),
}));

function NoteTemplate({ label, note }: { label: string; note: string }) {
  return (
    <p>
      {label}：{note}
    </p>
  );
}

const { CachedPageFallback, CachedPageView } = createCachedPage<
  { label: string },
  { note: string }
>("notes", NoteTemplate, { ignoredParams: ["result"] });

afterEach(async () => {
  cleanup();
  navigation.search = "";
  await pageCacheStore.clear();
});

describe("createCachedPage", () => {
  it("页面显示服务器数据并存进本地缓存", async () => {
    render(
      <PageCacheScopeProvider scope="u:l">
        <CachedPageView
          data={{ note: "最新" }}
          staticProps={{ label: "备注" }}
        />
      </PageCacheScopeProvider>,
    );

    expect(screen.getByText("备注：最新")).toBeInTheDocument();
    await act(async () => {});
    expect(pageCacheStore.read("u:l|notes|")).toEqual({ note: "最新" });
  });

  it("读取失败等不缓存的页面、没有账本时都不写缓存", async () => {
    render(
      <>
        <PageCacheScopeProvider scope="u:l">
          <CachedPageView
            cacheable={false}
            data={{ note: "失败" }}
            staticProps={{ label: "备注" }}
          />
        </PageCacheScopeProvider>
        <PageCacheScopeProvider scope={null}>
          <CachedPageView
            data={{ note: "无账本" }}
            staticProps={{ label: "备注" }}
          />
        </PageCacheScopeProvider>
      </>,
    );
    await act(async () => {});

    expect(pageCacheStore.read("u:l|notes|")).toBeUndefined();
  });

  it("加载中有上次的数据就先显示它和「获取最新信息」", async () => {
    await pageCacheStore.write("u:l", "u:l|notes|", { note: "上次" });

    render(
      <PageCacheScopeProvider scope="u:l">
        <CachedPageFallback staticProps={{ label: "备注" }}>
          <p>骨架</p>
        </CachedPageFallback>
      </PageCacheScopeProvider>,
    );

    expect(screen.getByText("备注：上次")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("获取最新信息");
    expect(screen.queryByText("骨架")).not.toBeInTheDocument();
  });

  it("没有上次的数据时显示骨架", () => {
    render(
      <PageCacheScopeProvider scope="u:l">
        <CachedPageFallback staticProps={{ label: "备注" }}>
          <p>骨架</p>
        </CachedPageFallback>
      </PageCacheScopeProvider>,
    );

    expect(screen.getByText("骨架")).toBeInTheDocument();
    expect(screen.queryByText("获取最新信息")).not.toBeInTheDocument();
  });

  it("网址条件不同各存一份，保存结果这类参数不影响", async () => {
    await pageCacheStore.write("u:l", "u:l|notes|month=2026-11", {
      note: "11 月",
    });
    navigation.search = "result=created&month=2026-11";

    render(
      <PageCacheScopeProvider scope="u:l">
        <CachedPageFallback staticProps={{ label: "备注" }}>
          <p>骨架</p>
        </CachedPageFallback>
      </PageCacheScopeProvider>,
    );

    expect(screen.getByText("备注：11 月")).toBeInTheDocument();
  });

  it("换了账本看不到别的账本的缓存", async () => {
    await pageCacheStore.write("u:l", "u:l|notes|", { note: "账本 A" });

    render(
      <PageCacheScopeProvider scope="u:other">
        <CachedPageFallback staticProps={{ label: "备注" }}>
          <p>骨架</p>
        </CachedPageFallback>
      </PageCacheScopeProvider>,
    );

    expect(screen.getByText("骨架")).toBeInTheDocument();
  });
});
