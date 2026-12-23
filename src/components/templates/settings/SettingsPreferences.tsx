"use client";

import LanguageOutlinedIcon from "@mui/icons-material/LanguageOutlined";
import PaletteOutlinedIcon from "@mui/icons-material/PaletteOutlined";
import SwapVertRoundedIcon from "@mui/icons-material/SwapVertRounded";
import WavingHandOutlinedIcon from "@mui/icons-material/WavingHandOutlined";
import { useState } from "react";

import { homeGreetingSettingsMessages } from "config/homeGreetingMessages";
import { routePaths } from "config/paths";
import {
  settingsPreferencesEntryMessages,
  settingsPreferencesPageMessages,
} from "config/settingsMessages";
import { TransactionColorSchemePicker } from "molecules/theme/TransactionColorSchemePicker/TransactionColorSchemePicker";
import { UserThemePicker } from "molecules/theme/UserThemePicker";
import { HomeGreetingSettings } from "organisms/settings/HomeGreetingSettings/HomeGreetingSettings";
import {
  SettingsComingSoonToast,
  SettingsEntryButton,
  SettingsEntryGroupCard,
  SettingsExpandableEntry,
} from "organisms/settings/SettingsEntryList/SettingsEntryList";
import type {
  HomeGreetingSettings as HomeGreetingSettingsValue,
  HomeGreetingSettingsAction,
  ThemeKeyAction,
  TransactionColorSchemeAction,
} from "types/user";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";

type ExpandablePreferenceEntry = "theme" | "transactionColors" | "homeGreeting";

type SettingsPreferencesTemplateProps = {
  homeGreetingSettings: HomeGreetingSettingsValue;
  updateHomeGreetingSettingsAction: HomeGreetingSettingsAction;
  updateThemeKeyAction: ThemeKeyAction;
  updateTransactionColorSchemeAction: TransactionColorSchemeAction;
};

export function SettingsPreferencesTemplate({
  homeGreetingSettings,
  updateHomeGreetingSettingsAction,
  updateThemeKeyAction,
  updateTransactionColorSchemeAction,
}: SettingsPreferencesTemplateProps) {
  const [expandedEntry, setExpandedEntry] =
    useState<ExpandablePreferenceEntry | null>(null);
  const [isToastOpen, setIsToastOpen] = useState(false);

  const toggleExpandedEntry = (entry: ExpandablePreferenceEntry) => {
    setExpandedEntry((current) => (current === entry ? null : entry));
  };

  return (
    <SettingsPageLayout
      back={{
        href: routePaths.settings,
        label: settingsPreferencesPageMessages.backToSettings,
      }}
      title={settingsPreferencesPageMessages.title}
    >
      <SettingsEntryGroupCard
        label={settingsPreferencesPageMessages.entriesLabel}
      >
        <SettingsExpandableEntry
          expanded={expandedEntry === "theme"}
          icon={PaletteOutlinedIcon}
          isLast={false}
          label={settingsPreferencesEntryMessages.theme}
          onToggle={() => toggleExpandedEntry("theme")}
        >
          <UserThemePicker action={updateThemeKeyAction} />
        </SettingsExpandableEntry>
        <SettingsExpandableEntry
          expanded={expandedEntry === "transactionColors"}
          icon={SwapVertRoundedIcon}
          isLast={false}
          label={settingsPreferencesEntryMessages.transactionColors}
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
          label={homeGreetingSettingsMessages.entry}
          onToggle={() => toggleExpandedEntry("homeGreeting")}
        >
          <HomeGreetingSettings
            action={updateHomeGreetingSettingsAction}
            initialSettings={homeGreetingSettings}
          />
        </SettingsExpandableEntry>
        <SettingsEntryButton
          icon={LanguageOutlinedIcon}
          isLast
          label={settingsPreferencesEntryMessages.language}
          onClick={() => setIsToastOpen(true)}
          trailing={settingsPreferencesEntryMessages.currentLanguage}
        />
      </SettingsEntryGroupCard>

      <SettingsComingSoonToast
        onClose={() => setIsToastOpen(false)}
        open={isToastOpen}
      />
    </SettingsPageLayout>
  );
}
