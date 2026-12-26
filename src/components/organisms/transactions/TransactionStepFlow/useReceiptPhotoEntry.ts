"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { transactionEntryApiPaths } from "config/paths";
import type { ItemNoteCategories } from "internal/transaction";
import { fetchClientJson } from "lib/api/clientQuery";
import { guessReceiptItemCategory } from "lib/receiptOcr/receiptItemKeywordCategory";
import {
  buildReceiptPhotoDraft,
  receiptItemNote,
  stripReceiptItemQuantity,
} from "lib/receiptOcr/receiptPhotoDraft";
import type { ReceiptPhotoController } from "organisms/transactions/ReceiptParts/useReceiptPhotos";
import type { useTransactionForm } from "organisms/transactions/TransactionForm/useTransactionForm";
import {
  readRememberedReceiptItemNote,
  rememberReceiptItemNotes,
} from "utils/receiptItemNoteMemory";
import type { TransactionStepFlowProps } from "./TransactionStepFlow.types";

export type ReceiptPhotoEntryStatus = "recognizing" | "failed" | null;

/** 拍照记账带进来的照片；id 变了就重新识别。 */
export type ReceiptPhotoRequest = { id: number; file: File };

/** 识别填进小票的明细：保存时对比备注，用户改过的按商品原名记住。 */
type RecognizedItem = { id: number; name: string; label: string };

/**
 * 拍照记账（#1420）：照片加进小票并在手机上本地识别，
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

  async function recognize(file: File) {
    photos.addFiles([file]);
    setStatus("recognizing");
    try {
      const { recognizeReceipt } =
        await import("lib/receiptOcr/receiptOcrEngine");
      const recognized = buildReceiptPhotoDraft(
        await recognizeReceipt(file),
        props.merchants,
      );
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
      if (merchant && !form.selectedMerchantId) {
        form.handleMerchantChange(merchant.id);
        props.onMerchantSelect(merchant);
        if (merchant.hasTransactions)
          pendingAccountMerchantId.current = merchant.id;
      }
      if (draft.date) form.handleDateChange(draft.date);
      if (draft.time) form.handleTimeChange(draft.time);
      for (const item of draft.items) {
        const id = form.addItem(
          pickItemCategory([
            item.note && byNote.get(item.note),
            item.label && byNote.get(item.label),
            // 以前记的日文备注也能对上。
            item.name && byNote.get(item.name),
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

  /** 保存时调用：识别带出的备注被用户改过的，按商品原名记住。 */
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

  // 识别出的商家有记账记录时，付款账户沿用这个商家平时的账户。
  const applyAccount = useEffectEvent(() => {
    const merchantId = pendingAccountMerchantId.current;
    if (
      !merchantId ||
      props.suggestionsMerchantId !== merchantId ||
      !props.suggestions
    )
      return;
    pendingAccountMerchantId.current = null;
    const primary = form.payments[0];
    const account = props.accounts.find(
      (item) => item.id === props.suggestions?.recommendedAccountIds[0],
    );
    if (!primary || primary.accountId || !account) return;
    form.handlePaymentAccountChange(primary.key, account.id);
    props.onAccountSelect(account);
  });
  useEffect(() => {
    applyAccount();
  }, [props.suggestions, props.suggestionsMerchantId]);

  return { status, rememberEditedNotes };
}

/**
 * 明细分类按候选顺序取第一个有的：以前记过同样备注（含数量）→ 同一商品名（含相近写法）
 * → 内置关键词词典猜的分类 → 这个商家最常用的分类；都没有时为「未选择分类」。
 */
export function pickItemCategory(
  candidates: readonly (string | null | undefined | false)[],
) {
  return candidates.find((id): id is string => !!id) ?? "";
}
