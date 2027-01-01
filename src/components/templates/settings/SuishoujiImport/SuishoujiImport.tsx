"use client";

import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import Alert from "@mui/material/Alert";
import FormControlLabel from "@mui/material/FormControlLabel";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { useId, useState } from "react";

import { ActionButton } from "atoms/ui/ActionButton/ActionButton";
import { translate } from "i18n/translate";
import { routePaths } from "config/paths";
import type { LoadDailyTransferRate } from "lib/api/dailyExchangeRate";
import { SectionCard } from "molecules/ui/SectionCard";
import { ImportJobStartHint } from "organisms/settings/ImportJobStartHint/ImportJobStartHint";
import { DataImportFileCard } from "organisms/settings/DataImportFileCard/DataImportFileCard";
import { DataImportIssueList } from "organisms/settings/DataImportIssueList/DataImportIssueList";
import { SuishoujiCrossCurrencyTransferCard } from "organisms/settings/SuishoujiCrossCurrencyTransferCard/SuishoujiCrossCurrencyTransferCard";
import { SuishoujiAccountTypeCard } from "organisms/settings/SuishoujiAccountTypeCard/SuishoujiAccountTypeCard";
import { SuishoujiMerchantCard } from "organisms/settings/SuishoujiMerchantCard/SuishoujiMerchantCard";
import { SuishoujiNoteMerchantDrawer } from "organisms/settings/SuishoujiNoteMerchantDrawer/SuishoujiNoteMerchantDrawer";
import { SuishoujiSimilarMerchantDrawer } from "organisms/settings/SuishoujiSimilarMerchantDrawer/SuishoujiSimilarMerchantDrawer";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import type {
  CreateImportJobAction,
  PrepareImportMerchantMergesAction,
  StartImportJobAction,
} from "types/dataImport";
import { groupValidationIssues } from "utils/groupDataImportIssues";

import { useSuishoujiImport } from "./useSuishoujiImport";

type SuishoujiImportSummary = NonNullable<
  ReturnType<typeof useSuishoujiImport>["summary"]
>;

type SuishoujiImportTemplateProps = {
  createJobAction: CreateImportJobAction;
  /** 认得出的商家名（账本商家与预设商家），用于从备注识别商家。 */
  knownMerchantNames: readonly string[];
  ledgerId: string;
  /** 账本商家名（名称、显示名、别名），合并写法相近的商家时标出「账本里已有」。 */
  ledgerMerchantNames: readonly string[];
  /** 测试与 Story 注入参考汇率；默认请求服务端。 */
  loadDailyRate?: LoadDailyTransferRate;
  prepareMerchantMergesAction: PrepareImportMerchantMergesAction;
  startJobAction: StartImportJobAction;
};

