import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { translate } from "i18n/translate";
import { ReceiptPhotoViewer } from "./ReceiptPhotoViewer";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("ReceiptPhotoViewer", () => {
  it("内容填满纸面可用空间，不再按整个视口计算高度", () => {
    render(<ReceiptPhotoViewer photos={[]} open onClose={vi.fn()} />);

    const content = screen.getByRole("dialog").firstElementChild!;
    const style = getComputedStyle(content);
    expect(style.flexGrow).toBe("1");
    expect(content).toHaveStyle({ minHeight: "0" });
    expect(style.height).not.toBe("100dvh");
  });

  it("关闭后重新打开清除上次保存失败提示及缩放状态", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(
      new Error("network failure"),
    );
    const photos = [{ id: "receipt-1", fullUrl: "/receipt.jpg" }];
    const onClose = vi.fn();
    const { rerender } = render(
      <ReceiptPhotoViewer photos={photos} open onClose={onClose} />,
    );

    fireEvent.doubleClick(
      screen.getByRole("img", {
        name: translate("transactionAttachment.photoPreview"),
      }),
    );
    expect(
      screen.getByRole("img", {
        name: translate("transactionAttachment.photoPreview"),
      }),
    ).toHaveStyle({
      transform: "scale(2)",
    });
    fireEvent.click(
      screen.getByRole("button", {
        name: translate("transactionAttachment.photoSaveAlbum"),
      }),
    );
    expect(
      await screen.findByText(translate("transactionAttachment.loadFailed")),
    ).toBeInTheDocument();

    rerender(
      <ReceiptPhotoViewer photos={photos} open={false} onClose={onClose} />,
    );
    rerender(<ReceiptPhotoViewer photos={photos} open onClose={onClose} />);

    await waitFor(() => {
      expect(
        screen.queryByText(translate("transactionAttachment.loadFailed")),
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole("img", {
          name: translate("transactionAttachment.photoPreview"),
        }),
      ).toHaveStyle({
        transform: "scale(1)",
      });
    });
  });
});
