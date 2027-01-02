"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { transactionEntryApiPaths } from "config/paths";
import type { ItemNoteCategories } from "internal/transaction";
import { fetchClientJson } from "lib/api/clientQuery";
import { guessReceiptItemCategory } from "lib/receiptOcr/receiptItemKeywordCategory";
import {
  buildReceiptPhotoDraft,
  buildReceiptPhotoDraftFromAi,
  receiptItemNote,
  stripReceiptItemQuantity,
} from "lib/receiptOcr/receiptPhotoDraft";
import type { ReceiptPhotoController } from "organisms/transactions/ReceiptParts/useReceiptPhotos";
import type { useTransactionForm } from "organisms/transactions/TransactionForm/useTransactionForm";
import { findAccountByCardLastDigits } from "lib/receiptOcr/receiptCardNumber";
import type { ReceiptPaymentMethod } from "lib/receiptOcr/receiptPaymentMethod";
import {
  readRememberedReceiptItemNote,
  rememberReceiptItemNotes,
} from "utils/receiptItemNoteMemory";
import {
  readRememberedReceiptPaymentAccount,
  rememberReceiptPaymentAccount,
} from "utils/receiptPaymentAccountMemory";
import { recognizeReceiptWithAi } from "utils/receiptAiClient";
import type { TransactionStepFlowProps } from "./TransactionStepFlow.types";

export type ReceiptPhotoEntryStatus = "recognizing" | "failed" | null;

/** 拍照记账带进来的照片；id 变了就重新识别。 */
export type ReceiptPhotoRequest = { id: number; file: File };

/** 识别填进小票的明细：保存时对比备注，用户改过的按商品原名记住。 */
type RecognizedItem = { id: number; name: string; label: string };

/**
 * 拍照记账（#1420）：照片加进小票，先交给 AI 识别（#1517），不行再在手机上本地识别，
 * 识别出的商家、时间、明细（商品名写进备注）、外税「税费」填进小票。
 */