/** 从随手记导出的 Excel 导入当前账本（#876、#1144）。 */
export function SuishoujiImportTemplate({
  createJobAction,
  knownMerchantNames,
  ledgerId,
  ledgerMerchantNames,
  loadDailyRate,
  prepareMerchantMergesAction,
  startJobAction,
}: SuishoujiImportTemplateProps) {
  const state = useSuishoujiImport({
    createJobAction,
    knownMerchantNames,
    ledgerId,
    ledgerMerchantNames,
    loadDailyRate,
    prepareMerchantMergesAction,
    startJobAction,
  });
  const { importStart, summary } = state;
  const [drawerSession, setDrawerSession] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [similarSession, setSimilarSession] = useState(0);
  const [similarOpen, setSimilarOpen] = useState(false);
  const importing = importStart.isStarting || state.isPreparing;
  const showOptions = summary !== null;
  const groupedIssues = groupValidationIssues(state.issues, state.rowOrigin);

  return (
    <SettingsPageLayout
      back={{
        href: routePaths.settingsData,
        label: translate("dataImportExport.dataTransferBack.backToEntry"),
      }}
      title={translate("dataImportExport.suishoujiImport.title")}
    >
      <Stack spacing={2.5}>
        <DataImportFileCard
          description={translate(
            "dataImportExport.suishoujiImport.fileDescription",
          )}
          disabled={importStart.isStarting}
          error={state.fileError}
          fileName={state.fileName}
          isChecking={state.isChecking}
          onFileChange={state.handleFileChange}
        />

        {groupedIssues.length > 0 ? (
          <SectionCard>
            <Stack spacing={1.5}>
              <Alert severity="error">
                <Typography sx={{ fontWeight: 700 }}>
                  {translate("dataImportExport.dataImportResult.failureTitle", {
                    count: String(groupedIssues.length),
                  })}
                </Typography>
              </Alert>
              <DataImportIssueList issues={groupedIssues} />
            </Stack>
          </SectionCard>
        ) : null}

        {showOptions && state.issues.length === 0 ? (
          <SummaryCard summary={summary} />
        ) : null}

        {showOptions ? (
          <>
            <SuishoujiMerchantCard
              candidateCount={summary.candidateCount}
              columnCount={summary.columnCount}
              mode={state.noMerchantMode}
              noMerchantRows={summary.noMerchantRows}
              noteCount={summary.noteCount}
              onAdjust={() => {
                setDrawerSession((current) => current + 1);
                setDrawerOpen(true);
              }}
              onModeChange={state.setNoMerchantMode}
              similar={{
                groupCount: state.similarGroups.length,
                mergedCount: state.similarGroups.filter((group) =>
                  state.mergeSelections.has(group.key),
                ).length,
                onAdjust: () => {
                  setSimilarSession((current) => current + 1);
                  setSimilarOpen(true);
                },
              }}
            />
            {summary.crossCurrencyTransfers.length > 0 ? (
              <SuishoujiCrossCurrencyTransferCard
                amounts={state.decisions.transferTargetAmounts}
                rows={summary.crossCurrencyTransfers}
              />
            ) : null}
            {summary.projectRowCount > 0 ? (
              <ProjectCard
                count={summary.projectRowCount}
                disabled={importStart.isStarting}
                onChange={state.setProjectToNote}
                toNote={state.decisions.projectToNote}
              />
            ) : null}
            {summary.photoCount > 0 ? (
              <PhotoCard
                checked={state.decisions.includePhotos}
                count={summary.photoCount}
                disabled={importStart.isStarting}
                onChange={state.setIncludePhotos}
              />
            ) : null}
            {summary.accounts.length > 0 ? (
              <SuishoujiAccountTypeCard
                accounts={summary.accounts}
                onChange={state.setAccountType}
                types={state.decisions.accountTypes}
              />
            ) : null}
            <Stack spacing={1}>
              <ActionButton
                disabled={!state.canStart && !importing}
                fullWidth
                onClick={state.handleStartImport}
                pending={importing}
                pendingLabel={translate(
                  "dataImportExport.dataImportExecution.importingButton",
                )}
                variant="contained"
              >
                {state.blockedByFix
                  ? translate("dataImportExport.suishoujiImport.fixFileButton")
                  : translate(
                      "dataImportExport.dataImportExecution.startButton",
                    )}
              </ActionButton>
              <ImportJobStartHint phase={importStart.phase} />
            </Stack>
          </>
        ) : null}

        {state.prepareError ? (
          <Alert severity="error">{state.prepareError}</Alert>
        ) : null}

        {importStart.error ? (
          <Alert severity="error">{importStart.error}</Alert>
        ) : null}
      </Stack>

      <SuishoujiNoteMerchantDrawer
        accepted={state.decisions.acceptedNoteMerchants}
        groups={state.groups}
        onClose={() => setDrawerOpen(false)}
        onConfirm={(accepted) => {
          state.setAcceptedNoteMerchants(accepted);
          setDrawerOpen(false);
        }}
        open={drawerOpen}
        sessionId={drawerSession}
      />
      <SuishoujiSimilarMerchantDrawer
        groups={state.similarGroups}
        onClose={() => setSimilarOpen(false)}
        onConfirm={(selections) => {
          state.setMergeSelections(selections);
          setSimilarOpen(false);
        }}
        open={similarOpen}
        selections={state.mergeSelections}
        sessionId={similarSession}
      />
    </SettingsPageLayout>
  );
}

