"use client";

import Button from "@mui/material/Button";

import { translate } from "i18n/translate";

/** 记一笔标题栏右边的「切换方式」；加载画面里也直接显示。 */
export function EntryMethodSwitchButton({
  disabled = false,
  onClick,
}: {
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <Button disabled={disabled} onClick={onClick} size="small">
      {translate("transactionStepFlow.flow.switchMethod")}
    </Button>
  );
}
