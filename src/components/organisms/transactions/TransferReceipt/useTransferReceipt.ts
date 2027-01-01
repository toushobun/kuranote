"use client";
import { useEffect, useState, type ChangeEvent } from "react";

import { translate } from "i18n/translate";
import {
  fetchDailyTransferRate,
  type DailyTransferRate,
  type LoadDailyTransferRate,
} from "lib/api/dailyExchangeRate";
import { useDirtySnapshot } from "molecules/ui/UnsavedChangesDialog/useDirtySnapshot";
import type { ReceiptIssue } from "organisms/transactions/ReceiptParts/ReceiptIssueAlerts";
import { useLocalTransactionDateTime } from "organisms/transactions/ReceiptParts/useLocalTransactionDateTime";
import { useReceiptIssueCheck } from "organisms/transactions/ReceiptParts/useReceiptIssueCheck";
import type {
  TransactionAccountOption,
  TransferDraftValues,
} from "types/transactions";
import { useReceiptTemplateMode } from "organisms/transactions/ReceiptParts/ReceiptTemplateMode";
import {
  isValidMoneyText,
  isValidPositiveMoneyText,
} from "utils/transactionAmountInput";

import { useEditTransactionDirty } from "../EditTransactionDirtyContext/EditTransactionDirtyContext";
import {
  calculateTransferDifference,
  calculateTransferRate,
  formatTransferRate,
  prefillTransferTargetAmount,
  transferAmountsAfterAccountChange,
} from "./transferCurrency";

export type TransferSide = "source" | "target";

/** 表单本地时间对应的东京日历日，和数据库交易日期口径一致。 */
function transactionDateInTokyo(value: string) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "Asia/Tokyo",
    year: "numeric",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((entry) => entry.type === type)?.value ?? "";
  return [part("year"), part("month"), part("day")].join("-");
}

