import Box from "@mui/material/Box";

import type { KuraItemIconName } from "config/kuraItemIcons";

import {
  getKuraItemIconSrc,
  resolveKuraItemIconName,
} from "./kuraItemIconRegistry";

export type KuraItemIconProps = {
  /** 分类 / 商家分类保存的图标 key */
  name: string | null | undefined;
  /** key 不在图标清单里时显示的图标 */
  fallback?: KuraItemIconName;
};

/**
 * 显示分类 / 商家分类的 KuraNote 风格图标。
 * 图片尺寸跟随当前字号（约等于一个文字的视觉大小），放在文字旁边不需要额外调整布局。
 */
export function KuraItemIcon({ name, fallback }: KuraItemIconProps) {
  const iconName = resolveKuraItemIconName(name, fallback);

  return (
    <Box
      alt=""
      aria-hidden
      component="img"
      data-icon={iconName}
      src={getKuraItemIconSrc(iconName)}
      sx={{
        display: "inline-block",
        flexShrink: 0,
        height: "1.25em",
        objectFit: "contain",
        verticalAlign: "-0.25em",
        width: "1.25em",
      }}
    />
  );
}
