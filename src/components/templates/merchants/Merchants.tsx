"use client";

import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { useDeferredValue, useState } from "react";

import { CreateButton } from "atoms/ui/CreateButton";
import { SoftCard } from "atoms/ui/SoftCard";
import {
  merchantBatchDeleteMessages,
  merchantMergeText,
  merchantPageMessages,
  merchantText,
} from "config/merchantText";
import { merchantPresetMessages } from "config/merchantPresetMessages";
import { routePaths } from "config/paths";
import { SuccessFeedbackDialog } from "molecules/ui/OperationFeedbackDialogs";
import { ListBatchDeleteControls } from "organisms/listSelection/ListBatchDeleteControls";
import { ListSelectionEnterButton } from "organisms/listSelection/ListSelectionEnterButton";
import { ListSelectionHeader } from "organisms/listSelection/ListSelectionHeader";
import { useBatchArchiveDelete } from "organisms/listSelection/useListBatchDelete";
import { ListSelectionContext } from "organisms/listSelection/useListSelection";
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
import type { BatchArchiveAction } from "types/listSelection";
import { normalizeSearchText } from "utils/merchants";

export type MerchantsTemplateProps = {
  loadPresetsAction?: MerchantPresetLoadAction;
  addPresetsAction?: MerchantStateAction;
  presetAddedCount?: number;
  archiveAction: MerchantTagStateAction;
  canManageMerchants?: boolean;
  createAction: MerchantTagStateAction;
  /** 多选删除商家（#1327）。 */
  deleteMerchantsAction?: BatchArchiveAction;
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
  deleteMerchantsAction,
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
  const batchDelete = useBatchArchiveDelete({
    deleteAction: canManageMerchants ? deleteMerchantsAction : undefined,
    messages: merchantBatchDeleteMessages,
  });
  const { selection } = batchDelete;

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
        header={
          selection.active ? (
            <ListSelectionHeader
              selection={selection}
              unit={merchantBatchDeleteMessages.unit}
            />
          ) : undefined
        }
        title={merchantPageMessages.title}
      >
        {hasMerchants ? (
          <Stack direction="row" spacing={1}>
            <SoftCard
              sx={{
                borderRadius: `${designTokens.radius.full}px`,
                flex: 1,
                minWidth: 0,
                p: 0,
              }}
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
            {batchDelete.enabled && !selection.active ? (
              <ListSelectionEnterButton onClick={() => selection.enter()} />
            ) : null}
          </Stack>
        ) : (
          <MerchantEmptyState
            canManageMerchants={canManageMerchants}
            onCreate={() => setAddView("sheet")}
          />
        )}
        <ListSelectionContext.Provider
          value={batchDelete.enabled ? selection : null}
        >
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
        </ListSelectionContext.Provider>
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
      <ListBatchDeleteControls
        batchDelete={batchDelete}
        unit={merchantBatchDeleteMessages.unit}
      />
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
