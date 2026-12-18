import Box from "@mui/material/Box";
import type { ReactNode } from "react";

import type { KuraItemIconName } from "config/kuraItemIcons";

import { KuraItemIcon } from "./KuraItemIcon";

export type KuraItemLabelProps = {
  children: ReactNode;
  /** key 不在图标清单里时显示的图标 */
  fallback?: KuraItemIconName;
  /** 分类 / 商家分类保存的图标 key */
  icon: string | null | undefined;
};

/** 分类 / 商家分类名称前面加上 KuraNote 图标，图标大小跟随文字。 */
export function KuraItemLabel({
  children,
  fallback,
  icon,
}: KuraItemLabelProps) {
  return (
    <Box component="span" sx={{ whiteSpace: "nowrap" }}>
      <Box component="span" sx={{ mr: "0.2em" }}>
        <KuraItemIcon fallback={fallback} name={icon} />
      </Box>
      {children}
    </Box>
  );
}
