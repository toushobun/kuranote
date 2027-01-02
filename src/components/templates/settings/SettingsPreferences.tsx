"use client";

import LanguageOutlinedIcon from "@mui/icons-material/LanguageOutlined";
import PaletteOutlinedIcon from "@mui/icons-material/PaletteOutlined";
import SwapVertRoundedIcon from "@mui/icons-material/SwapVertRounded";
import WavingHandOutlinedIcon from "@mui/icons-material/WavingHandOutlined";
import { useState } from "react";

import { getCurrentLocale } from "i18n/translate";
import { localeNativeNames } from "i18n/locales";

import { routePaths } from "config/paths";
import { translate } from "i18n/translate";
import { TransactionColorSchemePicker } from "molecules/theme/TransactionColorSchemePicker/TransactionColorSchemePicker";
import { UserThemePicker } from "molecules/theme/UserThemePicker";
import { HomeGreetingSettings } from "organisms/settings/HomeGreetingSettings/HomeGreetingSettings";
import { LocaleSettings } from "organisms/settings/LocaleSettings/LocaleSettings";
import {
  SettingsEntryGroupCard,
  SettingsExpandableEntry,
} from "organisms/settings/SettingsEntryList/SettingsEntryList";
import type {
  HomeGreetingSettings as HomeGreetingSettingsValue,
  HomeGreetingSettingsAction,
  LocaleAction,
  ThemeKeyAction,
  TransactionColorSchemeAction,
} from "types/user";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";

type ExpandablePreferenceEntry =
  | "theme"
  | "transactionColors"
  | "homeGreeting"
  | "language";

type SettingsPreferencesTemplateProps = {
  homeGreetingSettings: HomeGreetingSettingsValue;
  updateHomeGreetingSettingsAction: HomeGreetingSettingsAction;
  updateLocaleAction: LocaleAction;
  updateThemeKeyAction: ThemeKeyAction;
  updateTransactionColorSchemeAction: TransactionColorSchemeAction;
};

export function SettingsPreferencesTemplate({
  homeGreetingSettings,
  updateHomeGreetingSettingsAction,
  updateLocaleAction,
  updateThemeKeyAction,
  updateTransactionColorSchemeAction,
}: SettingsPreferencesTemplateProps) {
  const [expandedEntry, setExpandedEntry] =
    useState<ExpandablePreferenceEntry | null>(null);

  const toggleExpandedEntry = (entry: ExpandablePreferenceEntry) => {
    setExpandedEntry((current) => (current === entry ? null : entry));
  };

  return (
    <SettingsPageLayout
      back={{
        href: routePaths.settings,
        label: translate("settings.preferencesPage.backToSettings"),
      }}
      title={translate("settings.preferencesPage.title")}
    >
      <SettingsEntryGroupCard
        label={translate("settings.preferencesPage.entriesLabel")}
      >
        <SettingsExpandableEntry
          expanded={expandedEntry === "theme"}
          icon={PaletteOutlinedIcon}
          isLast={false}
          label={translate("settings.preferencesEntry.theme")}
          onToggle={() => toggleExpandedEntry("theme")}
        >
          <UserThemePicker action={updateThemeKeyAction} />
        </SettingsExpandableEntry>
        <SettingsExpandableEntry
          expanded={expandedEntry === "transactionColors"}
          icon={SwapVertRoundedIcon}
          isLast={false}
          label={translate("settings.preferencesEntry.transactionColors")}
          onToggle={() => toggleExpandedEntry("transactionColors")}
        >
          <TransactionColorSchemePicker
            action={updateTransactionColorSchemeAction}
          />
        </SettingsExpandableEntry>
        <SettingsExpandableEntry
          expanded={expandedEntry === "homeGreeting"}
          icon={WavingHandOutlinedIcon}
          isLast={false}
          label={translate("homeGreeting.settings.entry")}
          onToggle={() => toggleExpandedEntry("homeGreeting")}
        >
          <HomeGreetingSettings
            action={updateHomeGreetingSettingsAction}
            initialSettings={homeGreetingSettings}
          />
        </SettingsExpandableEntry>
        <SettingsExpandableEntry
          expanded={expandedEntry === "language"}
          icon={LanguageOutlinedIcon}
          isLast
          label={translate("settings.preferencesEntry.language")}
          onToggle={() => toggleExpandedEntry("language")}
          trailing={localeNativeNames[getCurrentLocale()]}
        >
          <LocaleSettings action={updateLocaleAction} />
        </SettingsExpandableEntry>
      </SettingsEntryGroupCard>
    </SettingsPageLayout>
  );
}
