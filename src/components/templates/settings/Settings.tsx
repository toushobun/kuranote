"use client";

import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";
import HelpOutlineOutlinedIcon from "@mui/icons-material/HelpOutlineOutlined";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import ImportExportOutlinedIcon from "@mui/icons-material/ImportExportOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import TuneOutlinedIcon from "@mui/icons-material/TuneOutlined";
import Stack from "@mui/material/Stack";
import type { SvgIconProps } from "@mui/material/SvgIcon";
import { useMemo, useState, type ElementType } from "react";

import { translate } from "i18n/translate";
import { noLedgerMessages } from "config/noLedgerMessages";
import { routePaths, type AppRoutePath } from "config/paths";
import {
  SettingsComingSoonToast,
  SettingsEntryButton,
  SettingsEntryGroupCard,
} from "organisms/settings/SettingsEntryList/SettingsEntryList";
import { useTransactionSaveQueueItems } from "organisms/transactions/TransactionSaveQueue/TransactionSaveQueueProvider";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import { getUnsyncedQueueItems } from "utils/transactionSaveQueue/queueSelectors";
import { getAppName } from "config/appName";

type SettingsEntryBase = {
  icon: ElementType<SvgIconProps>;
  label: string;
  trailing?: string;
};

type SettingsEntry = SettingsEntryBase &
  ({ kind: "comingSoon" } | { href: AppRoutePath; kind: "link" });

type SettingsEntryGroup = {
  entries: readonly SettingsEntry[];
  label: string;
};

function createSettingsEntryGroups(
  currentLedgerName: string | null | undefined,
  unsyncedCount: number,
): readonly SettingsEntryGroup[] {
  return [
    {
      label: translate("settingsUi.Settings.personal"),
      entries: [
        {
          href: routePaths.settingsProfile,
          icon: PersonOutlineOutlinedIcon,
          kind: "link",
          label: translate("settings.profilePage.title"),
        },
        {
          href: routePaths.ledgers,
          icon: MenuBookOutlinedIcon,
          kind: "link",
          label: translate("ledger.page.title"),
          // undefined = 加载画面里还没读到当前账本，先不显示。
          trailing:
            currentLedgerName === undefined
              ? undefined
              : (currentLedgerName ?? noLedgerMessages.notCreated),
        },
      ],
    },
    {
      label: translate("settingsUi.Settings.manage"),
      entries: [
        {
          href: routePaths.accounts,
          icon: AccountBalanceWalletOutlinedIcon,
          kind: "link",
          label: translate("account.page.title"),
        },
        {
          href: routePaths.categories,
          icon: CategoryOutlinedIcon,
          kind: "link",
          label: translate("category.page.title"),
        },
        {
          href: routePaths.merchants,
          icon: StorefrontOutlinedIcon,
          kind: "link",
          label: translate("merchant.page.title"),
        },
        {
          href: routePaths.settingsData,
          icon: ImportExportOutlinedIcon,
          kind: "link",
          label: translate("dataImportExport.page.title"),
        },
        {
          href: routePaths.settingsActivity,
          icon: HistoryRoundedIcon,
          kind: "link",
          label: translate("activityLog.title"),
        },
        {
          href: routePaths.settingsPendingUploads,
          icon: CloudUploadOutlinedIcon,
          kind: "link",
          label: translate("transactionSaveQueue.settingsMenuLabel"),
          trailing:
            unsyncedCount > 0
              ? translate("transactionSaveQueue.settingsMenuTrailing", {
                  count: String(unsyncedCount),
                })
              : undefined,
        },
      ],
    },
    {
      label: translate("settingsUi.Settings.appSupport"),
      entries: [
        {
          href: routePaths.settingsPreferences,
          icon: TuneOutlinedIcon,
          kind: "link",
          label: translate("settings.preferencesPage.title"),
        },
        {
          icon: HelpOutlineOutlinedIcon,
          kind: "comingSoon",
          label: translate("settingsUi.Settings.helpFeedback"),
        },
        {
          icon: InfoOutlinedIcon,
          kind: "comingSoon",
          label: translate("settingsUi.Settings.about", {
            appName: getAppName(),
          }),
        },
      ],
    },
  ];
}

type SettingsTemplateProps = {
  /** 不传 = 加载画面：菜单照常显示，账本名还没读到。 */
  currentLedgerName?: string | null;
};

export function SettingsTemplate({ currentLedgerName }: SettingsTemplateProps) {
  const [isToastOpen, setIsToastOpen] = useState(false);
  const unsyncedCount = getUnsyncedQueueItems(
    useTransactionSaveQueueItems(),
  ).length;
  const settingsEntryGroups = useMemo(
    () => createSettingsEntryGroups(currentLedgerName, unsyncedCount),
    [currentLedgerName, unsyncedCount],
  );

  const showComingSoonToast = () => {
    setIsToastOpen(true);
  };

  const closeComingSoonToast = () => {
    setIsToastOpen(false);
  };

  return (
    <SettingsPageLayout title={translate("settings.page.title")}>
      <Stack spacing={1.25}>
        {settingsEntryGroups.map((group) => (
          <SettingsEntryGroupCard key={group.label} label={group.label}>
            {group.entries.map((entry, index) => (
              <SettingsEntryItem
                entry={entry}
                isLast={index === group.entries.length - 1}
                key={entry.label}
                onComingSoonClick={showComingSoonToast}
              />
            ))}
          </SettingsEntryGroupCard>
        ))}
      </Stack>

      <SettingsComingSoonToast
        onClose={closeComingSoonToast}
        open={isToastOpen}
      />
    </SettingsPageLayout>
  );
}

type SettingsEntryItemProps = {
  entry: SettingsEntry;
  isLast: boolean;
  onComingSoonClick: () => void;
};

function SettingsEntryItem({
  entry,
  isLast,
  onComingSoonClick,
}: SettingsEntryItemProps) {
  const { icon, label, trailing } = entry;

  if (entry.kind === "link") {
    return (
      <SettingsEntryButton
        href={entry.href}
        icon={icon}
        isLast={isLast}
        label={label}
        trailing={trailing}
      />
    );
  }

  return (
    <SettingsEntryButton
      icon={icon}
      isLast={isLast}
      label={label}
      onClick={onComingSoonClick}
      trailing={trailing}
    />
  );
}
