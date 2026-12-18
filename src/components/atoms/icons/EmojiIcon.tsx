import Box from "@mui/material/Box";

import {
  getKuraItemIconSrc,
  resolveKuraItemIcon,
} from "./kuraItemIconRegistry";

export type EmojiIconProps = {
  /** 分类 / 商家分类保存的 emoji */
  emoji: string;
  /** 系统分类的 system_key，有专用图标时优先使用 */
  systemKey?: string | null;
};

/**
 * 显示分类 / 商家分类图标：有 KuraNote 风格图片时显示图片，否则原样显示 emoji。
 * 图片尺寸跟随当前字号（约等于 emoji 的视觉大小），替换 emoji 时不需要改周围布局。
 */
export function EmojiIcon({ emoji, systemKey }: EmojiIconProps) {
  const name = resolveKuraItemIcon({ emoji, systemKey });

  if (!name) {
    // 没有对应图片时与原来一样直接输出 emoji 文本
    return <>{emoji}</>;
  }

  return (
    <Box
      alt=""
      aria-hidden
      component="img"
      data-emoji={emoji}
      src={getKuraItemIconSrc(name)}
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