function summaryHints(summary: SuishoujiImportSummary) {
  return [
    summary.transferPhotoCount > 0 &&
      translate("dataImportExport.suishoujiImport.transferPhotosHint", {
        count: String(summary.transferPhotoCount),
      }),
    summary.renamedCategories.length > 0 &&
      translate("dataImportExport.suishoujiImport.renamedCategoriesHint", {
        names: summary.renamedCategories.join("」「"),
      }),
  ].filter((hint): hint is string => Boolean(hint));
}

function SummaryCard({ summary }: { summary: SuishoujiImportSummary }) {
  const { balanceAdjustment, expense, income, transfer } = summary.counts;
  const countText =
    [
      expense &&
        translate("dataImportExport.suishoujiImport.sheetCounts.expense", {
          count: String(expense),
        }),
      income &&
        translate("dataImportExport.suishoujiImport.sheetCounts.income", {
          count: String(income),
        }),
      transfer &&
        translate("dataImportExport.dataImportResult.transferCountLabel", {
          count: String(transfer),
        }),
      balanceAdjustment &&
        translate(
          "dataImportExport.dataImportResult.balanceAdjustmentCountLabel",
          { count: String(balanceAdjustment) },
        ),
    ]
      .filter(Boolean)
      .join(" · ") ||
    translate("dataImportExport.dataImportResult.emptySummary");

  return (
    <SectionCard>
      <Stack spacing={1}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <CheckCircleRoundedIcon color="success" />
          <Typography sx={{ fontWeight: 700 }}>
            {translate("dataImportExport.dataImportResult.successTitle")}
          </Typography>
        </Stack>
        <Typography variant="body2" color="textSecondary">
          {countText}
        </Typography>
        {summaryHints(summary).map((hint) => (
          <Stack
            key={hint}
            direction="row"
            spacing={0.5}
            sx={{ alignItems: "flex-start" }}
          >
            <InfoOutlinedIcon
              sx={{ color: "text.secondary", fontSize: 16, mt: "2px" }}
            />
            <Typography variant="caption" color="textSecondary">
              {hint}
            </Typography>
          </Stack>
        ))}
      </Stack>
    </SectionCard>
  );
}

function ProjectCard({
  count,
  disabled,
  onChange,
  toNote,
}: {
  count: number;
  disabled: boolean;
  onChange: (toNote: boolean) => void;
  toNote: boolean;
}) {
  const titleId = useId();
  return (
    <SectionCard>
      <Stack spacing={0.5}>
        <Typography id={titleId} sx={{ fontWeight: 700 }}>
          {translate("dataImportExport.suishoujiImport.project.title", {
            count: String(count),
          })}
        </Typography>
        <RadioGroup
          aria-labelledby={titleId}
          value={toNote ? "note" : "discard"}
          onChange={(event) => onChange(event.target.value === "note")}
        >
          <FormControlLabel
            control={<Radio />}
            disabled={disabled}
            label={translate("dataImportExport.suishoujiImport.project.toNote")}
            value="note"
          />
          <FormControlLabel
            control={<Radio />}
            disabled={disabled}
            label={translate(
              "dataImportExport.suishoujiImport.project.discard",
            )}
            value="discard"
          />
        </RadioGroup>
      </Stack>
    </SectionCard>
  );
}

function PhotoCard({
  checked,
  count,
  disabled,
  onChange,
}: {
  checked: boolean;
  count: number;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  const titleId = useId();
  return (
    <SectionCard>
      <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
        <Stack sx={{ flex: 1 }}>
          <Typography id={titleId} sx={{ fontWeight: 700 }}>
            {translate("dataImportExport.suishoujiImport.photos.title")}
          </Typography>
          <Typography variant="body2" color="textSecondary">
            {translate("dataImportExport.suishoujiImport.photos.hint", {
              count: String(count),
            })}
          </Typography>
        </Stack>
        <Switch
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
          slotProps={{ input: { "aria-labelledby": titleId } }}
        />
      </Stack>
    </SectionCard>
  );
}
