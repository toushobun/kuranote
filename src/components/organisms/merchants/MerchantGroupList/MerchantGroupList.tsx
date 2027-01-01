"use client";

import AddRoundedIcon from "@mui/icons-material/AddRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { DataItemCardList } from "atoms/ui/DataItemCardList";
import { EditIconButton } from "atoms/ui/EditIconButton/EditIconButton";
import { translate } from "i18n/translate";
import {
  ExpandableGroupCard,
  ExpandableGroupEmptyText,
} from "molecules/ui/ExpandableGroupCard/ExpandableGroupCard";
import { useGroupExpansion } from "molecules/ui/ExpandableGroupCard/useGroupExpansion";
import { SortableDragHandle } from "molecules/ui/SortableList/SortableDragHandle/SortableDragHandle";
import { SortableItem } from "molecules/ui/SortableList/SortableItem";
import { SortableList } from "molecules/ui/SortableList/SortableList";
import { MerchantFailureFeedback } from "organisms/merchants/MerchantFailureFeedback/MerchantFailureFeedback";
import { useListSelectionActive } from "organisms/listSelection/useListSelection";
import { MerchantRow } from "organisms/merchants/MerchantRow/MerchantRow";
import { designTokens } from "theme/theme";
import type {
  Merchant,
  MerchantReorderAction,
  MerchantTag,
  MerchantTagActionState,
  MerchantTagReorderAction,
  MerchantTagStateAction,
} from "types/merchants";

import {
  MerchantTagEditor,
  type MerchantTagEditorTarget,
} from "./MerchantTagEditor";
import { useMerchantList } from "./useMerchantList";
import { useMerchantTagManager } from "./useMerchantTagManager";

type MerchantGroupListProps = {
  archiveTagAction: MerchantTagStateAction;
  canManageMerchants: boolean;
  createTagAction: MerchantTagStateAction;
  ledgerId: string;
  merchants: Merchant[];
  reorderMerchantsAction?: MerchantReorderAction;
  reorderTagsAction: MerchantTagReorderAction;
  tags: MerchantTag[];
  updateTagAction: MerchantTagStateAction;
};

function groupCaption(count: number) {
  return (
    <Typography color="textSecondary" sx={{ lineHeight: 1.4 }} variant="body2">
      {translate("merchant.groupMerchantCount", { count: String(count) })}
    </Typography>
  );
}

/** 「其他」不是真分类，用固定 id 记展开状态。 */
const untaggedGroupId = "untagged";

/**
 * 商家管理页的分组列表：每个商家分类一张可展开的卡片，展开后列出该分类的商家。
 * 分类的新增、编辑、归档、拖动排序，以及分组内商家的拖动排序都在这里。
 */
