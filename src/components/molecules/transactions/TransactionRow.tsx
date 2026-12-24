"use client";

import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Fragment, useSyncExternalStore, type ReactNode } from "react";

import { AccountTypeIcon } from "atoms/accounts/AccountTypeIcon/AccountTypeIcon";
import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { TransactionBusinessBadge } from "atoms/TransactionBusinessBadge/TransactionBusinessBadge";
import { TransactionOriginalAmount } from "atoms/transactions/TransactionOriginalAmount";
import { TransactionSharedPaymentNote } from "atoms/transactions/TransactionSharedPaymentNote";
import { balanceAdjustmentText } from "config/balanceAdjustmentText";
import { transferReceiptMessages } from "config/transactionStepFlowMessages";
import { serverFallbackTimeZone } from "config/dateTime";
import {
  noMerchantLabel,
  type TransactionBusinessStatus,
} from "internal/transaction";
import { themeColorTokens } from "theme/themeColorTokens";
import {
  transactionCategorySummaryMessages,
  transactionSharedPaymentMessages,
} from "utils/transactionMessages";
import { getAmountDecimalPlaces } from "utils/transactionAmountInput";
import type {
  CategorySummaryItem,
  TransactionCategoryType,
  TransactionRowItem,
} from "types/transactions";
import {
  formatTransactionRowAmount,
  formatTransactionTime,
  formatUnsignedCurrencyAmount,
} from "utils/transactions";
import { getKuraItemIconSrc, KuraItemLabel } from "atoms/icons";
import { TransactionUploadStatusMark } from "molecules/transactions/TransactionUploadStatusMark";

export type TransactionRowProps = {
  item: TransactionRowItem;
  photoAction?: ReactNode;
  linkLabelIds?: { amount: string; merchant: string };
  receiptCard?: boolean;
  showAccount?: boolean;
  showTime?: boolean;
};

const textColor = "var(--user-theme-tx-name)";
const mutedText = "var(--user-theme-tx-meta)";
const expenseColor = "var(--user-theme-negative-amount)";
const incomeColor = "var(--user-theme-income-amount)";
const themeDotColor = "var(--user-theme-tx-accent)";

