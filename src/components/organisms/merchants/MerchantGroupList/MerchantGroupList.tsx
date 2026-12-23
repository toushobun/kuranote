"use client";

import AddRoundedIcon from "@mui/icons-material/AddRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Collapse from "@mui/material/Collapse";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import { useState, type ReactNode } from "react";

import { DataItemCard, dataItemCardPadding } from "atoms/ui/DataItemCard";
import { DataItemCardList } from "atoms/ui/DataItemCardList";
import { merchantText } from "config/merchantText";
import {
  ExpandableGroupHeader,
  expandableGroupContentInset,
} from "molecules/ui/ExpandableGroupHeader/ExpandableGroupHeader";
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
import { useMerchantGroupExpansion } from "./useMerchantGroupExpansion";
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
  const expansion = useMerchantGroupExpansion(ledgerId);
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
                    <MerchantGroupCard
                      actions={
                        canEditTags ? (
                          <>
                            <IconButton
                              aria-label={merchantText.editCategoryLabel(
                                tag.name,
                              )}
                              onClick={() =>
                                setEditorTarget({ kind: "edit", tag })
                              }
                              size="small"
                              type="button"
                            >
                              <EditRoundedIcon fontSize="small" />
                            </IconButton>
                            <SortableDragHandle
                              handleProps={handleProps}
                              name={tag.name}
                            />
                          </>
                        ) : null
                      }
                      // 拖动分类排序时先收起，避免展开的商家影响拖动位置。
                      expanded={!dragging && expansion.expandedIds.has(tag.id)}
                      icon={tag.icon}
                      merchantCount={groupMerchants.length}
                      name={tag.name}
                      onToggle={() => expansion.toggle(tag.id)}
                    >
                      {renderMerchants(groupMerchants)}
                    </MerchantGroupCard>
                  )}
                </SortableItem>
              );
            })}
          </DataItemCardList>
        )}
      </SortableList>
      {untaggedMerchants.length > 0 ? (
        <MerchantGroupCard
          expanded={expansion.expandedIds.has(untaggedGroupId)}
          icon={null}
          merchantCount={untaggedMerchants.length}
          name={merchantText.untaggedCategory}
          onToggle={() => expansion.toggle(untaggedGroupId)}
        >
          {renderMerchants(untaggedMerchants)}
        </MerchantGroupCard>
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
          {merchantText.addCategory}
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
        title={merchantText.categoryReorderErrorTitle}
      />
      <MerchantFailureFeedback
        state={merchantList.errorState}
        title={merchantText.reorderErrorTitle}
      />
    </DataItemCardList>
  );
}

function MerchantGroupCard({
  actions,
  children,
  expanded,
  icon,
  merchantCount,
  name,
  onToggle,
}: {
  actions?: ReactNode;
  children: ReactNode;
  expanded: boolean;
  icon: string | null;
  merchantCount: number;
  name: string;
  onToggle: () => void;
}) {
  return (
    <DataItemCard
      disablePadding
      sx={{ overflow: "hidden", px: dataItemCardPadding }}
    >
      <ExpandableGroupHeader
        actions={actions}
        caption={
          <Typography
            color="textSecondary"
            sx={{ lineHeight: 1.4 }}
            variant="body2"
          >
            {merchantText.groupMerchantCount(merchantCount)}
          </Typography>
        }
        expanded={expanded}
        icon={icon}
        iconFallback="tag-default"
        name={name}
        onToggle={onToggle}
      />
      {/* 收起时不渲染商家，商家很多时也不卡。 */}
      <Collapse
        in={expanded}
        timeout={designTokens.motion.collapse}
        unmountOnExit
      >
        {/* 商家行与分类图标左边对齐。 */}
        <Box
          sx={{
            // borderTop 会把颜色重置为文字色，颜色要写在它后面。
            borderTop: 1,
            borderColor: "divider",
            pl: expandableGroupContentInset,
            py: 0.5,
          }}
        >
          {children}
        </Box>
      </Collapse>
    </DataItemCard>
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
      <Typography color="textSecondary" sx={{ py: 1.5 }} variant="body2">
        {merchantText.categoryEmpty}
      </Typography>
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
