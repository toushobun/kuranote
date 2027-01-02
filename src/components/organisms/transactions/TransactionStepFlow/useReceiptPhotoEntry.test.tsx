import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setupGuardHistoryMock } from "test/mockGuardHistory";
import { receiptTaxItemsOptions } from "test/mocks/transactionReceipt";
import { flowFixture } from "test/mocks/transactionStepFlow";
import { TransactionStepFlow } from "organisms/transactions/TransactionStepFlow/TransactionStepFlow";
import { pressItemAmountKey } from "test/transactionAmountDrawer";
import {
  addEntryPaymentAccount,
  clickEntryButton as click,
  renderTransactionFlow,
} from "test/transactionStepFlow";
import {
  readRememberedReceiptItemNote,
  rememberReceiptItemNotes,
} from "utils/receiptItemNoteMemory";
import {
  readRememberedReceiptPaymentAccount,
  rememberReceiptPaymentAccount,
} from "utils/receiptPaymentAccountMemory";

setupGuardHistoryMock();

const mocks = vi.hoisted(() => ({
  recognizeReceipt: vi.fn(),
  recognizeReceiptWithAi: vi.fn(),
  uploadReceiptPhoto: vi.fn(),
}));
vi.mock("utils/receiptAiClient", () => ({
  recognizeReceiptWithAi: mocks.recognizeReceiptWithAi,
}));
vi.mock("lib/receiptOcr/receiptOcrEngine", () => ({
  recognizeReceipt: mocks.recognizeReceipt,
}));
vi.mock("utils/transactionPhotoUpload", () => ({
  uploadReceiptPhoto: mocks.uploadReceiptPhoto,
}));
vi.mock("utils/transactionAttachmentClient", () => ({
  loadReceiptPhotos: vi.fn().mockResolvedValue([]),
  discardReceiptPhoto: vi.fn().mockResolvedValue(undefined),
}));

const fetchMock = vi.fn();
const itemsOptions = { ...receiptTaxItemsOptions, initialItems: [] };
const photoRequest = {
  id: 1,
  file: new File(["receipt"], "receipt.jpg", { type: "image/jpeg" }),
};
const fields = {
  total: 1650,
  date: "2026-12-20",
  time: "18:05",
  registrationNumber: null,
  storeName: "ライフ 新宿店",
};

