"use client";

import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import CloudSyncOutlinedIcon from "@mui/icons-material/CloudSyncOutlined";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import SwapHorizRoundedIcon from "@mui/icons-material/SwapHorizRounded";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import Stack from "@mui/material/Stack";
import type { SvgIconProps } from "@mui/material/SvgIcon";
import Typography from "@mui/material/Typography";
import type { ElementType, ReactNode } from "react";

import { translate } from "i18n/translate";
import { importJobHref, routePaths } from "config/paths";
import type { ImportJobSummary } from "internal/dataImport";
import { DataItemCard, dataItemCardPadding } from "atoms/ui/DataItemCard";
import { ImportJobProgressBar } from "organisms/settings/ImportJobProgressCard/ImportJobProgressCard";
import { NavigationFeedbackLink } from "atoms/ui/NavigationFeedbackLink/NavigationFeedbackLink";
import { actionHoverInteractionSx } from "theme/actionHoverSx";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import { getImportJobProcessedCount } from "utils/importJobDisplay";

export function DataImportExportTemplate({
  runningJob = null,
}: {
  /** 当前账本正在后台导入的任务（#1242），显示在最上方。 */
  runningJob?: ImportJobSummary | null;
}) {
  return (
    <SettingsPageLayout
      back={{
        href: routePaths.settings,
        label: translate("dataImportExport.page.backToSettings"),
      }}
      title={translate("dataImportExport.page.title")}
    >
      <Stack spacing={1.5}>
        {runningJob ? <RunningImportJobCard job={runningJob} /> : null}
        <DataTransferEntryCard
          href={routePaths.settingsDataImport}
          icon={UploadFileOutlinedIcon}
          title={translate("dataImportExport.entry.import.title")}
        />
        <DataTransferEntryCard
          href={routePaths.settingsDataImportSuishouji}
          icon={SwapHorizRoundedIcon}
          title={translate("dataImportExport.entry.suishouji.title")}
        />
        <DataTransferEntryCard
          href={routePaths.settingsDataImportJobs}
          icon={HistoryRoundedIcon}
          title={translate("dataImportExport.entry.history.title")}
        />
        <DataTransferEntryCard
          href={routePaths.settingsDataExport}
          icon={DownloadOutlinedIcon}
          title={translate("dataImportExport.entry.export.title")}
        />
      </Stack>
    </SettingsPageLayout>
  );
}

function RunningImportJobCard({ job }: { job: ImportJobSummary }) {
  const processed = getImportJobProcessedCount(job);
  return (
    <EntryCardFrame href={importJobHref(job.id)} icon={CloudSyncOutlinedIcon}>
      <Stack spacing={0.75} sx={{ flex: 1, minWidth: 0 }}>
        <Stack
          direction="row"
          spacing={1}
          sx={{ alignItems: "baseline", justifyContent: "space-between" }}
        >
          <Typography component="span" sx={{ fontWeight: 700 }}>
            {translate("dataImportExport.importJobPage.runningCardTitle")}
          </Typography>
          <Typography
            component="span"
            sx={{ color: "text.secondary", flexShrink: 0 }}
            variant="body2"
          >
            {translate("dataImportExport.importJobPage.progress", {
              done: String(processed),
              total: String(job.totalCount),
            })}
          </Typography>
        </Stack>
        <ImportJobProgressBar height={6} job={job} />
        <Typography
          component="span"
          noWrap
          sx={{ color: "text.secondary" }}
          variant="body2"
        >
          {job.fileName}
        </Typography>
      </Stack>
    </EntryCardFrame>
  );
}

type DataTransferEntryCardProps = {
  href: string;
  icon: ElementType<SvgIconProps>;
  title: string;
};

function DataTransferEntryCard({
  href,
  icon,
  title,
}: DataTransferEntryCardProps) {
  return (
    <EntryCardFrame href={href} icon={icon}>
      <Typography
        component="span"
        sx={{ flex: 1, fontWeight: 700, minWidth: 0 }}
      >
        {title}
      </Typography>
    </EntryCardFrame>
  );
}

function EntryCardFrame({
  children,
  href,
  icon: Icon,
}: {
  children: ReactNode;
  href: string;
  icon: ElementType<SvgIconProps>;
}) {
  return (
    <DataItemCard disablePadding sx={{ overflow: "hidden" }}>
      <NavigationFeedbackLink
        href={href}
        sx={[dataTransferEntryButtonSx, actionHoverInteractionSx]}
      >
        <Stack sx={dataTransferEntryIconBoxSx}>
          <Icon fontSize="medium" />
        </Stack>

        {children}

        <ChevronRightRoundedIcon
          sx={{ color: "text.secondary", flexShrink: 0, fontSize: 22 }}
        />
      </NavigationFeedbackLink>
    </DataItemCard>
  );
}

const dataTransferEntryButtonSx = {
  alignItems: "center",
  backgroundColor: "transparent",
  border: 0,
  color: "text.primary",
  display: "flex",
  gap: 1.5,
  p: dataItemCardPadding,
  textAlign: "left",
  textDecoration: "none",
  width: "100%",
} as const;

const dataTransferEntryIconBoxSx = {
  alignItems: "center",
  bgcolor: "var(--user-theme-icon-badge-bg)",
  borderRadius: "50%",
  color: "var(--user-theme-icon-badge-color)",
  display: "flex",
  flexShrink: 0,
  height: 40,
  justifyContent: "center",
  width: 40,
} as const;
