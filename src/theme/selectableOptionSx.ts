import { designTokens } from "theme/theme";

/** 设置里可选中的整行选项卡片（收支颜色、问候语节日国家等）：选中时主题色描边与底色。 */
export function selectableOptionSx(isSelected: boolean) {
  return {
    alignItems: "center",
    border: "1px solid",
    borderColor: isSelected
      ? "var(--user-theme-field-card-selected-border)"
      : "divider",
    borderRadius: `${designTokens.radius.item}px`,
    display: "flex",
    gap: 1.25,
    justifyContent: "space-between",
    p: 1.25,
    textAlign: "left",
    width: "100%",
    ...(isSelected
      ? { bgcolor: "var(--user-theme-field-card-selected-bg)" }
      : {}),
  } as const;
}

/** 设置展开面板里的小节标题。 */
export const settingOptionGroupTitleSx = {
  fontSize: 14,
  fontWeight: 800,
} as const;

/** 选项卡片里的文字。 */
export const selectableOptionLabelSx = {
  fontSize: 13,
  fontWeight: 700,
} as const;
