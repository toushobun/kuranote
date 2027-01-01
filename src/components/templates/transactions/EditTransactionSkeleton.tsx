import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";

import { LoadingInert } from "atoms/ui/LoadingInert/LoadingInert";
import { translate } from "i18n/translate";
import { ReceiptSubmitButton } from "organisms/transactions/ReceiptParts/ReceiptSubmitButton";
import {
  receiptPaperSx,
  receiptShadowSx,
} from "organisms/transactions/TransactionConfirmStep/receiptPaperStyles";

import { EditTransactionDeleteButton } from "./EditTransactionShell";
import { NewTransactionVisualFrame } from "./NewTransactionVisualFrame";
import { TransactionPageTopBar } from "./TransactionPageTopBar";

const itemRowSkeletonCount = 2;

/**
 * 编辑记账页的加载骨架（#962）：与预填的小票一致——顶栏 + 小票（商家、时间、明细、合计、支付、备注）
 * + 保存与删除按钮。顶栏与按钮直接显示（返回可以点，保存 / 删除读取完成前不能点），只有小票内容画成骨架。
 * 新增记账使用 TransactionStepFlowSkeleton（#943）。
 */
export function EditTransactionSkeleton() {
  return (
    <NewTransactionVisualFrame>
      <Box
        role="status"
        aria-label={translate(
          "transactionUi.EditTransactionSkeleton.loading",
        )}
        aria-busy="true"
      >
        <TransactionPageTopBar
          title={translate("transactionStepFlow.flow.editTitle")}
        />
        <Stack spacing={2}>
          <Box sx={receiptShadowSx}>
            <Box sx={receiptPaperSx}>
              <Stack spacing={0.5} sx={{ alignItems: "center", pb: 1.5 }}>
                <Skeleton variant="circular" width={48} height={48} />
                <Skeleton width={120} sx={{ fontSize: "1rem" }} />
                <Skeleton width={96} sx={{ fontSize: "0.875rem" }} />
              </Stack>
              <Stack spacing={1} sx={sectionSx}>
                {Array.from({ length: itemRowSkeletonCount }).map(
                  (_, index) => (
                    <ReceiptRowSkeleton key={index} />
                  ),
                )}
              </Stack>
              <Stack direction="row" sx={[sectionSx, rowSx, { py: 1.5 }]}>
                <Skeleton width={40} />
                <Skeleton width={96} sx={{ fontSize: "1.5rem" }} />
              </Stack>
              <Box sx={sectionSx}>
                <Skeleton width={32} sx={{ fontSize: "0.75rem" }} />
                <ReceiptRowSkeleton />
              </Box>
              <Box sx={sectionSx}>
                <Skeleton width={32} sx={{ fontSize: "0.75rem" }} />
                <Skeleton width="60%" sx={{ fontSize: "0.875rem" }} />
              </Box>
            </Box>
          </Box>
          <LoadingInert>
            <ReceiptSubmitButton
              edit
              label={translate("transactionStepFlow.flow.saveEdit")}
            />
          </LoadingInert>
        </Stack>
        <LoadingInert>
          <EditTransactionDeleteButton />
        </LoadingInert>
      </Box>
    </NewTransactionVisualFrame>
  );
}

function ReceiptRowSkeleton() {
  return (
    <Stack direction="row" spacing={1.5} sx={rowSx}>
      <Skeleton variant="circular" width={24} height={24} />
      <Skeleton sx={{ flex: 1, fontSize: "0.875rem" }} />
      <Skeleton width={64} sx={{ fontSize: "0.875rem" }} />
    </Stack>
  );
}

const sectionSx = {
  borderTop: "1px dashed",
  borderColor: "divider",
  py: 1,
};

const rowSx = {
  alignItems: "center",
  justifyContent: "space-between",
};
