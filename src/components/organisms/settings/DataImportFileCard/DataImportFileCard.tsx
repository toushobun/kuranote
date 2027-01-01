"use client";

import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ChangeEvent } from "react";

import { translate } from "i18n/translate";
import { SectionCard } from "molecules/ui/SectionCard";

type DataImportFileCardProps = {
  /** 未选文件时显示的说明。 */
  description: string;
  disabled: boolean;
  error?: string;
  fileName: string | null;
  isChecking: boolean;
  /** 加载画面里只显示、不能选，可以不传。 */
  onFileChange?: (event: ChangeEvent<HTMLInputElement>) => void;
};

/** 导入页的选文件卡：选文件前显示说明与按钮，选完显示文件名行与「重新选择」。 */
export function DataImportFileCard({
  description,
  disabled,
  error,
  fileName,
  isChecking,
  onFileChange,
}: DataImportFileCardProps) {
  return (
    <SectionCard>
      <Stack spacing={1.5}>
        {!fileName ? (
          <Typography color="textSecondary" variant="body2">
            {description}
          </Typography>
        ) : null}
        <Stack
          direction={fileName ? "row" : "column"}
          spacing={1}
          sx={{ alignItems: "center" }}
        >
          {fileName ? (
            <>
              {isChecking ? (
                <CircularProgress
                  size={20}
                  aria-label={translate(
                    "dataImportExport.dataImportFileField.checking",
                  )}
                />
              ) : (
                <DescriptionOutlinedIcon color="action" />
              )}
              <Typography
                variant="body2"
                sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}
              >
                {fileName}
              </Typography>
            </>
          ) : null}
          <Button
            component="label"
            disabled={disabled}
            startIcon={fileName ? undefined : <UploadFileOutlinedIcon />}
            variant="outlined"
            fullWidth={!fileName}
            sx={{ flexShrink: 0 }}
          >
            {fileName
              ? translate("dataImportExport.dataImportFileField.reselectButton")
              : translate(
                  "dataImportExport.dataImportFileField.chooseFileButton",
                )}
            <input
              accept=".xlsx"
              aria-label={translate(
                "dataImportExport.dataImportFileField.chooseFileButton",
              )}
              disabled={disabled}
              hidden
              name="file"
              onChange={onFileChange}
              type="file"
            />
          </Button>
          {!fileName ? (
            <Typography color="textSecondary" variant="body2">
              {translate("dataImportExport.dataImportFileField.noFileSelected")}
            </Typography>
          ) : null}
        </Stack>
        {error ? <Alert severity="error">{error}</Alert> : null}
      </Stack>
    </SectionCard>
  );
}
