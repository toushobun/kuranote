import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DataImportExportTemplate } from "./DataImportExport";

describe("DataImportExportTemplate", () => {
  it("显示标题、说明和返回设置入口", () => {
    render(<DataImportExportTemplate />);

    expect(
      screen.getByRole("heading", { name: "数据导入导出" }),
    ).toBeInTheDocument();
    expect(screen.getByText("导入历史记录，或导出备份")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "返回设置" })).toHaveAttribute(
      "href",
      "/settings",
    );
  });

  it("提供跳转到数据导入页面的入口", () => {
    render(<DataImportExportTemplate />);

    const importEntry = screen.getByRole("link", { name: /^数据导入/ });

    expect(importEntry).toHaveAttribute("href", "/settings/data/import");
    expect(
      within(importEntry).getByText("从 Excel 文件导入记录和小票照片"),
    ).toBeInTheDocument();
  });

  it("提供跳转到随手记导入页面的入口", () => {
    render(<DataImportExportTemplate />);

    const entry = screen.getByRole("link", { name: /从随手记导入/ });

    expect(entry).toHaveAttribute("href", "/settings/data/import/suishouji");
    expect(
      within(entry).getByText("导入随手记导出的 Excel，自动识别商家"),
    ).toBeInTheDocument();
  });

  it("提供跳转到数据导出页面的入口", () => {
    render(<DataImportExportTemplate />);

    const exportEntry = screen.getByRole("link", { name: /数据导出/ });

    expect(exportEntry).toHaveAttribute("href", "/settings/data/export");
    expect(
      within(exportEntry).getByText("把当前账本导出为 Excel 文件备份"),
    ).toBeInTheDocument();
  });
});