export function TransactionRow({
  item,
  photoAction,
  linkLabelIds,
  receiptCard = false,
  showAccount = false,
  showTime = false,
}: TransactionRowProps) {
  const isAdjustment = item.type === "balance_adjustment";
  const isTransfer = item.type === "transfer";
  const isAccountMovement = isTransfer || isAdjustment;
  const avatarSize = receiptCard ? 44 : 38;
  const merchantName = isAdjustment
    ? balanceAdjustmentText.title
    : isTransfer
      ? "账户周转"
      : // 商家名为空即没有商家的记录（#1143）。
        (item.merchant_name ?? noMerchantLabel);
  const amountColor = isAdjustment
    ? Number(item.amount) > 0
      ? incomeColor
      : expenseColor
    : isTransfer
      ? textColor
      : item.type === "income"
        ? incomeColor
        : expenseColor;
  const businessStatuses = isTransfer
    ? []
    : getBusinessStatuses(item.categoryItems, item.account_currency);
  const timeZone = useSyncExternalStore(
    subscribeToTimeZone,
    getBrowserTimeZone,
    getServerTimeZone,
  );
  const time = formatTransactionTime(item.transaction_at, { timeZone });
  const signedAmount = formatRowAmount(item);
  const sharedPaymentLabel = getSharedPaymentLabel(item);
  const feeLabel =
    isTransfer && item.transferFeeAmount
      ? transferReceiptMessages.listFee(
          formatUnsignedCurrencyAmount(
            item.transferFeeAmount,
            item.account_currency,
          ),
        )
      : null;
  const transferAmountLabel =
    isTransfer &&
    item.transferTargetAmount &&
    item.transferTargetCurrency &&
    item.transferTargetCurrency !== item.account_currency
      ? `${signedAmount} → ${formatUnsignedCurrencyAmount(
          item.transferTargetAmount,
          item.transferTargetCurrency,
        )} ${item.transferTargetCurrency}`
      : signedAmount;
  const categorySummary = getTransactionCategorySummary(item);
  const hasDetailRow = Boolean(
    categorySummary || item.note || businessStatuses.length > 0,
  );
  const adjustmentNode =
    item.originalAmount !== undefined ? (
      <TransactionOriginalAmount
        amount={formatTransactionRowAmount(
          item.originalType ?? item.type,
          item.originalAmount,
          item.account_currency,
        )}
      />
    ) : null;

  const metaSegments = [
    showAccount || isAdjustment
      ? {
          color: getMemberColor(item.account_color),
          fontWeight: item.account_color ? 700 : undefined,
          icon: item.account_type ?? undefined,
          key: "account",
          kind: "text" as const,
          label: item.account_name,
        }
      : null,
    showTime || isAdjustment
      ? {
          color: mutedText,
          key: "time",
          kind: "text" as const,
          label: time,
        }
      : null,
    photoAction
      ? { key: "photo", kind: "action" as const, node: photoAction }
      : null,
    item.uploadStatus
      ? {
          key: "upload",
          kind: "action" as const,
          node: <TransactionUploadStatusMark status={item.uploadStatus} />,
        }
      : null,
  ].filter(
    (segment): segment is NonNullable<typeof segment> => segment !== null,
  );

  return (
    <Stack
      spacing={receiptCard ? 1 : 0.8}
      sx={{
        px: 1.4,
        pt: 1.45,
        pb: hasDetailRow ? 0.8 : 1.45,
      }}
    >
      <Stack direction="row" spacing={1.2} sx={{ alignItems: "flex-start" }}>
        {isAccountMovement ? (
          <Avatar
            variant="rounded"
            sx={{
              bgcolor: "var(--user-theme-transfer-bg)",
              borderRadius: "24%",
              color: themeDotColor,
              flexShrink: 0,
              height: avatarSize,
              width: avatarSize,
            }}
          >
            <Box
              alt=""
              aria-hidden
              component="img"
              data-testid="transaction-row-movement-icon"
              src={getKuraItemIconSrc(
                isAdjustment ? "balance-adjustment" : "transfer",
              )}
              sx={{ height: "80%", objectFit: "contain", width: "80%" }}
            />
          </Avatar>
        ) : (
          <EntityAvatar
            kind="merchant"
            iconUrl={item.merchant_icon_url}
            name={item.merchant_name ?? "?"}
            size={avatarSize}
            toneKey={item.merchant_id ?? merchantName}
          />
        )}

        <Stack spacing={0.55} sx={{ flex: 1, minWidth: 0 }}>
          <Stack
            direction="row"
            spacing={1}
            sx={{
              alignItems: "baseline",
              justifyContent: "space-between",
              minWidth: 0,
            }}
          >
            <Typography
              id={linkLabelIds?.merchant}
              noWrap
              sx={{
                color: textColor,
                flex: 1,
                fontSize: 15,
                fontWeight: 900,
                lineHeight: 1.15,
                minWidth: 0,
              }}
            >
              {merchantName}
            </Typography>

            <Typography
              id={linkLabelIds?.amount}
              sx={{
                color: amountColor,
                flexShrink: 0,
                fontSize: receiptCard ? 18 : 15,
                fontWeight: 900,
                lineHeight: 1.15,
                whiteSpace: "nowrap",
              }}
            >
              {transferAmountLabel}
            </Typography>
          </Stack>

          {sharedPaymentLabel ? (
            <TransactionSharedPaymentNote label={sharedPaymentLabel} />
          ) : null}
          {metaSegments.length > 0 || adjustmentNode || isTransfer ? (
            <Stack
              direction="row"
              spacing={1}
              sx={{
                alignItems: "center",
                minHeight: isTransfer ? 17 : undefined,
                minWidth: 0,
              }}
            >
              <Stack
                direction="row"
                sx={{
                  alignItems: "center",
                  flex: 1,
                  minWidth: 0,
                  overflow: "hidden",
                }}
              >
                {metaSegments.map((segment, index) => (
                  <Fragment key={segment.key}>
                    {index > 0 && segment.kind === "text" && <RowSeparator />}
                    {segment.kind === "action" ? (
                      segment.node
                    ) : (
                      <>
                        {segment.icon ? (
                          <Box
                            component="span"
                            sx={{ flexShrink: 0, fontSize: 11, mr: 0.5 }}
                          >
                            <AccountTypeIcon
                              fontSize="inherit"
                              type={segment.icon}
                            />
                          </Box>
                        ) : null}
                        <Typography
                          noWrap
                          sx={{
                            color: segment.color,
                            fontSize: 11,
                            fontWeight: segment.fontWeight,
                          }}
                        >
                          {segment.label}
                        </Typography>
                      </>
                    )}
                  </Fragment>
                ))}
              </Stack>
              {feeLabel ? (
                <Typography
                  noWrap
                  sx={{
                    color: mutedText,
                    flexShrink: 0,
                    fontSize: 11,
                    fontWeight: 400,
                    lineHeight: 1.5,
                    ml: "auto",
                    textAlign: "right",
                  }}
                >
                  {feeLabel}
                </Typography>
              ) : null}
              {adjustmentNode ? (
                <Box sx={{ display: "flex", flexShrink: 0 }}>
                  {adjustmentNode}
                </Box>
              ) : null}
            </Stack>
          ) : null}
        </Stack>
      </Stack>

      {hasDetailRow ? (
        <Stack
          direction="row"
          sx={{
            alignItems: "center",
            gap: 0.5,
            minHeight: 20,
            minWidth: 0,
          }}
        >
          {categorySummary || item.note ? (
            <Stack
              direction="row"
              sx={{
                alignItems: "center",
                flex: 1,
                minWidth: 0,
                overflow: "hidden",
              }}
            >
              {categorySummary ? (
                <Typography
                  noWrap
                  sx={{
                    color: mutedText,
                    flexShrink: 0,
                    fontSize: 11,
                    fontWeight: 700,
                    maxWidth: "100%",
                  }}
                >
                  {categorySummary.categories.map((category, index) => (
                    <Fragment key={`${category.id ?? ""}-${index}`}>
                      {index > 0
                        ? transactionCategorySummaryMessages.separator
                        : null}
                      <KuraItemLabel icon={category.categoryIconName}>
                        {category.categoryName}
                      </KuraItemLabel>
                    </Fragment>
                  ))}
                  {categorySummary.hasMore
                    ? transactionCategorySummaryMessages.more
                    : null}
                </Typography>
              ) : null}
              {categorySummary && item.note ? <RowSeparator /> : null}
              {item.note ? (
                <Typography
                  noWrap
                  sx={{
                    color: mutedText,
                    flex: 1,
                    fontSize: 11,
                    minWidth: 0,
                  }}
                >
                  {item.note}
                </Typography>
              ) : null}
            </Stack>
          ) : null}
          {businessStatuses.length > 0 ? (
            <Stack
              direction="row"
              spacing={0.5}
              useFlexGap
              sx={{
                flexShrink: 0,
                flexWrap: "nowrap",
                ml: "auto",
                "& > .MuiStack-root": { flexWrap: "nowrap" },
              }}
            >
              {businessStatuses.map(({ key, status }) => (
                <TransactionBusinessBadge
                  currency={item.account_currency}
                  key={key}
                  status={status}
                  sx={businessBadgeSx}
                />
              ))}
            </Stack>
          ) : null}
        </Stack>
      ) : null}
    </Stack>
  );
}

