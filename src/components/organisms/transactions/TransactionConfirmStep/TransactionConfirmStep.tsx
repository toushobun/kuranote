"use client";
import { useReceiptCreation } from "organisms/transactions/ReceiptCreationProvider/ReceiptCreationProvider";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import Avatar from "@mui/material/Avatar";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Fragment, useRef, type FormEvent } from "react";
import { translate } from "i18n/translate";
import { getNoMerchantLabel } from "internal/transaction";
import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { ReceiptAccountDrawer } from "organisms/transactions/ReceiptAccountDrawer/ReceiptAccountDrawer";
import { ReceiptAmountRow } from "organisms/transactions/ReceiptParts/ReceiptAmountRow";
import { ReceiptHeaderButton } from "organisms/transactions/ReceiptParts/ReceiptHeaderButton";
import { ReceiptIssueAlerts } from "organisms/transactions/ReceiptParts/ReceiptIssueAlerts";
import { ReceiptNoteSection } from "organisms/transactions/ReceiptParts/ReceiptNoteSection";
import { ReceiptPhotoSection } from "organisms/transactions/ReceiptParts/ReceiptPhotoSection";
import { ReceiptPaper } from "organisms/transactions/ReceiptParts/ReceiptPaper";
import { ReceiptSubmitButton } from "organisms/transactions/ReceiptParts/ReceiptSubmitButton";
import { useReceiptTemplateMode } from "organisms/transactions/ReceiptParts/ReceiptTemplateMode";
import { ReceiptTimeButton } from "organisms/transactions/ReceiptParts/ReceiptTimeButton";
import {
  receiptSectionSx as sectionSx,
  receiptSectionTitleSx as sectionTitleSx,
} from "organisms/transactions/ReceiptParts/receiptStyles";
import { TransactionFormHiddenFields } from "../TransactionFormHiddenFields/TransactionFormHiddenFields";
import { TransactionItemAmountDrawer } from "../TransactionItemAmountDrawer/TransactionItemAmountDrawer";
import { TransactionStepAmountEditor } from "../TransactionStepAmountEditor/TransactionStepAmountEditor";
import { TransactionStepItemPicker } from "../TransactionStepItemPicker/TransactionStepItemPicker";
import { transactionAmountMessages } from "utils/transactionMessages";
import {
  formatStepCurrencyAmount,
  formatStepNetTotal,
  summarizeStepReceiptTotals,
} from "../transactionStepFlowFormat";
import { ReceiptItemsSection } from "./ReceiptItemsSection";
import { expenseAmountColor, incomeAmountColor } from "./ReceiptLine";
import { ReceiptPaymentSection } from "./ReceiptPaymentSection";
import type { TransactionConfirmStepProps } from "./TransactionConfirmStep.types";
import { useReceiptTotalEditor } from "./useReceiptTotalEditor";
import { useTransactionConfirmStep } from "./useTransactionConfirmStep";

/**
 * 小票（#943 任务 9，设计图 7 + 8）：抬头、明细、合计、支付（收支账户与付款分配）、备注都在这里编辑。
 * `readOnly`（#962）时只显示内容：没有铅笔、×、可点金额、提示条与保存按钮。
 */
