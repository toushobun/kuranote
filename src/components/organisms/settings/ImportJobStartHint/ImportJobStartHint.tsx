import Typography from "@mui/material/Typography";

import { translate } from "i18n/translate";
import type { ImportJobStartPhase } from "templates/settings/useImportJobStart";

/** 「开始导入」按钮下方：压缩照片与上传这一步还需要停留在页面上（#1242）。 */
export function ImportJobStartHint({
  phase,
}: {
  phase: ImportJobStartPhase | null;
}) {
  if (!phase) return null;
  return (
    <Typography
      color="textSecondary"
      sx={{ textAlign: "center" }}
      variant="body2"
    >
      {phase.kind === "photos"
        ? translate(
            "dataImportExport.dataImportExecution.photoPrepareProgress",
            { done: String(phase.done), total: String(phase.total) },
          )
        : translate("dataImportExport.dataImportExecution.uploadingHint")}
    </Typography>
  );
}
