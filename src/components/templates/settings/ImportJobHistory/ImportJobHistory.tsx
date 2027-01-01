"use client";

import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Fragment } from "react";

import { DataItemCard, dataItemCardPadding } from "atoms/ui/DataItemCard";
import { NavigationFeedbackLink } from "atoms/ui/NavigationFeedbackLink/NavigationFeedbackLink";
import { translate } from "i18n/translate";
import { importJobHref, routePaths } from "config/paths";
import type { ImportJobSummary } from "internal/dataImport";
import {
  importJobStatusChipColors,
  importJobStatusChipVariant,
} from "organisms/settings/ImportJobProgressCard/ImportJobProgressCard";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import { actionHoverInteractionSx } from "theme/actionHoverSx";
import {
  formatImportJobListTime,
  getImportJobDisplayStatus,
  getImportJobHistoryChipLabel,
} from "utils/importJobDisplay";

/** 导入记录（#1242）：最近 30 天本人在当前账本的导入，点开看详情或撤回。 */
export function ImportJobHistoryTemplate({
  jobs,
  now,
}: {
  jobs: ImportJobSummary[];
  /** 「今天 / 昨天」的基准时间；Story 与测试里固定。 */
  now?: Date;
}) {
  return (
    <SettingsPageLayout
      stickyHeader
      back={{
        href: routePaths.settingsData,
        label: translate("dataImportExport.dataTransferBack.backToEntry"),
      }}
      title={translate("dataImportExport.importJobHistory.title")}
    >
      {jobs.length === 0 ? (
        <Typography
          color="textSecondary"
          sx={{ py: 4, textAlign: "center" }}
          variant="body2"
        >
          {translate("dataImportExport.importJobHistory.empty")}
        </Typography>
      ) : (
        <DataItemCard disablePadding sx={{ overflow: "hidden" }}>
          {jobs.map((job, index) => (
            <Fragment key={job.id}>
              {index > 0 ? <Divider /> : null}
              <ImportJobHistoryRow job={job} now={now} />
            </Fragment>
          ))}
        </DataItemCard>
      )}
    </SettingsPageLayout>
  );
}

function ImportJobHistoryRow({
  job,
  now,
}: {
  job: ImportJobSummary;
  now?: Date;
}) {
  const status = getImportJobDisplayStatus(job);
  return (
    <NavigationFeedbackLink
      href={importJobHref(job.id)}
      sx={[historyRowSx, actionHoverInteractionSx]}
    >
      <Stack spacing={0.25} sx={{ flex: 1, minWidth: 0 }}>
        <Typography component="span" noWrap sx={{ fontWeight: 700 }}>
          {job.fileName}
        </Typography>
        <Typography
          component="span"
          sx={{ color: "text.secondary" }}
          variant="body2"
        >
          {translate("dataImportExport.importJobHistory.rowMeta", {
            source: translate(
              `dataImportExport.importJobPage.sourceLabels.${job.source}`,
            ),
            time: formatImportJobListTime(job.createdAt, now),
          })}
        </Typography>
      </Stack>
      <Chip
        color={importJobStatusChipColors[status]}
        label={getImportJobHistoryChipLabel(job)}
        size="small"
        sx={{ flexShrink: 0 }}
        variant={importJobStatusChipVariant(status)}
      />
      <ChevronRightRoundedIcon
        sx={{ color: "text.secondary", flexShrink: 0, fontSize: 22 }}
      />
    </NavigationFeedbackLink>
  );
}

const historyRowSx = {
  alignItems: "center",
  color: "text.primary",
  display: "flex",
  gap: 1,
  p: dataItemCardPadding,
  textDecoration: "none",
  width: "100%",
} as const;
