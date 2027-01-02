"use client";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import FormControlLabel from "@mui/material/FormControlLabel";
import Switch from "@mui/material/Switch";
import { designTokens } from "theme/theme";
import { ReceiptAddButton } from "./ReceiptAddButton";
import { ReceiptLoadingRow } from "./ReceiptLoadingRow";
import Typography from "@mui/material/Typography";
import { resolveTransactionBusinessStatus } from "internal/transaction";
import { TransactionBusinessBadge } from "atoms/TransactionBusinessBadge/TransactionBusinessBadge";
import { translate } from "i18n/translate";
import { transactionAccentColor } from "theme/transactionColors";
import {
  getMissingIncomeLinkKind,
  sumAmountTexts,
} from "../TransactionForm/TransactionForm.utils";
import {
  formatLinkTargetSummary,
  getLinkedIncomeDisplayAmounts,
} from "../transactionLinkedIncomeDisplay";
import { formatCrossCurrencyRate } from "../TransactionForm/crossCurrencyLinkPreview";
import { canManuallySettleExpenseItem } from "../TransactionForm/expenseManualSettlement";
import type { TransactionItemSummary } from "../TransactionForm/TransactionForm.types";
import type { useTransactionForm } from "../TransactionForm/useTransactionForm";
import {
  formatStepCurrencyAmount,
  formatStepItemAmount,
} from "../transactionStepFlowFormat";
import { exceedsCurrencyDecimalPlaces } from "utils/transactionAmountInput";
import { toSignedBusinessNetMinorUnits } from "internal/transaction";
import {
  ReceiptAmountButton,
  ReceiptAmountText,
  ReceiptLine,
} from "./ReceiptLine";
import { KuraItemIcon, KuraItemLabel } from "atoms/icons";
import { isExpenseSystemItemKey } from "utils/categorySystemKeys";
import type { ReceiptPhotoEntryStatus } from "../TransactionStepFlow/useReceiptPhotoEntry";

type IndexedItem = { item: TransactionItemSummary; index: number };
type ItemGroup = {
  label: string;
  iconName: string | null;
  category: NonNullable<TransactionItemSummary["category"]>;
  entries: IndexedItem[];
};

