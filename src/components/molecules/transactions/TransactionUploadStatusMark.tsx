import ErrorRoundedIcon from "@mui/icons-material/ErrorRounded";
import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";

import { transactionSaveQueueMessages } from "config/transactionSaveQueueMessages";
import type { TransactionUploadStatus } from "types/transactions";

/** 列表行时间后面的上传状态（#1270）：上传中转圈，失败红色「未上传」。 */
export function TransactionUploadStatusMark({
  status,
}: {
  status: TransactionUploadStatus;
}) {
  const failed = status === "failed";
  return (
    <Stack
      component="span"
      direction="row"
      spacing={0.4}
      sx={{
        alignItems: "center",
        color: failed ? "error.main" : "text.secondary",
        fontSize: 12,
        fontWeight: 700,
        ml: 1,
      }}
    >
      {failed ? (
        <ErrorRoundedIcon sx={{ fontSize: 14 }} />
      ) : (
        <CircularProgress size={11} sx={{ color: "inherit" }} thickness={6} />
      )}
      <span>
        {failed
          ? transactionSaveQueueMessages.failedMark
          : transactionSaveQueueMessages.uploadingMark}
      </span>
    </Stack>
  );
}