function RowSeparator() {
  return (
    <Typography
      sx={{
        color: mutedText,
        flexShrink: 0,
        fontSize: 11,
        mx: 0.6,
      }}
    >
      {"|"}
    </Typography>
  );
}

function getBusinessStatuses(
  categoryItems: CategorySummaryItem[],
  currency?: string,
): { key: string; status: TransactionBusinessStatus }[] {
  let settlementStatus: TransactionBusinessStatus["settlementStatus"] = null;
  let refundAmount = 0;
  let reimbursementAmount = 0;
  let completedRefundAmount = 0;
  let completedReimbursementAmount = 0;
  let surplusAmount = 0;
  const incomeLinkRoles = new Set<
    NonNullable<TransactionBusinessStatus["incomeLinkRole"]>
  >();

  for (const category of categoryItems) {
    const status = category.businessStatus;
    if (!status) continue;
    if (status.settlementStatus === "pendingReimbursement") {
      settlementStatus = "pendingReimbursement";
    } else if (
      (status.settlementStatus === "reimbursed" ||
        status.settlementStatus === "reimbursementSurplus") &&
      settlementStatus === null
    ) {
      settlementStatus = "reimbursed";
    }

    if (
      status.settlementStatus === "reimbursed" ||
      status.settlementStatus === "reimbursementSurplus"
    ) {
      completedRefundAmount += Number(status.offsetComposition.refundAmount);
      completedReimbursementAmount += Number(
        status.offsetComposition.reimbursementAmount,
      );
    } else {
      refundAmount += Number(status.offsetComposition.refundAmount);
      reimbursementAmount += Number(
        status.offsetComposition.reimbursementAmount,
      );
    }
    if (status.incomeLinkRole) {
      incomeLinkRoles.add(status.incomeLinkRole);
      surplusAmount += Number(status.surplusAmount ?? "0");
    }
  }

  // 已结清明细只贡献完成标签，不把它们的核销额混入未结清明细。
  const statuses: { key: string; status: TransactionBusinessStatus }[] = [];
  if (settlementStatus === "reimbursed") {
    statuses.push({
      key: "completed-settlement",
      status: {
        incomeLinkRole: null,
        offsetComposition: {
          refundAmount: normalizeAggregatedAmount(
            completedRefundAmount,
            currency,
          ),
          reimbursementAmount: normalizeAggregatedAmount(
            completedReimbursementAmount,
            currency,
          ),
        },
        settlementStatus,
      },
    });
  }
  if (
    settlementStatus === "pendingReimbursement" ||
    refundAmount > 0 ||
    reimbursementAmount > 0
  ) {
    statuses.push({
      key: "settlement-and-offsets",
      status: {
        incomeLinkRole: null,
        offsetComposition: {
          refundAmount: normalizeAggregatedAmount(refundAmount, currency),
          reimbursementAmount: normalizeAggregatedAmount(
            reimbursementAmount,
            currency,
          ),
        },
        settlementStatus:
          settlementStatus === "pendingReimbursement" ? settlementStatus : null,
      },
    });
  }
  for (const incomeLinkRole of ["refund", "reimbursement"] as const) {
    if (!incomeLinkRoles.has(incomeLinkRole)) continue;
    statuses.push({
      key: `${incomeLinkRole}-income`,
      status: {
        incomeLinkRole,
        offsetComposition: { refundAmount: "0", reimbursementAmount: "0" },
        settlementStatus: null,
        surplusAmount: statuses.some(
          ({ status }) => Number(status.surplusAmount) > 0,
        )
          ? undefined
          : normalizeAggregatedAmount(surplusAmount, currency),
      },
    });
  }
  return statuses;
}

