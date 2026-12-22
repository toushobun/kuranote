import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { makeImportJobView } from "test/mocks/importJob";

import { DataImportExportTemplate } from "./DataImportExport";

describe("DataImportExportTemplate", () => {
  it("显示标题和返回设置入口", () => {
    render(<DataImportExportTemplate />);

    expect(
      screen.getByRole("heading", { name: "数据导入导出" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "返回设置" })).toHaveAttribute(
      "href",
      "/settings",
    );
  });

  it("提供跳转到数据导入页面的入口", () => {
    render(<DataImportExportTemplate />);

    const importEntry = screen.getByRole("link", { name: /^数据导入/ });

    expect(importEntry).toHaveAttribute("href", "/settings/data/import");
  });

  it("提供跳转到随手记导入页面的入口", () => {
    render(<DataImportExportTemplate />);

    const entry = screen.getByRole("link", { name: /从随手记导入/ });

    expect(entry).toHaveAttribute("href", "/settings/data/import/suishouji");
  });

  it("提供跳转到数据导出页面的入口", () => {
    render(<DataImportExportTemplate />);

    const exportEntry = screen.getByRole("link", { name: /数据导出/ });

    expect(exportEntry).toHaveAttribute("href", "/settings/data/export");
  });

  it("有正在后台导入的任务时在最上方显示进度卡片，点进去看进度", () => {
    const job = makeImportJobView();
    render(<DataImportExportTemplate runningJob={job} />);

    const links = screen.getAllByRole("link", { name: /./ });
    const card = links.find((link) =>
      link.textContent?.includes("正在后台导入"),
    )!;
    expect(card).toHaveAttribute(
      "href",
      `/settings/data/import/jobs/${job.id}`,
    );
    expect(within(card).getByText("63 / 122 笔")).toBeInTheDocument();
    expect(within(card).getByText("随手记_2026.xlsx")).toBeInTheDocument();
    expect(links.indexOf(card)).toBe(1);
  });

  it("没有进行中的导入时不显示进度卡片", () => {
    render(<DataImportExportTemplate />);

    expect(screen.queryByText("正在后台导入")).not.toBeInTheDocument();
  });
});
