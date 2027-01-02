"use client";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import ButtonBase from "@mui/material/ButtonBase";
import Checkbox from "@mui/material/Checkbox";
import Radio from "@mui/material/Radio";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { alpha, type Theme } from "@mui/material/styles";
import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { designTokens } from "theme/theme";
import { translate } from "i18n/translate";
import {
  isLinkCandidateSettled,
  getNoMerchantLabel,
} from "internal/transaction";
import type { TransactionRefundCandidate } from "types/transactions";
import { getCurrencySymbol } from "utils/currency";
import {
  formatNumber,
  formatUnsignedCurrencyAmount,
  formatTransactionMonthDay,
} from "utils/transactions";
import { KuraItemLabel } from "atoms/icons";

export function TransactionLinkCandidateCards({
  candidates,
  onSelect,
  resolveLinkCandidate,
  selectedId = null,
  lockedAmounts,
  selectionKind = "refund",
  showMerchantName = true,
  selectedIds,
}: {
  candidates: TransactionRefundCandidate[];
  onSelect: (item: TransactionRefundCandidate) => void;
  resolveLinkCandidate?: (
    candidate: TransactionRefundCandidate,
  ) => TransactionRefundCandidate;
  selectedId?: string | null;
  lockedAmounts?: ReadonlyMap<string, string>;
  selectionKind?: "refund" | "reimbursement";
  showMerchantName?: boolean;
  /** 传入时为多选（勾选框），否则按 selectedId 单选（#1591）。 */
  selectedIds?: ReadonlySet<string>;
}) {
  return (
    <Stack spacing={1}>
      {candidates.map((originalCandidate) => {
        const candidate =
          resolveLinkCandidate?.(originalCandidate) ?? originalCandidate;
        const refunded = Number(candidate.refundedAmount);
        const reimbursed = Number(candidate.reimbursementAmount ?? "0");
        const settled = isLinkCandidateSettled(candidate);
        const lockedAmount = lockedAmounts?.get(candidate.id);
        const locked = lockedAmount !== undefined;
        const selected = selectedIds
          ? selectedIds.has(candidate.id)
          : selectedId === candidate.id;
        const formattedRefundedAmount = formatNumber(
          candidate.refundedAmount,
          candidate.accountCurrency,
        );
        const formattedReimbursedAmount = formatNumber(
          candidate.reimbursementAmount ?? "0",
          candidate.accountCurrency,
        );
        const currencySymbol = getCurrencySymbol(candidate.accountCurrency);
        const subtitle = [
          ...(showMerchantName
            ? [candidate.merchantName || getNoMerchantLabel()]
            : []),
          formatTransactionMonthDay(candidate.transactionAt),
          candidate.accountName,
        ]
          .filter(Boolean)
          .join(" · ");
        return (
          <ButtonBase
            aria-label={translate(
              "transactionStepFlow.transactionLinkCandidate.selectCandidate",
              { kind: selectionKind, name: candidate.categoryName },
            )}
            aria-pressed={selected || locked}
            disabled={locked}
            key={candidate.id}
            onClick={() => onSelect(originalCandidate)}
            sx={{
              ...refundCandidateSx,
              border: 1,
              borderColor: selected ? "primary.main" : "divider",
              bgcolor: selected
                ? (theme: Theme) => alpha(theme.palette.primary.main, 0.08)
                : "background.paper",
            }}
          >
            <EntityAvatar
              kind="merchant"
              name={candidate.merchantName ?? "?"}
              size={40}
              toneKey={candidate.merchantName ?? candidate.id}
              iconUrl={candidate.merchantIconUrl}
            />
            <Stack sx={{ flex: 1, minWidth: 0, textAlign: "left" }}>
              <Typography sx={{ fontWeight: 700 }} variant="body2" noWrap>
                <KuraItemLabel icon={candidate.categoryIconName}>
                  {candidate.categoryName}
                </KuraItemLabel>
              </Typography>
              <Typography
                color="textSecondary"
                variant="caption"
                noWrap
                title={subtitle}
              >
                {subtitle}
              </Typography>
              {candidate.note?.trim() ? (
                <Typography
                  color="textSecondary"
                  variant="caption"
                  noWrap
                  title={candidate.note}
                  sx={{ display: "block" }}
                >
                  {candidate.note}
                </Typography>
              ) : null}
              {locked ? (
                <Typography color="textSecondary" variant="caption">
                  {translate(
                    "transactionStepFlow.transactionLinkCandidate.onReceipt",
                    {
                      amount: formatUnsignedCurrencyAmount(
                        lockedAmount,
                        candidate.accountCurrency,
                      ),
                    },
                  )}
                </Typography>
              ) : null}
            </Stack>
            <Stack sx={{ alignItems: "flex-end", flexShrink: 0 }}>
              <Typography
                variant="body2"
                sx={{
                  fontWeight: 700,
                  color: settled ? "text.disabled" : "text.primary",
                }}
              >
                {currencySymbol}
                {formatNumber(candidate.amount, candidate.accountCurrency)}{" "}
                {candidate.accountCurrency}
              </Typography>
              {settled ? (
                <Typography variant="caption" sx={settledCandidateBadgeSx}>
                  {translate(
                    "transactionStepFlow.transactionLinkCandidate.settledLabel",
                  )}
                </Typography>
              ) : (
                <>
                  {refunded > 0 ? (
                    <Typography variant="caption" sx={partialCandidateBadgeSx}>
                      {translate(
                        "transactionStepFlow.transactionLinkCandidate.offsetLabel",
                        {
                          kind: "refund",
                          amount: `${currencySymbol}${formattedRefundedAmount}`,
                        },
                      )}
                    </Typography>
                  ) : null}
                  {reimbursed > 0 ? (
                    <Typography variant="caption" sx={partialCandidateBadgeSx}>
                      {translate(
                        "transactionStepFlow.transactionLinkCandidate.offsetLabel",
                        {
                          kind: "reimbursement",
                          amount: `${currencySymbol}${formattedReimbursedAmount}`,
                        },
                      )}
                    </Typography>
                  ) : null}
                </>
              )}
            </Stack>
            {selectedIds ? (
              <Checkbox
                checked={selected || locked}
                disabled={locked}
                tabIndex={-1}
                sx={{ p: 0, pointerEvents: "none" }}
              />
            ) : (
              <Radio
                checked={selected || locked}
                checkedIcon={
                  locked ? undefined : (
                    <CheckRoundedIcon
                      sx={{
                        bgcolor: "primary.main",
                        color: "primary.contrastText",
                        borderRadius: "50%",
                        p: 0.25,
                      }}
                    />
                  )
                }
                disabled={locked}
                tabIndex={-1}
                sx={{ p: 0, pointerEvents: "none" }}
              />
            )}
          </ButtonBase>
        );
      })}
    </Stack>
  );
}
const refundCandidateSx = {
  alignItems: "center",
  display: "flex",
  borderRadius: `${designTokens.radius.item}px`,
  gap: 1.25,
  justifyContent: "space-between",
  minHeight: 64,
  px: 1.25,
  py: 1.5,
  width: "100%",
  "&.Mui-disabled": {
    opacity: (theme: Theme) => theme.palette.action.disabledOpacity,
  },
};

const partialCandidateBadgeSx = {
  bgcolor: "var(--user-theme-business-pending-bg)",
  color: "var(--user-theme-business-pending-text)",
  borderRadius: `${designTokens.radius.full}px`,
  fontWeight: 700,
  mt: 0.5,
  px: 0.75,
  py: 0.125,
};
const settledCandidateBadgeSx = {
  ...partialCandidateBadgeSx,
  bgcolor: "var(--user-theme-business-completed-bg)",
  color: "var(--user-theme-business-completed-text)",
};