/** 小票的明细区：按大分类分组，保留每条明细原有的操作序号。 */
export function ReceiptItemsSection({
  form,
  showAutomaticNotice,
  invalidItems,
  canAddItem,
  itemsLoading = false,
  photoEntryStatus = null,
  readOnly = false,
  onAmount,
}: {
  form: ReturnType<typeof useTransactionForm>;
  showAutomaticNotice?: boolean;
  /** 要标红的明细（只含上次点保存时已有、仍未解决的问题，#1040）。 */
  invalidItems: readonly TransactionItemSummary[];
  canAddItem: boolean;
  itemsLoading?: boolean;
  /** 拍照记账（#1420）：识别中显示「识别中…」，识别失败时提示一行。 */
  photoEntryStatus?: ReceiptPhotoEntryStatus;
  readOnly?: boolean;
  onAmount: (id: number) => void;
}) {
  const currency = form.selectedAccount?.currency ?? "";
  const items = form.itemSummaries;
  const groups = new Map<string, ItemGroup>();
  const uncategorized: IndexedItem[] = [];
  items.forEach((item, index) => {
    const category = item.category;
    const entry = { item, index };
    if (!category) {
      uncategorized.push(entry);
      return;
    }
    const id = category.parentId ?? category.id;
    const group = groups.get(id);
    if (group) {
      group.entries.push(entry);
    } else {
      groups.set(id, {
        label: category.parentName ?? category.name,
        iconName: category.parentId
          ? (category.parentIconName ?? null)
          : (category.iconName ?? null),
        category,
        entries: [entry],
      });
    }
  });

  // 税费、手续费等系统明细固定排在最下面（#1459）。
  const groupEntries = [...groups];
  const normalGroups = groupEntries.filter(
    ([, group]) => !isExpenseSystemItemKey(group.category.systemKey),
  );
  const systemGroups = groupEntries.filter(([, group]) =>
    isExpenseSystemItemKey(group.category.systemKey),
  );
  const showSystemDivider =
    systemGroups.length > 0 &&
    (normalGroups.length > 0 || uncategorized.length > 0);

  function renderGroup([id, { label, iconName, category, entries }]: [
    string,
    ItemGroup,
  ]) {
    return (
      <Box key={id} role="group" aria-label={label} sx={groupSx}>
        <Box sx={groupHeaderSx}>
          <Typography
            variant="caption"
            noWrap
            sx={{ minWidth: 0, fontWeight: 700 }}
          >
            <KuraItemLabel icon={iconName}>{label}</KuraItemLabel>
          </Typography>
          {groups.size > 1 && (
            <Typography variant="caption" sx={subtotalSx}>
              {formatStepItemAmount(
                {
                  amount: String(
                    sumAmountTexts(entries.map(({ item }) => item.amount)),
                  ),
                  category,
                },
                currency,
              )}
            </Typography>
          )}
        </Box>
        {entries.map(renderItem)}
      </Box>
    );
  }

  function renderItem({ item, index }: IndexedItem) {
    const amount = formatStepItemAmount(item, currency);
    const excessDecimals = exceedsCurrencyDecimalPlaces(item.amount, currency);
    const invalid = invalidItems.includes(item);
    const missingLinkKind = getMissingIncomeLinkKind(item);
    const businessStatus =
      item.businessStatus ??
      resolveTransactionBusinessStatus({
        currency,
        specialStatus: item.specialStatus,
      });
    const { kind, offsetAmount, surplusAmount } =
      getLinkedIncomeDisplayAmounts(item);
    const isLinkedIncome = kind !== null;
    const linkTarget = item.refundCandidate ?? item.reimbursementCandidate;
    const remainingUnits =
      item.remainingAfterPreviewAmount == null
        ? null
        : toSignedBusinessNetMinorUnits(item.remainingAfterPreviewAmount);
    const showManualSettlementSwitch =
      !readOnly &&
      ((isLinkedIncome &&
        remainingUnits !== null &&
        remainingUnits > BigInt(0)) ||
        canManuallySettleExpenseItem(item));
    const amountNode = readOnly ? (
      <ReceiptAmountText
        amount={amount}
        income={item.category?.type === "income"}
      />
    ) : (
      <ReceiptAmountButton
        label={
          missingLinkKind
            ? translate("transactionStepFlow.flow.selectOriginalExpenseAria", {
                index: String(index + 1),
                kind: missingLinkKind,
              })
            : translate("transactionStepFlow.flow.editAmount", {
                index: String(index + 1),
                amount,
              })
        }
        amount={
          missingLinkKind
            ? translate("transactionStepFlow.flow.selectOriginalExpense")
            : amount
        }
        pending={
          !missingLinkKind && invalid && (!item.amount.trim() || excessDecimals)
        }
        income={item.category?.type === "income"}
        selectOriginalExpense={!!missingLinkKind}
        onClick={() =>
          missingLinkKind ? form.openItemSheet(item.id) : onAmount(item.id)
        }
      />
    );
    return (
      <ReceiptLine
        key={item.id}
        label={
          item.category?.name ??
          translate("transactionStepFlow.flow.missingCategory")
        }
        icon={
          item.category ? (
            <KuraItemIcon name={item.category.iconName} />
          ) : undefined
        }
        truncateLabel
        compact={!!item.category}
        error={invalid}
        errorLabel={invalid && !!item.amount.trim()}
        subline={
          (item.note ||
            businessStatus ||
            missingLinkKind ||
            isLinkedIncome ||
            (invalid && excessDecimals)) && (
            <>
              {item.note && (
                <Typography
                  variant="caption"
                  color="textSecondary"
                  sx={itemNoteSx}
                >
                  {item.note}
                </Typography>
              )}
              {missingLinkKind ? (
                <TransactionBusinessBadge
                  currency={currency}
                  status={{
                    incomeLinkRole: missingLinkKind,
                    offsetComposition: {
                      refundAmount: "0",
                      reimbursementAmount: "0",
                    },
                    settlementStatus: null,
                  }}
                />
              ) : businessStatus ? (
                <TransactionBusinessBadge
                  currency={currency}
                  status={{ ...businessStatus, surplusAmount: undefined }}
                />
              ) : null}
              {missingLinkKind && (
                <Typography
                  variant="caption"
                  sx={{ color: invalid ? "error.main" : "text.secondary" }}
                >
                  {translate(
                    "transactionStepFlow.flow.originalExpenseNotSelected",
                  )}
                </Typography>
              )}
              {linkTarget && (
                <Typography
                  variant="caption"
                  color="textSecondary"
                  sx={itemNoteSx}
                >
                  {formatLinkTargetSummary(linkTarget)}
                </Typography>
              )}
              {isLinkedIncome &&
                (item.linkRateLoading || Number(item.amount) > 0) &&
                (item.linkRateLoading ? (
                  <Typography variant="caption" color="textSecondary">
                    {translate(
                      "transactionStepFlow.transactionLinkCandidate.exchangeRateLoading",
                    )}
                  </Typography>
                ) : item.linkPreview ? (
                  <>
                    <Typography variant="caption" color="textSecondary">
                      {translate(
                        "transactionStepFlow.flow.receiptCrossCurrencyOffset",
                        {
                          targetAmount: formatStepCurrencyAmount(
                            item.linkPreview.actualTargetAmount,
                            item.linkPreview.targetCurrency,
                          ),
                          incomeAmountPresent: String(
                            Boolean(
                              Number(item.linkPreview.foldedBackAmount) ===
                                Number(item.amount)
                                ? undefined
                                : formatStepCurrencyAmount(
                                    item.linkPreview.foldedBackAmount,
                                    item.linkPreview.incomeCurrency,
                                  ),
                            ),
                          ),
                          incomeAmount: String(
                            Number(item.linkPreview.foldedBackAmount) ===
                              Number(item.amount)
                              ? undefined
                              : formatStepCurrencyAmount(
                                  item.linkPreview.foldedBackAmount,
                                  item.linkPreview.incomeCurrency,
                                ),
                          ),
                        },
                      )}
                    </Typography>
                    {(() => {
                      const preview = item.linkPreview;
                      if (!preview) return null;
                      const rate = formatCrossCurrencyRate(
                        preview.rate,
                        preview.incomeCurrency,
                        preview.targetCurrency,
                        preview.rateDate,
                      );
                      return rate ? (
                        <Typography variant="caption" color="textSecondary">
                          {translate(
                            "transactionStepFlow.flow.receiptCrossCurrencyRate",
                            {
                              date: rate.date,
                              base: rate.base,
                              rate: rate.value,
                              quote: rate.quote,
                            },
                          )}
                        </Typography>
                      ) : null;
                    })()}
                  </>
                ) : (
                  <Typography variant="caption" color="textSecondary">
                    {offsetAmount > 0
                      ? translate("transactionStepFlow.flow.receiptOffset", {
                          amount: formatStepCurrencyAmount(
                            String(offsetAmount),
                            currency,
                          ),
                        })
                      : translate("transactionStepFlow.flow.receiptSettled")}
                  </Typography>
                ))}
              {item.category?.type === "expense" &&
                item.crossCurrencyOffsets?.map((offset, i) => (
                  <Typography variant="caption" color="textSecondary" key={i}>
                    {translate(
                      "transactionStepFlow.flow.receiptCrossCurrencyExpense",
                      {
                        kind: offset.kind,
                        incomeAmount: formatStepCurrencyAmount(
                          offset.incomeAmount,
                          offset.incomeCurrency,
                        ),
                        targetAmount: formatStepCurrencyAmount(
                          offset.convertedAmount,
                          offset.targetCurrency,
                        ),
                      },
                    )}
                  </Typography>
                ))}
              {invalid && excessDecimals && (
                <Typography variant="caption" sx={{ color: "error.main" }}>
                  {translate("transactionStepFlow.flow.excessDecimalsHint")}
                </Typography>
              )}
            </>
          )
        }
        sublineEnd={
          surplusAmount > 0 && (
            <TransactionBusinessBadge
              currency={currency}
              status={{
                incomeLinkRole: null,
                offsetComposition: {
                  refundAmount: "0",
                  reimbursementAmount: "0",
                },
                settlementStatus: null,
                surplusAmount: String(surplusAmount),
              }}
            />
          )
        }
        amount={amountNode}
        {...(!readOnly && {
          editLabel: translate("transactionStepFlow.flow.editItem", {
            index: String(index + 1),
          }),
          onEdit: () => form.openItemSheet(item.id),
          removeLabel: translate("transactionStepFlow.flow.removeItem", {
            index: String(index + 1),
          }),
          onRemove: () => form.removeItem(item.id),
        })}
        footer={
          showManualSettlementSwitch && (
            <FormControlLabel
              label={
                <Typography variant="caption" color="textSecondary">
                  {translate("transactionStepFlow.offsetEntry.manualSettle")}
                </Typography>
              }
              labelPlacement="start"
              control={
                <Switch
                  size="small"
                  checked={item.manuallySettled === true}
                  onChange={(_, checked) =>
                    form.setManuallySettled(item.id, checked)
                  }
                />
              }
              sx={manualSettlementSwitchSx}
            />
          )
        }
      />
    );
  }

  return (
    <>
      {!readOnly && photoEntryStatus === "failed" && (
        <Alert severity="warning" sx={photoFailedSx}>
          {translate("transactionStepFlow.flow.photoUnrecognized")}
        </Alert>
      )}
      {!readOnly && showAutomaticNotice && (
        <Typography variant="caption" sx={automaticNoticeSx}>
          {translate("transactionStepFlow.flow.automaticNotice")}
        </Typography>
      )}
      {normalGroups.map(renderGroup)}
      {uncategorized.map(renderItem)}
      {showSystemDivider && <Box role="separator" sx={systemDividerSx} />}
      {systemGroups.map(renderGroup)}
      {!readOnly &&
        (photoEntryStatus === "recognizing" ? (
          <ReceiptLoadingRow
            label={translate("transactionStepFlow.flow.photoRecognizing")}
          />
        ) : itemsLoading ? (
          <ReceiptLoadingRow
            label={translate("transactionStepFlow.flow.loadingItems")}
          />
        ) : (
          <ReceiptAddButton
            label={translate("transactionStepFlow.flow.addItem")}
            onClick={form.openSheet}
            disabled={!canAddItem}
          />
        ))}
    </>
  );
}

