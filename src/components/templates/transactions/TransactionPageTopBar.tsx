"use client";

import type { ReactNode } from "react";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { PageBackButton } from "atoms/ui/PageBackButton/PageBackButton";
import { routePaths } from "config/paths";

import { useTransactionReturnTo } from "./useTransactionReturnTo";
import { translate } from "i18n/translate";

/**
 * 新增 / 编辑记账页的顶栏：返回明细、居中标题、右侧操作。离开确认由页面的公共守卫统一处理。
 * 网址带 returnTo 时返回点进来的页面（首页、搜索结果、筛选后的明细、操作记录等，#1279）。
 */
export function TransactionPageTopBar({
  action,
  title,
}: {
  action?: ReactNode;
  title: string;
}) {
  const backHref = useTransactionReturnTo() ?? routePaths.transactions;

  return (
    <Box sx={newTransactionTopBarSx}>
      <PageBackButton
        aria-label={translate("transactionUi.TransactionPageTopBar.close")}
        href={backHref}
        variant="plain"
      />
      <Typography component="h1" variant="h5" sx={newTransactionTitleSx}>
        {title}
      </Typography>
      {action ? (
        <Box sx={{ justifySelf: "end" }}>{action}</Box>
      ) : (
        <Box aria-hidden sx={{ width: 40 }} />
      )}
    </Box>
  );
}

// 两侧等宽、标题居中；右侧可放「切换方式」等操作。
const newTransactionTopBarSx = {
  alignItems: "center",
  display: "grid",
  gridTemplateColumns: "minmax(40px, 1fr) auto minmax(40px, 1fr)",
  pb: 1.5,
  pt: { xs: 0, sm: 0.5 },
};

const newTransactionTitleSx = {
  color: "text.primary",
  fontSize: "1rem",
  fontWeight: 800,
  letterSpacing: 0,
  lineHeight: 1.25,
  textAlign: "center",
};
