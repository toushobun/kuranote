"use client";

import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import RadioButtonUncheckedRoundedIcon from "@mui/icons-material/RadioButtonUncheckedRounded";
import ButtonBase from "@mui/material/ButtonBase";
import Chip from "@mui/material/Chip";
import TextField from "@mui/material/TextField";
import Alert from "@mui/material/Alert";
import FormControlLabel from "@mui/material/FormControlLabel";
import Switch from "@mui/material/Switch";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ActionButton } from "atoms/ui/ActionButton/ActionButton";
import { translate } from "i18n/translate";
import { routePaths } from "config/paths";
import { FailureFeedbackDialog } from "molecules/ui/OperationFeedbackDialogs";
import { SectionCard } from "molecules/ui/SectionCard";
import { rowPressSx } from "theme/actionHoverSx";
import { designTokens } from "theme/theme";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import type { DataExportAction } from "types/dataExport";
import { useState } from "react";
import { useDataExport } from "./useDataExport";

export function DataExportTemplate({
  exportAction,
}: {
  exportAction: DataExportAction;
}) {
  const [datesOpen, setDatesOpen] = useState(false);
  const {
    includePhotos,
    setIncludePhotos,
    photoProgress,
    isExporting,
    error,
    downloadedFile,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    recordTypes,
    toggleRecordType,
    canExport,
    invalidDateRange,
    handleExport,
    closeError,
  } = useDataExport(exportAction);
  return (
    <SettingsPageLayout
      back={{
        href: routePaths.settingsData,
        label: translate("dataImportExport.dataTransferBack.backToEntry"),
      }}
      title={translate("dataImportExport.dataExportPage.title")}
    >
      <Stack spacing={2.5}>
        <SectionCard>
          <Stack spacing={1.5}>
            <Typography sx={{ fontWeight: 700 }}>
              {translate("dataImportExport.dataExportPage.scopeTitle")}
            </Typography>
            <ButtonBase
              aria-expanded={datesOpen}
              disableRipple
              disabled={isExporting}
              onClick={() => setDatesOpen((open) => !open)}
              sx={{
                ...rowPressSx,
                justifyContent: "space-between",
                // 按下的灰色左右贴到卡片边缘，文字位置不变（&& 提高优先级，盖过 Stack 子元素的 margin: 0）。
                "&&": { mx: -designTokens.spacing.card },
                px: designTokens.spacing.card,
                width: "auto",
                borderRadius: 0,
                py: 1,
                textAlign: "left",
                gap: 1,
              }}
            >
              <Typography variant="body2" sx={{ flexShrink: 0 }}>
                {translate("dataImportExport.dataExportPage.dateRange")}
              </Typography>
              <Stack
                direction="row"
                spacing={0.5}
                sx={{ alignItems: "center", color: "text.secondary" }}
              >
                <Typography variant="body2" sx={{ textAlign: "right" }}>
                  {startDate || endDate
                    ? translate("dataImportExport.dataExportPage.dateSummary", {
                        start:
                          startDate ||
                          translate(
                            "dataImportExport.dataExportPage.unboundedDate",
                          ),
                        end:
                          endDate ||
                          translate(
                            "dataImportExport.dataExportPage.unboundedDate",
                          ),
                      })
                    : translate("dataImportExport.dataExportPage.allDates")}
                </Typography>
                <ChevronRightRoundedIcon fontSize="small" />
              </Stack>
            </ButtonBase>
            {datesOpen ? (
              <Stack direction="row" spacing={1}>
                <TextField
                  fullWidth
                  size="small"
                  type="date"
                  label={translate("dataImportExport.dataExportPage.startDate")}
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                  disabled={isExporting}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
                <TextField
                  fullWidth
                  size="small"
                  type="date"
                  label={translate("dataImportExport.dataExportPage.endDate")}
                  value={endDate}
                  error={invalidDateRange}
                  helperText={
                    invalidDateRange
                      ? translate(
                          "dataImportExport.dataExportPage.invalidDateRange",
                        )
                      : undefined
                  }
                  onChange={(event) => setEndDate(event.target.value)}
                  disabled={isExporting}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Stack>
            ) : invalidDateRange ? (
              <Typography variant="caption" color="error">
                {translate("dataImportExport.dataExportPage.invalidDateRange")}
              </Typography>
            ) : null}
            <Typography variant="body2">
              {translate("dataImportExport.dataExportPage.recordTypesTitle")}
            </Typography>
            <Stack
              direction="row"
              useFlexGap
              spacing={0.5}
              sx={{ flexWrap: "wrap" }}
            >
              {(["normal", "transfer", "balance_adjustment"] as const).map(
                (type) => {
                  const selected = recordTypes.includes(type);
                  return (
                    <Chip
                      key={type}
                      role="checkbox"
                      aria-checked={selected}
                      label={translate(
                        `dataImportExport.dataExportPage.recordTypes.${type}`,
                      )}
                      icon={
                        selected ? (
                          <CheckCircleRoundedIcon />
                        ) : (
                          <RadioButtonUncheckedRoundedIcon />
                        )
                      }
                      color={selected ? "primary" : "default"}
                      variant={selected ? "filled" : "outlined"}
                      disabled={isExporting}
                      onClick={() => toggleRecordType(type)}
                    />
                  );
                },
              )}
            </Stack>
          </Stack>
        </SectionCard>
        <SectionCard>
          <Stack spacing={1}>
            <FormControlLabel
              labelPlacement="start"
              sx={{ justifyContent: "space-between", mx: 0 }}
              control={
                <Switch
                  checked={includePhotos}
                  disabled={isExporting}
                  onChange={(_, checked) => setIncludePhotos(checked)}
                />
              }
              label={translate("dataImportExport.dataExportPage.includePhotos")}
            />
            {includePhotos ? (
              <Typography color="textSecondary" variant="body2">
                {translate("dataImportExport.dataExportPage.photoSizeHint")}
              </Typography>
            ) : null}
          </Stack>
        </SectionCard>
        <ActionButton
          pending={isExporting}
          pendingLabel={translate("actionPending.export")}
          disabled={!canExport}
          onClick={handleExport}
          variant="contained"
          fullWidth
        >
          {translate("dataImportExport.dataExportPage.button")}
        </ActionButton>
        {photoProgress ? (
          <Typography role="status" color="textSecondary" variant="body2">
            {translate("dataImportExport.dataExportPage.photoProgress", {
              done: String(photoProgress.done),
              total: String(photoProgress.total),
            })}
          </Typography>
        ) : null}
        {downloadedFile ? (
          <Alert severity="success">
            {translate("dataImportExport.dataExportPage.success", {
              fileName: downloadedFile,
            })}
          </Alert>
        ) : null}
      </Stack>
      <FailureFeedbackDialog
        open={error !== null}
        onClose={closeError}
        title={translate("dataImportExport.dataExportPage.failureTitle")}
        description={error}
      />
    </SettingsPageLayout>
  );
}