function normalizeAggregatedAmount(amount: number, currency?: string) {
  return Number.isFinite(amount) && amount > 0
    ? String(Number(amount.toFixed(getAmountDecimalPlaces(currency))))
    : "0";
}

// 共同支付行夹在当前金额和原金额之间，只显示整笔金额（#909 追加 2）。
function getSharedPaymentLabel(item: TransactionRowItem) {
  if (item.record_total_amount === undefined) return null;

  return transactionSharedPaymentMessages.recordTotal(
    formatUnsignedCurrencyAmount(
      item.record_total_amount,
      item.account_currency,
    ),
  );
}

function formatRowAmount(item: TransactionRowItem) {
  return formatTransactionRowAmount(
    item.type,
    item.amount,
    item.account_currency,
  );
}

/** 列表行的分类摘要：最多 3 个分类（超过时按金额取同方向的前 3 个并加「等」）。 */
function getTransactionCategorySummary(
  item: TransactionRowItem,
): { categories: CategorySummaryItem[]; hasMore: boolean } | null {
  if (
    item.type === "transfer" ||
    item.categoryItems.every((category) => !category.categoryName)
  ) {
    return null;
  }

  if (item.categoryItems.length <= 3) {
    return { categories: item.categoryItems, hasMore: false };
  }

  const targetTone = getCategoryTargetTone(item);
  const topCategories = item.categoryItems
    .filter(
      (category) =>
        getCategoryTone(category.categoryType, item.type) === targetTone,
    )
    .sort(compareCategoryAmountDesc)
    .slice(0, 3);

  if (topCategories.length === 0) return null;

  return { categories: topCategories, hasMore: true };
}

function getCategoryTargetTone(item: TransactionRowItem): "income" | "expense" {
  return item.type === "income" ? "income" : "expense";
}

function getCategoryTone(
  categoryType: TransactionCategoryType | undefined,
  fallbackType: TransactionRowItem["type"],
): "income" | "expense" {
  const normalizedType = categoryType ?? fallbackType;

  if (normalizedType === "income") {
    return "income";
  }

  return "expense";
}

function compareCategoryAmountDesc(
  categoryA: CategorySummaryItem,
  categoryB: CategorySummaryItem,
) {
  const amountA = Number(categoryA.amount);
  const amountB = Number(categoryB.amount);

  if (!Number.isFinite(amountA) && !Number.isFinite(amountB)) return 0;
  if (!Number.isFinite(amountA)) return 1;
  if (!Number.isFinite(amountB)) return -1;

  return amountB - amountA;
}

function getMemberColor(colorKey: TransactionRowItem["account_color"]) {
  return colorKey ? themeColorTokens[colorKey].accountText : mutedText;
}

function subscribeToTimeZone() {
  return () => {};
}

function getBrowserTimeZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

function getServerTimeZone() {
  return serverFallbackTimeZone;
}

const businessBadgeSx = {
  fontSize: "0.625rem",
  height: 20,
  "& .MuiChip-label": { px: 0.75 },
};
