"use client";

import { useDeferredValue, useState } from "react";

import { CreateButton } from "atoms/ui/CreateButton";
import { translate } from "i18n/translate";
import { merchantPresetMessages } from "config/merchantPresetMessages";
import { listViewParams, merchantsListHref, routePaths } from "config/paths";
import { useReturnScrollRestore } from "lib/navigation/useReturnScrollRestore";
import { useScrollTopOnChange } from "lib/navigation/useScrollTopOnChange";
import { useUrlQueryParam } from "lib/navigation/useUrlQueryParam";
import { ListSearchField } from "molecules/ui/ListSearchField/ListSearchField";
import { SuccessFeedbackDialog } from "molecules/ui/OperationFeedbackDialogs";
import { ListBatchDeleteControls } from "organisms/listSelection/ListBatchDeleteControls";
import { ListSelectionEnterButton } from "organisms/listSelection/ListSelectionEnterButton";
import { ListSelectionHeader } from "organisms/listSelection/ListSelectionHeader";
import { useBatchArchiveDelete } from "organisms/listSelection/useListBatchDelete";
import { ListBatchDeleteScope } from "organisms/listSelection/ListBatchDeleteScope";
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
  // 搜索词写进网址：点进商家再返回时回到刚才的搜索结果。
  const [keyword, setKeyword] = useUrlQueryParam(listViewParams.query);
  // 商家很多时，输入优先，列表稍后跟上。
  const deferredKeyword = useDeferredValue(keyword);
  const isSearching = normalizeSearchText(deferredKeyword).length > 0;
  const listHref = merchantsListHref(isSearching ? deferredKeyword : null);
  const [initialListHref] = useState(listHref);
  useReturnScrollRestore(initialListHref, listHref);
  useScrollTopOnChange(deferredKeyword);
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
    messages: {
      confirmTitle: (count: number) =>
        translate("merchant.batchDelete.confirmTitle", {
          count: String(count),
        }),
      deleted: (count: number) =>
        translate("merchant.batchDelete.deleted", { count: String(count) }),
      nothingDeleted: translate("merchant.batchDelete.nothingDeleted"),
      skipped: (count: number) =>
        translate("merchant.batchDelete.skipped", { count: String(count) }),
    },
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
              {translate("merchant.create")}
            </CreateButton>
          ) : null
        }
        back={{
          href: routePaths.settings,
          label: translate("merchant.page.backToSettings"),
        }}
        header={
          selection.active ? (
            <ListSelectionHeader
              selection={selection}
              unit={translate("merchant.batchDelete.unit")}
            />
          ) : undefined
        }
        stickyHeader
        title={translate("merchant.page.title")}
        toolbar={
          hasMerchants ? (
            <ListSearchField
              ariaLabel={translate("merchant.searchAriaLabel")}
              onChange={setKeyword}
              placeholder={translate("merchant.searchPlaceholder")}
              trailing={
                batchDelete.enabled && !selection.active ? (
                  <ListSelectionEnterButton onClick={() => selection.enter()} />
                ) : null
              }
              value={keyword}
            />
          ) : null
        }
      >
        {hasMerchants ? null : (
          <MerchantEmptyState
            canManageMerchants={canManageMerchants}
            onCreate={() => setAddView("sheet")}
          />
        )}
        <ListBatchDeleteScope batchDelete={batchDelete}>
          {isSearching ? (
            <MerchantSearchResults
              canManageMerchants={canManageMerchants}
              keyword={deferredKeyword}
              merchants={merchants}
              returnTo={listHref}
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
        </ListBatchDeleteScope>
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
        unit={translate("merchant.batchDelete.unit")}
      />
      <SuccessFeedbackDialog
        bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
        onClose={closeSaveSuccessDialog}
        open={isSaveSuccessOpen}
        title={
          saveResult === "presets-added"
            ? merchantPresetMessages.success(presetAddedCount)
            : saveResult === "archived"
              ? translate("merchant.archiveSuccess")
              : saveResult === "merged"
                ? translate("merchant.merge.success")
                : translate("merchant.saveSuccess")
        }
      />
    </>
  );
}