beforeEach(() => {
  window.localStorage.clear();
  Object.assign(URL, {
    createObjectURL: vi.fn(() => "blob:receipt"),
    revokeObjectURL: vi.fn(),
  });
  mocks.uploadReceiptPhoto.mockReturnValue(new Promise(() => {}));
  // 默认没配置 AI，走本地识别。
  mocks.recognizeReceiptWithAi.mockResolvedValue(null);
  fetchMock.mockResolvedValue(
    new Response(
      JSON.stringify({
        categories: [{ note: "お弁当", categoryId: "lunch" }],
        merchantCategoryId: "coffee",
      }),
    ),
  );
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("拍照记账（#1420）", () => {
  it("识别中显示「识别中…」且不能保存，识别后填好商家、时间、明细备注、分类（没记过的用商家常用分类）与税费", async () => {
    let finish: (value: unknown) => void = () => {};
    mocks.recognizeReceipt.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const { props } = renderTransactionFlow({ itemsOptions, photoRequest });
    expect(await screen.findByText("识别中…")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "保存记账" })).toBeDisabled();
    expect(mocks.uploadReceiptPhoto).toHaveBeenCalledWith(
      photoRequest.file,
      "ledger-1",
    );

    finish({
      fields,
      receiptItems: {
        items: [
          { name: "お弁当", amount: 1000 },
          { name: "お茶", amount: 500 },
        ],
        tax: 150,
        matchesTotal: true,
      },
    });

    // 备注写中文，分类按以前记过的日文备注也能对上。
    expect(await screen.findByText("便当")).toBeInTheDocument();
    expect(screen.getByText("茶")).toBeInTheDocument();
    expect(screen.getAllByText("税费").length).toBeGreaterThan(0);
    expect(screen.getAllByText("¥150").length).toBeGreaterThan(0);
    expect(screen.getByText("餐饮")).toBeInTheDocument();
    expect(screen.getByText("饮料")).toBeInTheDocument();
    expect(screen.queryByText("识别中…")).toBeNull();
    expect(screen.getByRole("button", { name: "保存记账" })).toBeEnabled();
    expect(props.onMerchantSelect).toHaveBeenCalledWith(
      expect.objectContaining({ id: "life" }),
    );
    expect(screen.getByText(/12月20日 18:05/)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/transactions/item-note-categories",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          ledgerId: "ledger-1",
          notes: ["便当", "お弁当", "茶", "お茶"],
          merchantId: "life",
        }),
      }),
    );
  });

  it("AI 识别成功时用 AI 的中文备注和分类，不再本地识别（#1517）", async () => {
    mocks.recognizeReceiptWithAi.mockResolvedValue({
      storeName: "ライフ 新宿店",
      registrationNumber: null,
      date: "2026-12-20",
      time: "18:05",
      total: 1650,
      items: [
        {
          name: "商品A",
          note: "收纳盒",
          amount: 1000,
          quantity: 2,
          categoryId: "storage",
        },
        {
          name: "商品B",
          note: "",
          amount: 500,
          quantity: null,
          categoryId: null,
        },
      ],
      tax: 150,
      paymentMethod: null,
    });
    renderTransactionFlow({ itemsOptions, photoRequest });
    expect(await screen.findByText("收纳盒 ×2")).toBeInTheDocument();
    expect(screen.getByText("日用品")).toBeInTheDocument();
    expect(mocks.recognizeReceiptWithAi).toHaveBeenCalledWith(
      photoRequest.file,
      "ledger-1",
      expect.arrayContaining([{ id: "lunch", name: "餐饮›午餐" }]),
    );
    // 系统分类（税费）和收入分类不交给 AI 选。
    const categories = mocks.recognizeReceiptWithAi.mock.calls[0]![2];
    expect(categories.map((category: { id: string }) => category.id)).toEqual([
      "lunch",
      "coffee",
      "storage",
    ]);
    expect(mocks.recognizeReceipt).not.toHaveBeenCalled();
  });

  it("AI 的明细对不上合计时只填一条合计", async () => {
    mocks.recognizeReceiptWithAi.mockResolvedValue({
      storeName: null,
      registrationNumber: null,
      date: null,
      time: null,
      total: 1650,
      items: [
        {
          name: "A",
          note: "便当",
          amount: 1000,
          quantity: null,
          categoryId: null,
        },
      ],
      tax: 0,
      paymentMethod: null,
    });
    renderTransactionFlow({ itemsOptions, photoRequest });
    expect((await screen.findAllByText("¥1,650")).length).toBeGreaterThan(0);
    expect(screen.queryByText("便当")).toBeNull();
    expect(mocks.recognizeReceipt).not.toHaveBeenCalled();
  });

  it("没记过的商品先按关键词词典猜分类，猜不出才用商家常用分类", async () => {
    mocks.recognizeReceipt.mockResolvedValue({
      fields,
      receiptItems: {
        items: [
          { name: "おにぎり 鮭", amount: 1000 },
          { name: "商品A", amount: 500 },
        ],
        tax: 150,
        matchesTotal: true,
      },
    });
    renderTransactionFlow({ itemsOptions, photoRequest });
    expect(await screen.findByText("饭团 三文鱼")).toBeInTheDocument();
    expect(screen.getByText("餐饮")).toBeInTheDocument();
    expect(screen.getByText("饮料")).toBeInTheDocument();
    expect(screen.queryByText("未选择分类")).toBeNull();
  });

  it("明细对不上合计时只填一条合计，分类用商家常用分类", async () => {
    mocks.recognizeReceipt.mockResolvedValue({
      fields,
      receiptItems: {
        items: [{ name: "お弁当", amount: 1000 }],
        tax: 0,
        matchesTotal: false,
      },
    });
    renderTransactionFlow({ itemsOptions, photoRequest });
    expect((await screen.findAllByText("¥1,650")).length).toBeGreaterThan(0);
    expect(screen.getByText("饮料")).toBeInTheDocument();
    expect(screen.queryByText("未选择分类")).toBeNull();
    expect(screen.queryByText("お弁当")).toBeNull();
  });

  it("识别失败时提示「识别失败」，照片留着", async () => {
    mocks.recognizeReceipt.mockRejectedValue(new Error("model"));
    renderTransactionFlow({ itemsOptions, photoRequest });
    expect(await screen.findByText("识别失败")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("识别中…")).toBeNull());
    expect(mocks.uploadReceiptPhoto).toHaveBeenCalledTimes(1);
  });

  it("保存时记住改过的中文备注（没改的不记）和小票支付方式用的账户", async () => {
    const receiptItems = {
      items: [
        { name: "お弁当", amount: 1000 },
        { name: "お茶", amount: 500 },
      ],
      tax: 150,
      matchesTotal: true,
    };
    mocks.recognizeReceipt.mockResolvedValue({
      fields,
      receiptItems,
      text: "QUICPay支払 ¥1,650",
    });
    renderTransactionFlow({ itemsOptions, photoRequest });
    expect(await screen.findByText("便当")).toBeInTheDocument();
    click("修改明细 1 金额：¥1,000");
    fireEvent.change(await screen.findByLabelText("明细备注"), {
      target: { value: "幕之内便当" },
    });
    pressItemAmountKey("确定");
    await waitFor(() =>
      expect(screen.queryByLabelText("金额计算器")).not.toBeInTheDocument(),
    );
    await addEntryPaymentAccount();
    click("保存记账");
    await waitFor(() =>
      expect(readRememberedReceiptItemNote("ledger-1", "お弁当")).toBe(
        "幕之内便当",
      ),
    );
    // 没改的不记。
    expect(readRememberedReceiptItemNote("ledger-1", "お茶")).toBeUndefined();
    // 小票上的支付方式记住这次选的账户。
    expect(readRememberedReceiptPaymentAccount("ledger-1", "quicpay")).toBe(
      "paypay",
    );
  });

  it("记住过的商品识别时用记住的写法，数量照写", async () => {
    rememberReceiptItemNotes("ledger-1", [
      { name: "お弁当", note: "幕之内便当" },
    ]);
    mocks.recognizeReceipt.mockResolvedValue({
      fields,
      receiptItems: {
        items: [
          { name: "お弁当", amount: 1000, quantity: 2 },
          { name: "お茶", amount: 500 },
        ],
        tax: 150,
        matchesTotal: true,
      },
    });
    renderTransactionFlow({ itemsOptions, photoRequest });
    expect(await screen.findByText("幕之内便当 ×2")).toBeInTheDocument();
    expect(screen.getByText("茶")).toBeInTheDocument();
  });

  it("小票支付方式记过账户时直接带出这个账户", async () => {
    rememberReceiptPaymentAccount("ledger-1", "quicpay", "bank");
    mocks.recognizeReceipt.mockResolvedValue({
      fields,
      receiptItems: { items: [], tax: 0, matchesTotal: false },
      text: "QUICPay支払 ¥1,650",
    });
    renderTransactionFlow({ itemsOptions, photoRequest });
    expect(await screen.findByText("乐天银行")).toBeInTheDocument();
  });

  it("小票上的卡号末尾对上账户登记的卡号后四位时优先选它（#1583）", async () => {
    rememberReceiptPaymentAccount("ledger-1", "credit", "bank");
    mocks.recognizeReceipt.mockResolvedValue({
      fields,
      receiptItems: { items: [], tax: 0, matchesTotal: false },
      text: "クレジット売上票\nJCB 会員番号 358403XXXXXX6337",
    });
    const { props } = renderTransactionFlow({
      accounts: flowFixture.accounts.map((account) =>
        account.id === "paypay"
          ? { ...account, card_last_digits: ["6337"] }
          : account,
      ),
      itemsOptions,
      photoRequest,
    });
    await waitFor(() =>
      expect(props.onAccountSelect).toHaveBeenCalledWith(
        expect.objectContaining({ id: "paypay" }),
      ),
    );
    expect(props.onAccountSelect).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["QUICPay支払 ¥1,650", false],
    ["お預り ¥2,000\nお釣り ¥350", true],
  ])(
    "商家习惯是现金账户时，只有现金小票才带出（%s）",
    async (text, fillsCash) => {
      mocks.recognizeReceipt.mockResolvedValue({
        fields,
        receiptItems: { items: [], tax: 0, matchesTotal: false },
        text,
      });
      const { props, rerender } = renderTransactionFlow({
        itemsOptions,
        photoRequest,
      });
      await waitFor(() =>
        expect(props.onMerchantSelect).toHaveBeenCalledWith(
          expect.objectContaining({ id: "life" }),
        ),
      );
      // 选中商家后才读到这个商家的记账习惯。
      rerender(
        <TransactionStepFlow
          {...props}
          suggestionsMerchantId="life"
          suggestions={{
            recommendedAccountIds: ["cash"],
            automaticCategoryIds: [],
            quickAmounts: [],
          }}
        />,
      );
      if (fillsCash)
        await waitFor(() =>
          expect(props.onAccountSelect).toHaveBeenCalledWith(
            expect.objectContaining({ id: "cash" }),
          ),
        );
      else {
        expect(await screen.findByText("添加付款账户")).toBeInTheDocument();
        expect(props.onAccountSelect).not.toHaveBeenCalled();
      }
    },
  );

  it("没记过支付方式时，非现金小票用这个商家用过的第一个非现金账户", async () => {
    mocks.recognizeReceipt.mockResolvedValue({
      fields,
      receiptItems: { items: [], tax: 0, matchesTotal: false },
      text: "QUICPay支払 ¥1,650",
    });
    const { props, rerender } = renderTransactionFlow({
      itemsOptions,
      photoRequest,
    });
    await waitFor(() =>
      expect(props.onMerchantSelect).toHaveBeenCalledWith(
        expect.objectContaining({ id: "life" }),
      ),
    );
    rerender(
      <TransactionStepFlow
        {...props}
        suggestionsMerchantId="life"
        suggestions={{
          recommendedAccountIds: ["cash", "bank"],
          automaticCategoryIds: [],
          quickAmounts: [],
        }}
      />,
    );
    await waitFor(() =>
      expect(props.onAccountSelect).toHaveBeenCalledWith(
        expect.objectContaining({ id: "bank" }),
      ),
    );
  });
});
