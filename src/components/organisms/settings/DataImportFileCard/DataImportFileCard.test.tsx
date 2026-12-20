import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DataImportFileCard } from "./DataImportFileCard";

function renderCard(
  props: Partial<Parameters<typeof DataImportFileCard>[0]> = {},
) {
  const onFileChange = vi.fn();
  render(
    <DataImportFileCard
      description="选择要导入的文件"
      disabled={false}
      fileName={null}
      isChecking={false}
      onFileChange={onFileChange}
      {...props}
    />,
  );
  return onFileChange;
}

describe("DataImportFileCard", () => {
  it("未选文件时显示说明与选择按钮", () => {
    const onFileChange = renderCard();

    expect(screen.getByText("选择要导入的文件")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("选择文件"), {
      target: { files: [new File(["x"], "a.xlsx")] },
    });
    expect(onFileChange).toHaveBeenCalled();
  });

  it("选完文件显示文件名、检查中与「重新选择」", () => {
    renderCard({ fileName: "a.xlsx", isChecking: true });

    expect(screen.queryByText("选择要导入的文件")).not.toBeInTheDocument();
    expect(screen.getByText("a.xlsx")).toBeInTheDocument();
    expect(screen.getByLabelText("正在检查…")).toBeInTheDocument();
    expect(screen.getByText("重新选择")).toBeInTheDocument();
  });

  it("显示错误，导入中不能重新选择", () => {
    renderCard({ disabled: true, error: "文件无法解析", fileName: "a.xlsx" });

    expect(screen.getByRole("alert")).toHaveTextContent("文件无法解析");
    expect(screen.getByLabelText("选择文件")).toBeDisabled();
  });
});
