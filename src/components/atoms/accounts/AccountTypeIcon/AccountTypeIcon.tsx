import Box from "@mui/material/Box";

import type { SvgIconProps } from "@mui/material/SvgIcon";

import type { AccountType } from "types/accounts";

/**
 * 图标文件长期缓存（next.config.ts 设为 immutable）。替换图标图片时把版本号加 1，
 * 浏览器才会重新下载。
 */
const ACCOUNT_TYPE_ICON_VERSION = 1;

const accountTypeIconFileByType: Readonly<Record<AccountType, string>> = {
  bank: "bank",
  cash: "cash",
  credit_card: "credit-card",
  e_money: "e-money",
  other: "other",
};

export function getAccountTypeIconSrc(type: AccountType) {
  return `/assets/kura-icons/accounts/${accountTypeIconFileByType[type]}.webp?v=${ACCOUNT_TYPE_ICON_VERSION}`;
}

/** 与 MUI SvgIcon fontSize 对应的卡片宽度；5 个类型都是同一比例的横向卡片。 */
const widthByFontSize: Record<NonNullable<SvgIconProps["fontSize"]>, string> = {
  inherit: "1.5em",
  large: "40px",
  medium: "28px",
  small: "24px",
};

/** 账户类型图标（统一横向卡片）：账户类型选择、创建账本向导、首页账户余额与列表行共用。 */
export function AccountTypeIcon({
  fontSize = "small",
  type,
}: {
  fontSize?: SvgIconProps["fontSize"];
  type: AccountType;
}) {
  return (
    <Box
      alt=""
      aria-hidden
      component="img"
      data-account-type={type}
      src={getAccountTypeIconSrc(type)}
      sx={{
        aspectRatio: "3 / 2",
        display: "block",
        flexShrink: 0,
        height: "auto",
        objectFit: "contain",
        width: widthByFontSize[fontSize],
      }}
    />
  );
}