/*
 * 样式 ④ 的留白（#1022），全部按上下文字边缘之间的可见空隙计算：
 *   A 同组明细之间 20px、B 组标题到本组首条 20px、C 组与组之间 30px、D 提示到首个组标题 16px。
 * 分组明细行盒 32px（compact），文字上下各已占约 9px；组标题行盒上下约 2px；
 * 下面的数值是扣除这些已占空间后的补足量。未选分类的明细保留 40px 行盒（上方约 13px），
 * 所以组后接未选分类时只需补 8px 就是 C。
 */
const itemNoteSx = { overflowWrap: "anywhere" };
const photoFailedSx = { mb: 1 };
const manualSettlementSwitchSx = {
  m: 0,
  width: "100%",
  px: 1.5,
  py: 0.25,
  borderRadius: `${designTokens.radius.item}px`,
  bgcolor: "action.hover",
  justifyContent: "space-between",
  "& .MuiFormControlLabel-label": { flex: 1 },
};

const automaticNoticeSx = {
  color: "text.secondary",
  display: "block",
  py: 0.5,
  "& + [role='group']": { mt: 1.125 }, // D
};

const groupSx = {
  display: "flex",
  flexDirection: "column",
  gap: 0.125, // A
  "& + [role='group']": { mt: 2.375 }, // C
  "& + :not([role='group'])": { mt: 1 }, // C（接未选分类）
};

const groupHeaderSx = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 1,
  color: transactionAccentColor,
  mb: 0.875, // B
};

const systemDividerSx = {
  borderTop: "1px dashed",
  borderColor: "divider",
  my: 2,
};

const subtotalSx = {
  flexShrink: 0,
  whiteSpace: "nowrap",
  fontWeight: 700,
  fontVariantNumeric: "tabular-nums",
};
