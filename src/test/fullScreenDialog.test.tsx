import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { translate } from "i18n/translate";
import { useLockDocumentScroll } from "molecules/ui/DocumentScrollLock/useLockDocumentScroll";
import { WizardDialog } from "molecules/ui/WizardDialog/WizardDialog";
import { WizardDialogSwitch } from "molecules/ui/WizardDialog/WizardDialogSwitch";
import {
  fullScreenHeaderPaddingTop,
  wizardDialogHeaderSx,
} from "molecules/ui/WizardDialog/wizardDialogStyles";
import { useReceiptCreation } from "organisms/transactions/ReceiptCreationProvider/ReceiptCreationProvider";
import { ReceiptPhotoViewer } from "organisms/transactions/ReceiptParts/ReceiptPhotoViewer";
import { setupGuardHistoryMock } from "test/mockGuardHistory";
import { ReceiptCreationTestProviders } from "test/receiptCreation";
import { mockVisualViewport } from "test/visualViewport";

setupGuardHistoryMock();

const media = vi.hoisted(() => ({ fullScreen: true }));
vi.mock("@mui/material/useMediaQuery", () => ({
  default: () => media.fullScreen,
}));

function Wizard({ open = true }: { open?: boolean }) {
  return (
    <WizardDialog closeLabel="关闭" onClose={() => {}} open={open} title="标题">
      <p>内容</p>
    </WizardDialog>
  );
}

function PhotoViewer({ open = true }: { open?: boolean }) {
  return <ReceiptPhotoViewer photos={[]} open={open} onClose={() => {}} />;
}

function CreationLauncher() {
  const creation = useReceiptCreation();
  return (
    <button onClick={() => creation?.addMerchant?.(vi.fn())}>
      {translate("transactionStepFlow.flow.addMerchant")}
    </button>
  );
}

const layers = [
  { name: "WizardDialog", mount: () => render(<Wizard />) },
  {
    name: "WizardDialogSwitch",
    mount: () =>
      render(
        <WizardDialogSwitch
          activeKey="first"
          order={["first"]}
          renderPane={() => <Wizard />}
        />,
      ),
  },
  {
    name: "ReceiptCreationProvider",
    mount: () => {
      const view = render(<CreationLauncher />, {
        wrapper: ReceiptCreationTestProviders,
      });
      fireEvent.click(
        screen.getByRole("button", {
          name: translate("transactionStepFlow.flow.addMerchant"),
        }),
      );
      return view;
    },
  },
  {
    name: "ReceiptPhotoViewer",
    mount: () => render(<PhotoViewer />),
  },
];

describe("全屏浮层", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    media.fullScreen = true;
  });

  it.each(layers)(
    "$name 打开时锁定文档，多层关闭时最后一层才解锁",
    ({ mount }) => {
      const viewport = mockVisualViewport(800, 120);
      const body = document.body;
      expect(body.style.position).toBe("");
      const layer = mount();
      expect(body.style.position).toBe("fixed");
      expect(body.style.top).toBe("-120px");

      const nested = renderHook(() => useLockDocumentScroll(true));
      layer.unmount();
      expect(body.style.position).toBe("fixed");
      expect(viewport.scrollTo).not.toHaveBeenCalled();
      nested.unmount();
      expect(body.style.position).toBe("");
      expect(body.style.top).toBe("");
      expect(viewport.scrollTo).toHaveBeenCalledExactlyOnceWith({
        left: 0,
        top: 120,
        behavior: "instant",
      });
    },
  );

  it.each([Wizard, PhotoViewer])(
    "%s 关闭但保持挂载时解除滚动锁",
    (Component) => {
      const viewport = mockVisualViewport(800, 120);
      const { rerender } = render(<Component open={false} />);
      const style = document.body.style;
      expect(style.position).toBe("");
      rerender(<Component open />);
      expect(style.position).toBe("fixed");
      expect(style.top).toBe("-120px");
      rerender(<Component open={false} />);
      expect(style.position).toBe("");
      expect(style.top).toBe("");
      expect(viewport.scrollTo).toHaveBeenCalledExactlyOnceWith({
        left: 0,
        top: 120,
        behavior: "instant",
      });
    },
  );

  it("桌面居中 WizardDialog 不锁定文档", () => {
    media.fullScreen = false;
    render(<Wizard />);
    expect(document.body.style.position).toBe("");
  });

  it("所有标题栏使用统一的顶部间距，骨架也复用标题栏样式", () => {
    expect(wizardDialogHeaderSx.pt).toBe(fullScreenHeaderPaddingTop);
    const paths = [
      "molecules/ui/WizardDialog/WizardDialog.tsx",
      "organisms/transactions/ReceiptCreationProvider/ReceiptCreationProvider.tsx",
      "organisms/transactions/ReceiptParts/ReceiptPhotoViewer.tsx",
    ];
    for (const path of paths) {
      const source = readFileSync(
        join(process.cwd(), "src/components", path),
        "utf8",
      );
      expect(source).toContain("pt: fullScreenHeaderPaddingTop");
      expect(source).not.toContain("env(safe-area-inset-top)");
    }
    const skeleton = readFileSync(
      join(
        process.cwd(),
        "src/components/templates/transactions/TransactionStepFlowSkeleton.tsx",
      ),
      "utf8",
    );
    expect(skeleton).toContain("sx={[wizardDialogHeaderSx,");
  });
});
