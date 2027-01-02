"use client";

import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { ActionButton } from "atoms/ui/ActionButton/ActionButton";
import { translate } from "i18n/translate";
import { routePaths } from "config/paths";
import {
  getAccountTypeLabelsText,
  type AccountImportHolder,
} from "internal/account";
import type { LedgerPlaceholderMemberSummary } from "internal/ledger";
import {
  importColumnsBySheetKind,
  incomeExpensePhotoColumns,
  type ImportColumnDef,
  type ImportValidationResult,
} from "internal/dataImport";
import { SectionCard } from "molecules/ui/SectionCard";
import { DataImportFileCard } from "organisms/settings/DataImportFileCard/DataImportFileCard";
import { DataImportHolderMapping } from "organisms/settings/DataImportHolderMapping/DataImportHolderMapping";
import { DataImportIssueList } from "organisms/settings/DataImportIssueList/DataImportIssueList";
import { ImportJobStartHint } from "organisms/settings/ImportJobStartHint/ImportJobStartHint";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import { useDataImportForm } from "templates/settings/useDataImportForm";
import type {
  CreateImportJobAction,
  StartImportJobAction,
} from "types/dataImport";
import { groupValidationIssues } from "utils/groupDataImportIssues";
import { localizeImportColumn } from "internal/dataImport/entity/importLocalization";

type DataImportTemplateProps = {
  /** 当前用户是否为 owner/admin；只有这时映射步骤才提供「新建待邀请成员」。 */
  canCreatePlaceholders?: boolean;
  createJobAction: CreateImportJobAction;
  ledgerId: string;
  startJobAction: StartImportJobAction;
  transactionItemSpecialStatusEnabled: boolean;
  /** 当前账本的 active 成员，用于持有人映射步骤的下拉候选。 */
  holderMembers: AccountImportHolder[];
  /** 当前账本未认领的待邀请成员，用于持有人映射步骤的下拉候选。 */
  holderPlaceholders?: LedgerPlaceholderMemberSummary[];
};

export function DataImportTemplate({
  canCreatePlaceholders = false,
  createJobAction,
  holderMembers,
  ledgerId,
  holderPlaceholders = [],
  startJobAction,
  transactionItemSpecialStatusEnabled,
}: DataImportTemplateProps) {
  const {
    handleCancelHolderMapping,
    handleConfirmHolderMapping,
    handleFileChange,
    handleStartImport,
    holderMappingCandidates,
    isChecking,
    isImporting,
    selectedFileName,
    photoCount,
    startError,
    startPhase,
    validationState,
  } = useDataImportForm({
    createJobAction,
    holderMembers,
    ledgerId,
    startJobAction,
    transactionItemSpecialStatusEnabled,
  });

  const result = validationState.result;
  const mappingRequired = holderMappingCandidates.length > 0;
  const hasRecords =
    result?.ok &&
    (result.summary.incomeExpenseCount > 0 ||
      result.summary.transferCount > 0 ||
      result.summary.balanceAdjustmentCount > 0);

  return (
    <SettingsPageLayout
      back={{
        href: routePaths.settingsData,
        label: translate("dataImportExport.dataTransferBack.backToEntry"),
      }}
      title={translate("dataImportExport.dataImportPage.title")}
    >
      <Stack spacing={2.5}>
        <DataImportFileCard
          description={translate(
            "dataImportExport.dataImportFileField.description",
          )}
          disabled={isImporting}
          error={validationState.error}
          fileName={selectedFileName}
          isChecking={isChecking}
          onFileChange={handleFileChange}
        />

        {result && !result.ok ? <ValidationErrors result={result} /> : null}

        {result?.ok ? (
          <SectionCard>
            <Stack spacing={1.5}>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                <CheckCircleRoundedIcon color="success" />
                <Typography sx={{ fontWeight: 700 }}>
                  {translate("dataImportExport.dataImportResult.successTitle")}
                </Typography>
              </Stack>
              <Typography variant="body2" color="textSecondary">
                {summaryText(result, photoCount)}
              </Typography>
              {hasRecords && (!mappingRequired || isImporting) ? (
                <ActionButton
                  fullWidth
                  onClick={handleStartImport}
                  pending={isImporting}
                  pendingLabel={translate(
                    "dataImportExport.dataImportExecution.importingButton",
                  )}
                  variant="contained"
                >
                  {translate(
                    "dataImportExport.dataImportExecution.startButton",
                  )}
                </ActionButton>
              ) : null}
              <ImportJobStartHint phase={startPhase} />
            </Stack>
          </SectionCard>
        ) : null}

        {result?.ok && !isImporting && mappingRequired ? (
          <DataImportHolderMapping
            canCreatePlaceholders={canCreatePlaceholders}
            candidates={holderMappingCandidates}
            members={holderMembers}
            onCancel={handleCancelHolderMapping}
            onConfirm={handleConfirmHolderMapping}
            placeholders={holderPlaceholders}
          />
        ) : null}

        {startError ? <Alert severity="error">{startError}</Alert> : null}

        <DataImportFormatDescriptionCard />
      </Stack>
    </SettingsPageLayout>
  );
}