export function useTransferReceipt({
  accountOptions,
  initialValues,
  readOnly,
  loadDailyRate = fetchDailyTransferRate,
}: {
  accountOptions: readonly TransactionAccountOption[];
  initialValues?: TransferDraftValues;
  readOnly: boolean;
  loadDailyRate?: LoadDailyTransferRate;
}) {
  const [sourceId, setSourceId] = useState(initialValues?.accountId ?? "");
  const [targetId, setTargetId] = useState(
    initialValues?.transferTargetAccountId ?? "",
  );
  const [amount, setAmount] = useState(initialValues?.transferAmount ?? "");
  const [transferTargetAmount, setTransferTargetAmount] = useState(() => {
    const sourceCurrency = accountOptions.find(
      (account) => account.id === initialValues?.accountId,
    )?.currency;
    const targetCurrency = accountOptions.find(
      (account) => account.id === initialValues?.transferTargetAccountId,
    )?.currency;
    // 同币种不展示第二笔金额，也不能让隐藏的初始值触发误报未保存。
    return sourceCurrency && targetCurrency && sourceCurrency !== targetCurrency
      ? (initialValues?.transferTargetAmount ?? "")
      : "";
  });
  const [targetAmountEdited, setTargetAmountEdited] = useState(
    Boolean(initialValues),
  );
  const [rateState, setRateState] = useState<{
    key: string;
    value: DailyTransferRate | null;
  } | null>(null);
  const [note, setNote] = useState(initialValues?.note ?? "");
  const [feeAmount, setFeeAmount] = useState(
    initialValues?.transferFeeAmount ?? "",
  );
  const [feeOpen, setFeeOpen] = useState(false);
  const [picker, setPicker] = useState<TransferSide | null>(null);
  const [amountSide, setAmountSide] = useState<TransferSide | null>(null);
  const [timeOpen, setTimeOpen] = useState(false);
  const dateTime = useLocalTransactionDateTime(initialValues?.transactionAt);

  useDirtySnapshot(
    JSON.stringify([
      sourceId,
      targetId,
      amount,
      transferTargetAmount,
      feeAmount,
      note,
      dateTime.transactionAtValue,
    ]),
    useEditTransactionDirty(),
    Boolean(dateTime.transactionAtValue),
  );

  const source = accountOptions.find((account) => account.id === sourceId);
  const target = accountOptions.find((account) => account.id === targetId);
  const currency = source?.currency ?? target?.currency ?? "";
  const targetCurrency = target?.currency ?? "";
  // 定期记账的内容：转账金额可以空着或是 0，每次记账时再填。
  const isValidAmount = useReceiptTemplateMode()
    ? (value: string, options: { currency: string }) =>
        value.trim() === "" || isValidMoneyText(value, options)
    : isValidPositiveMoneyText;
  const crossCurrency =
    !!source && !!target && source.currency !== target.currency;
  const tokyoDate = transactionDateInTokyo(dateTime.transactionAtValue);
  const queryKey =
    crossCurrency && tokyoDate
      ? [currency, targetCurrency, tokyoDate].join("|")
      : "";
  useEffect(() => {
    if (!queryKey) return;
    const controller = new AbortController();
    const [from, to, date] = queryKey.split("|");
    void loadDailyRate({ from, to, date }, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) {
          setRateState({ key: queryKey, value });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setRateState({ key: queryKey, value: null });
        }
      });
    return () => controller.abort();
  }, [queryKey, loadDailyRate]);

  const rateLoading = Boolean(queryKey && rateState?.key !== queryKey);
  const response =
    queryKey && rateState?.key === queryKey ? rateState.value : null;
  const referenceRate =
    response?.rate &&
    Number.isFinite(response.rate) &&
    response.rate > 0 &&
    response.rateDate
      ? { rate: response.rate, rateDate: response.rateDate }
      : null;
  // 自动金额只作为派生值参与显示、校验和保存，不进入未保存判断的快照。
  const effectiveTargetAmount = targetAmountEdited
    ? transferTargetAmount
    : prefillTransferTargetAmount(
        amount,
        currency,
        targetCurrency,
        referenceRate?.rate ?? null,
      );
  const rate = crossCurrency
    ? calculateTransferRate(
        amount,
        effectiveTargetAmount,
        currency,
        targetCurrency,
      )
    : null;
  const dailyRate = referenceRate
    ? formatTransferRate(referenceRate.rate, currency, targetCurrency)
    : null;
  const difference = targetAmountEdited
    ? calculateTransferDifference(
        amount,
        effectiveTargetAmount,
        currency,
        targetCurrency,
        referenceRate?.rate ?? null,
      )
    : null;
  const pickerAccounts = accountOptions.filter(
    (account) => account.id !== (picker === "source" ? targetId : sourceId),
  );

  const issues: ReceiptIssue[] = [
    ...(!source
      ? [
          {
            id: "source",
            message: translate(
              "transactionStepFlow.transferReceipt.missingSource",
            ),
            onClick: () => setPicker("source"),
          },
        ]
      : []),
    ...(!target
      ? [
          {
            id: "target",
            message: translate(
              "transactionStepFlow.transferReceipt.missingTarget",
            ),
            onClick: () => setPicker("target"),
          },
        ]
      : []),
    ...(!isValidAmount(amount, { currency })
      ? [
          {
            id: "amount",
            message: amount.trim()
              ? crossCurrency
                ? translate(
                    "transactionStepFlow.transferReceipt.invalidSourceAmount",
                  )
                : translate("transactionStepFlow.transferReceipt.invalidAmount")
              : crossCurrency
                ? translate(
                    "transactionStepFlow.transferReceipt.missingSourceAmount",
                  )
                : translate(
                    "transactionStepFlow.transferReceipt.missingAmount",
                  ),
            onClick: () => setAmountSide("source"),
          },
        ]
      : []),
    ...(crossCurrency &&
    !isValidAmount(effectiveTargetAmount, {
      currency: targetCurrency,
    })
      ? [
          {
            id: "targetAmount",
            message: effectiveTargetAmount.trim()
              ? translate(
                  "transactionStepFlow.transferReceipt.invalidTargetAmount",
                )
              : translate(
                  "transactionStepFlow.transferReceipt.missingTargetAmount",
                ),
            onClick: () => setAmountSide("target"),
          },
        ]
      : []),
    ...(feeAmount.trim() && !isValidPositiveMoneyText(feeAmount, { currency })
      ? [
          {
            id: "fee",
            message: translate(
              "transactionStepFlow.transferReceipt.feeInvalid",
            ),
            onClick: () => setFeeOpen(true),
          },
        ]
      : []),
    ...(!dateTime.transactionAtValue
      ? [
          {
            id: "time",
            message: translate("transactionStepFlow.flow.invalidTime"),
            onClick: () => setTimeOpen(true),
          },
        ]
      : []),
  ];
  const issueCheck = useReceiptIssueCheck(issues.map((issue) => issue.id));
  const visibleIssues = issues.filter((issue) =>
    issueCheck.isChecked(issue.id),
  );
  const isMarked = (id: string) =>
    visibleIssues.some((issue) => issue.id === id);

  return {
    source,
    target,
    sourceId,
    targetId,
    currency,
    targetCurrency,
    crossCurrency,
    amount,
    feeAmount,
    feeOpen,
    setFeeOpen,
    confirmFeeAmount(value: string) {
      setFeeAmount(value);
      setFeeOpen(false);
    },
    removeFeeAmount() {
      setFeeAmount("");
      setFeeOpen(false);
    },
    transferTargetAmount: effectiveTargetAmount,
    rate,
    dailyRate,
    dailyRateDate: referenceRate?.rateDate ?? null,
    rateLoading,
    targetAmountEdited,
    difference,
    restoreDailyRate() {
      setTargetAmountEdited(false);
      setTransferTargetAmount("");
    },
    note,
    dateTime,
    picker,
    setPicker,
    pickerAccounts,
    pickerSelectedAccount: picker === "source" ? source : target,
    selectAccount(account: TransactionAccountOption) {
      if (!picker) return;
      const next = transferAmountsAfterAccountChange({
        changedSide: picker,
        sourceCurrency: source?.currency ?? "",
        targetCurrency: target?.currency ?? "",
        nextCurrency: account.currency,
        amount,
        targetAmount: effectiveTargetAmount,
      });
      setAmount(next.amount);
      setTransferTargetAmount(next.targetAmount);
      const nextSourceCurrency =
        picker === "source" ? account.currency : source?.currency;
      const nextTargetCurrency =
        picker === "target" ? account.currency : target?.currency;
      const nextCrossCurrency = Boolean(
        nextSourceCurrency &&
        nextTargetCurrency &&
        nextSourceCurrency !== nextTargetCurrency,
      );
      // 原本同币种的共同金额、以及先填转入金额的数值，属于手填到账金额。
      // 已存在的跨币种自动预填金额不能在换转出币种后误升级为手填。
      const amountBelongsToTarget =
        picker === "source" &&
        (!source || source.currency === target?.currency);
      setTargetAmountEdited(
        Boolean(nextCrossCurrency && next.targetAmount) &&
          (targetAmountEdited || (amountBelongsToTarget && !next.amount)),
      );
      if (picker === "source") {
        // 手续费属于转出币种，换币种后不能把旧数值当成新币种金额。
        if (source?.currency !== account.currency) setFeeAmount("");
        setSourceId(account.id);
      } else setTargetId(account.id);
      setPicker(null);
    },
    amountSide,
    setAmountSide,
    confirmAmount(value: string) {
      if (amountSide === "target") {
        setTransferTargetAmount(value);
        setTargetAmountEdited(true);
      } else setAmount(value);
      setAmountSide(null);
    },
    timeOpen,
    setTimeOpen,
    handleNoteChange(
      event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) {
      setNote(event.target.value);
    },
    visibleIssues,
    isMarked,
    pulseCount: issueCheck.pulseCount,
    firstIssueRef: issueCheck.firstIssueRef,
    checkIssues() {
      const hasIssues = issues.length > 0;
      issueCheck.check(hasIssues && !readOnly);
      return hasIssues;
    },
  };
}
