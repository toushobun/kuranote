import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  pageBackgroundAttribute,
  transactionEntryPageBackground,
} from "templates/layout/pageBackground";

import { NewTransactionVisualFrame } from "./NewTransactionVisualFrame";

afterEach(() => {
  cleanup();
});

describe("NewTransactionVisualFrame", () => {
  it("记一笔标记全屏层页面底色，让文档画布与全屏层同色", () => {
    render(
      <NewTransactionVisualFrame fullScreenEntry>
        内容
      </NewTransactionVisualFrame>,
    );

    expect(screen.getByTestId("transaction-page-frame")).toHaveAttribute(
      pageBackgroundAttribute,
      transactionEntryPageBackground,
    );
  });

  it("其他用途（编辑页、无权限提示）保留页面渐变，不加标记", () => {
    render(<NewTransactionVisualFrame>内容</NewTransactionVisualFrame>);

    expect(screen.getByTestId("transaction-page-frame")).not.toHaveAttribute(
      pageBackgroundAttribute,
    );
  });
});