export function useReceiptPhotoEntry({
  form,
  photos,
  props,
}: {
  form: ReturnType<typeof useTransactionForm>;
  photos: ReceiptPhotoController;
  props: TransactionStepFlowProps;
}) {
  const [status, setStatus] = useState<ReceiptPhotoEntryStatus>(null);
  const handledRequestId = useRef<number | null>(null);
  const pendingAccountMerchantId = useRef<string | null>(null);
  const recognizedItems = useRef<RecognizedItem[]>([]);
  const paymentMethod = useRef<ReceiptPaymentMethod | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const categoryOptions = props.itemsOptions?.categoryOptions ?? [];

  const usable = (categoryId: string | null | undefined) =>
    categoryId && categoryOptions.some((category) => category.id === categoryId)
      ? categoryId
      : undefined;

  async function loadItemCategories(notes: string[], merchantId: string) {
    if (notes.length === 0 && !merchantId)
      return {
        byNote: new Map<string, string>(),
        merchantCategoryId: undefined,
      };
    const result = await fetchClientJson<ItemNoteCategories>(
      transactionEntryApiPaths.itemNoteCategories,
      undefined,
      {
        ledgerId: props.ledgerId,
        notes,
        ...(merchantId ? { merchantId } : {}),
      },
    );
    return {
      byNote: new Map(
        (result?.categories ?? []).flatMap(({ note, categoryId }) =>
          usable(categoryId) ? [[note, categoryId] as const] : [],
        ),
      ),
      merchantCategoryId: usable(result?.merchantCategoryId),
    };
  }

  /** #1517：先交给 AI 看照片；没配置、失败或对不上时返回 null。 */
  async function recognizeWithAi(file: File) {
    const result = await recognizeReceiptWithAi(
      file,
      props.ledgerId,
      categoryOptions.flatMap((category) =>
        category.type === "expense" && category.parentId && !category.systemKey
          ? [
              {
                id: category.id,
                name: category.parentName
                  ? `${category.parentName}›${category.name}`
                  : category.name,
              },
            ]
          : [],
      ),
    );
    return result && buildReceiptPhotoDraftFromAi(result, props.merchants);
  }

  async function recognizeLocally(file: File) {
    const { recognizeReceipt } =
      await import("lib/receiptOcr/receiptOcrEngine");
    return buildReceiptPhotoDraft(
      await recognizeReceipt(file),
      props.merchants,
    );
  }

  async function recognize(file: File) {
    photos.addFiles([file]);
    setStatus("recognizing");
    try {
      const recognized =
        (await recognizeWithAi(file)) ?? (await recognizeLocally(file));
      if (!recognized) throw new Error("receipt not recognized");
      const draft = { ...recognized, items: recognized.items.map(withMemory) };
      const merchant = props.merchants.find(
        (item) => item.id === draft.merchantId,
      );
      const { byNote, merchantCategoryId } = await loadItemCategories(
        [
          ...new Set(
            draft.items.flatMap((item) =>
              [item.note, item.label, item.name].filter(
                (text): text is string => !!text,
              ),
            ),
          ),
        ],
        form.selectedMerchantId || merchant?.id || "",
      );
      if (!mounted.current) return;
      paymentMethod.current = draft.paymentMethod;
      // 小票上的卡号末尾对上登记的卡号后四位时最优先（#1583）。
      const rememberedAccount =
        findAccountByCardLastDigits(draft.cardLastDigits, props.accounts) ??
        (draft.paymentMethod
          ? props.accounts.find(
              (account) =>
                account.id ===
                readRememberedReceiptPaymentAccount(
                  props.ledgerId,
                  draft.paymentMethod!,
                ),
            )
          : undefined);
      if (merchant && !form.selectedMerchantId) {
        form.handleMerchantChange(merchant.id);
        props.onMerchantSelect(merchant);
        if (merchant.hasTransactions && !rememberedAccount)
          pendingAccountMerchantId.current = merchant.id;
      }
      if (rememberedAccount) fillAccount(rememberedAccount);
      if (draft.date) form.handleDateChange(draft.date);
      if (draft.time) form.handleTimeChange(draft.time);
      for (const item of draft.items) {
        const id = form.addItem(
          pickItemCategory([
            item.note && byNote.get(item.note),
            item.label && byNote.get(item.label),
            // 以前记的日文备注也能对上。
            item.name && byNote.get(item.name),
            usable(item.categoryId),
            item.name && guessReceiptItemCategory(item.name, categoryOptions),
            merchantCategoryId,
          ]),
          String(item.amount),
          null,
          null,
          null,
        );
        if (item.note) form.updateItem(id, { note: item.note });
        if (item.name)
          recognizedItems.current.push({
            id,
            name: item.name,
            label: item.label ?? "",
          });
      }
      const taxCategory = categoryOptions.find(
        (category) => category.systemKey === "consumption_tax",
      );
      if (draft.tax > 0 && taxCategory)
        form.addItem(taxCategory.id, String(draft.tax), null, null, null);
      setStatus(null);
    } catch {
      if (mounted.current) setStatus("failed");
    }
  }

  // 用户 2026-12-27 定：改过的中文备注记住，下次同一商品直接用（先只记在这台手机上）。
  function withMemory<
    T extends { name?: string; label?: string; quantity?: number },
  >(item: T) {
    const remembered = item.name
      ? readRememberedReceiptItemNote(props.ledgerId, item.name)
      : undefined;
    if (remembered === undefined) return item;
    if (remembered === "")
      return { ...item, label: undefined, note: undefined };
    return {
      ...item,
      label: remembered,
      note: receiptItemNote(remembered, item.quantity),
    };
  }

  /** 保存时调用：记住改过的备注，以及小票支付方式对应的付款账户。 */
  function rememberChoices() {
    const accountId = form.payments[0]?.accountId;
    if (paymentMethod.current && accountId)
      rememberReceiptPaymentAccount(
        props.ledgerId,
        paymentMethod.current,
        accountId,
      );
    rememberEditedNotes();
  }

  /** 识别带出的备注被用户改过的，按商品原名记住。 */
  function rememberEditedNotes() {
    const notes = new Map(
      form.itemSummaries.map((item) => [item.id, item.note ?? ""]),
    );
    rememberReceiptItemNotes(
      props.ledgerId,
      recognizedItems.current.flatMap(({ id, name, label }) => {
        const note = notes.get(id);
        if (note === undefined) return [];
        const edited = stripReceiptItemQuantity(note);
        return edited === label ? [] : [{ name, note: edited }];
      }),
    );
  }

  const startRequest = useEffectEvent((request: ReceiptPhotoRequest) => {
    if (handledRequestId.current === request.id) return;
    handledRequestId.current = request.id;
    void recognize(request.file);
  });
  const request = props.photoRequest;
  useEffect(() => {
    if (request) startRequest(request);
  }, [request]);

  function fillAccount(account: (typeof props.accounts)[number]) {
    const primary = form.payments[0];
    if (!primary || primary.accountId) return;
    form.handlePaymentAccountChange(primary.key, account.id);
    props.onAccountSelect(account);
  }

  // 小票上的支付方式没记过账户时，付款账户沿用这个商家平时的账户；
  // 小票不是现金付的，跳过现金账户、用这个商家用过的第一个非现金账户（都没有就让用户自己选，保存后记住）。
  const applyAccount = useEffectEvent(() => {
    const merchantId = pendingAccountMerchantId.current;
    if (
      !merchantId ||
      props.suggestionsMerchantId !== merchantId ||
      !props.suggestions
    )
      return;
    pendingAccountMerchantId.current = null;
    const method = paymentMethod.current;
    const nonCash = !!method && method !== "cash";
    const account = props.suggestions.recommendedAccountIds
      .map((id) => props.accounts.find((item) => item.id === id))
      .find((item) => item && !(nonCash && item.type === "cash"));
    if (account) fillAccount(account);
  });
  useEffect(() => {
    applyAccount();
  }, [props.suggestions, props.suggestionsMerchantId]);

  return { status, rememberChoices };
}

/**
 * 明细分类按候选顺序取第一个有的：以前记过同样备注（含数量）→ 同一商品名（含相近写法）
 * → AI 选的分类 → 内置关键词词典猜的分类 → 这个商家最常用的分类；都没有时为「未选择分类」。
 */
export function pickItemCategory(
  candidates: readonly (string | null | undefined | false)[],
) {
  return candidates.find((id): id is string => !!id) ?? "";
}
