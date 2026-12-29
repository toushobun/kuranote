"use client";

import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import IconButton from "@mui/material/IconButton";
import Link from "next/link";

import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { merchantDetailMessages, merchantText } from "config/merchantText";
import { merchantDetailHref, merchantEditHref } from "config/paths";
import type { SortableHandleProps } from "molecules/ui/SortableList/SortableItem";
import { ManagedListRow } from "organisms/listSelection/ManagedListRow/ManagedListRow";
import type { Merchant } from "types/merchants";

type MerchantRowProps = {
  canManageMerchants: boolean;
  /** 名称下方的小字（备注、命中的别名等）。 */
  caption?: string;
  /** 传入时右侧显示拖动排序把手，否则显示「›」。 */
  handleProps?: SortableHandleProps;
  merchant: Merchant;
  /** 详情页 / 编辑页「返回」回到的网址；不传时回商家管理。 */
  returnTo?: string;
};

/**
 * 商家管理列表里的一行：头像、名称、小字。点整行进入商家消费详情（#1502）；
 * 能管理时右侧铅笔直接进编辑页。
 */
export function MerchantRow({
  canManageMerchants,
  caption,
  handleProps,
  merchant,
  returnTo,
}: MerchantRowProps) {
  return (
    <ManagedListRow
      actionLabel={merchantDetailMessages.summaryCardLabel(
        merchant.display_name,
      )}
      caption={caption}
      handleProps={canManageMerchants ? handleProps : undefined}
      href={merchantDetailHref(merchant.id, returnTo)}
      id={merchant.id}
      leading={
        <EntityAvatar
          iconUrl={merchant.icon_url}
          kind="merchant"
          name={merchant.display_name}
          size={36}
          toneKey={merchant.id}
        />
      }
      // 多选删除（#1327）只给能管理商家的人。
      selectable={canManageMerchants}
      title={merchant.display_name}
      trailing={
        canManageMerchants ? (
          <IconButton
            aria-label={merchantText.editMerchantLabel(merchant.display_name)}
            component={Link}
            href={merchantEditHref(merchant.id, returnTo)}
            size="small"
            sx={editButtonSx}
          >
            <EditOutlinedIcon fontSize="small" />
          </IconButton>
        ) : undefined
      }
    />
  );
}

const editButtonSx = { color: "var(--user-theme-secondary-text)" };