export function MerchantGroupList({
  archiveTagAction,
  canManageMerchants,
  createTagAction,
  ledgerId,
  merchants,
  reorderMerchantsAction,
  reorderTagsAction,
  tags,
  updateTagAction,
}: MerchantGroupListProps) {
  const [tagReorderState, setTagReorderState] =
    useState<MerchantTagActionState>({});
  const [editorTarget, setEditorTarget] =
    useState<MerchantTagEditorTarget | null>(null);
  const tagManager = useMerchantTagManager({
    onReorderError: setTagReorderState,
    reorderAction: reorderTagsAction,
    tags,
  });
  const merchantList = useMerchantList({
    disabled: !canManageMerchants,
    merchants,
    reorderAction: reorderMerchantsAction,
  });
  const expansion = useGroupExpansion(`merchants:${ledgerId}`);
  // 多选删除商家时只留展开收起，分类的编辑、排序、新增先藏起来。
  const selecting = useListSelectionActive();
  const canEditTags = canManageMerchants && !selecting;
  const untaggedMerchants = merchantList.orderedMerchants.filter(
    (merchant) => merchant.tags.length === 0,
  );

  function renderMerchants(groupMerchants: Merchant[]) {
    return (
      <MerchantGroupMerchants
        canManageMerchants={canManageMerchants}
        disabled={merchantList.disabled}
        merchants={groupMerchants}
        onReorder={merchantList.submitGroupOrder}
      />
    );
  }

  return (
    <DataItemCardList>
      <SortableList
        disabled={tagManager.isPending || !canEditTags}
        items={tagManager.orderedTags.map((tag) => tag.id)}
        onReorder={tagManager.submitOrder}
      >
        {(dragging) => (
          <DataItemCardList data-testid="merchant-group-list">
            {tagManager.orderedTags.map((tag) => {
              const groupMerchants = merchantList.orderedMerchants.filter(
                (merchant) => merchant.tags.some((item) => item.id === tag.id),
              );
              return (
                <SortableItem id={tag.id} key={tag.id}>
                  {(handleProps) => (
                    <ExpandableGroupCard
                      actions={
                        canEditTags ? (
                          <>
                            <EditIconButton
                              aria-label={translate(
                                "merchant.editCategoryLabel",
                                { name: tag.name },
                              )}
                              icon={<EditRoundedIcon fontSize="small" />}
                              onClick={() =>
                                setEditorTarget({ kind: "edit", tag })
                              }
                              size="small"
                            />
                            <SortableDragHandle
                              handleProps={handleProps}
                              name={tag.name}
                            />
                          </>
                        ) : null
                      }
                      // 拖动分类排序时先收起，避免展开的商家影响拖动位置。
                      expanded={!dragging && expansion.expandedIds.has(tag.id)}
                      caption={groupCaption(groupMerchants.length)}
                      icon={tag.icon}
                      iconFallback="tag-default"
                      name={tag.name}
                      onToggle={() => expansion.toggle(tag.id)}
                    >
                      {renderMerchants(groupMerchants)}
                    </ExpandableGroupCard>
                  )}
                </SortableItem>
              );
            })}
          </DataItemCardList>
        )}
      </SortableList>
      {untaggedMerchants.length > 0 ? (
        <ExpandableGroupCard
          caption={groupCaption(untaggedMerchants.length)}
          expanded={expansion.expandedIds.has(untaggedGroupId)}
          icon={null}
          iconFallback="tag-default"
          name={translate("merchant.untaggedCategory")}
          onToggle={() => expansion.toggle(untaggedGroupId)}
        >
          {renderMerchants(untaggedMerchants)}
        </ExpandableGroupCard>
      ) : null}
      {canEditTags ? (
        <Button
          onClick={() => setEditorTarget({ kind: "create" })}
          startIcon={<AddRoundedIcon />}
          sx={{
            borderRadius: `${designTokens.radius.item}px`,
            borderStyle: "dashed",
            py: 1.25,
          }}
          type="button"
          variant="outlined"
        >
          {translate("merchant.addCategory")}
        </Button>
      ) : null}
      {canManageMerchants ? (
        <MerchantTagEditor
          archiveAction={archiveTagAction}
          createAction={createTagAction}
          onClose={() => setEditorTarget(null)}
          target={editorTarget}
          updateAction={updateTagAction}
        />
      ) : null}
      <MerchantFailureFeedback
        state={tagReorderState}
        title={translate("merchant.categoryReorderErrorTitle")}
      />
      <MerchantFailureFeedback
        state={merchantList.errorState}
        title={translate("merchant.reorderErrorTitle")}
      />
    </DataItemCardList>
  );
}

function MerchantGroupMerchants({
  canManageMerchants,
  disabled,
  merchants,
  onReorder,
}: {
  canManageMerchants: boolean;
  disabled: boolean;
  merchants: Merchant[];
  onReorder: (ids: string[]) => void;
}) {
  if (merchants.length === 0) {
    return (
      <ExpandableGroupEmptyText>
        {translate("merchant.categoryEmpty")}
      </ExpandableGroupEmptyText>
    );
  }

  return (
    <SortableList
      disabled={disabled}
      items={merchants.map((merchant) => merchant.id)}
      onReorder={onReorder}
    >
      {merchants.map((merchant) => (
        <SortableItem id={merchant.id} key={merchant.id}>
          {(handleProps) => (
            <MerchantRow
              canManageMerchants={canManageMerchants}
              caption={merchant.note ?? undefined}
              handleProps={handleProps}
              merchant={merchant}
            />
          )}
        </SortableItem>
      ))}
    </SortableList>
  );
}
