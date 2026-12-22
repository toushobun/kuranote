"use client";

import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import InputAdornment from "@mui/material/InputAdornment";
import TextField from "@mui/material/TextField";
import { useDeferredValue, useState } from "react";

import { CreateButton } from "atoms/ui/CreateButton";
import { SoftCard } from "atoms/ui/SoftCard";
import {
  merchantMergeText,
  merchantPageMessages,
  merchantText,
} from "config/merchantText";
import { merchantPresetMessages } from "config/merchantPresetMessages";
import { routePaths } from "config/paths";
import { SuccessFeedbackDialog } from "molecules/ui/OperationFeedbackDialogs";
import { MerchantAddSheet } from "organisms/merchants/MerchantAddSheet/MerchantAddSheet";
import { MerchantEmptyState } from "organisms/merchants/MerchantEmptyState/MerchantEmptyState";
import { MerchantGroupList } from "organisms/merchants/MerchantGroupList/MerchantGroupList";
import { MerchantPresetLauncher } from "organisms/merchants/MerchantPresetLauncher/MerchantPresetLauncher";
import { MerchantSearchResults } from "organisms/merchants/MerchantSearchResults/MerchantSearchResults";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import {
  SettingsPageLayout,
  settingsPageActionButtonSx,
} from "templates/layout/SettingsPageLayout";
import { useClearQueryParam } from "templates/useClearQueryParam";
import { designTokens } from "theme/theme";
import type {
  Merchant,
  MerchantPresetLoadAction,
  MerchantReorderAction,
  MerchantStateAction,
  MerchantTag,
  MerchantTagReorderAction,
  MerchantTagStateAction,
} from "types/merchants";
import { normalizeSearchText } from "utils/merchants";

export type MerchantsTemplateProps = {
  loadPresetsAction?: MerchantPresetLoadAction;
  addPresetsAction?: MerchantStateAction;
  presetAddedCount?: number;
  archiveAction: MerchantTagStateAction;
  canManageMerchants?: boolean;
  createAction: MerchantTagStateAction;
  ledgerId: string;
  merchants: Merchant[];
  saveResult?:
    | "archived"
    | "created"
    | "merged"
    | "updated"
    | "presets-added"
    | null;
  tags: MerchantTag[];
  reorderMerchantsAction?: MerchantReorderAction;
  reorderAction: MerchantTagReorderAction;
  updateAction: MerchantTagStateAction;
};

export function MerchantsTemplate({
  loadPresetsAction,
  addPresetsAction,
  presetAddedCount = 0,
  archiveAction,
  canManageMerchants = true,
  createAction,
  ledgerId,
  merchants,
  saveResult = null,
  tags,
  reorderAction,
  reorderMerchantsAction,
  updateAction,
}: MerchantsTemplateProps) {
  const [addView, setAddView] = useState<"sheet" | "preset" | null>(null);
  const [keyword, setKeyword] = useState("");
  // 商家很多时，输入优先，列表稍后跟上。
  const deferredKeyword = useDeferredValue(keyword);
  const isSearching = normalizeSearchText(deferredKeyword).length > 0;
  const clearResultParam = useClearQueryParam("result", "count");
  const [isSaveSuccessOpen, setIsSaveSuccessOpen] = useState(
    saveResult !== null,
  );

  function closeSaveSuccessDialog() {
    setIsSaveSuccessOpen(false);
    clearResultParam();
  }

  const hasMerchants = merchants.length > 0;

  return (
    <>
      <SettingsPageLayout
        action={
          canManageMerchants ? (
            <CreateButton
              onClick={() => setAddView("sheet")}
              size="small"
              sx={settingsPageActionButtonSx}
            >
              {merchantText.create}
            </CreateButton>
          ) : null
        }
        back={{
          href: routePaths.settings,
          label: merchantPageMessages.backToSettings,
        }}
        subtitle={merchantPageMessages.subtitle}
        title={merchantPageMessages.title}
      >
        {hasMerchants ? (
          <SoftCard
            sx={{ borderRadius: `${designTokens.radius.full}px`, p: 0 }}
          >
            <TextField
              fullWidth
              onChange={(event) => setKeyword(event.target.value)}
              placeholder={merchantText.searchPlaceholder}
              size="small"
              slotProps={{
                htmlInput: {
                  "aria-label": merchantText.searchAriaLabel,
                  enterKeyHint: "search",
                },
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchRoundedIcon color="action" />
                    </InputAdornment>
                  ),
                },
              }}
              sx={{
                "& .MuiOutlinedInput-notchedOutline": { border: 0 },
                "& .MuiOutlinedInput-root": {
                  borderRadius: `${designTokens.radius.full}px`,
                  px: 0.75,
                },
              }}
              type="search"
              value={keyword}
            />
          </SoftCard>
        ) : (
          <MerchantEmptyState
            canManageMerchants={canManageMerchants}
            kind="none"
            onCreate={() => setAddView("sheet")}
          />
        )}
        {isSearching ? (
          <MerchantSearchResults
            canManageMerchants={canManageMerchants}
            keyword={deferredKeyword}
            merchants={merchants}
          />
        ) : hasMerchants || (canManageMerchants && tags.length > 0) ? (
          <MerchantGroupList
            archiveTagAction={archiveAction}
            canManageMerchants={canManageMerchants}
            createTagAction={createAction}
            ledgerId={ledgerId}
            merchants={merchants}
            reorderMerchantsAction={reorderMerchantsAction}
            reorderTagsAction={reorderAction}
            tags={tags}
            updateTagAction={updateAction}
          />
        ) : null}
      </SettingsPageLayout>
      <MerchantAddSheet
        open={addView === "sheet" && canManageMerchants}
        onClose={() => setAddView(null)}
        onPreset={() => setAddView("preset")}
      />
      {addView === "preset" &&
      canManageMerchants &&
      loadPresetsAction &&
      addPresetsAction ? (
        <MerchantPresetLauncher
          action={addPresetsAction}
          loadAction={loadPresetsAction}
          onClose={() => setAddView(null)}
        />
      ) : null}
      <SuccessFeedbackDialog
        bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
        onClose={closeSaveSuccessDialog}
        open={isSaveSuccessOpen}
        title={
          saveResult === "presets-added"
            ? merchantPresetMessages.success(presetAddedCount)
            : saveResult === "archived"
              ? merchantText.archiveSuccess
              : saveResult === "merged"
                ? merchantMergeText.success
                : merchantText.saveSuccess
        }
      />
    </>
  );
}
