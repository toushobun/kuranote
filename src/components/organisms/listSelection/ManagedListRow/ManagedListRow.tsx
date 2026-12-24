"use client";

import KeyboardArrowRightRoundedIcon from "@mui/icons-material/KeyboardArrowRightRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import type { SxProps, Theme } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import { NavigationFeedbackLink } from "atoms/ui/NavigationFeedbackLink/NavigationFeedbackLink";
import { useLongPress } from "lib/react/useLongPress";
import { SwipeActionRow } from "molecules/ui/SwipeActionRow/SwipeActionRow";
import { SortableDragHandle } from "molecules/ui/SortableList/SortableDragHandle/SortableDragHandle";
import type { SortableHandleProps } from "molecules/ui/SortableList/SortableItem";
import { SelectableRow } from "organisms/listSelection/SelectableRow";
import { useListRowDeleteActions } from "organisms/listSelection/useListRowDelete";
import {
  useListSelectionActive,
  useSelectableItem,
} from "organisms/listSelection/useListSelection";
import { rowPressWithinSx } from "theme/actionHoverSx";
import { designTokens } from "theme/theme";

type ManagedListRowProps = {
  /** 点整行时读屏读出的名字（如「编辑外食」）。 */
  actionLabel?: string;
  /** 名称下方的小字（备注、所属分类、命中的别名等）。 */
  caption?: ReactNode;
  /** 传入时右侧显示拖动排序把手。 */
  handleProps?: SortableHandleProps;
  /** 点整行进入下一层页面。 */
  href?: string;
  /** 多选（#1327）里的 id。 */
  id: string;
  leading: ReactNode;
  /** 点整行打开弹窗等不跳转的操作。 */
  onClick?: () => void;
  /** 能否被多选选中。 */
  selectable: boolean;
  /** 整行容器的样式（不跳转的行用它让按下颜色盖满卡片这一行）。 */
  sx?: SxProps<Theme>;
  title: string;
};

/**
 * 管理列表里的一行：图标、名称、小字，右侧拖动把手。
 * 商家管理的商家行、分类管理的小分类行共用；多选时变成勾选行，长按进入多选，左滑删除。
 */
export function ManagedListRow({
  actionLabel,
  caption,
  handleProps,
  href,
  id,
  leading,
  onClick,
  selectable: canSelect,
  sx,
  title,
}: ManagedListRowProps) {
  const selectable = useSelectableItem(id, canSelect);
  // 多选时不能选的行（如系统分类）只显示，不能点也不能拖。
  const selecting = useListSelectionActive();
  // 能多选删除的行也能左滑删除（#1387）。
  const swipeActions = useListRowDeleteActions(id, canSelect);
  const longPress = useLongPress(onClick ? selectable?.enter : undefined);
  const content = (
    <>
      {leading}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          noWrap
          sx={{ fontSize: 15, fontWeight: 700, lineHeight: 1.4 }}
        >
          {title}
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

  const handle =
    handleProps && !selecting ? (
      <SortableDragHandle handleProps={handleProps} name={title} />
    ) : null;

  let main: ReactNode;
  if (selecting) {
    main = <Box sx={rowSx}>{content}</Box>;
  } else if (href) {
    main = (
      <NavigationFeedbackLink
        aria-label={actionLabel}
        href={href}
        onLongPress={selectable?.enter}
        sx={rowSx}
      >
        {content}
        {handle ? null : (
          <KeyboardArrowRightRoundedIcon sx={{ color: "text.secondary" }} />
        )}
      </NavigationFeedbackLink>
    );
  } else if (onClick) {
    main = (
      <ButtonBase
        {...longPress.handlers}
        aria-label={actionLabel}
        data-row-action=""
        disableRipple
        onClick={() => {
          // 长按进入多选后松手的那次点击不打开编辑。
          if (longPress.consumeClick()) return;
          onClick();
        }}
        sx={[
          rowSx,
          Boolean(selectable) && {
            userSelect: "none",
            WebkitTouchCallout: "none",
          },
        ]}
        type="button"
      >
        {content}
      </ButtonBase>
    );
  } else {
    main = <Box sx={rowSx}>{content}</Box>;
  }

  return (
    <SwipeActionRow actions={swipeActions}>
      <Stack
        data-list-row-id={id}
        direction="row"
        sx={[
          { alignItems: "center" },
          Boolean(onClick && !href && !selecting) &&
            rowPressWithinSx("> [data-row-action]"),
          ...(Array.isArray(sx) ? sx : [sx]),
        ]}
      >
        {main}
        {handle}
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