export function TransactionConfirmStep(props: TransactionConfirmStepProps) {
  const creation = useReceiptCreation();
  const f = props.form;
  const merchantLabel =
    f.selectedMerchant?.name ??
    (f.noMerchantAllowed
      ? getNoMerchantLabel()
      : translate("transactionStepFlow.flow.selectMerchant"));
  const readOnly = !!props.readOnly;
  const templateMode = useReceiptTemplateMode();
  // 付款未对上时，点提示条定位到支付区。
  const paymentSectionRef = useRef<HTMLDivElement>(null);
  const w = useTransactionConfirmStep(props, () => {
    const section = paymentSectionRef.current;
    section?.scrollIntoView?.({ block: "center", behavior: "smooth" });
    section?.focus();
  });
  // 只显示上次点保存时已有、现在仍未解决的提示（#1016 / #1040）。
  const visibleIssues = w.issues.filter((issue) => w.isChecked(issue.id));
  const hasVisibleIssue = (id: string) =>
    visibleIssues.some((issue) => issue.id === id);
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const hasIssues = w.checkIssues();
    if (!readOnly && hasIssues) {
      event.preventDefault();
      props.onValidationFailed?.();
      return;
    }
    f.handleSubmit(event);
    if (event.defaultPrevented) props.onValidationFailed?.();
  }
  const totalEditor = useReceiptTotalEditor({
    form: f,
    categoryOptions: props.categoryOptions,
    readOnly,
  });
  const currency = w.currency ?? "";
  const totals = summarizeStepReceiptTotals(f.itemSummaries);
  // 单账户的支付金额是这笔记录实际收付的金额，不扣除其他记录的核销。
  const total = formatStepNetTotal(
    totals.expenseTotal,
    totals.incomeTotal,
    currency,
  );
  const linkRateLoading = f.itemSummaries.some((item) => item.linkRateLoading);
  const netTotal = linkRateLoading
    ? total
    : formatStepNetTotal(
        totals.businessExpenseTotal,
        totals.businessIncomeTotal,
        currency,
      );
  const format = (amount: number) =>
    formatStepCurrencyAmount(String(amount), currency);
  // 退款 / 报销按实际抵消和超额收入展示，普通收入单独列出。
  const normalIncome = Math.max(
    0,
    totals.incomeTotal -
      totals.linkedRefundTotal -
      totals.linkedReimbursementTotal,
  );
  const breakdown: {
    label: string;
    amount: number;
    color?: string;
    negative?: boolean;
  }[] = [
    {
      label: translate("transactionStepFlow.flow.totalBreakdown.expense"),
      amount: totals.grossExpenseTotal,
      color: expenseAmountColor,
    },
    {
      label: translate("transactionStepFlow.flow.totalBreakdown.discount"),
      amount: totals.discountTotal,
      negative: true,
    },
    {
      label: translate("transactionStepFlow.flow.totalBreakdown.income"),
      amount: normalIncome,
      color: incomeAmountColor,
    },
    {
      label: translate("transactionStepFlow.flow.totalBreakdown.refund"),
      amount: totals.linkedRefundTotal,
    },
    {
      label: translate("transactionStepFlow.flow.totalBreakdown.reimbursement"),
      amount: totals.linkedReimbursementTotal,
    },
    {
      label: translate("transactionStepFlow.flow.totalBreakdown.offset"),
      amount: totals.linkedOffsetTotal,
    },
    {
      label: translate("transactionStepFlow.flow.totalBreakdown.surplus"),
      amount: totals.linkedSurplusTotal,
      color: incomeAmountColor,
    },
    {
      label: translate("transactionStepFlow.flow.totalBreakdown.refunded"),
      amount: totals.refundedTotal,
    },
    {
      label: translate("transactionStepFlow.flow.totalBreakdown.reimbursed"),
      amount: totals.reimbursedTotal,
    },
  ].filter((part) => part.amount > 0);
  const amountPayment = f.payments.find(
    (payment) => payment.key === w.paymentAmountKey,
  );
  const amountAccount = props.accountOptions.find(
    (account) => account.id === amountPayment?.accountId,
  );
  return (
    <>
      <Box
        component="form"
        id={props.formId}
        action={props.action}
        onSubmit={handleSubmit}
      >
        <TransactionFormHiddenFields
          form={f}
          initialValues={props.initialValues}
          includeVisibleFields
        />
        <Stack spacing={2}>
          {props.errorMessage && (
            <Alert severity="error">{props.errorMessage}</Alert>
          )}
          {props.successMessage && (
            <Alert severity="success">{props.successMessage}</Alert>
          )}
          <ReceiptIssueAlerts
            issues={visibleIssues}
            pulseCount={w.pulseCount}
            firstIssueRef={w.firstIssueRef}
          />
          <ReceiptPaper>
            <Stack spacing={0.5} sx={{ alignItems: "center", pb: 1.5 }}>
              <ReceiptHeaderButton
                above={
                  f.selectedMerchant ? (
                    <EntityAvatar
                      kind="merchant"
                      name={f.selectedMerchant.name}
                      size={48}
                      toneKey={f.selectedMerchant.id}
                      iconUrl={f.selectedMerchant.icon_url}
                    />
                  ) : !readOnly ? (
                    <Avatar
                      sx={{
                        width: 48,
                        height: 48,
                        bgcolor: "grey.100",
                        border: "1px dashed",
                        borderColor: "grey.400",
                        color: "text.disabled",
                      }}
                    >
                      <StorefrontOutlinedIcon />
                    </Avatar>
                  ) : undefined
                }
                label={translate("transactionStepFlow.flow.merchant")}
                value={merchantLabel}
                error={hasVisibleIssue("merchant")}
                readOnly={readOnly}
                onClick={props.onMerchantClick}
              >
                <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                  {merchantLabel}
                </Typography>
              </ReceiptHeaderButton>
              {!templateMode && (
                <ReceiptTimeButton
                  date={f.transactionDate}
                  time={f.transactionTime}
                  onDateChange={f.handleDateChange}
                  onTimeChange={f.handleTimeChange}
                  open={w.editor === "time"}
                  onOpenChange={(open) => w.setEditor(open ? "time" : null)}
                  error={hasVisibleIssue("time")}
                  readOnly={readOnly}
                />
              )}
            </Stack>
            <Box sx={sectionSx}>
              <ReceiptItemsSection
                form={f}
                showAutomaticNotice={props.showAutomaticNotice}
                invalidItems={w.markedItems}
                canAddItem={props.categoryOptions.length > 0}
                itemsLoading={props.itemsLoading}
                photoEntryStatus={props.photoEntryStatus}
                readOnly={readOnly}
                onAmount={props.onAmountItemChange}
              />
            </Box>
            <ReceiptAmountRow
              color={
                totals.businessIncomeTotal > totals.businessExpenseTotal
                  ? incomeAmountColor
                  : "primary.main"
              }
              label={
                !linkRateLoading && totals.hasBusinessOffset
                  ? transactionAmountMessages.netAmount
                  : translate("transactionStepFlow.flow.total")
              }
              amount={netTotal}
              onClick={
                totalEditor.editable ? totalEditor.openEditor : undefined
              }
              caption={
                linkRateLoading
                  ? undefined
                  : breakdown.map((part, index) => (
                      <Fragment key={part.label}>
                        {index > 0 && " · "}
                        {/* 每一项不在中间换行 */}
                        <Box component="span" sx={{ whiteSpace: "nowrap" }}>
                          <Box component="span" sx={{ color: part.color }}>
                            {part.label}
                          </Box>{" "}
                          {part.negative && "−"}
                          {format(part.amount)}
                        </Box>
                      </Fragment>
                    ))
              }
            />
            <Box ref={paymentSectionRef} tabIndex={-1} sx={sectionSx}>
              <Typography variant="caption" sx={sectionTitleSx}>
                {translate("transactionStepFlow.flow.payment", {
                  income: String(f.isIncomePayment),
                })}
              </Typography>
              <ReceiptPaymentSection
                form={f}
                accountOptions={props.accountOptions}
                total={total}
                canAddPayment={!readOnly && w.canAddPayment}
                paymentsLoading={props.paymentsLoading}
                readOnly={readOnly}
                invalidPaymentKeys={w.markedPaymentKeys}
                reconciliationInvalid={hasVisibleIssue("account")}
                onAddPayment={w.openAddPayment}
                onChangeAccount={w.setAccountPickerKey}
                onAmount={w.setPaymentAmountKey}
                onRemove={w.removePayment}
              />
            </Box>
            <ReceiptNoteSection
              note={f.note}
              onChange={f.handleNoteChange}
              readOnly={readOnly}
            />
            {props.photos && !templateMode && (
              <ReceiptPhotoSection
                controller={props.photos}
                readOnly={readOnly}
                disabled={props.saving || props.photos.savingPhotos}
              />
            )}
            {props.footer}
          </ReceiptPaper>
          {!readOnly && (
            <ReceiptSubmitButton
              edit={!!props.initialValues}
              label={
                props.submitLabel ?? translate("transactionStepFlow.flow.save")
              }
              saving={props.saving || props.photos?.savingPhotos}
              disabled={
                props.saveDisabled || props.photoEntryStatus === "recognizing"
              }
            />
          )}
        </Stack>
      </Box>
      <ReceiptAccountDrawer
        open={w.accountPickerKey !== null}
        suspended={!!creation?.editor}
        title={translate("transactionStepFlow.flow.accounts")}
        onClose={() => w.setAccountPickerKey(null)}
        accounts={w.pickerAccounts}
        recommendedAccountIds={props.suggestions?.recommendedAccountIds}
        selectedAccount={w.pickerSelectedAccount}
        onSelect={w.selectAccount}
        onAddAccount={
          creation?.addAccount
            ? (onCreated) => creation.addAccount?.(onCreated)
            : undefined
        }
      />
      <TransactionItemAmountDrawer
        open={!!amountPayment}
        title={
          amountAccount?.name ??
          translate("transactionStepFlow.flow.chooseAccount")
        }
        currency={currency}
        value={amountPayment?.amount ?? ""}
        onConfirm={(amount) => {
          if (!amountPayment) return;
          // 只写入这一行，不把差额补到下一个账户（标准记账仍按 #834 联动）。
          f.handlePaymentAmountChange(amountPayment.key, amount);
          w.setPaymentAmountKey(null);
        }}
        onClose={() => w.setPaymentAmountKey(null)}
      />
      {totalEditor.editable && (
        <TransactionItemAmountDrawer
          open={totalEditor.open}
          title={translate("transactionStepFlow.flow.total")}
          titleIsComplete
          currency={currency}
          value={totalEditor.value}
          description={totalEditor.error}
          onConfirm={totalEditor.confirm}
          onClose={totalEditor.close}
        />
      )}
      <TransactionStepItemPicker {...props} />
      <TransactionStepAmountEditor {...props} />
    </>
  );
}
