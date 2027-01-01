import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import type { SxProps, Theme } from "@mui/material/styles";

import { TransactionBusinessBadge } from "atoms/TransactionBusinessBadge/TransactionBusinessBadge";
import { transactionSpecialStatuses } from "internal/transaction";
import { translate } from "i18n/translate";

// 退款不是 transaction_item.special_status 里的一个状态（它通过金额关联表
// transaction_item_refund_link 表达，明细上展示的是"已退款 ¥X"这种带金额的
// 标注，不是固定徽标），所以这两项只在这里作为功能说明用的预览 Chip，不接入
// TransactionBusinessBadge 那套真实状态徽标体系，避免误导成额外可以手动选择的状态。
const refundPreviewChips = [
  {
    backgroundColor: "var(--user-theme-business-refund-bg)",
    color: "var(--user-theme-business-refund-text)",
    get label() {
      return translate("ledgerUi.LedgerSpecialStatusBadges.pendingRefund");
    },
  },
  {
    backgroundColor: "var(--user-theme-business-completed-bg)",
    color: "var(--user-theme-business-completed-text)",
    get label() {
      return translate("ledgerUi.LedgerSpecialStatusBadges.refunded");
    },
  },
] as const;

/** 开启明细特殊状态后可用的状态标签预览（账本设置页与创建账本向导共用）。 */
export function LedgerSpecialStatusBadges({ sx }: { sx?: SxProps<Theme> }) {
  return (
    <Stack
      direction="row"
      sx={[badgeListSx, ...(Array.isArray(sx) ? sx : [sx])]}
    >
      {transactionSpecialStatuses
        .filter((status) => status !== "reimbursementSurplus")
        .map((status) => (
          <TransactionBusinessBadge
            key={status}
            status={{
              incomeLinkRole: null,
              offsetComposition: {
                refundAmount: "0",
                reimbursementAmount: "0",
              },
              settlementStatus: status,
            }}
          />
        ))}
      {refundPreviewChips.map((chip) => (
        <Chip
          key={chip.label}
          label={chip.label}
          size="small"
          sx={{
            backgroundColor: chip.backgroundColor,
            color: chip.color,
            fontWeight: 800,
          }}
        />
      ))}
    </Stack>
  );
}

const badgeListSx = { flexWrap: "wrap", gap: 0.75 } as const;
