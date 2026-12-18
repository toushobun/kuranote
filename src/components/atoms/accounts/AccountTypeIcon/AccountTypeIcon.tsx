import MoreHorizRoundedIcon from "@mui/icons-material/MoreHorizRounded";
import Box from "@mui/material/Box";

import type { SvgIconProps } from "@mui/material/SvgIcon";

import { kuraItemIconByAccountType, kuraItemIconSrc } from "atoms/icons";
import type { AccountType } from "types/accounts";

/** 与 MUI SvgIcon fontSize 对应的图片尺寸，图片略大于线条图标以保持视觉大小一致。 */
const imageSizeByFontSize: Record<
  NonNullable<SvgIconProps["fontSize"]>,
  string
> = {
  inherit: "1.25em",
  large: "40px",
  medium: "28px",
  small: "24px",
};

/** 账户类型图标：账户卡片、首页账户余额、创建账本向导的账户步骤与账户表单共用。 */
export function AccountTypeIcon({
  fontSize = "small",
  type,
}: {
  fontSize?: SvgIconProps["fontSize"];
  type: AccountType;
}) {
  const name = kuraItemIconByAccountType[type];

  if (!name) {
    return <MoreHorizRoundedIcon fontSize={fontSize} />;
  }

  const size = imageSizeByFontSize[fontSize];

  return (
    <Box
      alt=""
      aria-hidden
      component="img"
      data-account-type={type}
      src={kuraItemIconSrc[name]}
      sx={{
        display: "block",
        flexShrink: 0,
        height: size,
        objectFit: "contain",
        width: size,
      }}
    />
  );
}
