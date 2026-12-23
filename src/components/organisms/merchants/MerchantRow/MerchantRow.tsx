"use client";

import KeyboardArrowRightRoundedIcon from "@mui/icons-material/KeyboardArrowRightRounded";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import { NavigationFeedbackLink } from "atoms/ui/NavigationFeedbackLink/NavigationFeedbackLink";
import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { merchantText } from "config/merchantText";
import { merchantEditHref } from "config/paths";
import { SwipeActionRow } from "molecules/ui/SwipeActionRow/SwipeActionRow";
import { SelectableRow } from "organisms/listSelection/SelectableRow";
import { useListRowDeleteActions } from "organisms/listSelection/useListRowDelete";
import { useSelectableItem } from "organisms/listSelection/useListSelection";
import { SortableDragHandle } from "molecules/ui/SortableList/SortableDragHandle/SortableDragHandle";
import type { SortableHandleProps } from "molecules/ui/SortableList/SortableItem";
import { designTokens } from "theme/theme";
import type { Merchant } from "types/merchants";

type MerchantRowProps = {
  canManageMerchants: boolean;
  /** 名称下方的小字（备注、命中的别名等）。 */
  caption?: string;
  /** 传入时右侧显示拖动排序把手，否则显示「›」。 */
  handleProps?: SortableHandleProps;
  merchant: Merchant;
};

/** 商家管理列表里的一行：头像、名称、小字；能管理时点整行进入编辑页。 */
export function MerchantRow({
  canManageMerchants,
  caption,
  handleProps,
  merchant,
}: MerchantRowProps) {
  // 多选删除（#1327）只给能管理商家的人。
  const selectable = useSelectableItem(merchant.id, canManageMerchants);
  const swipeActions = useListRowDeleteActions(merchant.id, canManageMerchants);
  const content = (
    <>
      <EntityAvatar
        iconUrl={merchant.icon_url}
        kind="merchant"
        name={merchant.display_name}
        size={36}
        toneKey={merchant.id}
      />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          noWrap
          sx={{ fontSize: 15, fontWeight: 700, lineHeight: 1.4 }}
        >
          {merchant.display_name}
        </Typography>
        {caption ? (
          <Typography
            color="textSecondary"
            component="p"
            noWrap
            sx={{ lineHeight: 1.4 }}
            variant="caption"
          >
            {caption}
          </Typography>
        ) : null}
      </Box>
    </>
  );
  if (selectable?.active) {
    return (
      <SelectableRow
        onToggle={selectable.toggle}
        selected={selectable.selected}
        sx={rowSx}
      >
        {content}
      </SelectableRow>
    );
  }

  let trailing: ReactNode = null;
  if (canManageMerchants && handleProps) {
    trailing = (
      <SortableDragHandle
        handleProps={handleProps}
        name={merchant.display_name}
      />
    );
  }

  return (
    <SwipeActionRow actions={swipeActions}>
      <Stack
        data-merchant-row-id={merchant.id}
        direction="row"
        sx={{ alignItems: "center" }}
      >
        {canManageMerchants ? (
          <NavigationFeedbackLink
            aria-label={merchantText.editMerchantLabel(merchant.display_name)}
            href={merchantEditHref(merchant.id)}
            onLongPress={selectable?.enter}
            sx={rowSx}
          >
            {content}
            {handleProps ? null : (
              <KeyboardArrowRightRoundedIcon sx={{ color: "text.secondary" }} />
            )}
          </NavigationFeedbackLink>
        ) : (
          <Box sx={rowSx}>{content}</Box>
        )}
        {trailing}
      </Stack>
    </SwipeActionRow>
  );
}

const rowSx = {
  alignItems: "center",
  borderRadius: `${designTokens.radius.sm}px`,
  color: "text.primary",
  display: "flex",
  flex: 1,
  gap: 1.25,
  justifyContent: "flex-start",
  minHeight: 52,
  minWidth: 0,
  py: 0.5,
  textAlign: "left",
} as const;