function summaryText(
  result: Extract<ImportValidationResult, { ok: true }>,
  photoCount: number,
) {
  const { incomeExpenseCount, transferCount, balanceAdjustmentCount } =
    result.summary;
  return (
    [
      incomeExpenseCount &&
        translate("dataImportExport.dataImportResult.incomeExpenseCountLabel", {
          count: String(incomeExpenseCount),
        }),
      transferCount &&
        translate("dataImportExport.dataImportResult.transferCountLabel", {
          count: String(transferCount),
        }),
      balanceAdjustmentCount &&
        translate(
          "dataImportExport.dataImportResult.balanceAdjustmentCountLabel",
          { count: String(balanceAdjustmentCount) },
        ),
      photoCount &&
        translate("dataImportExport.dataImportResult.photoCountLabel", {
          count: String(photoCount),
        }),
    ]
      .filter(Boolean)
      .join(" · ") ||
    translate("dataImportExport.dataImportResult.emptySummary")
  );
}

function FormatGroup({
  title,
  columns,
  hints,
}: {
  title: string;
  columns: ImportColumnDef[];
  hints: string[];
}) {
  return (
    <Stack spacing={1}>
      <Typography sx={{ fontWeight: 700 }} variant="body2">
        {title}
      </Typography>
      <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
        {columns.map((column) => (
          <Typography component="li" key={column.name} variant="body2">
            {localizeImportColumn(column.name)}
            {column.required ? "*" : ""}
          </Typography>
        ))}
      </Box>
      {hints.map((hint) => (
        <Typography key={hint} color="textSecondary" variant="body2">
          {hint}
        </Typography>
      ))}
    </Stack>
  );
}

/** 导入文件的格式说明（可展开）；加载画面里也直接显示。 */
export function DataImportFormatDescriptionCard() {
  return (
    <Accordion disableGutters>
      <AccordionSummary expandIcon={<ExpandMoreRoundedIcon />}>
        <Typography>
          {translate("dataImportExport.dataImportFormatDescription.title")}
        </Typography>
      </AccordionSummary>
      <AccordionDetails>
        <Stack spacing={2}>
          <Typography variant="body2">
            {translate(
              "dataImportExport.dataImportFormatDescription.fileTypeHint",
            )}
          </Typography>
          <Typography variant="body2">
            {translate(
              "dataImportExport.dataImportFormatDescription.unknownColumnHint",
            )}
          </Typography>
          <FormatGroup
            title={translate(
              "dataImportExport.dataImportFormatDescription.incomeExpenseColumnsTitle",
            )}
            columns={[
              ...importColumnsBySheetKind.incomeExpense,
              ...incomeExpensePhotoColumns,
            ]}
            hints={[
              translate(
                "dataImportExport.dataImportFormatDescription.merchantColumnHint",
              ),
              translate(
                "dataImportExport.dataImportFormatDescription.holderColumnHint",
              ),
              translate(
                "dataImportExport.dataImportFormatDescription.accountTypeColumnHint",
                { accountTypes: getAccountTypeLabelsText() },
              ),
              translate(
                "dataImportExport.dataImportFormatDescription.recorderColumnHint",
              ),
              translate(
                "dataImportExport.dataImportFormatDescription.billRefHint",
              ),
              translate(
                "dataImportExport.dataImportFormatDescription.splitPaymentHint",
              ),
              translate(
                "dataImportExport.dataImportFormatDescription.incomeLinkHint",
              ),
              translate(
                "dataImportExport.dataImportFormatDescription.photoColumnHint",
              ),
            ]}
          />
          <FormatGroup
            title={translate(
              "dataImportExport.dataImportFormatDescription.transferColumnsTitle",
            )}
            columns={importColumnsBySheetKind.transfer}
            hints={[
              translate(
                "dataImportExport.dataImportFormatDescription.transferAmountHint",
              ),
            ]}
          />
          <FormatGroup
            title={translate(
              "dataImportExport.dataImportFormatDescription.balanceAdjustmentColumnsTitle",
            )}
            columns={importColumnsBySheetKind.balanceAdjustment}
            hints={[
              translate(
                "dataImportExport.dataImportFormatDescription.balanceAdjustmentHint",
              ),
            ]}
          />
        </Stack>
      </AccordionDetails>
    </Accordion>
  );
}

function ValidationErrors({
  result,
}: {
  result: Extract<ImportValidationResult, { ok: false }>;
}) {
  const issues = groupValidationIssues(result.issues);
  return (
    <SectionCard>
      <Stack spacing={1.5}>
        <Alert severity="error">
          <Typography sx={{ fontWeight: 700 }}>
            {translate("dataImportExport.dataImportResult.failureTitle", {
              count: String(issues.length),
            })}
          </Typography>
        </Alert>
        <DataImportIssueList issues={issues} />
      </Stack>
    </SectionCard>
  );
}
