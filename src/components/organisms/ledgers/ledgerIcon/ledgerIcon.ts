import ChildCareRoundedIcon from "@mui/icons-material/ChildCareRounded";
import EditNoteRoundedIcon from "@mui/icons-material/EditNoteRounded";
import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import LuggageRoundedIcon from "@mui/icons-material/LuggageRounded";
import type { SvgIconProps } from "@mui/material/SvgIcon";
import type { ElementType } from "react";
import { translate } from "i18n/translate";

type LedgerIconOption = {
  icon: ElementType<SvgIconProps>;
  keyword: string;
};

const ledgerIconOptions: readonly LedgerIconOption[] = [
  {
    icon: HomeRoundedIcon,
    get keyword() {
      return translate("ledgerIcon.keywords.home");
    },
  },
  {
    icon: ChildCareRoundedIcon,
    get keyword() {
      return translate("ledgerIcon.keywords.childCare");
    },
  },
  {
    icon: LuggageRoundedIcon,
    get keyword() {
      return translate("ledgerIcon.keywords.travel");
    },
  },
];

const ledgerFallbackIcons = [
  HomeRoundedIcon,
  LuggageRoundedIcon,
  ChildCareRoundedIcon,
  EditNoteRoundedIcon,
] as const;

/**
 * 账本图标：名称含关键字时用对应图标，否则按账本在列表中的位置轮换。
 * 账本管理列表与账本设置页共用，保证点进去看到的是同一个图标。
 */
export function getLedgerIcon(
  ledgerName: string,
  index: number,
): ElementType<SvgIconProps> {
  const matched = ledgerIconOptions.find((option) =>
    ledgerName.includes(option.keyword),
  );

  if (matched) {
    return matched.icon;
  }

  return ledgerFallbackIcons[index % ledgerFallbackIcons.length];
}
